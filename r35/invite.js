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
 const romantic=/交友|婚恋|脱单|同城|约会|约见|相亲|约友|陪聊|美女|佳丽|附近.{0,4}(?:人|异性)|免费约|约炮|异性|速配|可约|约吗|上门服务|私密聊天|一夜情|找对象|恋爱|招嫖|约茶|见面/;
 const venue=/联谊|联欢|交友会|婚介所|读书会|青年夜校|公益活动|集体活动|活动报名|活动地点|场地|主办方|报名表|报名截止|工会|团委|团市委|妇联|党群|工作委员会|线下活动|活动时间|男女各|活动名额|签到|入场券|主办单位|承办单位|缴纳.{0,6}报名费|实名报名/;
 const strongRoute=/陌生人|私发|陌生.{0,4}(?:短信|链接|账号|网友|私信)|私信.{0,8}(?:下载|短链|链接|扫码|二维码)|弹窗|弹出|小卡片|小广告|路边|街头|墙上|车窗|门缝|不明.{0,3}(?:来源|网址|链接|应用)|短链|非官方|站外|绕开|绕过/;
 const pair=(x,a,b,n=32)=>{
   const i=x.search(a),j=x.search(b);
   return i>=0&&j>=0&&Math.abs(i-j)<=n;
 };
 // E.g. an anti-fraud warning is not a payment request. Isolate instructions
 // and clauses rather than letting one disclaimer disable the whole message.
 for(const sentence of s.split(/[。\n；;！!？?]+/)){
  const parts=sentence.split(/[，,]|(?:但是|不过|然而|改为|但要|却要)/);
  const x=parts.map(part=>{
    if(/(?:切勿|谨防|请勿|千万别|不要|禁止|无需|不需要|不必|不要求|不用|不收取|不提供|不涉及|拒绝|不会要求|不会让|不必再|无须|不接受|请勿轻信|勿点|别点|别扫|慎点|警惕|当心|小心|勿信|别信|不向|未要求|未提及|未明确|没有要求|不含|防骗提醒|反诈提示|警方提醒|反诈宣传).{0,11}(?:交友链接|扫|点|下载|添加|加微|脱离|安装|付款|转账|转款|汇款|收款|垫|任务|联系|缴|支付|付费|充值|红包|送礼|刷礼|刷单|交钱|交费|收取|交易|打款|解锁|点击|私人|付钱|分享|保证金)/.test(part))return "";
    if(/(?:是骗局|均为诈骗|都是诈骗|皆是骗局|都是骗局|一律是诈骗|可疑链接请举报|防范诈骗)/.test(part))return "";
    return part;
  }).filter(Boolean).join("，");
  if(!x||/^(?:反诈|警方提醒|安全提醒|防骗|警惕|切勿|请勿|严禁|谨防)/.test(x)&&!/(?:发到我|现在转|请支付|请先|立即充|转给我)/.test(x))continue;
  const date=romantic.test(x),ordinary=venue.test(x),direct=strongRoute.test(x);
  const app=/下载|安装|apk|侧载|描述文件|应用商店外/.test(x);
  const cash=/充值|充钱|充[0-9]|打赏|送.{0,4}礼物|送礼|刷礼|刷.{0,4}亲密|买.{0,4}(?:币|钻)|转账|垫付|交(?:纳|钱|费|会费|会员费)|付(?:款|费|钱)|交.{0,6}元|缴(?:纳|费)|开(?:通)?(?:vip|会员)|购买会员|升级会员|交保证金|刷到.{0,6}级|发红包/;
  const unlock=/才.{0,5}(?:见|约|加|聊|联系)|解锁.{0,7}(?:见|约|联|电话|微信|好友|私聊)|加微信|加.{0,3}好友|见面|线下约|给.{0,3}(?:微信|电话)|联系方式|联系对方|私聊机会|加我微信|可约|约会|安排.{0,5}(?:美女|见面)/;
  const job=/任务|打榜|刷单|投票|连单|刷.{0,4}流水|垫付|垫资|冲榜|冲单|认证金|认证费|解冻费|激活费|保证金|下注/;
  const back=/返利|返款|返现|全额返|可退|退还|返还|退回|退给|立即返|原路返|原路退|包退|本金|佣金|退款|赚取|获利|收益|返本/;
  const regularFee=/报名费|餐费|材料费|茶位费|场地费|活动费|会务费|签到.{0,8}退|出席.{0,5}退|履约金/;
  if(pair(x,cash,unlock,35)&&(!ordinary||/解锁|刷礼|打赏|才(?:能|可)|送礼|亲密度|充值/.test(x))&&!(/(?:报名|活动|餐)费/.test(x)&&!/充值|打赏|刷礼|加微信|解锁/.test(x)))hard.add("ACCESS");
  if((pair(x,job,back,36)&&!(ordinary&&regularFee.test(x)&&!/刷单|垫资|打榜|返利|提现/.test(x)))||
    (date&&/刷单|做.{0,5}任务|完成.{0,6}任务|投票返|打榜|押大小|下注|刷流水/.test(x)&&!/(?:互动|趣味|闯关|游戏|组队|公益|志愿|打卡)任务/.test(x))||
    /(?:充值|转账|垫付|汇款|打款|缴费|付费).{0,10}(?:解冻|提现|解封)|(?:解冻|解封).{0,10}(?:充值|汇款|付费|转账)/.test(x))hard.add("ADVANCE");
  if(pair(x,/(?:个人(?:账户|账号|银行卡|微信|支付宝|码|收款)|给个人|私人|私下|私账|私户|我.{0,2}账户|绕开|绕过|走私账|平台外|站外|不要走平台)/,/(?:收款码|转账|转款|转钱|打款|交钱|汇款|付款|收钱|付钱|红包|支付|缴费|交费)/,26))hard.add("PRIVATE");
  if(/(?:官方|客服|红娘|平台)/.test(x)&&/(?:新网址|换.{0,5}(?:域名|网址|链接|客服|入口|账号)|备用.{0,4}(?:链接|地址|网址|域名)|迁移|新域名|新入口)/.test(x)){
   if(money.test(x))hard.add("SWITCH");else soft.add("SWITCH");
  }
  if(app&&/(?:忽略|无视|关闭|跳过|绕过|允许|关掉|解除|不用管|别管).{0,8}(?:风险|拦截|安全|防护|未知来源|警告|提示|限制|杀毒|权限)|信任.{0,4}(?:证书|描述文件|开发者)/.test(x))hard.add("INSTALL");
  if((date||app||route.test(x))&&direct&&(route.test(x)||date))soft.add("ORIGIN");
  if(date&&!ordinary&&(/群聊|群内|群里|群中|群发|微信群|qq群|群消息|直播|视频|主播|信息流|刷到|广告|扫码|二维码|链接|网址|短信|海报|私信|下载|安装|跳转|私聊|加微|名片|交友群|进群|小纸条|传单|卡片|交友图片|私密|找我|附近的人|网页上/.test(x)))soft.add("FUNNEL");
  if(/(?:群中|群里|群内|群聊|直播|短视频|私信|短信|主播|信息流|群消息)/.test(x)&&route.test(x)&&!ordinary&&!/会员到期|续费通知|订单通知|登录验证/.test(x))soft.add("CHANNEL");
  if((app&&/链接|扫码|二维码|网盘|浏览器|网址|私信|安装包|网站|群|主页|网页/.test(x)&&!/(应用商店|应用市场|appstore|官方商店)/.test(x))||/引导.{0,6}私聊|扫码.{0,6}私聊|进群.{0,8}私聊|私信.{0,6}加微/.test(x))soft.add("HANDOFF");
 }
 return out(hard.size?"stop":soft.size?"caution":"review",[...hard,...soft],wide);
}
module.exports={inspect};
