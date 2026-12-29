"use strict";
// One observation only. No network, storage, telemetry, URL handling or entity adjudication.
function preview(input) {
  const original = typeof input === "string" ? input : "";
  if(original.length>800)return {level:"CHECK",reason:"TOO_LONG",signals:[]};
  const source=original.normalize("NFKC").toLowerCase().replace(/[\u200b-\u200f\ufeff\u2060]/g,"");
  const clean=source.replace(/[ \t\u3000]/g,"").replace(/[,，、。；;!！?？：:\r\n]+/g,"|").replace(/["“”‘’「」《》]/g,"");
  const result=(level,reason,signals=[])=>({level,reason,signals});
  if(!/[\u3400-\u9fff0-9a-z]/.test(clean))return result("EMPTY","NO_TEXT");
  const social=/(?:交友|相亲|恋爱|找个?对象|处对象|脱单|约会|红娘|牵线|找搭子|找个?伴侣|处(?:个)?cp|组cp|真人在线|同城.{0,5}(?:私聊|异性|好友|单身|约)|在线.{0,4}(?:等你|聊天)|小姐姐.{0,6}(?:选|撩|等你|附近))/;
  const named=/甜丸/.test(clean)&&/(?:app|软件|平台|下载|好友|玩伴|cp|交友|搭子|恋爱|加人|私聊|语音房|小姐姐|处对象|充值|聊天|约会|月老)/.test(clean);
  const pub=/(?:公益|工会|团委|免费报名|免费参加|[全完]凭.{0,5}(?:意愿|自愿)|双方(?:自愿|同意)|活动方案|凭个人意愿)/;
  const business=/(?:客服|售后|工作微信|企业微信|班主任|导游|咨询师|医生|配送员|门店|教练|工作人员|商家|课程|课程群|资料群|工单|发票|预约服务|班级群|工作群|人工服务)/;
  const service=/(?:视频会员|会员月卡|黄金月卡|月费|年费|续费|解锁(?:全部|高清|付费|更多)?(?:视频|剧集|课程|章节|内容|功能)|不限次|免广告|无广告|站内(?:消息|聊天|私信|通话)|聊天(?:次数|时长|功能|服务)|语音(?:时长|通话)|通话时长|客服|会员权益|报名费|门票|入场券|健身|年卡|次卡|每分钟|包月)/;
  const pay=/(?:会员(?:半价|促销|折扣|优惠|特价)|(?:交|缴|付|收|出|转|打)(?:纳|清|一笔|一下|了)?(?:定金|订金|押金|保证金|诚意金|预约费|手续费|见面费|服务费|入场费|解锁费|开通费|介绍费|会员费)|(?:赠|送|刷)(?:我|她|他|给我|给她|给他)?(?:一|两|三|\d+)(?:架|艘|辆|束|朵|枚|颗|座|组|台|支|个)(?:虚拟|限定|专属|小)?(?:飞机|火箭|礼物|邮轮|飞船|玫瑰|爱心|跑车|城堡|游艇|钻石|星星)|付(?:个|点|了|过)?钱|充值|充钱|充(?:个)?(?=\d|[一二三四五六七八九十两壹贰叁点钱币值完满够了]|\||$)|首充|续充|补充余额|付费|付款|付了钱|付过钱|支付|交钱|转账|打钱|花钱|付钱|交费|缴费|汇款|打赏|刷(?:个|一|满|到|点|够|些)?(?:礼物?|钻|币|亲密度|好感度|cp值|火箭|跑车|嘉年华|玫瑰|爱心)|(?:送|赠|打|刷)[^|]{0,6}(?:礼物?|玫瑰|跑车|火箭|游艇|钻石|嘉年华|爱心|鲜花|红包|米豆|金币|虚拟币)|(?:发|包|给)[^|]{0,4}红包|开(?:通|个)?(?:[a-z0-9]*|超级|付费|黄金|高级|月度|年度)(?:会员|vip)|(?:加入|成为|办|买|购|升|续|是|限|有|非|需)(?:为|理|到|级|成|个|购|买|了)?(?:vip|会员)|会员专属|[¥￥]\d+|[0-9一二三四五六七八九十零百千万两壹贰叁肆伍陆柒捌玖拾佰仟点.]+(?:块钱?|元|圆|米豆|金币|钻石|音浪|个币|朵玫瑰|个礼物))/g;
  const person=/(?:赴约|约出来|线下约|拉近距离|私人号码|微信号?|微讯|加(?:我|她|他|你|对方)为好友|加(?:一下|上|个|下|她|他|我|你|对方|双方|彼此|女方|男方|私人|私人账号|了|好友|为)?(?:微|v信?|vx|好友|qq|联系方式|私号|朋友)|(?:留|换|给|要|发|看|解锁|拿到|获取|互加|互换|交换|提供|给你|告诉你|联系)[^|]{0,6}(?:qq|电话(?:号)?|手机(?:号)?|号码|联系方式|私信号|真实联系|私人账号|私人号|好友|照片|私照|自拍|相册)|(?:私人|本人|我|她|他)(?:的)?(?:照片|私照|相片|相册|手机号|电话|联系|自拍)|(?:私照|私密照|联系方式|加人|线下见|见面|约会|面基|奔现|见你|见我|处对象|谈恋爱|谈对象|交往|做(?:你|我)(?:的)?[男女]朋友|[男女]友|[男女]朋友|处(?:个)?cp|组(?:个)?cp|在一起|确认关系|确定关系|成为情侣|跟你聊|陪你聊|和你聊|理你|跟你处|当你对象|做你对象|做我对象|和你处|陪你视频))/g;
  const conditional=/(?:可以|即可|便可|方可|后[才就可再]|后$|完成后|必须|先|只要|只有|需|前提|条件|解锁|换取|换来|获得|可获|不然|否则|再|才|就|给你|给我|发你|发给)/;
  const denial=/(?:无需|不用|不要|不必|不需要|不要求|不靠|不强制|不需|不收取|切勿|千万别|不要再|别|免|从不|并非要|不让你|并不需要)(?:预先|提前|事先|任何|额外|再|先|给我|你|去|为此|购买|开通|必须|一定|花|付){0,3}$/;
  const warning=/(?:谨防|当心|警惕|防骗|反诈|千万别|切勿|不要相信|别信|举报|骗局|被骗|诈骗|不可信|是套路)/;
  const unrelated=/(?:仅(?:限|用于|为)|只(?:用于|是|提供|包含|能|买)|不(?:含|包括|提供|保证|承诺|影响|代表|会|可|能|给|发|送|换|涉及)|无关|不等于|不绑定|禁止|拒绝|与.{0,8}无关|自愿(?:交换|互加|决定|选择)|个人意愿|全凭|双方自愿|各自决定|不以|并非|不会因此|不能换|不可换|不换)/;
  const parts=clean.replace(/(但是|但|然而|不过|可实际上|实际上|只是)/g,"|$1").split("|").filter(Boolean);
  const brief=parts.join("|");
  const spans=(re,s)=>Array.from(s.matchAll(re),m=>({start:m.index,end:m.index+m[0].length,token:m[0]}));
  let payments=[],privates=[],denied=false,freeLink=false;
  parts.forEach((s,i)=>{
    const pe=spans(person,s);
    if (pe.length && /(?:免费|不花钱|无须|不收钱|免单|无需|不必|不用|无关|不需要|任何人都可以|不影响|全凭|不以|不保证|不提供|不承诺)/.test(s))freeLink=true;
    for(const v of spans(pay,s)){
      const left=s.slice(0,v.start),tail=s.slice(v.end);
      if (/^充/.test(v.token)&&/(?:补|填|扩|充)$/.test(left))continue;
      if(v.token==="充"&&/^(?:足|实|分|电|满活力|当)/.test(tail))continue;
      const deniesPurpose=/(?:不需要|不必|无需|不用|不要求|不需|无须)(?:为了?|因|给|向)[^|]{1,14}$/.test(left) && !/(?:却|必须|再|而是|另需)/.test(left);
      const priceOfDeniedAction=/^(?:[0-9一二三四五六七八九十壹贰叁]+|¥)/.test(v.token) &&
        /(?:不需要|不用|不必|无需|无须|不要|别)(?:为.{0,8})?(?:充|充值|支付|转|付|转账|交|刷|花|给|给我|打)$/.test(left);
      const blocked=deniesPurpose||priceOfDeniedAction||denial.test(left)||/^(?:不是条件|不是必须|并非必须|不强制|完全自愿|纯属自愿|自愿|也能|也可|都能|都可以|与.{0,10}无关)/.test(tail)||
        /(?:不|没|无须)$/.test(left)&&/^(?:也|照样|都|仍|一样)/.test(tail)||
        /(?:不管|无论|不论|是否)/.test(left)&&/也|都|仍/.test(s);
      if(blocked){denied=true;continue}
      payments.push({...v,i,s,negative:/(?:不|没|拒绝)$/.test(left)});
    }
    for(const v of pe)privates.push({...v,i,s});
  });
  let ambiguous=false,separated=false,distant=false;
  for(const p of payments)for(const t of privates) {
    if(Math.abs(p.i-t.i)>2){if(!p.negative)distant=true;continue}
    const forward=p.i<t.i||(p.i===t.i&&p.start<t.start);
    const a=forward?p:t, b=forward?t:p;
    const between=a.i===b.i?a.s.slice(a.end,b.start):
      [a.s.slice(a.end),...parts.slice(a.i+1,b.i),b.s.slice(0,b.start)].join("|");
    if(between.length>38){if(!p.negative)distant=true;continue}
    const frame=parts.slice(a.i,b.i+1).join("|");
    // A negated charge in the first clause cannot cancel a new mandatory gift in the next one.
    const reversal=!forward && p.i===t.i+1 &&
      /(?:不用|不必|免费|无需|不需要|不收)/.test(t.s) &&
      /^(?:但是|但|不过|只是|可|然而)(?:你|你还|还)?(?:需要|必须|要|得|先|请先)/.test(p.s) &&
      /(?:礼物|红包|玫瑰|钻石|送礼|打赏|转账|交费|先交|发我)/.test(p.s);
    const doubleNeg=p.negative&&/(?:不|没|休想|别想|无法|不给|不能|无法|别说|没法|没门)/.test(between+t.token+t.s.slice(t.end,t.end+4));
    if(warning.test(brief.replace(/(?:不(?:是|会是)|绝非|没有|不会|杜绝|拒绝)(?:诈骗|骗局|是套路)/g,""))){ambiguous=true;continue}
    // A benefit or a wish alone cannot establish a payment requirement.
    if (/拉近距离/.test(t.token)||/(?:说不准|未必|不一定|能不能|不知道|希望|也许|不确保|不确定)/.test(between) ||
        /会员(?:半价|促销|折扣|优惠|特价)/.test(p.token)&&!/(?:为条件|才[能可]|否则|方可)/.test(between)) {ambiguous=true;continue}
    if(!reversal&&!doubleNeg&&(unrelated.test(between)||/(?:不(?:会|能|含|提供|保证|要求|给|承诺)|拒绝|禁止|免费|无需|不是|不靠|不用|也能|照样能|仍可|亦可|无须|不必|不用花钱|也可|不必付费|不涉及|不解锁|不能解锁)[^|]{0,6}$/.test(t.s.slice(0,t.start))||
       /(?:全凭|由双方|需双方同意|双方同意|双方自愿|完全自愿|无关|不收费|不需|不用|无需|看双方|自愿决定|自愿交换|不额外|自愿选择|免费)/.test(t.s.slice(t.end,t.end+10))||
       /(?:与|和).{0,10}(?:无关|没关系)|自愿(?:交换|互加)|不以.{0,20}为条件/.test(frame))){separated=true;continue}
    if(/见面会|集体联谊|相亲大会|活动入场|报名参加.{0,6}(?:活动|联谊)/.test(t.s)&&!/(?:私下|私照|联系方式|微信|女朋友|私聊|带你回家)/.test(t.s)){separated=true;continue}
    if(/(?:语音机器人|智能助手|虚拟助手|机器人|ai助手|数字人|ai客服|ai陪聊)/.test(t.s)&&/陪你聊|跟你聊|和你聊|理你/.test(t.token)){separated=true;continue}
    if(business.test(t.s)&&!/(?:处对象|私照|私人|谈恋爱|女朋友|男朋友|约会)/.test(t.s)){separated=true;continue}
    if(/(?:扫码|通过|用)?微信(?:支付|付款|收款|充值|下单|登录|公众号|小程序|客服|群)/.test(t.s)&&/^微信/.test(t.token)){separated=true;continue}
    if(p.negative&&!doubleNeg){separated=true;continue}
    const direct=reversal||doubleNeg || (forward ? conditional.test(between+t.token.slice(0,2))||
      /(?:先|只要|给我|给她|刷满|充满|送够|刷够|满足|达到)/.test(p.s.slice(0,p.start+3))||
      /^(?:[|]*|[|]*可[|]*|[|]*后[|]*|[|]*换[|]*)$/.test(between)||
      /^(?:后|成功后|即可|可|换|解锁|送)/.test(between):
      /(?:先|要|就得|就需|付|须|条件|需|请|得|只差|靠|凭|必须|至少|的话|只收|交|需要|仅限|只要)/.test(between+p.token.slice(0,1))||/(?:才行|才给|才能|为条件|才可以|起步)/.test(p.s.slice(p.end))||between.length===0);
    if(direct) return result("PAUSE","PAY_FOR_PRIVATE",["付款或礼物","私人交往或联系",p.i===t.i?"同句条件":"相邻分句条件"]);
    ambiguous=true;
  }
  if(ambiguous||distant)return result("CHECK","UNCLEAR_LINK",["费用与私人结果同时出现"]);
  if(denied||separated||freeLink)return result("BASIC","NO_EXCHANGE");
  if(payments.length && (privates.length || /(?:缘分|互相了解|牵手|好感度|亲密度|cp值|恋爱值|玩伴)/.test(brief)))return result("CHECK","UNCLEAR_LINK",["跨段关系待核"]);
  if(named)return result("CHECK","NAME_ONLY",["同名交友线索"]);
  if(service.test(brief)&&!privates.length)return result("BASIC","SERVICE");
  if(pub.test(brief)&&!payments.length)return result("BASIC","VOLUNTARY");
  if(social.test(brief)||/(?:加(?:我|她|他|个)?微(?:信)?|私照|线下见面|见面交往|互换联系方式|私下联系|恋爱值|亲密度|cp值|解锁联系方式)/.test(brief))return result("CHECK","SOCIAL",["交友或私人承诺"]);
  return result("BASIC",payments.length?"SERVICE":"NO_EXCHANGE");
}
if (typeof module!=="undefined") module.exports=preview;

// P21.5 ADS-A3. A region contains one coherent card, NOT an arbitrary row strip.
// Input and output remain local. Never join different regions into a transaction.
function screen(data) {
  const str=x=>typeof x==="string"?x:"";
  const normalize=s=>str(s).normalize("NFKC").toLowerCase()
    .replace(/[\u200b-\u200f\u2060\ufeff \t\u3000]/g,"").replace(/\r\n?/g,"\n");
  // Keep punctuation touching numbers. Delimit complete numeric tokens when
  // comparing a card: "20" cannot match a "120" substring, nor a different card.
  const key=s=>s.replace(/[\s,.!?;，。！？：、:|"'“”「」]/g,(c,i,t)=>
    (c==="."||c===",")&&/\d/.test(t[i-1]||"")&&/\d/.test(t[i+1]||"")?c:"");
  const anchor=s=>key(s).replace(/\d+(?:[.,]\d+)*/g,v=>"\u0002"+v+"\u0003");
  const aligned=(s,t)=>anchor(s).includes(anchor(t));
  const result=(level,reason,whole="EMPTY",isolated="EMPTY",cards=0,detail=[])=>({
    level,reason,whole,isolated,cards,detail,hold:level!=="BASIC",safety:"UNKNOWN",amount:null
  });
  if(!data||typeof data!=="object"||Array.isArray(data))return result("CHECK","BAD_INPUT");
  const list=data.regions==null?[]:data.regions;
  if(!Array.isArray(list)||list.some(s=>typeof s!=="string")||
      (data.full!=null&&typeof data.full!=="string"))return result("CHECK","BAD_INPUT");
  if(list.length>20||str(data.full).length>6000||list.some(s=>s.length>1200))return result("CHECK","LIMIT");
  const full=normalize(data.full), distinct=[], seen=new Set();
  for(const raw of list){
    const card=normalize(raw),id=key(card);
    if(!id||seen.has(id))continue;
    seen.add(id);distinct.push(card);
  }
  const historic=s=>/黑猫投诉|投诉编号|投诉要求|涉诉金额|投诉问题|补充投诉|发起投诉|已投诉|申请退款|要求退款|消费者投诉|确认完成|投诉平台|[已曾]被骗|[我他她]被诱导|举报记录|受骗经历|诈骗案例|交易成功|退款成功|支付成功|账单详情|订单详情/.test(key(s));
  const charge=s=>/送[^，。]{0,5}(?:礼|玫瑰|红包|火箭)|礼物|刷|转账|打赏|充值|充钱|首充|付款|支付|付费|开通|开会员|会员费|缴费|交费|保证金|预约费|[¥￥]|\d+(?:元|块|钻|币)|[一二三四五六七八九十两]+(?:元|块)/.test(key(s));
  const privateLink=s=>/(?:微信(?!支付|充值|客服|收款|登录|公众号)|私照|私人照片|我[的]?照片|加(?:我|她|他|为|个)?好友|加微|加[个我]?v|联系方式|见面(?!会)|赴约|私下|处对象|做你|处cp|谈恋爱|手机号|私人号码|陪你聊|跟你聊|交往|约会)/.test(key(s));
  const denied=s=>/(?:无[须需]|不(?:用|需|必|花|收|要|强制|保证|承诺|涉及|靠|以|影响)|免费|照样|也能|也可|仍可|都可以|自愿|无关|不.*(?:也可以|也能))/.test(key(s));
  const service=s=>/(?:客服|售后|企业微信|工作微信|机器人|课程|培训|官方服务|工会|讲座|开票|发票|付款码|收款码|站内(?:聊天|消息)|通话时长)/.test(key(s));
  const useful=s=>/[\u3400-\u9fff0-9a-z]/.test(s);
  // A bounded statement of service scope. No extra clauses or reversal accepted.
  const limitedService=s=>/^(?:普通|平台)?(?:会员|vip)?(?:月费|年费|包月|会员费|月卡|语音包)(?:为|每月|每年)?(?:¥)?\d{1,5}(?:\.\d{1,2})?(?:元|块钱?)(?:只|仅)(?:含|提供|增加|延长|包含|用于)(?:站内|平台内)?(?:语音|通话|聊天|私信|消息|视频通话)(?:时长|次数|条数)(?:不提供|不包含|不涉及|不含)(?:任何)?(?:个人|私人)?(?:联系方式|微信号?|手机号|电话号码|照片|交往)$/.test(key(s));
  // An omitted negative before an otherwise identical span can flip the offer.
  const negations=/无须|无需|不要|不用|不必|不|没|勿|别|禁止|拒绝|未/g;
  const missingNegative=(a,b)=>{
    const only=a.replace(negations,"");
    if(only===b.replace(negations,"")&&a!==b)return true;
    if(!a.includes(b))return false;
    for(const m of a.matchAll(negations)){
      if(a.startsWith(b,m.index+m[0].length)&&b.length>=3)return true;
    }
    return false;
  };
  const evaluate=s=>{
    if(!useful(s))return "EMPTY";
    if(historic(s)||s.length>800)return "CHECK";
    if(limitedService(s))return "BASIC";
    // Reconsider an explicit new condition after a service disclaimer.
    const pivot=s.match(/(?:但(?:是)?|不过|然而|只是)(?:你)?(?:要|得|必须|需要)?先(?:给我|给她|给他)?(?:送花|送鲜花|送礼(?:物)?|刷礼物|转账|充值)[^，。！？\n]{0,10}才(?:可以|会|能|肯)?(?:加我微信|给你我的微信|给你私照|和你见面|跟你处对象)/);
    if(pivot&&!/(?:别信|不要相信|谨防|防骗|反诈|举报|骗局|诈骗|警惕|小心|假如|如果有人|例如|不要|别让|不需要|不用|并非|是假话|不是真的)/.test(s))return "PAUSE";
    const k=key(s), raw=preview(s).level, joined=preview(s.replace(/\n+/g,"")).level;
    if(raw===joined)return raw;
    if(raw==="PAUSE"||joined==="PAUSE"){
      if(denied(k)||service(k))return "CHECK";
      return "PAUSE";
    }
    return raw==="CHECK"||joined==="CHECK"?"CHECK":raw;
  };
  const whole=evaluate(full), levels=distinct.map(evaluate);
  const isolated=["PAUSE","CHECK","BASIC"].find(x=>levels.includes(x))||"EMPTY";
  const done=(level,reason)=>result(level,reason,whole,isolated,distinct.length,levels);
  if(whole==="EMPTY"&&isolated==="EMPTY")return done("EMPTY","NO_TEXT");
  if(historic(full)||distinct.some(historic))return done("CHECK","HISTORY");
  if(data.incomplete===true||data.mixed===true)return done("CHECK","UNVERIFIED_LAYOUT");
  if((whole!=="EMPTY"&&full.length>800)||distinct.some(x=>x.length>800))return done("CHECK","LIMIT");
  if(whole==="EMPTY"||isolated==="EMPTY")return done("CHECK","MISSING_VIEW");
  if((charge(full)||privateLink(full)||distinct.some(x=>charge(x)||privateLink(x)))&&
     distinct.some(x=>missingNegative(key(full),key(x))||missingNegative(key(x),key(full))))return done("CHECK","NEGATION_LOST");
  // Preserve decimal boundaries in confirmation, never compute a payable amount.
  const amounts=s=>(s.match(/(?:¥)?\d+(?:\.\d+)?(?:元|块|米豆|钻|币)|¥\d+(?:\.\d+)?/g)||[]);
  if(distinct.some(s=>amounts(s).length&&(!aligned(full,s)||amounts(s).some(t=>!amounts(full).includes(t)))))return done("CHECK","NUMBER_CONFLICT");
  if(whole==="PAUSE"&&isolated!=="PAUSE")return done("CHECK","NO_CARD_SUPPORT");
  if(isolated==="PAUSE"&&whole!=="PAUSE")return done("CHECK","VIEW_MISMATCH");
  if(isolated==="PAUSE"){
    const corroborated=distinct.some((s,i)=>levels[i]==="PAUSE"&&aligned(full,s));
    if(!corroborated)return done("CHECK","WORD_MISMATCH");
    const qualified=distinct.some((s,i)=>levels[i]==="PAUSE"&&aligned(full,s)&&
      (!denied(full)||denied(s))&&(!service(full)||service(s)));
    if(!qualified)return done("CHECK","LOST_CONTEXT");
    return done("PAUSE","SAME_CARD");
  }
  if(whole==="CHECK"||isolated==="CHECK")return done("CHECK","REVIEW");
  if(distinct.some((s,i)=>charge(s)&&distinct.some((t,j)=>i!==j&&privateLink(t)&&!service(t)&&!denied(t))))
    return done("CHECK","SEPARATE_CARDS");
  if(denied(full)!==distinct.some(denied)&&(charge(full)||privateLink(full)||distinct.some(charge)))return done("CHECK","NEGATION");
  if(distinct.some(s=>!aligned(full,s)))return done("CHECK","WORD_MISMATCH");
  if(useful(full)&&!(/[\u3400-\u9fff]/.test(full)&&distinct.some(s=>/[\u3400-\u9fff]/.test(s))))return done("CHECK","LANGUAGE");
  return done("BASIC","NO_SPECIFIC_LINK");
}
if(typeof module!=="undefined")module.exports=screen;
