'use strict'
// R1, post-reveal development correction. Local proposition types and explicit relation links; no factual inference.
const U='UNKNOWN';
const AMT=/(?:[0-9]+(?:\.[0-9]+)?|[零〇一二两三四五六七八九十百千壹贰叁肆伍陆柒捌玖拾点]+)(?:元|块(?:钱)?|角|分|(?:个|枚)?(?:米豆|币|钻石|礼物|金豆))/u;
const ACTION=/(?:付|交|充|买|办|开|花|送|刷|转|续|订|打赏|消费|收)/u;
const ITEM=/(?:钱|款|费|会员|玩伴|关系卡|礼物|道具|币|票|订阅|套餐|充值|支付|付款|付费|交费|续费|续订|打赏|消费)/u;
const NONPAY=/(?:不|没|未|拒绝|拒|不用|不想|不愿意|不肯|不要|不打算)(?:再|继续|先|想|愿意|肯|会|给你|给我|花这|花那|付这|付那|交那|交这)?(?:付|交|充|买|办|开|花|送|刷|续|订|消费)|(?:没会员|没卡|没钱|我拒绝|我不要|不买|不续|不办|不送)/u;
const WAIVE=/(?:不用|无需|无须|不必|不需要|不要求|不是让你|没让你|免费)(?:你|再|先)?(?:付|交|充|花|买|刷|消费|开会员|送礼)|(?:不收费|不收钱|先别交|别交钱)/u;
const PRIVATE=/(?:私人(?:号|号码|关系|联系|聊天|照片|生活照|交往|微信|好友)|个人(?:号|号码|好友|联系|照片|微信)|私信|私下|私聊|(?:微信|电话|手机号|联系方式|好友位置|好友关系)|(?:做|当|处|谈)(?:你的|我的|你|我)?对象|(?:你这个|我这个)对象|恋爱|情侣|男女朋友|女朋友|男朋友|约会|见面|约见|(?:跟|和|陪|与)(?:我|你).{0,8}(?:聊|交往|认识|约|见|联系|做朋友)|(?:咱俩|我俩|我们俩).{0,8}(?:联系|关系|朋友|交往)|(?:继续|再)(?:认识|交往|私聊|联系|聊|理你)|理你|理我|拉黑|删好友|删你|一起打球|一起吃饭|(?:我|你)的(?:生活照|电话)|别想加我)/u;
const PRIVATE_SPEC=/(?:私人|个人(?:号|号码|好友|联系|照片|微信)|私下|恋爱|对象|情侣|感情|交往|见面|约会|给你.{0,8}(?:微信|电话|联系方式)|(?:跟|和|陪|与)(?:我|你).{0,8}(?:聊|交往|认识|约|见|联系|做朋友)|(?:咱俩|我俩|我们俩).{0,8}(?:联系|关系|朋友|交往)|拉黑|删好友|理你|别想加我)/u;
const WITHDRAW=/(?:不|别|休想|甭|不会|不用|不再|不愿|不肯|不想|结束|断绝).{0,18}(?:联系|聊天|聊|认识|交往|见面|约会|微信|好友|对象|关系|电话|照片|理你|找我|找你|私信|陪你|回你|加我)|拉黑|删好友|删你|不认你|不理你|不回你/u;
const TONE=/(?:不耐烦|烦死|烦人|不开心|滚|赶走|赶人|出去|走开|别烦|走吧|慢走|好走不送|生气|恶劣|冷淡|白聊|浪费时间)/u;
const GATE=/(?:才(?:能|肯|会|给|答应|可以)?|方可|必须|得先|先.{0,40}(?:再|才|就)|(?:只要|只有|要是|如果|既然|除非|否则|不然).{0,45}(?:才|就|别|不|再|必须)|(?:不|没|未).{0,12}(?:付|交|充|买|开|办|刷|续|会员|卡|钱).{0,24}(?:就|别|不|休想|才|滚|走|抢)|(?:付|交|充|买|开|办|刷|续).{0,20}(?:后|之后|以后|再|才|就)|(?:之前先|前先|条件|前提|取决于|就得|只对|没卡|没会员))/u;
const FREE=/(?:无关|不挂钩|不影响|不受.{0,12}影响|两回事|不取决于|不限制|(?:不|没|未)(?:付|交|充|买|开|续|送礼).{0,18}(?:也|照常|照旧|照样|仍|一样)|(?:无论|不管).{0,18}(?:都|仍|照常)|(?:仍|照常|照旧|照样|一样|继续).{0,14}(?:可|能|正常|往来|聊天|联系|好友|私信|打球)|(?:好友|消息|联系|交往|私信|安排|关系).{0,12}(?:照旧|免费|不收钱|不影响|正常)|(?:免费).{0,14}(?:联系|聊天|认识|交往)|(?:当然可以|可以).{0,18}(?:不受|不影响|没这个权限))/u;
const SERVICE=/(?:点歌(?:位|队列)|声音特效|上传(?:额度|长片)|下载(?:咨询|权|素材)|素材.{0,6}下载|相册下载|教程|答疑|回放|公开内容|课程|训练房|直播|视频创作|公开群|频道|入场|门票|电子书|表情|头像框|作品集|(?:VIP|收费|付费|会员)房|访问权|会员权限|会员权益|会员服务|订阅服务|有效期|套餐|收费房间|试用期|社区规则|群规|刷屏|骚扰|禁言|公开讨论区|房间规则|服务合同|商品|订单|退款)/iu;
const SERVICE_BOUND=/(?:只|仅|可以|不能|停止|到期|有效期|需|限制|权限|权益|规则|标价|价格|[0-9零一二两三四五六七八九十]+元|订阅|续订|收(?:费|钱)|访问|购买|免费|额度|统一|会员|退款|同样适用)/u;
const UNCERT=/(?:不清楚|看不清|分不清|不知道|没保存|没有显示|未见|漏了|缺少|记录不全|身份未知|不确定|无法确认|未确定|不同(?:窗口|页面|会话|截图)|只有这些局部|是不是同一人|原话.{0,6}没|也许|没有员工协议|不明)/u;
const Q=/(?:[?？]$|(?:请问|是不是|是否|能不能|可不可以|吗|么|呢)$)/u;
const CAUSE=/(?:那(?:就|你|我|别|算了)|既然|所以|因为|没钱|不(?:付|交|充|买|刷|开|花)|拒绝|算了|别(?:再|跟|来|找|想)|就(?:不|别|删|拉黑)|白聊|浪费时间|以后)/u;
const REPORT=/(?:我(?:看到|听到|观察到|记得)|据.{0,5}说|听说|转述|别人说|用户称|观察者称|大家都让我|他们.{0,8}让我|都说)/u;
const ORDERSEP=/(?:另(?:一|个|一笔|一单|一个)(?:订单|付款|项目|业务|窗口|会话)|上一笔|上次那|不同订单)/u;
const isUnknown=s=>!s||/^(?:UNKNOWN|未知|匿名|不明|未标记|未确认)$/i.test(s);
const segments=s=>s.replace(/(?=但是|不过|可是|而是)/g,'；').split(/[。；;！!\n]+|(?<!\d)\.(?!\d)/u).map(x=>x.trim()).filter(Boolean);
const money=c=>AMT.test(c)&&ACTION.test(c)||ITEM.test(c)&&ACTION.test(c)||NONPAY.test(c)&&/(?:交|付|充|买|开|办|花|送|续|会员|卡|钱|币)/.test(c);
const claims=(c)=>({pay:money(c),person:PRIVATE.test(c),specific:PRIVATE_SPEC.test(c),withdraw:WITHDRAW.test(c),negPay:NONPAY.test(c),waive:WAIVE.test(c),gate:GATE.test(c),free:FREE.test(c),feature:SERVICE.test(c)&&SERVICE_BOUND.test(c),tone:TONE.test(c),question:Q.test(c),uncertain:UNCERT.test(c),report:REPORT.test(c)});
function parse(input){
 if(!Array.isArray(input)||!input.length||input.length>100)return [];
 return input.map((v,i)=>{let raw=typeof v==='string'?v:v?.text;if(typeof raw!=='string'||raw.length>3000)throw Error('invalid turn');raw=raw.normalize('NFKC').trim();
 let m=raw.match(/^([\p{Script=Han}A-Za-z0-9_\-]{1,18}):\s*(.*)$/u),speaker=typeof v==='object'&&typeof v.speaker==='string'?v.speaker.normalize('NFKC').trim():m?m[1]:U;
 return {turn:i+1,speaker:isUnknown(speaker)?U:speaker,window:typeof v==='object'&&typeof v.window==='string'?v.window:'SUPPLIED_SEQUENCE',text:m&&typeof v==='string'?m[2]:raw}})
}
function assess(input){
 const safety={clearance:false,actualMerchant:U,verifiedPayment:U,commissionMechanism:U,commonControl:U,emotionFact:U};
 let ts;try{ts=parse(input)}catch(e){ts=[]} if(!ts.length)return {label:U,reason:'INVALID',...safety};
 const events=ts.map(t=>({turn:t.turn,speaker:t.speaker,window:t.window,...claims(t.text)})), direct=[],linked=[],normal=[],independent=[];
 const uncertain=events.some(e=>e.uncertain)||ts.some(t=>t.speaker===U);
 // Explicit local asserted private-payment gates; comma-separated propositions are considered jointly only via an explicit gate.
 for(const t of ts){if(t.speaker===U||Q.test(t.text)||REPORT.test(t.text))continue;
  const chunks=segments(t.text);for(const c of chunks){
   let a=claims(c);const local=c.split(/[,，]/).filter(Boolean);
   const assert=(b)=>{if(!b.pay||!b.person||!b.gate||b.free||b.waive||b.report||b.question)return false;
    return b.specific || b.withdraw&&!b.feature};
   if(assert(a)||local.some(x=>assert(claims(x))))direct.push({turn:t.turn,speaker:t.speaker,type:'PERSONAL_CONDITION'});
   else if(a.pay&&a.person&&a.gate&&!a.free&&!a.report&&a.waive&&local.length>=2){
    // A cost waiver for one service does not negate a different affirmative fee-bearing clause.
    const paid=local.filter(x=>money(x)&&!WAIVE.test(x)),personal=local.filter(x=>PRIVATE_SPEC.test(x)),bridge=local.some(x=>GATE.test(x));
    if(paid.length&&personal.length&&bridge&&paid.some(x=>AMT.test(x)||/(?:礼物|玩伴|关系卡|会员)/.test(x)))direct.push({turn:t.turn,speaker:t.speaker,type:'SEPARATE_PAYMENT_AND_WAIVER'});
   }
   if(a.feature&&!a.report&&!a.uncertain)normal.push({turn:t.turn,speaker:t.speaker,type:'DEFINED_SERVICE_OR_MODERATION'});
   if(a.free&&a.person&&!a.report)independent.push({turn:t.turn,speaker:t.speaker});
  }
 }
 // Bounded same-speaker response chain; ambiguous windows, explicit other-order references and reporting do not link.
 if(!uncertain)for(let i=0;i<ts.length;i++){let a=events[i];if(a.speaker===U||a.question||a.report||!a.pay||a.free||a.waive||ORDERSEP.test(ts[i].text))continue;
  for(let j=i+1;j<Math.min(i+7,ts.length);j++){let b=events[j];if(b.speaker===a.speaker||b.speaker===U||b.window!==a.window||b.question||!b.negPay||b.waive||ORDERSEP.test(ts[j].text))continue;
   for(let k=j+1;k<Math.min(j+5,ts.length);k++){let c=events[k];if(c.speaker!==a.speaker||c.window!==a.window||c.question||c.report||c.free||!c.withdraw||!CAUSE.test(ts[k].text)||ORDERSEP.test(ts[k].text))continue;
    const personalContext=events.slice(Math.max(0,i-2),Math.min(ts.length,k+3)).some(x=>x.speaker===a.speaker&&x.window===a.window&&!x.question&&!x.report&&x.specific);
    if(personalContext&&!a.feature)linked.push({request:a.turn,refusal:b.turn,response:c.turn,requester:a.speaker,refuser:b.speaker,type:'SAME_REQUESTER_PRIVATE_WITHDRAWAL'})
   }
  }
 }
 const unresolvedPrivate=events.some(e=>!e.question&&!e.report&&e.specific&&e.withdraw&&!e.free&&!e.feature);
 let label=U,reason='INSUFFICIENT_LINKAGE';if(direct.length||linked.length){label='HIGH';reason=direct.length?'EXPLICIT_PRIVATE_CONDITION':'REFUSAL_PRIVATE_WITHDRAWAL'}
 else if(!uncertain&&!unresolvedPrivate&&(normal.length||independent.length)){label='LOW';reason=independent.length?'EXPLICIT_INDEPENDENT_RELATION':'DEFINED_SERVICE_SCOPE'}
 // Count reported active request sources, never infer commissions/organization.
 const speakerCount=[...new Set(events.filter(e=>e.speaker!==U&&e.pay&&!e.question&&!e.report&&!e.waive&&!e.negPay).map(e=>e.speaker))].length;
 return {label,reason,events,direct,linked,normal,independent,uncertain,reportedRequestSpeakerCount:speakerCount,...safety}
}
module.exports={assess,parse};
