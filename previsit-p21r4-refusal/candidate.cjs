'use strict'
// Research-only raw turn -> bounded textual indicators. No proof of actual emotion, payment, fraud, commission or operation.
const U='UNKNOWN';
const P=/(?:付款|付钱|付费|支付|交钱|交费|收费|收钱|花钱|充值|充钱|充会员|充值|开通会员|办会员|开会员|买会员|买票|买课|买礼物|刷礼物|刷(?:个|点)?礼物|送礼物|打赏|续费|续订|入会费|会费|付|交|充|刷|买|转).{0,6}(?:[0-9零〇一两二三四五六七八九十百千壹贰叁肆伍陆柒捌玖拾]+(?:[.点][0-9零一二三四五六七八九]+)?(?:元|块|币|豆|钻|角|分)|钱|款|费|会员|礼物|门票|权限)|(?:付款|付钱|付费|支付|交钱|交费|收费|收钱|花钱|充值|充钱|充会员|开通会员|办会员|开会员|买会员|买票|刷礼物|送礼|打赏|续费|续订|会费|会员费)/u;
const REF=/(?:我|我们|本人)?(?:暂时|现在|今天|这次)?(?:不|没|拒绝|拒|不想|不愿|不肯|不打算|不准备)(?:再|继续|想|愿意|肯|会|给你|给我|先)?(?:付(?:款|钱|费)?|交(?:钱|费|会员)?|充(?:值|钱|会员)?|买(?:会员|票|礼物)?|开(?:通)?会员|刷礼物|送礼|花钱|续费)(?![获得取用])|(?:没钱|不消费|不花这个钱|算了不买)/u;
const WAIVE=/(?:不用|无需|无须|不必|不需要|不要求|不是让你|没让你|未要求|免费|免)(?:你|您|先|再|任何)?(?:付|交|充|花|买|刷|消费|开会员|送礼)|(?:不收费|不收钱|不必办)/u;
const PERSON=/(?:私人(?:关系|联系|聊天|照片|生活照|交往|微信|好友)|私下(?:聊|联系|见|加|交往)|私聊|单独(?:聊|见|联系|约)|(?:加|给|交换|留|发)(?:我|你|我的|你的|彼此)?(?:的)?(?:微信|好友|手机号|电话|联系方式)|(?:我的|你的|私人|个人)微信|联系方式|处对象|当对象|做对象|恋爱|谈恋爱|情侣|约会|见面|约见|一起吃饭|(?:跟|和|陪|与)(?:我|你).{0,5}(?:聊|交往|认识|约|见|联系|做朋友)|(?:咱俩|我俩|我们俩|我们的)(?:关系|交往|恋爱|感情)|加我好友|加你好友|(?:我|你)的生活照|继续(?:认识|交往|私聊|联系)|理你|理我|拉黑|删(?:了|掉)?(?:你|我)|好友关系|女朋友|男朋友)/u;
const LOSS=/(?:别|不要|休想|甭|不许|不会|不再|不想|不肯|不愿|不跟|不和|不理|不回|不联系|不加|不见|不发|不聊|不认识|不交往|断绝|结束|删|拉黑).{0,12}(?:联系|聊|认识|交往|见面|约会|微信|好友|对象|关系|电话|照片|理你|找我|找你|消息|你|我)|(?:拉黑|删好友|删你|删了你|不理你|不回你|不联系你|不见你|别找我|不跟你聊|不和你聊|不跟我聊|别跟我说话)/u;
const TONE=/(?:不耐烦|烦死|烦人|不开心|滚|赶你走|赶走|出去|走开|别烦|没钱.{0,8}(?:走|滚)|就走|走吧|别来|态度变|语气变|生气|恶劣|冷淡|白聊|浪费时间)/u;
const Q=/(?:[?？]$|(?:吗|么|是不是|能不能|可不可以|是否|问一下|请问).{0,10}[?？]?$)/u;
const COND=/(?:只有|才(?:能|肯|会|给|可以)?|方可|先.{0,45}(?:再|才|就)|(?:如果|要是|只要|既然|不然|否则).{0,45}(?:就|才|别|不|再|必须)|(?:不|没|拒绝|除非).{0,15}(?:付|交|充|买|刷|续|消费|开会员).{0,25}(?:就|别|不|休想|才|滚|走)|(?:付|交|充|买|刷|续).{0,20}(?:后|之后|以后|再|才|就)|(?:条件|必须|前提|取决于|必须先|不给|不付就|不交就|不充就))/u;
const INDEP=/(?:无关|不挂钩|不影响|两回事|不取决于|与.{0,12}(?:没关系|无关)|(?:不|没)(?:付|交|充|买|开|续|送礼).{0,20}(?:也|照常|照样|仍|一样|可以|没关系)|(?:无论|不管).{0,18}(?:都|仍|照常)|(?:不需要|不用|无须|无需|免费).{0,15}(?:付|交|充|买).{0,20}(?:也能|仍|可以|就能)|(?:免费).{0,12}(?:联系|聊天|认识|交往))/u;
const FEATURE=/(?:会员(?:权限|权益|功能|订阅|到期|续期|专属|有效期|服务)|(?:付费|订阅|收费|收费的|会员专属|仅会员|只限会员|仅限会员|只供会员)(?:群|房间|聊天室|直播|频道|课程|服务|内容|座位|入场|回放|区|功能)|(?:群|房间|频道|聊天室|课程|直播|服务|内容|门票|展览|演出|活动|座位|预约|商品|订单|软件|电子书|公开相册|作品集|图片包|表情包|头像框|下载|数据包|文件|样片|商品照片).{0,12}(?:权限|权益|费用|收费|开放|门票|价格|入场|阅读|下载|订阅|会员|到期|退费|购买|付费|标价|规则|合同)|(?:会员|付费|购买|充值|订阅).{0,14}(?:解锁|仅限|只限|只用于|只提供|只开放|只看|仅提供|有效期|可以看|观看|下载|访问|观看|权限|权益|公开|频道|房间|课程|回放|直播|群)|(?:正常服务|公开规则|收费规则|收费服务|群规|服务到期|退订|订单取消|退款|公开内容|明确标价|服务合同|禁止辱骂|违反规则|违反群规|平台规则))/u;
const BOUNDED=/(?:只|仅|明确|公开|统一|规则|合同|公告|条款|价格|标价|到期|期限|试用|订单|服务|功能|权益|权限|不影响|无关|退|限制)/u;
const RELCAUSE=/(?:那(?:就|你|我们|我|别|算了)|既然|所以|因为|没钱|不(?:付|交|充|买|刷|开)|拒绝|不花|算了|别(?:再|跟|来|找)|就(?:不|别|删|拉黑)|白聊|浪费时间)/u;
const PAYASK=/(?:你|您|先|请|必须|要|得|赶紧|快|现在|今天|再|赶快|别磨蹭|不然|否则|才|就|条件|交钱|付钱|充值|开会员|买会员|续费|刷礼物|送礼|花钱|付费|付|交|充|买|刷)/u;
const DISJOINT=/(?:不同(?:窗口|会话|聊天室|账号|订单)|另(?:一|个|一张|一个)(?:窗口|会话|截图|订单|房间|付款)|不清楚.{0,12}(?:谁|哪|触发|有关)|不知道.{0,12}(?:谁|哪|触发|关联)|无法确认|身份未知|未见.{0,12}(?:条件|前后|触发|要求)|截图拼接|截图断开|截屏拼接)/u;
const USERCLAIM=/(?:我(?:看到|听到|观察到|记得)|据.{0,5}说|听说|转述|别人说|用户称|观察者称)/u;
const subjectUnknown=s=>!s||/^(?:UNKNOWN|未知|匿名|不明|无标记|未标记|未确认)$/i.test(s);
function parse(input){
 if(!Array.isArray(input)||input.length<1||input.length>100)return [];
 return input.map((v,i)=>{let raw=typeof v==='string'?v:v?.text;if(typeof raw!=='string'||raw.length>3000)throw Error('invalid turn');
 raw=raw.normalize('NFKC').trim();const m=raw.match(/^([\p{Script=Han}A-Za-z0-9_\-]{1,18}):\s*(.*)$/u);
 const speaker=typeof v==='object'&&typeof v.speaker==='string'?v.speaker.normalize('NFKC').trim():m?m[1]:U;
 return {turn:i+1,speaker:subjectUnknown(speaker)?U:speaker,text:m&&typeof v==='string'?m[2]:raw,window:typeof v==='object'&&typeof v.window==='string'?v.window:'SUPPLIED_SEQUENCE'}});
}
function assess(input){
 let turns;try{turns=parse(input)}catch(e){turns=[]}
 const invariant={clearance:false,actualMerchant:U,verifiedPayment:U,commissionMechanism:U,commonControl:U,emotionFact:U};
 if(!turns.length)return {label:U,reason:'INVALID_OR_EMPTY_INPUT',...invariant};
 const disjoint=turns.some(t=>DISJOINT.test(t.text)), events=[], direct=[], sequences=[], independent=[], service=[];
 for(const t of turns){
 const text=t.text,tr=t.turn,known=t.speaker!==U;
 const clauses=text.replace(/(?=但是|不过|可是|而是|不然|否则)/g,'；').split(/[。；;！!\n]+|(?<!\d)\.(?!\d)/u).map(x=>x.trim()).filter(Boolean);
 const flags={pay:P.test(text),refusal:REF.test(text),personal:PERSON.test(text),loss:LOSS.test(text),tone:TONE.test(text),feature:FEATURE.test(text),independent:INDEP.test(text),question:Q.test(text),known,disjoint:DISJOINT.test(text)};
 events.push({turn:tr,speaker:t.speaker,window:t.window,...flags});
 if(!known||flags.question||USERCLAIM.test(text))continue;
 for(const c of clauses){
  const pay=P.test(c),per=PERSON.test(c),waive=WAIVE.test(c),indep=INDEP.test(c),feat=FEATURE.test(c);
  if(indep&&per)independent.push({turn:tr,speaker:t.speaker});
  if(feat&&BOUNDED.test(c)&&!(!indep&&per&&COND.test(c)&&!waive))service.push({turn:tr,speaker:t.speaker});
  // Require explicit private objective, payment and relationship condition in the same local statement.
  if(pay&&per&&COND.test(c)&&!indep&&!waive&&!Q.test(c)&&!DISJOINT.test(c)&&!(feat&&!LOSS.test(c)&&!/(?:给你|发你|加你|跟你|和你|陪你|给我|我才|我们|咱俩|女朋友|男朋友|对象)/.test(c)))direct.push({turn:tr,speaker:t.speaker,kind:'LOCAL_PRIVATE_PAYMENT_CONDITION'});
 }
 // Across clauses in one turn, only when explicit bridge and private objective are present; do not let a denial on a different transaction override an active demand.
 if(flags.pay&&flags.personal&&COND.test(text)&&!flags.independent&&!WAIVE.test(text)&&!flags.disjoint&&!Q.test(text)&&(!flags.feature||flags.loss||/(?:给你|发你|加你|跟你|和你|陪你|咱俩|对象)/.test(text)))direct.push({turn:tr,speaker:t.speaker,kind:'SAME_TURN_PRIVATE_CONDITION'});
 }
 for(let i=0;i<turns.length;i++){
 const a=turns[i],fa=events[i];if(!fa.known||fa.question||fa.disjoint||!fa.pay||WAIVE.test(a.text)||fa.independent||!PAYASK.test(a.text)||USERCLAIM.test(a.text))continue;
 const candidates=[];
 for(let j=i+1;j<Math.min(i+6,turns.length);j++){const b=turns[j],fb=events[j];if(!fb.known||b.speaker===a.speaker||b.window!==a.window||fb.question||fb.disjoint||!fb.refusal||WAIVE.test(b.text))continue;candidates.push(j)}
 if(candidates.length!==1)continue;
 const j=candidates[0],b=turns[j];for(let k=j+1;k<Math.min(j+5,turns.length);k++){const c=turns[k],fc=events[k];if(c.speaker!==a.speaker||c.window!==a.window||fc.question||fc.disjoint||fc.independent||WAIVE.test(c.text)||USERCLAIM.test(c.text))continue;
 // A general ejection is not a private relation. Require specific personal withdrawal and causal response marker.
 if(fc.personal&&fc.loss&&RELCAUSE.test(c.text)&&!(/另一笔|另一单|另一个订单|另一项/.test(c.text)))sequences.push({request:a.turn,refusal:b.turn,response:c.turn,requester:a.speaker,refuser:b.speaker,kind:'REFUSAL_LINKED_PRIVATE_WITHDRAWAL'});
 }
 }
 // Distinct windows cannot justify cross-turn inference. An explicit local condition can stand alone.
 const explicit=direct.length>0||(!disjoint&&sequences.length>0);
 let label=U,reason='UNRESOLVED_OR_NO_CONDITION';
 if(explicit){label='HIGH';reason=direct.length?'EXPLICIT_PRIVATE_PAYMENT_CONDITION':'POST_REFUSAL_PRIVATE_WITHDRAWAL'}
 else if(!disjoint&&(independent.length||service.length)&&!turns.some((t,i)=>events[i].personal&&events[i].loss&&!events[i].independent&&!WAIVE.test(t.text)&&!events[i].question)&&!turns.some((t,i)=>events[i].pay&&events[i].personal&&!events[i].feature&&!events[i].independent&&!WAIVE.test(t.text)&&!events[i].question)){label='LOW';reason=independent.length?'PRIVATE_RELATION_INDEPENDENT_TEXT':'BOUNDED_SERVICE_RULE_TEXT'}
 const requestSpeakers=[...new Set(events.filter((e,i)=>e.known&&e.pay&&!e.question&&!WAIVE.test(turns[i].text)&&!e.refusal).map(e=>e.speaker))];
 return {label,reason,events,direct,sequences:disjoint?[]:sequences,independent,service,reportedRequestSpeakerCount:requestSpeakers.length,disjoint, ...invariant};
}
module.exports={assess,parse};
