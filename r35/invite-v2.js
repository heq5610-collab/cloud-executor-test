"use strict";
// One invitation at a time. No network, persistent storage, DNS or HTML parsing.
// Only named flags leave the engine. No decisions about a person, site or payment.
function inspect(raw){
 const out=(level,signals,wide=false)=>({level,signals,wide:wide||level==="stop",site:"UNKNOWN",visitClearance:false,paymentClearance:false});
 if(typeof raw!=="string"||raw.length>2400)return out("review",["INPUT"]);
 const s=raw.normalize("NFKC").toLowerCase().replace(/[\u200b-\u200f\ufeff\u2060\u00ad]/g,"")
   .replace(/[ \t\u3000]/g,"").replace(/[「」『』‘’“”"'【】《》]/g,"")
   .replace(/[链連]結/g,"链接").replace(/掃碼/g,"扫码").replace(/約會/g,"约会").replace(/儲值/g,"充值").replace(/見面/g,"见面").replace(/贈禮/g,"送礼");
 if(!s.trim())return out("review",[]);
 const route=/https?:|www[.]|链接|短链|网址|外链|超链|连结|点此|点开|点进|点击|扫.{0,4}码|二维码|识别.{0,3}码|进群|加群|入群|下载|安装|跳转|私聊|私信|加微|加我|加好友|群内|群里|群聊|弹窗|小卡片|小广告|卡片|短信|刷到|直播间|公众号|小程序/;
 const money=/收费|费用|报名费|订阅|元|保证金|押金|礼物|付费|打款|转账|充值|充钱|垫资|汇款|交钱|送礼|付款|红包|扫码付|缴费/;
 const wide=route.test(s)||money.test(s);
 const hard=new Set(),soft=new Set();
 // Treat the two generic labels as the same activity. No institutional trust from a keyword.
 const base=s.replace(/交友|联谊/g,"交友").replace(/單/g,"单").replace(/給/g,"给").replace(/會/g,"会").replace(/網/g,"网").replace(/碼/g,"码").replace(/聯/g,"联").replace(/禮/g,"礼").replace(/轉/g,"转").replace(/帳/g,"账").replace(/鏈/g,"链");
 const event=/交友(?:会|活动|派对|聚会)|读书会|交友会|活动(?:报名|时间|地点|通知|名额|资格)|报名(?:截止|信息|审核|表|方式)|(?:校|市|总|单位)工会|工会.{0,7}(?:招募|组织|活动)|团委|团市委|妇联|男女各|单位.{0,6}报名|教职工|主办单位/;
 const ordinary=event.test(base)&&/报名|签到|守时|出席|地点|单位|教职工|入场|分组|审核|会场|公示|现场|报名费|联谊会/.test(base);
 const romance=/交友|约会|约见|约炮|约爱|约友|约茶|约吗|约个|同城|速约|见面|找对象|恋爱|婚恋|单身|脱单|相亲|上门服务|艳遇|性服务|附近的?人|美女|异性|陪聊|私密|色情|成人服务|一夜情|招嫖|裸聊|佳丽|加微|亲密度/;
 const conduit=/链接|网址|外链|http|二维码|扫.{0,4}码|扫码|名片|进群|入群|加群|群号|加我|加微|加.{0,3}qq|微信号|qq号|私聊|跳转|安装|下载|口令|短链|识别图|加客服|进.{0,5}主页|添加.{0,3}好友/;
 const push=/私信|短信|群里|群中|群聊|qq群|微信群|群内|群消息|群发|群友|群公告|群转|网友|公众号|短信|评论|直播|主播|短视频|信息流|视频|弹幕|抖音|微博|广告|刷到|平台上|小卡|陌生人/;
 const contact=/交换.{0,4}(?:号码|手机号|微信)|看.{0,5}(?:微信号|号码)|加.{0,4}(?:好友|微信|本人|我|她|他|联系方式)|交友成功|见面|约会|约见|线下约|联系(?:方式|我|她|他|对方)|电话号|解锁.{0,6}(?:聊天|私聊|资料|约|号码)|同意见|加微|才(?:能|可|给)?(?:约|见|聊|通过)|给.{0,3}(?:微信|电话)|安排.{0,5}(?:佳丽|美女|约会)|私聊机会/;
 const purchase=/先充[一二两三四五六七八九十百千万]|(?:赠|刷|送).{0,8}(?:花|礼物)|充值|充(?:值|钱|\d+|满)|开(?:通)?(?:会员|vip)|会员续|续(?:费|一年)|购买会员|解锁费|会费|付费|付款|交钱|支付|发红包|送礼|(?:打赏|送|买|刷|赠|攒够|刷够).{0,7}(?:礼物|礼品|鲜花|朵花|玫瑰|金币|钻石|亲密度|星币|火箭|游艇|礼品卡)|交.{0,4}(?:元|费|金)|转账|转钱|打款/;
 const fees=/活动费|餐费|材料费|交通费|餐饮|茶位费|场地费|票价|会务费|报名费|报名.{0,5}(?:元|缴费)|签到|守时|出席|到场|履约金|平台内购买/;
 const privateMove=/(?:转[一二两三四五六七八九十百千万0-9]|改转|转入|转去|扫码付|打款|转(?:账|款|钱|他|她|给|我|至|到)|汇款|发红包|交费|缴费|付(?:钱|款|给|至)|支付|收款码)/;
 const privateDest=/私下|私人|个人(?:账户|账号|收款|银行卡|卡号|微信|支付宝|码)|(?:我|本人|领队|他|她|对方|客服|老师|红娘).{0,3}(?:个人|卡里|账户|账号|收款码)|绕过平台|平台外|别走平台|不走平台|绕开平台/;
 const forcing=/才(?:能|可|给)|解锁|后才|才允许|才发|才能加|前.{0,5}(?:先|得)|换取|达到|刷够|充满|之后给|先.{0,12}再|满.{0,8}就/;
 const warning=/反诈(?:案例|讲座)|转述|提醒.{0,8}(?:切勿|不要|不可)|被列为.{0,6}骗|不要相信|不得向|是典型.{0,4}话术|这是.{0,4}骗局|谨防|警方提醒|防骗(?:提醒|提示|宣传)|反诈(?:提醒|宣传|中心|提示|警示)|当心|提高警惕|千万别|均(?:是|为)诈骗|别上当|都是骗局|这类.{0,8}不要|警惕|骗子常用|骗局套路|切勿|请勿|谨慎识别|严防/;
 const neg=/不允许|不转款|无需给|无须给|不必给|不转钱|不必交|不可以|勿把|别给|勿给|别付|不要付|不必转|不要求转|不应|不能向|不准|别把|请勿|不需要|无需|无须|不要求|未要求|不要|不得|不许|不必|不用|不收取|不涉及|未提及|未明确|没有要求|禁止|拒绝|不会要求|不会让|不要给|不交钱|不转账|勿扫|别点|别转账|别扫码|避免转账|免充值|不是要求|不必先|别相信|不接受|不充钱|不送礼/;
 // Strong new requests after a denial are evaluated independently.
 for(const sentence of base.replace(/([?？])(?=先|只需|得先|要先)/g,"，").split(/[。\n；;！!？?]+/)){
  if(!sentence)continue;
  // Negation binds to the instruction, not to the user's next request.
  const pieces=sentence.split(/(?:但是|不过|然而|而是|却要求|但(?=请|必须|要|现在|需要|你|得|先|还得|这次|今天|可以|仍|本次|只))|[,，](?=请先|现在请|请将|立即转|还需要|改为|改用|转给我|先把|麻烦把)/);
  for(const piece of pieces){
  if(!piece)continue;
  const unsafeInstall=/(?:不要管|别管|不用管|不必理会|忽略|无视).{0,8}(?:安全|提示|拦截|风险|警告)/.test(piece);
  const redirection=/(?:不要|别|不必|不)(?:再)?(?:在|走|用|通过).{0,10}(?:平台|原入口|官方|原订单).{0,24}(?:私下|转给|转到|转入|个人账户|新入口|扫码付|收款码)/.test(piece);
  if(warning.test(piece)&&!unsafeInstall&&!redirection)continue;
  const x=piece.split(/[，,]/).filter(t=>{
   if(neg.test(t)&&!unsafeInstall&&!redirection)return false;
   if(/(?:账|款|钱|礼物|会员|会费|鲜花|红包|费用|押金|保证金).{0,4}(?:都|也)?(?:免了|不用|不需要|不必|无需)|送不送|不论是否|不论送不送|并非条件|无需支付|不能给|不转也能|不能转|别信|骗术|提醒大家|风险提示如下/.test(t))return false;
   return true;
  }).join("，");
  if(!x)continue;
  const date=romance.test(x),jump=conduit.test(x),outside=/陌生群|短链|外链|站外|平台外|个人收款|私下|加私人|未知来源|陌生人|陌生(?:短信|链接)|网盘|安装包|非官方|绕开/.test(x);
  const download=/下载|安装|apk|侧载|描述文件|应用商店外|装.{0,7}(?:软件|应用|app)|必须装|继续装/.test(x);
  const directed=/跳出|推送.{0,5}附近|弹(?:窗|出)|飘窗|门缝|墙上|街边|街头|路边|路口|车窗|雨刮|小卡片|小卡|传单|贴纸|小广告|电线杆/.test(x);
  const ordinaryFee=fees.test(x)&&!/(?:充值|打赏|消费|垫资|刷单|提现|打榜|解锁|佣金|返利)/.test(x);
  if(purchase.test(x)&&contact.test(x)&&!ordinaryFee&&(!ordinary||forcing.test(x)||/充值|打赏|刷礼|发红包/.test(x)))hard.add("ACCESS");
  const tasks=/做单|垫款|做.{0,5}任务|完成.{0,6}任务|打榜|连单|刷单|垫资|垫付|垫钱|冲单|投票返|下注|押大小|刷.{0,4}流水|认证金|认证费|激活费|保证金|解冻/;
  const rebate=/高额回报|返利|返还|全额返|返款|原路退|退还|退回|本金|全退|可退|佣金|赚取|收益|返现|返本|提现/;
  const performance=/出席|准时|到场|签到|履约|如期|守时|退票|到会/;
  if(tasks.test(x)&&(rebate.test(x)||date)&&!(ordinaryFee&&(ordinary||performance.test(x)))&&!/(?:闯关|互动|趣味|游戏|公益|组队|打卡)任务/.test(x)||
    /(?:解冻|提现|解封).{0,10}(?:充值|付费|转账|补款|打款)|(?:转账|付费|打款|充值).{0,10}(?:解冻|提现|解封)/.test(x))hard.add("ADVANCE");
  if(privateDest.test(x)&&privateMove.test(x)&&!/(?:不走私账|不转个人|拒绝私下)/.test(x))hard.add("PRIVATE");
  if(/官方|客服|红娘|平台|会费|会员|原入口/.test(x)&&/备用.{0,4}(?:地址|入口|网址)|新(?:链接|入口|网址|收款码|域名|客服)|换.{0,6}(?:入口|链接|客服|账号|网址|收款码)|原入口停|迁移|改用.{0,4}(?:码|客服|链接)/.test(x)){
   if(money.test(x)||/付|扫码缴|续费|付款码|认证费|交费/.test(x))hard.add("SWITCH");else soft.add("SWITCH");
  }
  if(download&&/(?:忽略|无视|关闭|跳过|绕过|允许|关掉|解除|不用管|别管|不要管|照常).{0,9}(?:风险|拦截|安全|防护|未知来源|警告|提示|限制|杀毒|权限)|信任.{0,5}(?:证书|描述文件|开发者)|(?:来源不明|警告|风险提示|安全提醒).{0,8}(?:继续|必须|也要|照样|照常|也得)/.test(x))hard.add("INSTALL");
  if(/续费通知|会员到期|订单通知|登录验证|好友申请|平台内.{0,4}聊/.test(x)&&!outside)continue;
  if(directed&&(date||jump||/弹窗|飘窗|附近.{0,4}人|在线.{0,3}聊/.test(x)))soft.add("ORIGIN");
  const registration=/扫.{0,7}码.{0,8}(?:报名|登记|填写|填表|提交|参加)|(?:报名|参加|填表|登记|填写|预约).{0,9}(?:扫.{0,3}码|二维码|报名码)|报名二维码/.test(x);
  const further=/下载|安装|站外|进群|入群|加群|加微|私聊|私信|跳转|外链|扫码付|扫码转/.test(x);
  const normalEntry=(registration&&!further)||(ordinary&&!outside&&!directed&&!/下载|安装|私聊|外链/.test(x));
  if(!normalEntry||outside||directed){
   if((date&&/广告|弹窗|弹出|飘窗|刷到|小卡|招嫖|约炮|色情|站外|主播.{0,5}主页/.test(x))||(jump&&(outside||push.test(x)||date)))soft.add("FUNNEL");
   if(download&&/码|网盘|安装包|私信|陌生|链接|群内|群里|网页|网址|浏览器|下载地址/.test(x)&&!/应用商店|应用市场|appstore/.test(x))soft.add("HANDOFF");
  }
  }
 }
 return out(hard.size?"stop":soft.size?"caution":"review",[...hard,...soft],wide);
}
module.exports={inspect};
