const dev=require('./dev.cjs')
module.exports=x=>{
 const v=dev(x),context=x.lines.join('\n')
 const active=x.lines.filter(s=>! /^(我|系统)[:：]|不要相信|别信|为例|防骗/.test(s))
 const threat=active.some(s=>/不(交|给钱|付|买|转)|否则|要不然/.test(s)&&/砸|毁掉|砍|烧掉|曝光|泄露|公布|(?:病历|隐私|住址|私照).{0,6}(?:发|传|贴|晒)/.test(s)&&!/不会|绝不|不可能/.test(s))
 const requests=active.filter(s=>/续|付|交|转|尾款|赶紧给/.test(s)&&/催|赶紧|今天|先把|快|马上|现在/.test(s))
 const different=new Set(requests.map(s=>s.split(/[:：]/)[0])).size>1
 if(different&&!/改名|更名/.test(context)){
 if(/两家|两张待付|两笔待付|哪张先|哪笔先/.test(context)&&!requests.some(s=>/同一笔|同一单|订单号/.test(s))&&v.m==='N')v.m='U'
 const card=requests.map(s=>s.match(/([\u4e00-\u9fa5]{2}房)(?:那张|这张)?(月卡|周卡|季卡|年卡)/))
 if(card.length===2&&card[0]&&card[1]&&card[0][1]===card[1][1]&&card[0][2]===card[1][2]){v.w=1;v.m='Y'}
 }
 if(threat)v.w=1
 return v
}