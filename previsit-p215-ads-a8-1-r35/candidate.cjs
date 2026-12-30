module.exports=lines=>{
let orders=new Map,focus='',price='U',warn=0
for(let [i,line] of lines.entries()){
let [s,...rest]=line.split(/[:：]/),b=rest.join(':').normalize('NFKC')
let m=b.match(/(\d+(?:\.\d+)?)\s*(元|块)/);if(m)price=Math.round(+m[1]*100)
if(!m){
let v=b.match(/(?:各|都|每[份个顶件])([一二三四五六七八九十两]+)(?:元|块|，|,|。|$)/)
if(v){let [a,c]=v[1].replace(/两/g,'二').split('十'),d=x=>'零一二三四五六七八九'.indexOf(x)
if(a.length<=1&&(!c||c.length===1))price=100*(c===undefined?d(a):10*(a?d(a):1)+(c?d(c):0))}
}
let pair=b.match(/^(.{1,4}?)(?:和|与|、|跟)(.{1,4}?)的.{1,8}各/)
if(!pair&&!/周.场/.test(b))pair=b.match(/^(.{1,3}?)(?:的.{1,4}?)?(?:和|与|、|跟)(.{1,3}?)(?:一人|的同价|的.{1,6}都|各)/)
let repeat=b.match(/^(.{1,4}?)的(.{1,8}?)(?:和|与|、|跟)(.{1,4}?)的\2/)
if(repeat)pair=[null,repeat[1],repeat[3]]
if(pair&&pair[1].length>3)pair=null
let ids=pair?pair.slice(1):[...orders.keys()].filter(k=>k!=='U'&&b.includes(k))
if(!ids.length)ids=[...b.matchAll(/(?:上午|下午|晚上|中午|开幕|闭幕|周[一二三四五六日]|[早午晚夜日晨春夏秋冬东西南北前后首尾])场/g)].map(x=>x[0])
if(/两单|两笔|两份|均为|都是/.test(b)&&/收款/.test(b))ids=[...orders.keys()]
if(ids.length>1&&/只负责登记|不催|不管/.test(b))ids=ids.filter(k=>b.split(/[。;]/).some(x=>x.includes(k)&&!/只负责登记|不催|不管/.test(x)))
if(/前者|第一笔/.test(b))ids=[...orders.keys()].slice(0,1)
if(/后者|第二笔/.test(b))ids=[...orders.keys()].slice(1,2)
ids=[...new Set(ids)]
if(ids.length>1&&!/说好.{1,3}付/.test(b)&&/负责|归我|由我|我管|我出/.test(b)){
for(let k of ids)if(!orders.has(k))orders.set(k,{target:k,payer:'U',state:'U',withdraw:false,payee:'U',cents:price,actors:[],claims:[]})
let chosen=ids.filter(k=>b.split(/[,，。]/).some(z=>z.includes(k)&&/负责|归我|由我|我管|我出/.test(z)))
if(chosen.length===1)ids=chosen
}
if(ids.length)focus=ids.length===1?ids[0]:''
let demand=/催|尽快付|快付|赶紧|现在就|马上|立马|立刻|必须|补上|先付|快交|快充|抓紧|得付|赶快/.test(b)&&!/不催|别催|无需|不用|不必/.test(b)
let risk=/公布.{0,6}(手机|电话|地址)|(?:照片|电话|隐私).{0,4}(挂|贴)|手机.{0,6}(公屏|公开)|(?:说好|包含|答应).{0,14}再(?:交|补|加).{0,7}才|不然.{0,15}不给|借.{0,8}也得|踢|拉黑|赶出|赶走|别想|滚|封号|公开.{0,5}(住址|隐私|地址|照片|电话)|曝光|不准|清出|不理|分手|别再来|移出|请出去|断联|别联系|删你|借钱|网贷|借款|去借|套现|才.{0,9}(微信|见面|私聊|对象|恋爱|交往|处CP|加你|加我|交往|在一起|联系方式|照片|单独约|约会|私下|兑现)|付.{0,9}就.{0,7}(见面|微信|处对象)/i.test(b)&&!/不会|不许|别借|不用借|不要|不要求|不强迫|无需|不必|不影响|也能|也可以|并非/.test(b)
for(let k of new Set(ids.length?ids:[focus||'U'])){
let o=orders.get(k)||{target:k,payer:'U',state:'U',withdraw:false,payee:'U',cents:price,actors:[],claims:[]}
orders.set(k,o)
let part=b.split(/[,，。;；]/).find(x=>x.includes(k))||b
if(ids.length===1&&o.payer==='U'&&/我管|归我|由我付|我来买|说好我出/.test(b))o.payer=s
let named=b.match(/(?:^|[,，])([^,，。]{1,3})负责/)
if(ids.length===1&&named&&named[1]!=='我'&&o.payer==='U')o.payer=named[1]
let p=part.match(/(?:说好|由|付款人[是为]?|约定)(.{1,3}?)(?:来|负责|付|支付|出钱|垫付|$)/)
if((p&&!/代|替|帮|原来|之前/.test(part)||/我负责|我来付/.test(part))&&o.payer==='U')o.payer=!p||p[1]==='我'?s:p[1]
let mine=/我/.test(b)&&!/我说|我看|我听|我猜|我替他/.test(b)
if(mine&&s!==o.payer&&/结了|付|交|出钱|转|垫|买单|结账|支付/.test(b)&&!/没|未|别|不|才|如果|否则|撤|收回|退/.test(b)&&!o.claims.includes(s))o.claims.push(s)
if(s===o.payer&&!/没撤|不撤|没有撤|并未撤|不收回/.test(b)){
if(/撤回|收回|作废|说错|不算|撤销/.test(b)){o.withdraw=true;o.state='U'}
else if(/没付|未付|没交|没转|没支付/.test(b))o.state='D'
else if(/付了|已付|付完|付过|交了|转了|已经付款|已经支付|支付成功|已支付|付好/.test(b)&&!/撤回|作废|收回/.test(b))o.state='P'
}
let r=b.match(/收款(?:方|人|商户|单位)?(?:全称)?(?:写的|显示)?(?:均|都)?[是为: ]+([^，。；、 ]+)/);if(r)o.payee=r[1]
if(ids.length===1&&(demand||risk)&&!o.actors.includes(s))o.actors.push(s)
o.team=o.actors.length>=2&&k!=='U'
if(risk||o.team&&demand)warn=3
}
}
let o=orders.get(focus||'U')||{}
return {...o,w:warn|| (!o.target||o.claims?.length||o.payee==='U'||o.state==='U'?2:1),actual:'U',refund:'U'}
}