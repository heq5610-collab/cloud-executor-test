// node pixels-run.cjs jpeg1 jpeg2 jpeg3 jpeg4 (retrieved JPEG bytes, no network)
const t=require('./pixels.json'),crypto=require('crypto')
for(let [i,path] of process.argv.slice(2).entries()){
 const s=require('fs').readFileSync(path).toString('base64')
 if(crypto.createHash('sha256').update(s).digest('hex')!==t.sources[i].sha256Base64)throw Error('input differs')
 const img=require('./jpeg.cjs')(s)
 const boxes=i<2?[t.first[i].box]:i===2?t.thirdUsingOcr2.boxes:[t.masked.box]
 for(let key of i<2?['ocr','ocr2']:['ocr2']){
 const f=require('./'+key+'.cjs'),read=b=>f(img,b).sort((a,b)=>a.y-b.y).map(x=>x.out)
 console.log(i,key,read(),boxes.map(read))
 }
 if(i===2)for(let name of ['small','currency'])console.log(name,boxes.map(b=>require('./scaled.cjs')(img,b,require('./'+name+'.cjs')).map(x=>x.out)))
}