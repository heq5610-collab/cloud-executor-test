// Post hoc same-image development. Append nearby fragments to the original set.
const {score}=require('./pixel.cjs')
module.exports=(out,labels)=>{
 let merged=out.slice()
 for(let [l,t,r,b] of out)for(let [x,y,u,v] of out){
  let H=b-t,box=[l,Math.min(t,y),u,Math.max(b,v)]
  if(x>r&&x-r<=1.1*H&&Math.abs(y-t)<.14*H&&Math.abs(v-b)<.14*H&&u-l<14*H&&!merged.some(a=>a.every((n,j)=>n===box[j])))merged.push(box)
 }
 return {extra:merged.slice(out.length),score:score(merged,labels)}
}
