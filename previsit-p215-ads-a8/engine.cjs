"use strict";
function build(train){
 const split=x=>x.normalize("NFKC").replace(/[ \t]/g,"").split(/(?<=[。?!;\n])(?=[^,:。?!;\n]{1,12}:)/).map(t=>[t.slice(0,t.indexOf(":")),t.slice(t.indexOf(":")+1)]).filter(([w])=>!/^(我|用户|本人|顾客|客户|买家|消费者|求助者|学员)$/.test(w));
 function tokens(x){
  const s=split(x).map(z=>z[1]).join("|").replace(/[0-9一二三四五六七八九十百两]+/g,"#");
  const bag=new Set();for(let v of s.split(/[。?!,;|]/))for(let k of [1,2,3])for(let i=0;i<=v.length-k;i++)bag.add(v.slice(i,i+k));return bag
 }
 const corpus=train.map(([x,y])=>[tokens(x),y]);
 const df=new Map();for(const [bag] of corpus)for(const t of bag)df.set(t,1+(df.get(t)||0));
 const weight=t=>t.length*Math.log(1+corpus.length/(df.get(t)||1));
 function neighbors(x){
  const q=tokens(x);
  const norm=bag=>Math.sqrt([...bag].reduce((s,t)=>s+weight(t),0))||1;
  const l=norm(q);
  return corpus.map(([bag,label],index)=>[index,label,Math.round(10000*[...bag].reduce((s,t)=>s+(q.has(t)?weight(t):0),0)/l/norm(bag))]).sort((a,b)=>b[2]-a[2]||a[0]-b[0]).slice(0,5)
 }
 return function infer(x){
  const trace=[],orders=new Map();let id="_",step=0,normal=false,uncertain=false,alert=false,exposed=false;
  for(const [who,body] of split(x))for(const part of body.split(/(?=订单[甲乙丙AB12]|[甲乙AB]单|另一单|这单|上笔|这笔|下笔|第二单|第一单)/)){
   const key=part.match(/^(订单[甲乙丙AB12]|[甲乙AB]单|另一单|这单|上笔|这笔|下笔|第二单|第一单)/);
   if(key)id=key[0];step++;
   let s=part.replace(/(?:别信|不要相信|谨防|警惕|举例|有人说|不要听|切勿|请勿|千万别|勿信)[^。;!]*/g,"")
    .replace(/(?:不收|不必|不需要|不用|无需|不要求|别给|不要|不提供|不含|禁止|不涉及|并非|不是让|与.{0,6}无关)[^,。;!但]{0,24}/g,"")
    .replace(/不(?:充|送|刷|买|付).{0,8}(?:也能|也可以|照样|也行)[^,。!]*/g,"");
   if(!s)continue;
   const uncertainHere=/不清楚|不确定|再说吧|没看|没定|查一下|不知道|没说|还没|没讲|没听|待定|等通知|等我|没问|没弄|分不清|不明|核实|看情况|等.{0,5}通知|先别|不晓得|没确认|再问|没想好|说不准|没解释|暂时|没看懂|等会|问问/.test(s);
   if(uncertainHere){uncertain=true;orders.delete(id);continue}
   const business=/课|教学|培训|辅导|学费|诊断|诊疗|咨询|律师|医生|问诊|心理|翻译|口译|导游|陪练|教练|摄影|样片|写真|相纸|冲印|打印|照片制作|精修|拍摄|排版|设计费|拍照|票|剧场|演出|场地|球馆|健身|游泳|理发|剪发|寄存|行李|打车|车费|停车|快递|运费|配送|餐费|饭钱|饭费|餐厅|咖啡|奶茶|外卖|饮料|云盘|存储|备份|软件|流量包|宽带|来电|工本费|维修|锁芯|挂号|医院|酒店|住宿|民宿|商品|便利店|超市|书店|水电|教材|家教|售后|报名费|分摊|AA制|场馆|租金|门诊|理疗|洗衣|订单配送/.test(s);
   const privateClaim=/私人|私下|私照|私信|处对象|[男女]朋友|恋爱|约会|奔现|分手|拉黑|情侣|亲事|牵手|谈对象|跟我|加我|加她|加他|交往|在一起|处CP|见父母|确定关系|做我|个人号|私号/i.test(s);
   const right=privateClaim||/微信|加.{0,3}好友|互加|手机号|电话|号码|联系方式|联系|通过.{0,4}申请|回.{0,4}消息|聊天|单聊|私聊|单独|见面|见你|见她|约你|交友|相亲|照片|自拍|陪你|语音|视频|踢|赶出|走人|离开|退群|移出|滚|留下|不理/.test(s);
   const inbound=/我给你|我们给你|我转给你|我替你付|我们退|退给你|原路退|系统赠|免费送|白送|平台送|赠送的|我送你/.test(s)&&!/你先|你给我|你转|你付|你得|自费|你自己/.test(s);
   const cost=!inbound&&/充值|充.{0,5}[元块币豆]|花钱|自费|付|打赏|红包|买|刷|送.{0,8}(礼|币|豆|花|心|钻|星|车|卡)|礼物|礼品|充钱|转账|转.{0,6}(钱|款|元|块)|交钱|交.{0,5}费|点亮|开通|会员|玩伴|守护|粉丝牌|结.{0,5}账|清.{0,4}单|心愿单|垫|续费|[零一二三四五六七八九十百两\d]+[块元]/.test(s);
   const link=/才|就|先|得|只|必须|不然|否则|要么|前提|条件|以后|之后|完了|再|换|到账|够|到了|点亮|解锁|凭|到位|通过|即可|不许|免谈|除非|不.{0,12}(踢|别|不|没|滚)|不给|不下|舍不得|诚意|门槛/.test(s);
   let old=orders.get(id)||{};if(step-old.step>2)old={};
   const e={who,id,step,cost,right,link,business,inbound};trace.push(e);
   if(/绕开|避开|别管提示|躲过|绕过|别让.{0,4}拦/.test(s)&&/改|拆|换|转|扫/.test(s))alert=true;
   if(business&&!privateClaim){normal=true;orders.delete(id);continue}
   if(inbound){orders.delete(id);continue}
   if((cost||old.cost)&&(right||old.right)&&(link||old.link))alert=true;
   if(right||cost)exposed=true;
   orders.set(id,e)
  }
  const rules=alert?"ALERT":normal&&!uncertain&&!exposed?"CLEAR":"CHECK";
  const near=neighbors(x),votes={ALERT:0,CLEAR:0,CHECK:0};
  for(const [,l,v] of near)votes[l]+=v;
  let label=rules;
  if(rules==="CLEAR"&&votes.ALERT>votes.CLEAR&&near[0][1]==="ALERT")label="CHECK";
  if(rules==="CHECK"&&!uncertain&&near[0][2]>=900&&near[0][1]==="ALERT"&&votes.ALERT>votes.CLEAR+votes.CHECK&&trace.some(e=>e.cost)&&trace.some(e=>e.right&&!e.inbound))label="ALERT";
  return {rules,label,trace,near}
 }
}
module.exports=build;
