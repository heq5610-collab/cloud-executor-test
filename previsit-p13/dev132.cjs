'use strict'
const rule=require('./p131.cjs')
function assess(url,parts,q,now,lookup){
 const b=rule.assess(url,parts,q,now,lookup)
 if(b.why==='schema'||b.level==='S')return b
 const h=parts.slice(0,-1).join('。'),n=parts.at(-1)
 const out=(level,why)=>({...b,level,why,clearance:false})
 if(/只认纸质|必须纸质|只认原件/.test(h)&&/电子章|照片|截图|扫描件|复印件/.test(n))return out('S','document-conflict')
 if(/陌生号|不认识|自称|同学发来|别人转述|发来.*照片|新号|截图/.test(h)&&/付|押金|放货|改接|垫|打款|扫|转|汇/.test(n))return out('V','indirect-expansion')
 if(!q&&/当面指定|当面说|当面补签|原号核过|老号码确认/.test(h)&&/按合同交|走原合同|原对公/.test(n)&&!/先转|私|改付|押金|改卡/.test(n))return out('I','same-agreement')
 return b
}
module.exports={assess}
