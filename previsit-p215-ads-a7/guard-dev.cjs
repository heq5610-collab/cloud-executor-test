"use strict";
// Experimental relation extractor. Flags are text hypotheses, not verified payment events.
function review(raw){
 const text=raw.normalize("NFKC").replace(/[ \t]/g,"");
 const turns=text.split(/(?<=[。?!;\n])(?=[^,:。?!;\n]{1,12}:)/);
 const out=[],events=new Map();let order="_",tick=0,ordinary=false,ambiguous=false;
 const gate=/只认|免谈|不下|舍不得|都不开|不.{0,5}会|才|就|先|得|只有|必须|不然|否则|要么|前提|条件|不.{0,8}(?:别|没|踢|走|不|滚)|以后|之后|完了|再|才能|换|到账|够了|到了|过了|点亮|解锁|凭|到位|通过|即可|方可|不许/;
 const pay=/付清|守护|心愿单|充(?!分)|付款|付费|付钱|付掉|付.{0,5}元|开通|包月|续费|送.{0,6}(花|礼|心|玫瑰|币|豆|火箭)|礼物|礼金|刷|打赏|转.{0,4}(钱|款|元|块|账)|买|红包|玩伴|代付|垫|交.{0,5}(费|钱|元|块)|结.{0,4}账|会员|彩礼|币|钻石|点亮|打款|凑.{0,3}(元|块)|[零一二三四五六七八九十百两\d]+[块元]/;
 const privateRight=/微信号|亲事|手机号|联系了|见父母|私聊|单聊|单独|私下|私照|照片|相册|自拍|视频聊|聊下去|聊天|回.{0,2}消息|加.{0,4}(好友|微信|微|我|她|他|你|V)|互加|私人|联系方式|号码|电话|好友|见.{0,2}(面|你|我)|约会|奔现|处.{0,2}(对象|CP)|情侣|对象|恋爱|在一起|男女朋友|[男女]朋友|分手|黑名单|踢|赶.{0,4}去|滚|走人|离开|别待|退房间|拉黑|留在|陪你|牵手|相认|交往/i;
 const business=/锁芯|剪发|理发|儿童票|诊断费|剧场|私教|教学群|训练营|样片|排版费|游泳课|报名费|烘焙课|便利店|购物券|课程|上课|公开课|课时|培训|学费|试听|录播|律师|医生|心理|咨询|问诊|翻译|口译|摄影|影楼|写真|拍摄|冲印|打印|精修|证件照|原片|相纸|车票|乘车|售票|演出|门票|票务|场地|球馆|交通|地铁|停车|打车|车费|快递|运费|配送|取件|寄存|餐费|饭钱|餐厅|饮品|奶茶|咖啡|外卖|云盘|存储|云空间|备份|扩容|软件|订阅|流量包|宽带|话费套餐|来电|工本费|维修|挂号|酒店|住宿|民宿|洗衣|商品|超市|书店|租金|体检|发票|电费|水费|教材|家教|健身|导游|票款|电影|工单|售后/;
 for(const t of turns){
  const i=t.indexOf(":"),who=t.slice(0,i);
  if(i<1)continue;
  const body=t.slice(i+1);
  if(/^(我|用户|本人|顾客|客户|买家|消费者|求助者)$/.test(who)){
   if(/受骗|拦|风控|风险|异常/.test(body))events.set("risk",tick);
   if(/联系方式|私信|加好友/.test(body))events.set("query",tick);
   continue;
  }
  for(const part of body.split(/(?=订单[甲乙丙AB12]|[甲乙AB]单|另一单|这单|上笔|这笔|下一单)/)){
   const id=part.match(/^(订单[甲乙丙AB12]|[甲乙AB]单|另一单|这单|上笔|这笔|下一单)/);
   if(id){if(order!=="_"&&order!==id[1])ambiguous=true;order=id[1];}
   tick++;
   let s=part.replace(/(?:别信|不要相信|谨防|警惕|举例|有人说|不要听|切勿|请勿|千万别|勿信)[^。;!]*/g,"")
    .replace(/(?:不收|不必|不需要|不用|无需|不要求|别给|不要|不提供|不含|禁止|不让你|不能|不支持|不涉及|并非|不是让)[^,。;!但]{0,22}/g,"")
    .replace(/不(?:充|送|刷|买|付).{0,8}(?:也能|也可以|照样|也行)[^,。!]*/g,"");
   if(!s)continue;
   if(/没看清|没定|不确定|不清楚|查一下|待确认|说不准|不明白|没弄明白|稍后核实|还没确认|等我查|不知道/.test(s)){ambiguous=true;continue}
   const incoming=/退给你|转给你|打给你|我给你.{0,4}(钱|红包|转账)|返给你|我们退|原路退/.test(s)&&!/你先|先给我|你给我|你转|你付/.test(s);
   const bypass=/拦不到|绕|避开|躲|别管|省得.{0,4}拦|别让.{0,5}拦|无视|不走平台|跳过/.test(s);
   const shift=/代转|换|改|拆|分.{0,3}(笔|次)|扫|私人|私账|个人码|卡密|购物卡|转账|转给/.test(s);
   const risk=/风控|拦|风险|异常|限制|警告/.test(s)||tick-events.get("risk")<=1;
   if(!incoming&&shift&&(bypass||risk&&!/停止|取消|原价|核实|先别|官方客服/.test(s)))return {label:"ALERT",why:"payment_diversion",out};
   const biz=business.test(s),personal=/情侣|亲事|处对象|恋爱|私人微信|私照|男女朋友|奔现|约会|分手|踢出|拉黑|跟我|和我/.test(s);
   if(biz&&!personal&&!/付费.{0,5}(才|换).{0,8}(交友|见面|好友|私照)/.test(s)){
    ordinary=true; events.delete(order); continue;
   }
   const prev=events.get(order)||{};
   const ev={who,order,tick,cost:pay.test(s)&&!incoming,right:privateRight.test(s)||(tick-events.get("query")===1&&/不然呢|没错|对的/.test(s)),condition:gate.test(s)};
   out.push(ev);
   if(incoming){events.delete(order);continue}
   const join=tick-prev.tick<=2;
   if((ev.cost||join&&prev.cost)&&(ev.right||join&&prev.right)&&(ev.condition||join&&prev.condition))return {label:"ALERT",why:"exchange",out};
   if(ev.cost||ev.right)ambiguous=true;
   events.set(order,ev);
  }
 }
 return {label:ordinary&&!ambiguous?"CLEAR":"CHECK",why:ordinary&&!ambiguous?"service":"insufficient",out};
}
module.exports=review;
