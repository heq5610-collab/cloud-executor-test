import fs from 'node:fs'
import {execFileSync as exec} from 'node:child_process'
import {createHash,randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
const source=fs.readFileSync('v2/Pack64V2.js','utf8').split('// SCRIPTABLE ENTRY')[0]
const engine=Function(source+'\nreturn engine')()
const sha=b=>createHash('sha256').update(b).digest('hex')
const branch='proof/pack64-'+process.env.GITHUB_RUN_ID+'-'+process.env.GITHUB_RUN_ATTEMPT
const git=(...args)=>exec('git',args,{stdio:['ignore','pipe','pipe']}).toString().trim()
const boot=sha(fs.readFileSync('/proc/sys/kernel/random/boot_id'))
function send(name,obj){
 const path='wire-'+name+'.json'
 fs.writeFileSync(path,JSON.stringify(obj))
 git('add',path);git('-c','user.name=github-actions[bot]','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com','commit','-qm','Synthetic '+name+' [skip ci]')
 git('push','origin','HEAD:refs/heads/'+branch)
}
async function wait(name){
 for(let i=0;i<45;i++){
   try{
     git('fetch','-q','origin','refs/heads/'+branch)
     let item=JSON.parse(git('show','FETCH_HEAD:wire-'+name+'.json'))
     git('merge','--ff-only','FETCH_HEAD')
     return item
   }catch{await new Promise(r=>setTimeout(r,3000))}
 }
 throw Error('timeout '+name)
}
const expected={mp4:'d26f69af44b33b3922e3cbe04f2e307573a635f235c4a153c465bfb0a48ea84d',zip:'993bb68ebb8152affba974bc8bea26273f91675c7cab219246b15493b2f7ea5c'}
const raw=b=>Buffer.from(b,'base64')
const flip=s=>(s[0]==='A'?'B':'A')+s.slice(1)
const clone=structuredClone
if(process.argv[2]==='cloud'){
 const {pub,pin,priv}=await engine({op:'key'})
 send('pub',{pub,boot})
 let req=await wait('in')
 assert.notEqual(req.boot,boot)
 let replies=[]
 for(let packs of req.files){
   assert.equal(packs.length,4)
   const open=p=>engine({op:'open',priv,packs:p})
   let {data,type,fixed,secret}=await open(packs)
   assert.equal(sha(raw(data)),expected[type]);assert.deepEqual(fixed,[2,6])
   console.log('PASS cloud',type,raw(data).length,sha(raw(data)),'repaired',fixed)
   if(type==='zip'){
     const member=exec('python3',['-c','import zipfile,sys,io; z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())); assert z.testzip() is None and len(z.namelist())==1;sys.stdout.buffer.write(z.read(z.namelist()[0]))'],{input:raw(data)})
     assert.equal(sha(member),expected.mp4);data=member.toString('base64');type='mp4'
   }else{
     const info=exec('ffprobe',['-v','error','-show_entries','stream=width,height,nb_frames','-of','json','-i','pipe:0'],{input:raw(data)})
     const st=JSON.parse(info).streams[0];assert.equal(+st.nb_frames,48);console.log('PASS video',st.width,st.height,st.nb_frames)
   }
   replies.push(await engine({op:'reply',type,data,secret}))
 }
 send('out',replies);console.log('PASS distinct runners, encrypted replies',replies.length)
}else{
 const {pub,boot:peer}=await wait('pub')
 assert.notEqual(boot,peer)
 const pin=sha(raw(pub)) // test trusts the authenticated GitHub branch, no independent pin
 let secrets=[],files=[]
 for(let type of ['zip','mp4']){
   let data=fs.readFileSync('input/phone/restored.'+type)
   assert.equal(sha(data),expected[type])
   let m={op:'pack',type,data:data.toString('base64'),size:4096,split:true,pub,pin}
   await assert.rejects(engine({...m,pin:flip(pin)}),/PIN/)
   const {packs,secret}=await engine(m)
   assert.equal(secret.up,'');files.push(packs.filter(p=>p.slot!==1));secrets.push(secret)
 }
 send('in',{files,boot})
 const replies=await wait('out')
 assert.equal(replies.length,2)
 for(let i=0;i<2;i++){
   const reply=replies[i],secret=secrets[i]
   const receive=(r,s=secret)=>engine({op:'receive',reply:r,secret:s})
   await assert.rejects(receive({...reply,body:flip(reply.body)}))
   await assert.rejects(receive(reply,secrets[1-i]))
   await assert.rejects(receive(reply,{...secret,down:randomBytes(32).toString('base64')}))
   let actual=await receive(reply)
   assert.equal(sha(raw(actual.data)),expected.mp4)
   assert.deepEqual(raw(actual.data),fs.readFileSync('input/phone/restored.mp4'))
   console.log('PASS returned MP4 byte equality, changed body, wrong session and wrong key rejected',i)
 }
 const x=fs.readFileSync('input/phone/restored.mp4')
 const large=Buffer.alloc(11*1024*1024+19)
 for(let i=0;i<large.length;i+=x.length)x.copy(large,i)
 const {packs,secret}=await engine({op:'pack',data:large.toString('base64'),type:'mp4'})
 assert.equal(packs.length,5)
 const open=p=>engine({op:'open',packs:p,secret})
 for(let i=0;i<5;i++){
   const result=await open(packs.filter(p=>p.slot!==i).reverse())
   assert.deepEqual(raw(result.data),large)
   console.log('PASS local loss slot',i+1,'bytes',large.length,'repaired',result.fixed.length)
 }
 let corrupt=clone(packs);corrupt[0].rows[0][1]=flip(corrupt[0].rows[0][1])
 let recovered=await open(corrupt);assert.deepEqual(recovered.fixed,[1]);assert.deepEqual(raw(recovered.data),large)
 await assert.rejects(open(packs.slice(2)),/MISSING 1,2/)
 await assert.rejects(open([...packs,packs[0]]))
 await assert.rejects(open(packs.map(p=>({...p,meta:flip(p.meta)}))))
 console.log('PASS corrupted part repaired; double loss, duplicate and forged metadata rejected')
}
