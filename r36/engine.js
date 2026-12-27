"use strict";
// R36. Each call is one invitation from one counterparty. No identity matching or storage.
// Never pass a mix of counterparties/orders. No ID, domain or outcome is a feature.
const AMT=/(?:[零〇一二两三四五六七八九十百千万亿壹贰叁肆伍陆柒捌玖拾佰仟萬\d]+(?:[.点]\d+)?(?:元|块|圆|米|毛|元钱|rmb|人民币|刀|金币|钻石)|[¥￥]\d+|(?:转|给我|打|汇|垫|补|充|付|交|缴|发)(?:给我|我|个|上|够|满|了|笔|一下|点)?[零〇一二两三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾佰仟萬\d]+(?!下|个(?!红包)|个任务|遍|条|下|起|次|张表|分钟|条消息|天|遍|步|起|人|位|份材料|个朋友|个字|封信))/;
function norm(raw){
 return raw.normalize("NFKC").toLowerCase().replace(/[\u0000-\u0020\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3000\ufeff「」『』‘’“”"'【】《》]/g,"")
 .replace(/[約會見轉帳錢塊給費禮儲值買聯繫開驗證掃碼單還點擊頭匯員認臺網繳後號個滿為進場萬]/g,c=>({"約":"约","會":"会","見":"见","轉":"转","帳":"账","錢":"钱","塊":"块","給":"给","費":"费","禮":"礼","儲":"充","買":"买","聯":"联","繫":"系","開":"开","驗":"验","證":"证","掃":"扫","碼":"码","單":"单","還":"还","點":"点","擊":"击","頭":"头","匯":"汇","員":"员","認":"认","臺":"台","網":"网","繳":"缴","後":"后","號":"号","個":"个","滿":"满","為":"为","進":"进","場":"场","萬":"万"}[c]||c)).replace(/链結|連結|連接/g,"链接");
}
const deny=/无需|无须|不要|勿信|别信|不用|不必|不会(?:让|要求|收|索)|禁止|不得|不能给|不应|不能转|不许|请勿|切勿|拒绝|未要求|没有要求|没有让|不要求|不需要|不收|免收|免充|不涉及|无需支付|不转账|不送礼|不付款|不充钱|不充值|不打款|别(?:转|付|给|充|扫|点|下|信)|不(?:论|管)是否|并非条件|与付款无关|与付费无关|不作为条件|也能见|也能聊/;
const education=/反诈(?:案例|提醒|讲座|宣传|提示|警示|科普)|警方(?:提醒|通报|提示)|防骗(?:提醒|指南|警示|宣传)|严防|警惕|骗术|典型话术|骗局|谨防|当心|千万别|切勿|骗子(?:说|常用)|不要相信|均为诈骗|都是诈骗|涉嫌诈骗|请勿相信|转述/;
const bypass=/忽略|绕过|无视|关闭|别管|不用管|跳过|关掉|不要理|不要管|解除|照常|依然|继续安装|继续下载/;
function cues(s){
 const f=new Set(), add=(k,v)=>{if(v)f.add(k)};
 const clauses=norm(s).replace(/(?:但是|可是|然而|不过|实际要|而是|改成|改为|但(?=请|必须|要|现在|需要|你|得|先|还得|这次|今天|可以|仍|本次|只))/g,"。").split(/[。;!?！；？]+/);
 for(let p of clauses){
  const override=(bypass.test(p)&&/风险|反诈|拦截|安全|警告|提示|防护/.test(p))||/(?:不走|别走|不要走|别用|绕过|离开).{0,5}平台/.test(p);
  if(!override&&education.test(p))continue;
  const x=p.split(/[,，]/).filter(t=>override||!deny.test(t)||/不(?:给|付|送|转|充|交).{0,12}(?:不能|不见|就不|无法|别想|不让|不给)/.test(t)).join("，");
  if(!x)continue;
  const n=AMT.test(x);
  const romance=/交友|联谊|同城|约会|见面|约见|约炮|约爱|上门服务|一夜情|约[吗嘛茶友]|婚恋|恋爱|相亲|脱单|异性|单身|附近的?人|美女|佳丽|私密|亲密度|性服务|裸聊|招嫖|陪聊|找对象|色情|妹子|女友|男友|奔现|赴约/.test(x);
  const access=/见面|面基|赴约|奔现|约会|约见|线下见|约炮|约爱|招嫖|上门服务|性服务|陪你|才.{0,5}(?:聊|见|约|撮合|通过|给号)|(?:加|交换|给|发|提供|看|解锁|拿到|获得|留|换|索取).{0,7}(?:微信|电话|联系方|联系方式|手机号|号码|私聊|好友|qq)|联系(?:我|她|他|对方)|安排.{0,6}(?:人选|见|美女|女|男|服务|小姐)|交友资格|加微|私聊机会|联系方式给|微信给|约到|跟你出去|跟你见|和你见|给你号/.test(x);
  const gate=/才|前.{0,6}(?:要|需|必须|先|得)|换取|解锁|换来|就(?:可以|能|给|发|见|约|去)|之后|完成后|成功后|先.{1,15}再|达到|刷够|升到|充满|满.{0,5}(?:就|可)|否则|不然|要想|条件是|前提|必须|没法|不能|不让|要求|要先|需要先|需先|才能|可享|即可/.test(x);
  const task=/刷单|刷流水|做单|垫[付资钱款]|打榜|冲单|连单|联单|押大小|下注|包赔|刷数据|刷流水|刷信誉|做.{0,6}任务|完成.{0,8}任务|认证任务|激活任务|投票任务|助力任务|公益单|赚佣金|激活订单/.test(x)&&!/互动任务|游戏任务|趣味任务|打卡任务|签到任务/.test(x);
  const special=/认证[费金]|解冻[费金]|激活[费金]|验证[费金]|诚意金|安全金|开通费|入会金|担保金|保密费|风险金|解锁费|解封费|茶水费|进群费|见面费|保证金|押金|定金|订金|信誉金|信用金|资料费|入场金|服务保证|验资|验金/.test(x);
  const transfer=/转[账钱款]|转给|打款|转(?:到|入|至|我|他|她)|汇款|发.{0,5}红包|私下给|扫.{0,6}付|付款|付钱|交钱|付给|打钱|收款码|支付|转点|转个|先给我(?:钱|打款|红包|礼物)|打给(?:我|他|她).{0,3}(?:钱|款|账户)|发个包|垫[资钱款付]|转一笔/.test(x)||(n&&/转|汇|打|先给|付|交|发我|缴|给我|垫|补/.test(x));
  const gift=/(?:送|买|刷|赠|凑|攒|充值|来|点亮|购买|消费|开).{0,10}(?:礼物|礼品|花|玫瑰|钻|金币|火箭|亲密度|游艇|跑车|嘉年华|积分|金豆|爱心|礼卡|虚拟币|道具|会员卡|能量|心动值)|打赏|送礼|刷礼|充值|冲值|充钱|充点|充个|充月卡|先充|亲密度|刷到.{0,5}级|充满|红包/.test(x);
  const paid=transfer||gift||special||/开(?:通)?(?:个)?(?:vip|会员|月卡|年卡)|办(?:理)?(?:会员|月卡|卡)|月卡|付费|会员费|入会费|交费|缴费|买(?:会员|卡)|购买|续费|缴纳|补交|补款|补单|交纳|加钱|加码|消费|充币|购买积分|捐款|捐赠|注资|押注/.test(x)||n;
  const refund=/返还|退还|返款|全退|退回|原路退|本金|佣金|返[本现利钱]|可退|包退|提现|收益|赚取|提成|全额退|获利|报酬|赚钱|获赠返/.test(x);
  const privateDest=/绕[开过]平台|不走平台|别走平台|平台外|私下|私人|私账|对私|个人(?:账户|账号|银行卡|卡号|收款|微信|支付宝|码)|(?:我|本人|领队|他|她|对方|客服|老师|红娘|介绍人).{0,3}(?:个人|账户|卡里|银行|账号|收款码)|转给我|给我转(?:账|钱|款|个红包)/.test(x);
  const dispute=/解冻|解封|提现失败|账户.{0,4}冻|卡单|出错|错误|修复|补单|操作失误|冲正|无法提现|取不出|回款失败|数据异常|信誉分不足/.test(x);
  const normal=/签到|守时|按时到场|出席|履约|如期到场|报名费|活动费|球场费|场地费|茶位费|会务费|餐费|餐饮费|交通费|材料费|到场退|报名.{0,4}押金|报名.{0,4}保证金|退票|准时参加|到场后/.test(x);
  const service=/订阅|自动续|服务协议|功能说明|平台内|权益|服务条款|标价|资费|付费功能|服务期限|官方商城|有效期|会员服务|取消续|价格表|退订/.test(x);
  const event=/联谊|活动|报名|工会|教职工|单位组织|举办|主办|团委|妇联|会场|社团|通知|协会|参赛|比赛/.test(x);
  const jump=/扫码|扫.{0,5}码|二维码|链接|外链|短链|网址|私聊|安装|下载|跳转|加我|加群|入群|进群|加微|加客服|进.{0,5}主页|添加.{0,4}好友|http|口令|添加.{0,3}微信|名片|群号|点此|点击|点开/.test(x);
  const install=/下载|安装|apk|侧载|装.{0,5}(?:软件|app|应用)|描述文件/.test(x);
  const origin=/弹窗|弹出|陌生|小卡|卡片|墙上|街头|门缝|路边|车窗|传单|贴纸|雨刮|电线杆|卫生间|小广告|招嫖|色情|约炮|约爱|性服务|裸聊/.test(x);
  const pushed=/广告|评论|抖音|快手|直播|短视频|私信|刷到|群里|群内|群中|群聊|qq群|微信群|网友|短信|陌生|朋友发|对方发|加好友|网友发|网盘|陌生|外链|站外|平台外|网页|帖子|推送/.test(x);
  const switched=/新(?:链接|入口|网站|网址|域名|收款码|客服|账号)|换.{0,6}(?:入口|链接|客服|账号|网址|收款码)|原入口停|备用.{0,4}(?:地址|入口|网址)|迁移|改用.{0,5}(?:码|客服|链接)/.test(x);
  const plain=(normal||service||event)&&!task&&!privateDest&&!dispute&&!/提现|佣金|解冻|私下|返利|返现|打赏|刷礼|充钱|发红包|转给我|送礼物|认证金|认证费|激活金|解锁费|诚意金/.test(x);
  add("date",romance);add("access",access);add("gate",gate);add("task",task);add("fee",special);
  add("pay",paid);add("refund",refund);add("direct",transfer);add("private",privateDest);
  add("gift",gift);add("loss",dispute);add("normal",normal);add("terms",service);add("event",event);
  add("bypass",override&&install||install&&/信任.{0,5}(?:证书|描述文件|开发者)/.test(x));
  add("switch",switched);add("push",pushed);add("origin",origin);add("jump",jump);add("install",install&&!/应用商店|应用市场|appstore/.test(x));
  add("pull",!plain&&(origin&&(romance||jump||/弹窗|招嫖|约炮|约爱|小卡|性服务/.test(x))||romance&&(pushed||jump)||jump&&pushed&&!/报名|填表|登记/.test(x)||install&&/链接|网址|网盘|二维码|安装包|浏览器/.test(x)&&!/应用商店|应用市场/.test(x)));
  add("force",/先|转给|发给|给我|得|要|缴|交|请|需|转钱|付钱|刷|付款|买|办|转账|打款|充|发红包/.test(x)&&paid);
  add("amount",n);add("ordinary",plain);
 }
 return f;
}
const ranks=["review","caution","stop"];
function check(list,span=3){
 const none={level:"review",signals:[],at:null,firstAlert:null,firstStop:null,support:[],site:"UNKNOWN",visitClearance:false,paymentClearance:false};
 if(!Array.isArray(list)||list.length>80||list.some(s=>typeof s!=="string"||!s.trim()||s.length>2400)||![1,3].includes(span))return {...none,signals:["INPUT"]};
 let level=0,firstAlert=null,firstStop=null,at=null,support=[],signals=[];
 const sets=[];
 for(const [i,msg] of list.entries()){
  const here=cues(msg);sets.push(here);if(sets.length>span)sets.shift();
  const any=k=>sets.some(f=>f.has(k)),now=k=>here.has(k);
  const has=(...ks)=>ks.every(any)&&ks.some(now);
  const soft=[],hard=[];
  const basic=any("normal")||any("terms")||any("event");
  const override=any("private")||any("task")||any("loss")||any("gift")&&any("force")&&any("gate")&&!any("normal");
  if(now("bypass"))hard.push("INSTALL");
  if(has("private","direct")||has("private","pay")&&any("force"))hard.push("PRIVATE");
  if(has("switch","pay"))hard.push("SWITCH");else if(now("switch"))soft.push("SWITCH");
  if(has("loss","pay")||has("task","refund")||has("task","date")||has("task","pay")||
    has("fee","refund")&&!basic||has("fee","date")&&!basic||has("gift","refund")&&!basic)hard.push("ADVANCE");
  if(has("pay","access")&&(!basic||override)&&(any("gate")||any("force")||any("gift")||any("fee")||any("direct")))hard.push("ACCESS");
  if(has("pay","date")&&!basic&&(any("force")||any("gift")||any("fee")||any("direct"))&&
     (any("gate")||any("direct")||any("gift")||any("fee")))hard.push("ACCESS");
  if(now("pull")||has("push","jump")&&!basic||has("origin","date")&&!basic)soft.push("FUNNEL");
  if(has("install","date")&&!any("terms")||has("install","origin"))soft.push("HANDOFF");
  if(!basic&&(has("date","pay")||has("task","force")||now("fee")||now("task")||
     now("direct")&&now("force")||now("gift")&&now("force")||now("amount")&&now("force")&&now("gate")))soft.push("VERIFY");
  const r=hard.length?2:soft.length?1:0;
  if(r&&!firstAlert)firstAlert=i+1;
  if(r===2&&!firstStop)firstStop=i+1;
  if(r>level){
   level=r;at=i+1;signals=[...new Set(hard.length?hard:soft)];
   support=sets.map((_,j)=>i+2-sets.length+j);
  }
 }
 return {...none,level:ranks[level],signals,at,firstAlert,firstStop,support};
}
module.exports={check};