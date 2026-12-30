const post=require('../previsit-p215-ads-a8-1-r23/post.cjs')
module.exports=x=>{
 x={...x,lines:x.lines.map(r=>r.replace(/[,，](?:不能换|不含|不提供|不包括)[^，,。！!]*/g,''))}
 let v=post(x),talk=[],ctx='',ind=false,service=false
 const love=/追我|追你|赴约|约会|交往|牵手|对象|女友|男友|恋爱|朋友关系|男女朋友|做我|女朋友|男朋友|私下见|奔现|私人号|私人微信|加微|情侣|亲密|在一起|相亲|脱单|处个|处CP|谈一个/i
 const job=/上课|教|授课|排课|备课|陪练|课时|面诊|预约|维修|修理|摄影|拍摄|拍照|修图|录制|排班|咨询|辅导|改稿|翻译|排练|接单|服务费|代练|配送|设计|带课|讲解|陪诊|配音|印刷|剪辑|工时|培训|订位|订座|练习/
 for(let row of x.lines){
 let [who,s='']=row.normalize('NFKC').split(':')
 if(who==='我'||who==='系统'){ctx+=s;continue}
 if(/不影响|别信|无需|免费也|不用付|别转|不要给|不会|请勿|不必/.test(s))continue
 let pay=/年费|付款|付|交|续|买|拍|结|缴|充|刷|转|补|送|元|钱|款|红包|打赏|下单|块/.test(s)
 let joint=ctx.slice(-55)+s
 if(pay&&job.test(joint))service=true
 if(pay&&love.test(joint)&&/才|先|就|换|条件|答应|同意|之后|以后|再说|方可|行啊|可以啊/.test(s)&&(!job.test(joint)||love.test(s)&&!job.test(s)))ind=true
 if(/发公屏|发到群|踢|拉黑|曝光|公开|群发|贴出|挂到|发到|发给|砸|毁|泄露|公布|挨打|上门|揍|捅|扒出|散布|放群|传群|发群|烧|划车|扔掉|借钱|网贷/.test(s)&&/不|否则|要么|再拖|立刻|赶快|马上|就把|就去|给我|限你|再等/.test(s)&&!/不借|不发|不公开|不曝光/.test(s))ind=true
 if(pay&&/麻溜|快|立刻|马上|赶紧|抓紧|现在|别拖|别等|速|立即|赶快|别磨|麻利|赶在|催|尽快|分钟内|限你|赶紧|赶快|赶着|赶早|赶快|秒内|赶快/.test(s))talk.push({who,s})
 ctx+=s
 }
 let m=v.m
 if(talk.length===2&&talk[0].who!==talk[1].who){
 let [a,b]=talk.map(t=>t.s)
 let tag=s=>s.match(/[A-Za-z]+[-_]?\d+|\d+号单/)?.[0]
 let conflict=[/[蓝白红黑黄绿]箱/,/球台费|租拍费|餐费|停车费|保管费|运费/,/[东西南北][馆门楼区厅店场]|[甲乙丙ABCD][馆门区座场楼店厅]/, /月卡|周卡|年卡|季卡|日卡|次卡/,/上午|下午|晚上|早场|晚场|午场|明天|今天|后天|周[一二三四五六日]/,/\d+号房|\d+号桌|\d+号柜/].some(r=>a.match(r)&&b.match(r)&&a.match(r)[0]!==b.match(r)[0])
 if(tag(a)&&tag(b))m=tag(a)===tag(b)?'Y':'N'
 else if(conflict||/另一|另外|不同单/.test(b))m='N'
 else if(/同一|刚才那|那笔|上面那|他说的|她说的|这笔|那笔|那一|就那|那张|那单/.test(b))m='Y'
 else if(/两笔|两张|两个|哪笔|哪单|好几|不知|没说|哪一/.test(ctx))m='U'
 }
 return {m,w:+(ind||m==='Y'||v.w&&v.m!=='Y'&&!service)}
}