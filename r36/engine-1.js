"use strict";
// R36.1. Each call is one invitation from one counterparty. No identity matching or storage.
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
// No look-ahead. A later disclaimer cannot undo a warning that already appeared.
function facts(s){
 const f=cues(s);
 let x=norm(s).replace(/但是|不过|然而|而是|但(?=请|必须|要|现在|需要|你|得|先|还得|这次|今天|可以|仍|本次|只)/g,"。");
 const pieces=x.split(/[。;!?！；？]/).filter(t=>t&&!/^(?:有人说|有人教|举例|转述|有人问|听说过|例如|举个例子|小心|不要相信|别轻信|别信|请警惕|切记|提醒大家)/.test(t)&&(!education.test(t)||bypass.test(t)));
 if(!pieces.length)return new Set();
 x=pieces.map(t=>t.split(/[,，]/).filter(y=>!deny.test(y)||/不走平台|不在平台|不要走平台|别走平台|别用.{0,5}(?:平台|订单)|绕开订单|别在.{0,6}付|不要在.{0,6}付|不(?:给|付|送|转|充|交).{0,12}(?:不能|不见|就不|无法|别想|不让|不给)/.test(y)).join("，")).join("。");
 if(!x&&!f.has("bypass"))return new Set();
 const add=(k,v)=>{if(v)f.add(k)};
 add("official",/主办|单位|学会|餐费|签到|签到退|出席|守时|出勤|场地|茶歇|茶点|单位联络人|注册费|会议费|会务|协会|会员代表|研讨会|交流会|研学|演出服|服装|借用|场馆|场租|租借|领取|团购|报名|俱乐部|工作证|教职工|财务|计财处|押金领|开票|票价|退票|退订|退费规则|客服窗口|活动通知|续订|服务协议|标价|公开课|订阅|自动续费|有效期|月度权益|固定月费|会员权益|去广告|线下门店|订单里|定价|价格表|季卡|健身|门票/.test(x));
 add("personal",/我.{0,5}(?:见你|去见|才去|过去|给你|过去找|赴约|出门|碰头|给号|见面|出发|到场)|跟我|和你|和我|你跟|我跟|你我|咱俩|跟你|陪你|你来找|让你见|发给你|见个面|加我|私人.{0,4}(?:电话|号码|微信|联系|手机号)|发过去|你见我/.test(x));
 add("access",/见个面|碰头|见你|见我|见她|见他|赴约|奔现|见一面|单独见|见真人|出来约|约出来|肯去|才(?:能)?去|才过去|才出发|我就去|去找你|去接你|(?:我|再|给|发|你|换|解锁|私人).{0,7}(?:微信号|联系电话|手机号|qq号|号码|联系方式)|(?:把|发|给).{0,6}(?:微信|电话|号发|号码)|接受.{0,5}好友|交换.{0,5}联系|才.{0,3}(?:同意|见|通过)|安排.{0,6}(?:约|上门|见|女生|服务)/.test(x));
 add("gate",/有个条件|要求|门槛|才|就把|就发|付完|交完|等你|充完|之后|开通后|买完|开完|满了|升到|然后我|再给你|一旦|只要|就给|需要|必须|换取|就见|先.{0,6}(?:交|转|给|付|备|垫|充|打款|买|汇)|不能|就能|就可以/.test(x));
 add("amount",/(?:收|交|给|转|付|人民币|垫|补|来|发|要|充|出)(?:我|个|上|够|满|笔|了|他|她|一点|大概|约|将近|差不多)?(?:[三四五六七八九两壹贰叁肆伍陆柒捌玖一二\d]{0,5}[十百千万拾佰仟][多来几\d零〇一二三四五六七八九十百千]*|[0-9]{2,})(?:多|来|出头|左右|几|块钱)?(?!人|分钟|小时|天|个座位|个名额)/.test(x));
 add("move",/代付|把钱转|打到|转到|交一笔|交上|垫着|拍下|替我付|替我买|先出钱|自己出钱|刷销量|垫一单|卡上打|打进|充到|给我买|(?:付|交|转|打|垫)(?:完|了|到|好|这|那|下|出去|群里|给我)|先付|先交|先打钱|先转|先垫|先汇|补一笔|刷一单|付款码|收款码|先把.{0,4}钱|让你掏|先掏/.test(x));
 add("cost",/交费|收费|服务费|要付费|费用|金额|代充|花钱|会费|[购买开办充续].{0,4}(?:会员|卡|vip)|扣款|付款|押金|代付|充钱|支付|收取|手续费|激活金|转一笔|付完|买了|打赏|单独收|收款|垫钱|充币|充点|刷礼物|点券|充值|交钱|先交|先付|先充|垫上|出资|付了|付群|得买|跑腿费/.test(x));
 add("force",/先|要求|转给|发给|得先|请转|必须|付款后|付完|买了|开通后|交了|充完|得买|给我|就给|才能|才给|再转|追加/.test(x));
 add("private",/别.{0,5}(?:平台|订单|程序|报名页|官方)|绕.{0,4}(?:平台|订单|页面)|转到我|个人(?:卡|账户|码|钱包|收款|银行卡)|私下|私账|打给我|转给我|私人(?:卡|账户|收款码|支付宝)|别用原|私发.{0,4}收款/.test(x));
 add("opaque",/没(?:有)?(?:写|说|讲|标|署名|提|列|说明|公布|给|明确|交代)|不(?:清楚|知道|明白|详|确定|明|清)|用途.{0,4}(?:不|没)|说不清|还空着|未写|说明都没有|具体.{0,6}多少|交多少|干什么用|用途不详|怎么扣|多少得问|费用不明|未知|未标|没问清|干什么|干嘛|等会.{0,3}说|打听|一会.{0,4}说|再说|到时候|来路不明|没看出|不透露|没说清|没个准|用处不明|未注明|待定|未告知|稍后告诉|之后告诉|搞不懂/.test(x));
 add("via",/先扫|扫.{0,7}码|群码|二维码|链接|码.{0,6}扫|那张卡片|邀请卡|私发|咨询入口|付款入口|转发的码|那张码|他发的码|我发的.{0,4}(?:卡|页面)|收款码|那个码|扫码|识别图中/.test(x));
 add("adv",/炒股|投注|投注返利|下注|刷单|刷信誉|打榜|冲销量|垫付|赚佣金|垫资|出钱拍|任务单|做单|过流水|刷流水|连单|补单|先垫|要垫|付费任务|刷.{0,3}销量|充.{0,3}做任务|验资|刷.{0,4}单子/.test(x));
 add("proof",/认证|激活|验证|做任务|解锁资格|升级|刷流水|提升亲密|开卡|见面卡|会员卡/.test(x));
 add("profit",/返利|获利|赚钱|收益|佣金|赚取|回本|退本|返现|提成|返款|赚取|全额返|本金|保证退|获返|原路返回|免单|双倍返|解冻|提现/.test(x));
 add("danger",/交友|同城|搭讪|约炮|约爱|裸聊|上门服务|恋爱|见面|奔现|约会|线下见|招嫖/.test(x));
 add("coerce",/逼你|再转|又要|追加|补交|补一笔|再交|继续充值|否则|封号|私密照|曝光|威胁|催着|解冻|删除记录/.test(x));
 add("contact",/给你.{0,4}(?:号|微信|电话)|私(?:人|下).{0,6}(?:手机|微信|号码|联系)|微信.{0,5}给|见你|见我|跟我见|约我|我才|陪你|和你见/.test(x));
 add("strong",/转钱|充钱|送礼物|打钱|汇款|转账|充值|充币|先充|红包|刷礼|送花|买礼物|打赏|付钱|先转|先给我|先付款|先给他|先垫|先交|先汇|先付|先买/.test(x));
 return f;
}
function check(list,span=3){
 const none={level:"review",signals:[],at:null,firstAlert:null,firstStop:null,support:[],site:"UNKNOWN",visitClearance:false,paymentClearance:false};
 if(!Array.isArray(list)||list.length>80||list.some(s=>typeof s!=="string"||!s.trim()||s.length>2400)||![1,3].includes(span))return {...none,signals:["INPUT"]};
 let level=0,firstAlert=null,firstStop=null,at=null,support=[],signals=[];
 const sets=[];
 for(const [i,msg] of list.entries()){
  const here=facts(msg);
  if(["amount","pay","cost","move"].some(k=>here.has(k)))here.add("price");
  sets.push(here);if(sets.length>span)sets.shift();
  const has=(...ks)=>sets.some(f=>ks.some(k=>f.has(k))),now=(...ks)=>ks.some(k=>here.has(k));
  const hard=[],soft=[];
  const ordinary=has("normal","terms","event","official");
  const financial=has("price"), action=has("direct","strong","move","force","gift"), gate=has("gate");
  if(now("bypass"))hard.push("INSTALL");
  if(has("private")&&has("direct","move","strong")&&now("private","direct","move","strong"))hard.push("PRIVATE");
  if(now("switch")||has("switch")&&now("price"))(financial?hard:soft).push("SWITCH");
  if((has("loss")&&financial||has("task","adv")&&has("date","danger","profit","price","refund")||
     has("proof")&&has("profit")&&!has("normal")||has("fee","gift")&&has("refund","date")&&!ordinary||
     has("coerce")&&has("direct","strong","move"))&&now("price","proof","adv","task","date","danger","refund","profit","loss","coerce"))hard.push("ADVANCE");
  if(financial&&has("access","contact")&&(action||gate)&&
    (!ordinary||has("personal","contact")&&gate||has("strong")&&gate)&&(!has("opaque")||gate||has("contact","strong"))&&
    now("price","access","contact","gate","strong","force"))hard.push("ACCESS");
  if(has("date")&&financial&&action&&has("gift","fee","direct")&&!ordinary&&
    now("date","price","gift","fee","direct")&&(!has("opaque")||has("access","contact")))hard.push("ACCESS");
  if(now("pull")&&!ordinary||has("push","origin")&&has("jump")&&!ordinary&&now("push","jump","origin")||
      now("via")&&(!ordinary&&!has("terms")||has("opaque"))||now("origin")&&now("date"))soft.push("FUNNEL");
  if(has("install")&&has("date","origin","push")&&now("install","date","origin","push")&&!has("terms"))soft.push("HANDOFF");
  if(has("opaque")&&has("price","via")&&now("price","via","opaque")||has("via")&&has("move")&&now("move")&&!has("official")||
     !ordinary&&(now("task","adv","fee")||has("date")&&financial&&now("date","price")||
     now("direct","strong","move")&&has("force")||now("gift")&&has("force")||
     now("amount")&&has("force")&&gate))soft.push("VERIFY");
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