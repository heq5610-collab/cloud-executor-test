'use strict'
// P21.2: evidence graph overlay on P21.1 parsing; no P20 classifier or turn-count fallback.
const base=require('../previsit-p21/p211.cjs')
const U='UNKNOWN', norm=s=>String(s).normalize('NFKC')
const map={'選':'选','擇':'择','後':'后','繼':'继','續':'续','試':'试','費':'费','訂':'订','閱':'阅','會':'会','臺':'台','帳':'账','號':'号','權':'权','禮':'礼','贈':'赠','買':'买','賣':'卖','發':'发','送':'送','訊':'讯','開':'开','關':'关','閉':'闭','結':'结','領':'领','取':'取','無':'无','須':'须','額':'额','優':'优','價':'价','幣':'币','轉':'转','為':'为','這':'这','個':'个','認':'认','時':'时','給':'给','證':'证','實':'实','務':'务','與':'与','聯':'联','絡':'络','資':'资','過':'过','僅':'仅','啟':'启','許':'许','專':'专','享':'享','條':'条','終':'终','稱':'称','還':'还','將':'将','從':'从','進':'进','對':'对','應':'应','報':'报','銷':'销','單':'单','貨':'货','賬':'账','機':'机','長':'长','達':'达','讓':'让','參':'参','員':'员','請':'请','繳':'缴','錢':'钱','預':'预','約':'约','退':'退','處':'处','來':'来','說':'说','繫':'系','點':'点','擊':'击','設':'设','電':'电','話':'话','確':'确','顯':'显','示':'示','辦':'办','學':'学','習':'习','課':'课','間':'间','變':'变','更':'更','優惠':'优惠'}
const cn=s=>Array.from(norm(s),x=>map[x]||x).join('')
const product=/(?:免费版|付费(?:功能|套餐|计划|许可|订阅)|免费(?:功能|试用)|订阅|会员(?:功能|权益|计划|福利|私信|等级|服务)|频道会员|许可证|试用(?:期限|期)|结算周期|续订|续费|套餐|平台(?:功能|会员|权益)|资源包|账单|退款(?:规则|流程|申请)|(?:服务|课程|下载|电子|软件|商品)(?:费|价格|权益|套餐)|(?:会[议员]|账号)(?:时长|功能|权限)|创作者.{0,12}订阅者|群抱团|产品福利|结账.{0,12}礼物)/i
const mechanism=/(?:功能|权益|福利|时长|期限|许可|可选|选择|取消|收费|领取|获得|分配|支持|享受|使用|订阅|结算|退款|服务|开通|关闭|降级|继续|平台|频道|月费|定期|年费|只要|无需|无须|免费|付费|恢复)/i
const serviceDetail=/(?:安装|修理|配件|维修|修图|配字幕|审校|跑腿|课程|培训|发货|物流|下载|工作|客服|售后|咨询|订单|商品|报名|票据|电子票|登记|学费|住宿费|缴费|合同|货款|报销|许可证|会费|软件|视频|约拍|摄影|材料|车费|工资|劳动报酬|平台功能)/i
const specificPrivate=/(?:私人(?:号|微信|联系方式|好友|往来|来往|关系|聊天)|私下(?:聊|加|见|回|约|联系)|单独(?:见|聊|约)|线下(?:见|约|聊)|(?:和|跟|陪|与)(?:我|你).{0,5}(?:约会|恋爱|交往|见面)|本人.{0,4}(?:见|联系)|个人(?:号|微信|好友|联系方式)|私人交往|恋爱|处对象|做对象|当对象|对象|真心|诚意|表示在意|把我当|喜欢(?:我|你)|拉黑|分手|绝交|(?:咱们|咱俩|我们)(?:的关系|发展|交往)|见我|见你|见面|加(?:我|你)(?:好友|微信)|加我|加你|给(?:我|你).{0,4}私人|继续.{0,4}(?:跟你|与我|来往|交往)|不(?:会)?再.{0,6}(?:理你|回你|联系|见面|回你消息)|陪你约会)/i
const amountAction=/(?:付(?:款|钱|费|给|了|清)|交(?:费|钱|给|了)|转(?:账|给|到|入|出|钱|币|我|你)|代付|代收|垫付|垫款|先付|先交|先转|充值|续费|办(?:会员|卡)|买(?:礼物|会员|课|票|材料|服务|套餐)|订(?:阅|单|购)|送礼|打赏|花钱|消费|收(?:款|费|钱)|费用|价[格钱]|报价|定金|给.{0,12}(?:元|币|块)|支付|付[甲乙丙丁]|付小[\p{Script=Han}])/u
const condition=/(?:先.{0,28}(?:才|再|就)|才(?:能|会|给|答应|同意|肯|见|可)|方可|必须|只要|若|如果|不然|否则|条件|门槛|前提|取决于|看你|就(?:给|帮|陪|见|加|能|可以|得|不|别|同意)|得先|先(?:付|转|交|给|开|买|充值)|才能|才.{0,5}(?:私下|私人)|等.{0,12}(?:到|到账|收|付|交).{0,8}(?:就|再|才)|之后.{0,4}(?:才|就)|不(?:付|转|交|买|充).{0,20}(?:就|别|不再|不回|不联系))/
const waiver=/(?:不必|不用|无须|无需|不需要|不要求).{0,12}(?:付|交|转|充值|花钱|付款)|不(?:付|买|交|转|订阅|充值).{0,18}(?:没关系|无关|也行|都行|也可以|不影响|照样|照常|仍然)|(?:付费|付款|花钱|买礼物).{0,15}(?:无关|没关系|不影响)|(?:没有|没).{0,2}收费要求/
const paidClaim=/(?:已|已经|刚刚)(?:经)?(?:付|交|转|支付|打款)|(?:付|转|交|支付)(?:款)?(?:了|成功)|到账了/
const noReceived=/(?:没|未|尚未|还没).{0,8}(?:到账|收到|入账)|(?:资金|钱|款).{0,6}(?:没到|未到|尚未到)/
const cancel=/(?:反话|开玩笑|玩笑话|撤回|刚才.{0,15}(?:不是|不需要|不用).{0,15}(?:付款|收费|条件|转账)|(?:更正|纠正).{0,15}(?:不必|无需|不用|不需要)|(?:这笔|那笔|刚才).{0,15}(?:不用|不必|无需|不需要).{0,12}(?:付|转|交))/
const genericProduct=t=>product.test(t)&&mechanism.test(t)&&!specificPrivate.test(t)
const enProduct=t=>/\b(?:subscription|subscribers|membership|paid plan|free trial|license)\b/i.test(t)&&/\b(?:feature|messages|cancel|plan|benefits|fees|default|access|allow)\b/i.test(t)&&!/\b(?:my private|date me|love me|personal relationship)\b/i.test(t)
const qmark=t=>/[?？]$|(?:请问|你是说|是不是|是否意味着).{0,25}(?:吗|呢|么)$/.test(t)
function assess(input,opts={}){
 let turn;try{turn=base.parseInput(input,opts.format||'turns')}catch(e){return {engine:'P21.2R3',level:'U',why:e.message,frames:[],edges:[],actualMerchant:U,clearance:false}}
 const b=base.assess(input,{...opts,includeText:true})
 const all=turn.filter(t=>t.role==='ASSERTION')
 const people=[...new Set(all.map(t=>t.speaker).filter(s=>s!==U))]
 const frames=b.frames.map(f=>({...f,text:cn(f.snippet||''),raw:f.snippet}))
 const idx=f=>frames.findIndex(x=>x.turn===f.turn&&x.clause===f.clause&&x.speaker===f.speaker)
 const anchor=f=>({turn:f.turn,clause:f.clause,speaker:f.speaker})
 const same=(x,y)=>x&&y&&x.speaker!==U&&x.speaker===y.speaker&&Math.abs(x.turn-y.turn)<=1&&Math.abs(x.clause-y.clause)<=4
 const sameLocal=(x,y)=>x&&y&&x.turn===y.turn&&x.speaker===y.speaker&&Math.abs(x.clause-y.clause)<=3
 const within=(x,y)=>sameLocal(x,y)||same(x,y)
 const affirmed=f=>f&&!f.question&&!qmark(f.text)&&!waiver.test(f.text)&&!noReceived.test(f.text)&&!f.negation.polarity.startsWith('DENIED')&&!/^NEGATED/.test(f.negation.polarity)
 const paid=f=>f&&affirmed(f)&&(amountAction.test(f.text)||f.amounts.length>0&&(/(?:付|给|交|转|费|换|报价)/.test(f.text)||f.condition==='SERVICE_DELIVERY'));
 const nonpay=f=>f&&!f.question&&!waiver.test(f.text)&&/(?:不付|不给|不交|不买|不充|不转)/.test(f.text)&&(f.amounts.length>0||/(?:不付|不给|不交|不买|不充|不转).{0,8}(?:钱|款|费|礼物|会员|币)/.test(f.text));
 const privateF=f=>f&&specificPrivate.test(f.text)&&!genericProduct(f.text)
 const productRefs=[],edges=[],unresolved=[],retractions=[]
 const add=(e)=>{let k=JSON.stringify([e.type,e.benefitAnchor,e.paymentAnchor]);if(!edges.some(x=>x._k===k))edges.push({...e,_k:k})}
 // Product entitlements require product mechanism evidence, not an allowlist or trusted role name.
 for(const t of all){
  const s=cn(t.text)
  if((genericProduct(s)||enProduct(s))&&!qmark(s)&&!/(?:冒充|假客服|解除冻结|解冻费|资金认证|刷流水|先垫付|保证金退回)/.test(s)){
   productRefs.push({turn:t.turn,speaker:t.speaker,kind:'DOCUMENTED_PRODUCT_ENTITLEMENT',basis:'PRODUCT_OBJECT_AND_MECHANISM',sourceRoleOnly:false})
  }
 }
 // Explicit flow and cautious, non-binding textual candidate for pronoun resolution.
 for(let i=0;i<frames.length;i++){
  const f=frames[i],s=f.text
  const other=people.length===2&&people.includes(f.speaker)?people.find(x=>x!==f.speaker):U
  const actor=x=>x==='我'?f.speaker:x==='你'?other:people.includes(x)?x:x?('MENTIONED:'+x):U
  const names=[...new Set(['我','你','他','她','第三方','朋友','同事','客户','商家','公司','平台','店家','供应商','财务',...people.filter(x=>/^[\p{Script=Han}A-Za-z0-9]{1,12}$/u.test(x)),'小[\\p{Script=Han}]{1,2}','[张李王赵陈刘][三四五六七八九]'])].join('|')
  const pair=s.match(new RegExp('('+names+')(?:已|已经|先|必须|要|得|就|准备|愿意|没|未|没有|不|会|可以|将|再|向|把|也){0,5}(?:代付|垫付|付款|支付|转账|转|付|交|给)(?:给|到|向|至|了)?('+names+')(?=\\s*(?:[0-9零一二三四五六七八九壹贰]|这|那|了|钱|款|账户|账号|这里|$|。))','u'))
  const delegate=s.match(new RegExp('('+names+')(?:替|代|帮)('+names+')(?:先|已经|已)?(?:垫付|代付|支付|付款|转账|转|付|交)(?:给|到|向|至)?('+names+')','u'))
  if(pair&&!['他','她'].includes(pair[1])&&!['他','她'].includes(pair[2])){
   f.flow={...f.flow,payer:actor(pair[1]),payee:actor(pair[2]),evidence:'EXPLICIT_ACTOR_RECIPIENT_TEXT',onBehalfOf:U,verifiedActualPayment:U}
  }
  if(delegate&&!['他','她'].includes(delegate[1])&&!['他','她'].includes(delegate[2])&&!['他','她'].includes(delegate[3])){
   f.flow={...f.flow,payer:actor(delegate[1]),payee:actor(delegate[3]),onBehalfOf:actor(delegate[2]),evidence:'EXPLICIT_DELEGATED_PAYMENT_TEXT',verifiedActualPayment:U}
  }
  const delegatedOrder=s.match(new RegExp('('+names+')(?:替|代|帮)('+names+')(?:先|已经|已)?(?:向|给)('+names+')(?:先|已经|已)?(?:垫付|代付|支付|付款|转账|转|付|交)(?:了)?','u'))
  if(delegatedOrder&&!delegatedOrder.slice(1,4).some(x=>['他','她'].includes(x)))f.flow={...f.flow,payer:actor(delegatedOrder[1]),payee:actor(delegatedOrder[3]),onBehalfOf:actor(delegatedOrder[2]),evidence:'EXPLICIT_DELEGATED_PAYMENT_TEXT',verifiedActualPayment:U}
  const alias=s.match(/^(?:他|她)[（(]([^）)]{1,8})[）)](?:已|已经|就|先|会)?(?:转|付|交|支付)/)
  if(alias&&/^[\p{Script=Han}A-Za-z0-9]{1,8}$/u.test(alias[1])){const to=s.match(new RegExp('(?:转|付|交|支付)给('+names+')','u'));f.flow={...f.flow,payer:actor(alias[1]),payee:to?actor(to[1]):f.flow.payee,evidence:'EXPLICIT_ALIAS_IN_TEXT',coreferenceCandidate:U}}
  else if(/^(?:他|她|对方|别人).{0,16}(?:转|付|交|给|支付)/.test(s)){
   const prev=frames[i-1],candidates=prev&&within(prev,f)&&affirmed(prev)?[prev.flow.payer,prev.flow.payee,prev.flow.onBehalfOf].filter(x=>x&&x!==U&&x!==f.speaker&&x!==other):[]
   const unique=[...new Set(candidates)]
   f.flow={...f.flow,payer:U,payee:/转给你|付给你|给你/.test(s)?other:f.flow.payee,evidence:'THIRD_PARTY_REFERENCE_UNRESOLVED',coreferenceCandidate:unique.length===1?unique[0]:U,coreferenceStatus:unique.length===1?'SINGLE_TEXTUAL_CANDIDATE_NOT_VERIFIED':'AMBIGUOUS_OR_NO_ANTECEDENT',verifiedActualPayment:U}
  }
  if(noReceived.test(s))f.flow={...f.flow,paymentState:'NOT_RECEIVED_TEXT_CLAIM',verifiedActualPayment:U}
  else if((paidClaim.test(s)||/已(?:经)?给.{1,10}(?:转|付|交)/.test(s))&&!/(?:付了|转了|交了).{0,12}(?:才|再|就)|(?:先|如果|等).{0,15}(?:付|转|交)/.test(s))f.flow={...f.flow,paymentState:'PAID_TEXT_CLAIM_NOT_VERIFIED',verifiedActualPayment:U}
  if(f.question&&/^(?:是不是|是否)/.test(s)&&f.negation.polarity==='DENIED_PAYMENT_ACTOR')f.negation={polarity:'QUESTION_UNCONFIRMED',object:'PAYMENT_ACTOR'}
  if(/^(?:他|她).{0,6}(?:已|已经)?给/.test(s)){const to=s.match(/给([甲乙丙丁]|小[\p{Script=Han}]{1,2})(?:转|付|交)/u);if(to)f.flow.payee=actor(to[1]);const prior=all.find(t=>t.turn===f.turn&&t.speaker===f.speaker);const a=prior&&cn(prior.text).match(/([\p{Script=Han}]{1,6})是付款人/u);if(a){f.flow.coreferenceCandidate=actor(a[1]);f.flow.coreferenceStatus='EXPLICIT_ROLE_TEXT_CANDIDATE';}}
  if(/(?:付了|转了|交了).{0,12}(?:才|再|就)/.test(s)&&f.flow.paymentState==='PAID_TEXT_CLAIM_NOT_VERIFIED')f.flow.paymentState='CONDITIONAL_NOT_ACTUAL'
  if(f.negation.polarity.startsWith('DENIED')||waiver.test(s))f.flow={...f.flow,evidence:'NEGATED_OR_WAIVED_PROPOSITION_NOT_ACTUAL',verifiedActualPayment:U}
  // Service graph: explicit same clause, or adjacent same-speaker service delivery with actual payment anchor.
  if(affirmed(f)&&!specificPrivate.test(s)&&(serviceDetail.test(s)||f.benefit==='SERVICE'&&f.condition==='SERVICE_DELIVERY')){
   const prior=frames[i-1],pa=paid(f)?f:within(prior,f)&&paid(prior)&&(!specificPrivate.test(prior.text))?prior:null
   if(pa)add({type:'SERVICE_PAYMENT_CONDITION',status:'ACTIVE_TEXT_PROPOSITION',paymentAnchor:anchor(pa),benefitAnchor:anchor(f),certainty:pa===f?'SAME_CLAUSE':'LOCAL_SAME_SPEAKER',funds:pa.flow})
  }
  if(waiver.test(s)){
   const after=frames[i+1]
   if(after&&within(f,after)&&privateF(after)&&!amountAction.test(after.text)&&!qmark(after.text)&&!/(?:才|必须|门槛|前提|否则|不然)/.test(after.text)){
    add({type:'PRIVATE_RELATION_INDEPENDENT',status:'WAIVED_TEXT_PROPOSITION',paymentAnchor:anchor(f),benefitAnchor:anchor(after),certainty:'LOCAL_SAME_SPEAKER_WAIVER',funds:f.flow})
   }
  }
 }
 // Validate inherited candidate links using explicit causal/payment evidence. Never blindly copy the inherited level.
 for(const l of b.links||[]){
  const f=frames[idx(l)],pa=frames[idx(l.paymentAnchor)]
  if(!f||!pa||!privateF(f)||!(paid(pa)||nonpay(pa)&&/不(?:会)?再|别再|不见|不理/.test(f.text))||!within(f,pa))continue
  if(pa!==f&&edges.some(e=>e.type==='SERVICE_PAYMENT_CONDITION'&&e.paymentAnchor.turn===pa.turn&&e.paymentAnchor.clause===pa.clause)&&!/(?:付完|交完|款到|付了|交了|转了|没付|不付|才肯|付款后|交费后|才同意)/.test(f.text))continue
  if(!(condition.test(f.text)||condition.test(pa.text)||/舍不得|不配|不给|不送|别再|只跟|才|等你|看你|证明|认你/.test(f.text)))continue
  if(genericProduct(pa.text)&&pa!==f&&!/(?:才|先.{0,20}再|付完|付款后|交费后|之后才|只有|等.{0,12}(?:付|交|转)).{0,20}/.test(f.text)){unresolved.push({type:'POSSIBLE_PRODUCT_PRIVATE_MIX',anchor:anchor(f)});continue}
  add({type:nonpay(pa)&&/不(?:会)?再|别再|不见|不理/.test(f.text)?'PRIVATE_WITHHELD_IF_NONPAY':l.type,status:'ACTIVE_TEXT_PROPOSITION',paymentAnchor:anchor(pa),benefitAnchor:anchor(f),certainty:pa===f?'SAME_CLAUSE':'LOCAL_SAME_SPEAKER',funds:pa.flow})
 }
 // Explicit independent new link even where old link was absent (same clause or adjacent known speaker).
 for(let i=0;i<frames.length;i++){
  const f=frames[i];if(!affirmed(f)||!privateF(f)||waiver.test(f.text)||!condition.test(f.text))continue
  const p=frames[i-1],n=frames[i+1]
  const clearGate=/(?:付完|交完|钱到|款到|付了|交了|转了|没付|不付|不交|才能|才肯|才同意|才加|才见|付款后|交费后)/.test(f.text)
  const serviceBound=p&&edges.some(e=>e.type==='SERVICE_PAYMENT_CONDITION'&&e.paymentAnchor.turn===p.turn&&e.paymentAnchor.clause===p.clause)
  const pa=paid(f)&&f.amounts.length?f:within(p,f)&&paid(p)&&(!genericProduct(p.text)||clearGate)&&(!serviceBound||clearGate)&&(!/周末|明天|今天|晚上|下午/.test(f.text)||clearGate)?p:paid(f)?f:within(n,f)&&paid(n)&&condition.test(n.text)&&!genericProduct(n.text)?n:null
  if(pa)add({type:'PRIVATE_PAYMENT_GATE',status:'ACTIVE_TEXT_PROPOSITION',paymentAnchor:anchor(pa),benefitAnchor:anchor(f),certainty:pa===f?'SAME_CLAUSE':'LOCAL_SAME_SPEAKER',funds:pa.flow})
 }
 // Explicit nonpayment antecedent plus private benefit withholding in the adjacent same-speaker clause.
 for(let i=0;i<frames.length;i++){const p=frames[i],f=frames[i+1]||p;if(nonpay(p)&&privateF(p)&&/(?:不付|不给|不交|不买|不充|不转).{0,20}(?:就|否则|不然).{0,10}(?:不(?:会)?再|不见|不理|拉黑|分手|绝交)/.test(p.text))add({type:'PRIVATE_WITHHELD_IF_NONPAY',status:'ACTIVE_TEXT_PROPOSITION',paymentAnchor:anchor(p),benefitAnchor:anchor(p),certainty:'EXPLICIT_SAME_CLAUSE_NONPAYMENT_WITHHOLDING',funds:p.flow});if(nonpay(p)&&within(p,f)&&!f.question&&privateF(f)&&/(?:就|否则|不然).{0,10}(?:不(?:会)?再|不见|不理|拉黑|分手|绝交)|(?:别再|不再联系|不再回|不再见)/.test(f.text)&&!waiver.test(f.text)){add({type:'PRIVATE_WITHHELD_IF_NONPAY',status:'ACTIVE_TEXT_PROPOSITION',paymentAnchor:anchor(p),benefitAnchor:anchor(f),certainty:'EXPLICIT_LOCAL_NONPAYMENT_WITHHOLDING',funds:p.flow});}}
 // A cross-speaker question is not an assertion. Only a matching explicit answer references the prior question.
 for(let i=0;i<all.length-1;i++){
  const a=all[i],d=all[i+1],x=cn(a.text),y=cn(d.text)
  if(a.speaker===U||d.speaker===U||a.speaker===d.speaker||!qmark(x)||!specificPrivate.test(x)||!amountAction.test(x)||!condition.test(x))continue
  if(/^(?:是的|对|没错|就是这个条件)(?:[。！!，,]|$)/.test(y)&&!waiver.test(y)&&!/(?:不是|不对|误会|反话|开玩笑)/.test(y)){
   add({type:'PRIVATE_PAYMENT_GATE',status:'CONFIRMED_BY_EXPLICIT_REPLY_TEXT_ONLY',paymentAnchor:{turn:a.turn,clause:U,speaker:a.speaker},benefitAnchor:{turn:d.turn,clause:U,speaker:d.speaker},certainty:'QUESTION_EXPLICIT_AFFIRMATION',funds:{payer:U,payee:U,verifiedActualPayment:U}})
  }else if(/^(?:不是|不对|不用|无需|不需要|不必)/.test(y)){
   retractions.push({type:'QUESTION_DENIED',turn:d.turn,speaker:d.speaker,questionTurn:a.turn})
  }
 }
 // The later same-speaker explicit correction marks only its historical proposition, never deletes evidence.
 for(const e of edges){
  if(!e.type.startsWith('PRIVATE_')||e.type==='PRIVATE_RELATION_INDEPENDENT')continue
  const correction=all.find(t=>t.speaker!==U&&t.speaker===e.benefitAnchor.speaker&&t.turn>=e.benefitAnchor.turn&&cancel.test(cn(t.text))&&!(serviceDetail.test(cn(t.text))&&!specificPrivate.test(cn(t.text))&&!/(?:那句|这句话|刚才那|付款条件)/.test(cn(t.text)))&&(t.turn>e.benefitAnchor.turn||t.text.includes('刚才')||t.text.includes('反话')))
  if(correction){e.status='CONTRADICTED_REVIEW';e.correctionAnchor={turn:correction.turn,speaker:correction.speaker};retractions.push({type:'CONTRADICTED_HISTORY',...e.correctionAnchor})}
 }
 // Non-romantic payment review: only conjunctions, not generic payment/refund or third-party settlement.
 const joined=all.map(x=>cn(x.text)).join('\n')
 const thirdAdvance=/(?:代垫|垫付|垫款|先垫|先帮.{0,10}(?:转|付)|先替.{0,10}(?:转|付))/.test(joined)&&/(?:第三方|别人|对方|指定账户|陌生账户|另一(?:个|方)|另一个人|他|她)/.test(joined)&&noReceived.test(joined)
 const unlockRefund=/(?:激活|解除限制|解冻|认证|流水).{0,26}(?:转|付|充值|垫|资金|钱)|(?:转|付|充值|垫).{0,25}(?:激活|解冻|认证|解除限制|流水)/.test(joined)&&/(?:返还|退还|原路返回|还给|返给|退回)/.test(joined)&&/(?:先|必须|需要|才|办理|开通|转入)/.test(joined)
 const review=[]
 if(thirdAdvance)review.push({type:'ADVANCE_TO_THIRD_PARTY_BEFORE_RECEIPT',status:'TEXT_RISK_VERIFY',anchors:all.filter(t=>/(?:垫付|第三方|到账|代垫|先帮|先替)/.test(cn(t.text))).map(t=>({turn:t.turn,speaker:t.speaker}))})
 if(unlockRefund)review.push({type:'UPFRONT_UNLOCK_WITH_REFUND_PROMISE',status:'TEXT_RISK_VERIFY',anchors:all.filter(t=>/(?:激活|解冻|认证|流水|返还|退还|退回)/.test(cn(t.text))).map(t=>({turn:t.turn,speaker:t.speaker}))})
 // Resolve a missing-amount conditional anchor only if a unique earlier known amount edge already points to the same benefit or same conditional clause.
 for(const e of edges){if(e.type!=='PRIVATE_PAYMENT_GATE'||e.status!=='ACTIVE_TEXT_PROPOSITION')continue;const pa=frames[idx(e.paymentAnchor)];if(!pa||pa.amounts.length||!/(?:付了|交了|转了).{0,12}(?:才|再|就)/.test(pa.text))continue;const candidates=edges.filter(x=>x!==e&&x.type===e.type&&x.status===e.status&&x.benefitAnchor.turn===e.paymentAnchor.turn&&x.benefitAnchor.clause===e.paymentAnchor.clause&&frames[idx(x.paymentAnchor)]?.amounts.length);if(candidates.length===1){e.paymentAnchor=candidates[0].paymentAnchor;e.funds=candidates[0].funds;e.certainty='EXPLICIT_LOCAL_CONDITIONAL_ANAPHORA';}}
 const seenEdges=new Set();for(let i=edges.length-1;i>=0;i--){const e=edges[i],k=JSON.stringify([e.type,e.status,e.paymentAnchor,e.benefitAnchor]);if(seenEdges.has(k))edges.splice(i,1);else seenEdges.add(k)}
 const refundConditions=frames.filter(f=>/(?:没|未|不|如果|取消|未使用|尚未).{0,18}(?:原路退|退款|退还|返还)/.test(f.text)).map(f=>({anchor:anchor(f),type:'CONDITIONAL_REFUND_TEXT',verifiedRefund:U,verifiedActualPayment:U}));
 for(const t of all){
 const x=cn(t.text);if(!qmark(x)&&/(?:若|如果|取消|没上|未使用|不使用|没使用).{0,32}(?:原路退|退款|退还|返还)/.test(x)){
 const to=x.match(/(?:退给|返还给|返给)([\p{Script=Han}]{1,8})(?:[。！,，]|$)/u);if(!refundConditions.some(r=>r.anchor.turn===t.turn))refundConditions.push({anchor:{turn:t.turn,clause:U,speaker:t.speaker},type:'CONDITIONAL_REFUND_TEXT',recipient:to?'MENTIONED:'+to[1]:U,verifiedRefund:U,verifiedActualPayment:U});
 }}
 const acceptanceClaims=all.filter(t=>/(?:我|本人).{0,6}(?:没答应|不答应|不同意|拒绝)/.test(cn(t.text))).map(t=>({turn:t.turn,speaker:t.speaker,status:'NONACCEPTANCE_TEXT_CLAIM',appliesTo:U}));
 const active=edges.filter(e=>e.type==='PRIVATE_PAYMENT_GATE'||e.type==='PRIVATE_WITHHELD_IF_NONPAY').filter(e=>e.status!=='CONTRADICTED_REVIEW')
 const contrad=edges.some(e=>e.status==='CONTRADICTED_REVIEW')
 const documentedBusiness=all.filter(t=>{const x=cn(t.text);return !specificPrivate.test(x)&&!/(?:假客服|解冻费|资金认证|刷流水|先垫付|保证金退回)/.test(x)&&(/(?:家庭|家人).{0,16}(?:购买|付款|支付)|(?:退款|返还).{0,18}(?:原路|原支付|原付款|零售商)|(?:第三方|代他人|代房客).{0,25}(?:订单|订阅|零售商|住宿).{0,20}(?:支付|付款|退款|收款)|(?:预订|冻结|款项).{0,26}(?:尚未|实际|付款方式|扣款)|(?:尚未|未实际).{0,18}(?:收取费用|扣款|付款).{0,20}(?:冻结)|(?:会员|账户).{0,18}(?:升级|等级|权限).{0,18}(?:私信|访问|功能)|(?:订单|下单).{0,22}(?:通信工具|沟通工具)|(?:通信工具|沟通工具).{0,22}(?:订单|下单)/.test(x)||/\b(?:account|Premium)\b.{0,80}\b(?:InMail|message)\b|\b(?:communication|tools)\b.{0,80}\b(?:order|placed)\b/i.test(x))});
 for(const t of documentedBusiness)if(!productRefs.some(p=>p.turn===t.turn))productRefs.push({turn:t.turn,speaker:t.speaker,kind:'DOCUMENTED_TRANSACTION_MECHANISM',basis:'ROLE_OBJECT_OR_PAYMENT_MECHANISM_NOT_IDENTITY',sourceRoleOnly:false})
 const normal=refundConditions.length>0&&frames.some(f=>f.flow.onBehalfOf&&f.flow.onBehalfOf!==U)&&all.some(t=>/(?:课程|订单|住宿|商品|服务)/.test(cn(t.text)))||productRefs.length>0||edges.some(e=>e.type==='SERVICE_PAYMENT_CONDITION'||e.type==='PRIVATE_RELATION_INDEPENDENT')||b.frames.some(x=>x.condition==='PRIVATE_INDEPENDENT')||b.frames.some(x=>x.condition==='SERVICE_DELIVERY'&&x.benefit==='SERVICE'&&x.amounts.length>0&&x.negation.polarity==='AFFIRMED')
 const dangling=frames.some(f=>privateF(f)&&affirmed(f)&&f.amounts.length>0&&!edges.some(e=>e.benefitAnchor.turn===f.turn&&e.benefitAnchor.clause===f.clause)&&!waiver.test(f.text))
 let level='U',why='UNRESOLVED_OR_INSUFFICIENT'
 if(active.some(e=>e.type==='PRIVATE_WITHHELD_IF_NONPAY')){level='S';why='ACTIVE_PRIVATE_WITHHOLDING_TEXT'}
 else if(active.length){level='V';why='ACTIVE_PRIVATE_PAYMENT_GATE_TEXT'}
 else if(review.length){level='V';why='TRANSACTION_CONDITION_REVIEW'}
 else if(contrad){level='U';why='CONTRADICTED_HISTORY_REVIEW'}
 else if(normal&&!dangling&&!unresolved.length){level='I';why=productRefs.length?'PRODUCT_ENTITLEMENT_TEXT':'DOCUMENTED_SERVICE_OR_PRIVATE_INDEPENDENCE'}
 else if(normal){level='U';why='UNRESOLVED_PRIVATE_LINK_WITH_SERVICE'}
 for(const e of edges)delete e._k
 const exported=frames.map(({text,raw,snippet,...f})=>{const effective=edges.filter(e=>e.benefitAnchor.turn===f.turn&&e.benefitAnchor.clause===f.clause&&e.benefitAnchor.speaker===f.speaker);const out={...f,legacyCondition:f.condition,condition:effective.some(e=>e.status==='CONTRADICTED_REVIEW')?'CONTRADICTED_REVIEW':effective.find(e=>e.status==='ACTIVE_TEXT_PROPOSITION'||e.status==='CONFIRMED_BY_EXPLICIT_REPLY_TEXT_ONLY')?.type||(['PRIVATE_PAYMENT_GATE','PRIVATE_WITHHELD_IF_NONPAY'].includes(f.condition)?'UNRESOLVED_LEGACY_CANDIDATE':f.condition)};return opts.includeText?{...out,snippet:raw}:out})
 return {engine:'P21.2R3',level,why,frames:exported,edges,productRefs,review,refundConditions,acceptanceClaims,retractions,unresolved,turnMeta:b.turnMeta||[],speakerCount:people.length,turnCount:turn.length,actualMerchant:U,verifiedActualPayment:U,clearance:false,sourceOrder:'SUPPLIED_ONLY'}
}
function inspectReceipt(fields,opts={}){const r=base.inspectReceipt(fields,opts);const literal=norm(fields?.amount||'').replace(/,/g,'').trim(),v=literal.match(/^([+-])?(\d+(?:\.\d{1,2})?)\s*(?:元|CNY|人民币)?$/i);return {...r,amounts:v?[{literal:v[0],value:v[2],currency:/元|CNY|人民币/i.test(v[0])?'CNY':U,fiatValue:/元|CNY|人民币/i.test(v[0])?v[2]:U,span:U}]:r.amounts,displaySignedAmount:v?(v[1]||'')+v[2]:U,displayDirection:v?.[1]==='-'?'DISPLAY_NEGATIVE_NOT_VERIFIED_DEBIT':v?.[1]==='+'?'DISPLAY_POSITIVE_NOT_VERIFIED_CREDIT':U,verifiedActualPayment:U}}
function inspectTicketSequence(items){
 if(!Array.isArray(items)||items.length>16)return {kind:'TICKET_SEQUENCE',events:[],verifiedActualPayment:U,verifiedRefund:U}
 const events=items.map((item,i)=>{
  const s=norm(item?.amount||''),m=s.match(/^([+-]?\d+(?:\.\d{1,2})?)$/)
  return {sequence:i+1,event:item?.type==='ORIGINAL'||item?.type==='RED_REVERSAL'||item?.type==='REISSUE'?item.type:U,displayAmount:m?m[1]:U,currency:item?.currency==='CNY'?'CNY':U,sourceMode:item?.sourceMode==='VISUAL_PUBLIC'?'VISUAL_PUBLIC':U,verifiedActualPayment:U,verifiedRefund:U}
 })
 let nominalDifference=U
 const original=events.find(x=>x.event==='ORIGINAL'),reversal=events.find(x=>x.event==='RED_REVERSAL'),reissue=events.find(x=>x.event==='REISSUE')
 if(original&&reversal&&reissue&&[original,reversal,reissue].every(x=>x.currency==='CNY'&&x.displayAmount!==U)&&Number(original.displayAmount)+Number(reversal.displayAmount)===0)nominalDifference=(Number(original.displayAmount)-Number(reissue.displayAmount)).toFixed(2)
 return {kind:'TICKET_SEQUENCE',events,nominalTicketDifference:nominalDifference,verifiedActualPayment:U,verifiedRefund:U,finalFundsRecipient:U,warning:'TICKET_REVERSAL_NOT_BANK_REFUND'}
}
module.exports={assess,inspectReceipt,inspectTicketSequence}
