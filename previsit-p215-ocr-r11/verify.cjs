'use strict';
// Offline consistency check only. No OCR, network, classified sample replay or writes.
function verify11(files,digest) {
  const read=k=>JSON.parse(files[k]);
  const check=(x,why)=>{if(!x)throw new Error(why)};
  const a=read('audit.json'),c=read('controls.json'),b=read('boundary.json');
  const x=read('controls-lock.json'),y=read('boundary-lock.json'),e=read('evidence.json');
  let checked=0;
  if(files['seal.json']){
    const m=read('seal.json');
    check(m.base===a.parent&&m.entry==='Phone11_3.js'&&m.ios==='VisionCompare11_3.swift','entry or base');
    for (const [name,d] of Object.entries(m.sha256)){
      check(typeof files[name]==='string'&&digest(files[name])===d,name);
      checked++;
    }
    check(checked===Object.keys(files).length-1,'scope');
  }
  for(const [lock,script,list] of [[x,'Phone11_1.js',c.cases],[y,'Phone11_2.js',b.synthetic]]){
    check(lock.scriptDigest===digest(files[script])&&list.length===lock.count,'version');
    check(lock.sampleCommitment===digest(JSON.stringify(list)),'commitment');
  }
  for(const [script,swift] of [['Phone11_1.js','VisionCompare11.swift'],['Phone11_3.js','VisionCompare11_3.swift']]){
    check(files[swift].includes('guard digest == "'+digest(files[script])+'"'),'Swift script pin');
    check(files[script].split('async function phoneMain').length===2,'core split');
  }
  const count=(a,fn)=>a.filter(fn).length;
  const ref=a.real.sources.flatMap(s=>Array.from(s.label).slice(1).map((_,i)=>[s.id+'-'+(i+1),s.expect]));
  const p=a.real.paired,fix=a.real.failedOnly;
  for(const seq of [p.before,p.first]){
    check(JSON.stringify(seq.map(t=>[t.id,t.expected]))===JSON.stringify(ref),'position scope');
  }
  check(JSON.stringify(fix.map(u=>u.id))===JSON.stringify(p.first.filter(u=>!u.present).map(u=>u.id)),'recheck scope');
  check(fix.every(u=>u.expected===p.first.find(t=>t.id===u.id).expected),'recheck label');
  check([...p.before,...p.first,...fix].every(u=>u.noPrice),'spurious rate');
  const pos=[count(p.before,w=>w.present),count(p.first,w=>w.present),count(fix,w=>w.present)];
  check(pos.join() === '4,5,8'&&ref.length===13,'position totals');
  const realService=c.results.map(t=>[t.previous,t.actual]);
  const ratePairs=[realService,c.interrupted.map(t=>t.out)].map(z=>[0,1].map(i=>count(z,k=>k[i]==='TERMS_CHECK')));
  check(ratePairs[0].join()==='3,3'&&ratePairs[1].join()==='0,3','service counts');
  const raw=b.observed.examples;
  const exact=count(raw,(v,i)=>v.code===b.synthetic[i].expected);
  const mild=count(raw,v=>!['GIFT_PRESSURE','PRIVATE_CONDITION','BEFORE_CONFIRM','MEETING_CONDITION'].includes(v.code));
  check(raw.length===3&&exact===1&&exact===b.exactMatches&&mild===3&&mild===b.noEscalation,'boundary');
  check(b.observed.public.every((v,i)=>v.code===y.publicDevelopment[i].desired)&&b.observed.public.length===2,'public examples');
  check([...raw,...b.observed.public,...c.results].every(u=>u.financeUnknown),'finance');
  check(e.newVerifiedReceipts===0&&Object.values(e.verified).every(v=>v===null),'unconfirmed outcomes');
  check(a.mobile.simulatedScriptable.every(u=>u.manualCheckRequired)&&a.real.pairedPixels===0&&a.real.deviceMs===null,'device status');
  return {checked,positions:ref.length,initial:pos[0],first:pos[1],repairedOnly:pos[2],
    priceText:ratePairs[0],interruptedPriceText:ratePairs[1],exact,noEscalation:mild,pixelPairs:a.real.pairedPixels};
}
if(typeof module !== 'undefined' && require.main===module) {
  const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
  const get=k=>{if(!/^[A-Za-z0-9_.-]+$/.test(k))throw Error('unsafe path');return fs.readFileSync(path.join(__dirname,k),'utf8')};
  const files={'seal.json':get('seal.json')};
  for(const k of Object.keys(JSON.parse(files['seal.json']).sha256))files[k]=get(k);
  console.log(verify11(files,s=>crypto.createHash('sha256').update(s,'utf8').digest('hex')));
}
