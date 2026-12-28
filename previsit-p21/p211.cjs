'use strict'
// P21 research-only: ordered evidence frames, not a fraud verdict.
// No dependency on a legacy classifier; raw snippets must remain in local memory.
const UNKNOWN='UNKNOWN'
const nf=s=>String(s).normalize('NFKC')
const clean=s=>nf(s).replace(/[\u200b\ufeff]/g,'').trim()
const D={'零':0,'〇':0,'一':1,'壹':1,'二':2,'贰':2,'两':2,'三':3,'叁':3,'四':4,'肆':4,'五':5,'伍':5,'六':6,'陆':6,'七':7,'柒':7,'八':8,'捌':8,'九':9,'玖':9}
const U={'十':10,'拾':10,'百':100,'佰':100,'千':1000,'仟':1000}
function integer(s){
 if(/^\d+$/.test(s))return Number(s)
 if(!s||Array.from(s).some(c=>!(c in D)&&!(c in U)&&c!=='万'))return null
 if(!/[十拾百佰千仟万]/.test(s))return Number(Array.from(s,c=>D[c]).join(''))
 let n=0,section=0,all=0
 for(const c of s){if(c in D)n=D[c];else if(c==='万'){all+=(section+n||1)*10000;section=0;n=0}else{section+=(n||1)*U[c];n=0}}
 return all+section+n
}
function numberValue(s){
 if(/^\d+(?:\.\d+)?$/.test(s))return s
 const p=s.split('点');let a=integer(p[0]);if(a===null)return UNKNOWN
 if(p.length===1)return String(a)
 if(p.length===2&&p[1]&&Array.from(p[1]).every(c=>c in D))return a+'.'+Array.from(p[1],c=>D[c]).join('')
 return UNKNOWN
}
const cn='零〇一壹二贰两三叁四肆五伍六陆七柒八捌九玖十拾百佰千仟万点'
const AM=new RegExp('(?:人民币|RMB|CNY|¥|￥)?\\s*([0-9]+(?:\\.[0-9]+)?|['+cn+']+)(?:\\s*)(元|块钱|块|圆|(?:枚|个|颗)?(?:[\\p{Script=Han}]{1,5}币|印币|钻石|积分|金豆|代币)|角|分)(?:([0-9'+cn+']+)角)?(?:([0-9'+cn+']+)分)?(?:整)?','gu')
const tok=s=>{const c=clean(s), out=[];AM.lastIndex=0;for(const m of c.matchAll(AM)){
 const unit=m[2];let value=numberValue(m[1]),currency=/^(元|块钱|块|圆|角|分)$/.test(unit)?'CNY':unit.replace(/^[枚个颗]/,'')
 if(currency==='CNY'&&value!==UNKNOWN){
  const j=m[3]?integer(m[3]):0, f=m[4]?integer(m[4]):0
  if((j===null||f===null)||Number(value)>Number.MAX_SAFE_INTEGER)value=UNKNOWN
  else if(unit==='角'||unit==='分')value=(Number(value)/(unit==='角'?10:100)).toFixed(2)
  else if(m[3]||m[4])value=(Number(value)+(j||0)/10+(f||0)/100).toFixed(2)
 }
 out.push({literal:m[0].trim(),value,currency,fiatValue:currency==='CNY'?value:UNKNOWN,span:[m.index,m.index+m[0].length]})
 }return out}
const pay=/付(?:款|钱|费|了|给|这|清)|交(?:费|钱|了|给|材料|定金|会费)|转(?:账|钱|给|到|我|你|币|[0-9]|[零一二三四五六七八九壹贰叁肆伍陆柒捌玖])|(?:充|续)[值费卡]|(?:买|订|办|开|报|下单|购买|送礼|打赏|花钱|费用|收费|报价|工费|材料费|会费|定金|价格|消费|给我钱|给我.{0,12}(?:元|块|币))/
const personal=/私人(?:号|微信|联系方式|好友|往来|来往|关系|聊天)|私下|私聊|约会|个人(?:号|微信|好友|联系方式)|单独(?:见|聊|约)|线下(?:见|约|聊)|见(?:我本人|面|你|我)|加(?:你|我)(?:好友|私人号|微信)?|好友(?:位|申请)|联系(?:方式|我|你)|(?:再|继续|照样|照常|平常)(?:聊|聊天|来往|交往)|(?:继续|停止|保持)(?:跟你|与我)?(?:聊天|来往|交往)|私下回你消息|对象|(?:固定|私人|进一步|发展)(?:往来|来往|交往|关系|相处)|朋友|恋爱|诚意|真心|表示在意|在意(?:我|你)|把我当|喜欢(?:我|你)|(?:咱们|我们|咱俩)(?:的关系|发展|交往)|绝交|分手|拉黑/
const service=/(?:工|业务|客服|售后)(?:作)?(?:微信|号|联系|群)|服务|安装费|配件费|换门锁|修好电脑|修电脑|配字幕|跑腿|修图|精修|补画|审校|批注|修改稿|交付|发货|下载|材料|课程|上课|培训|装订|图册|贴图|茶会|报名|座位|名额|档期|票|预约|咨询|会员(?:功能|权益)|会员|资源包|视频|权益|发票|收据|订单|工作|公共入口|教程|商品/
const link=/(?:我|你|他|她)就(?:帮|陪|给|加|见|做|修)|就(?:修好|给|帮|陪)|先.{0,30}(?:再|才|就)|(?:才|方可|才能|才会|才同意|才给|才答应)|(?:想|要|若|如果|只要|不然|否则).{0,30}(?:就|得|必须|需|要先|才)|(?:就|得|必须|需|要先).{0,6}(?:先)?(?:付款|付钱|付费|付了|交|转|买|充值|办|报名|下单|送|给)|(?:门槛|条件|前提|证明|看你有没有|看你是否|取决于|作为|就得|先转|先付|先交|就不要|不付就|不给就|不转就)/
const refusal=/(?:不|没|未)(?:想|愿|肯|能|再|用|必|需要)?(?:付(?:款|钱|费|这)|交(?:费|钱|材料|这)|转(?:账|钱|币|我|你)?|买|订|办|充值|下单|花钱|送礼|给(?:我|你)?)(?![款费钱币].*无关)/
const harm=/(?:不|没)(?:再|会|愿|想|肯|能)*(?:单独见|见面|见你|给你|回你|私下|理你|联系|聊|跟你|和你|往来)|(?:就|那)(?:不|别|停止)|别再|绝交|分手|拉黑|停止.{0,12}(?:私人|往来|联系)|才(?:给|回|见|答应)/
const deniedIntro=/^(?:我|他|她|我们|这)?(?:又)?(?:不是说|没说|没有说|不是要你|并非|别以为|我没要求)/
const contrast=/^(?:但(?:是)?|不过|可是|反正|而是|只是|至于|另(?:外|说)|倒是|我(?:是|指的是)说|我说的是|我(?:是|指的是))/
const question=t=>/[?？]$/.test(t)||/(?:吗|么|呢|算什么|是不是|能不能|可不可以)(?:[?？])?$/.test(t)||/^(?:我|你)?(?:问过|问的是|想问|想知道|是不是|能不能|可不可以|不知道)|(?:也问过|你问的是|我问的是|我想(?:留|聊|见|要|加)|你能不能|能不能单独|是否合适)/.test(t)
function privateIndependence(t){
 if(!personal.test(t))return false
 return /无关|没(?:有)?关系|不影响|两回事|不挂钩|不取决于|不需要.{0,10}(?:付款|付钱|付费|给我钱|交费|花钱)|不(?:要|用|必|需要).{0,16}(?:转|交|给|付|花|买|收费|付款)|不(?:靠|拿|作为).{0,10}(?:证明|付款|付钱|收费)|(?:不买|不订|不付|不交|不转|不下单|不参加).{0,14}(?:照样|照常|也能|也会|都可以)|(?:是否|要不要).{0,26}(?:和|与).{0,15}(?:无关|没关系)|(?:另说|另谈|再约|双方有意愿).{0,18}(?:不用|不需要|不必)|(?:双方|两个人).{0,14}(?:有意愿|方便).{0,14}(?:就能|再约)|(?:免费|不用钱|免费加)/.test(t)
}
function scope(t){
 const neg=/(?:不|没|未|无|别|免|非)/.test(t)
 if(/(?:不必|不用|无需|不需要|不须|无须).{0,8}(?:付|交|转|充值|花钱|付款)|(?:不付|不交|不转|不买|不充值).{0,20}(?:没关系|无关|也行|都行|也可以|不影响)/.test(t)&&!personal.test(t))return {polarity:'DENIED_PAYMENT_REQUIREMENT',object:'PAYMENT_REQUIREMENT'}
 if(/不是(?:我|你).{0,6}(?:付|交|转|给)/.test(t))return {polarity:'DENIED_PAYMENT_ACTOR',object:'PAYMENT_ACTOR'}
 const fee=t.match(/(?:不收|不用交|免收|不必付)([\p{Script=Han}]{1,8}费)|((?:现金|安装费|配件费))(?:不收|免收|不收费)/u)
 if(fee)return {polarity:'DENIED_CHARGE',object:fee[1]||fee[2]}
 if(/(?:没|未)(?:有)?(?:给|付|转|交)(?:.{0,10})(?:元|块|币)|(?:没|未)收到/.test(t))return {polarity:'DENIED_PAYMENT_CLAIM',object:'PAYMENT'}
 if(!neg)return {polarity:'AFFIRMED',object:UNKNOWN}
 if(deniedIntro.test(t))return {polarity:'DENIED_STATEMENT',object:personal.test(t)?'PRIVATE_CONDITION':service.test(t)?'SERVICE_CONDITION':pay.test(t)?'PAYMENT_CONDITION':UNKNOWN}
 if(privateIndependence(t))return {polarity:'DENIED_DEPENDENCY',object:'PRIVATE_CONDITION'}
 if(refusal.test(t))return {polarity:'NONPAYMENT_OR_REFUSAL',object:'PAYMENT'}
 if(harm.test(t)&&personal.test(t))return {polarity:'WITHHOLD_BENEFIT',object:'PRIVATE_BENEFIT'}
 if(service.test(t))return {polarity:'NEGATED',object:'SERVICE'}
 return {polarity:'NEGATED_UNRESOLVED',object:UNKNOWN}
}
function benefit(t){
 // Business contact only is a service; explicit private phrases remain separate.
 const stripped=t.replace(/(?:工|业务|客服|售后)(?:作)?(?:微信|号|联系(?:方式)?|群)/g,'')
 const p=personal.test(stripped),s=service.test(t)
 return p&&s?'MIXED':p?'PRIVATE':s?'SERVICE':UNKNOWN
}
function parseInput(input,format='turns'){
 if(!Array.isArray(input)||!input.length||input.length>128)throw Error('INPUT_SCHEMA')
 if(format==='legacy'){
  if(input.length!==3||input.some(x=>typeof x!=='string'))throw Error('LEGACY_SCHEMA')
  return [{speaker:UNKNOWN,text:clean(input[0]),role:'CONTEXT'},{speaker:UNKNOWN,text:clean(input[1]),role:'PRICE'},{speaker:UNKNOWN,text:clean(input[2]),role:'ASSERTION'}].map((o,i)=>({...o,turn:i+1,order:'SUPPLIED'}))
 }
 return input.map((v,i)=>{
  const raw=typeof v==='string'?v:v?.text;if(typeof raw!=='string'||raw.length>2000)throw Error('TURN_SCHEMA')
  const m=clean(raw).match(/^([\p{Script=Han}A-Za-z0-9_\-]{1,16})[:：]\s*(.*)$/u)
  let speaker=typeof v==='object'&&typeof v.speaker==='string'&&v.speaker.trim()?clean(v.speaker):m?m[1]:UNKNOWN
  return {turn:i+1,speaker,text:m?m[2]:clean(raw),role:'ASSERTION',order:'SUPPLIED',timestamp:typeof v==='object'&&typeof v.timestamp==='string'?v.timestamp:UNKNOWN}
 })
}
function clauses(turn){
 // NFKC preserves decimal periods; split ordinary sentence periods only outside digit-digit.
 const bits=turn.text.replace(/[?？]/g,'？｜').split(/[,，、；;。!！\n｜]+|(?<!\d)\.(?!\d)|(?=但是|不过|可是|反正|而是|倒是|至于|我(?:是|指的是)说|你要是|只要|不然|否则)/u).map(x=>x.trim()).filter(Boolean)
 return bits.map((text,i)=>({turn:turn.turn,clause:i+1,speaker:turn.speaker,text,role:turn.role,amounts:tok(text),payment:pay.test(text)||tok(text).length>0,benefit:benefit(text),scope:scope(text),question:question(text)||/(?:算什么|所以是为了|如果我.+呢)$/.test(text),transition:contrast.test(text)?'TOPIC_OR_CONTRAST':'NONE'}))
}
function flow(t,speaker,people){
 const other=people.length===2&&people.includes(speaker)?people.find(x=>x!==speaker):UNKNOWN
 const act=(pron)=>pron==='我'?speaker:pron==='你'?other:people.includes(pron)?pron:pron&&pron.length<=4?'MENTIONED:'+pron:UNKNOWN
 let payer=UNKNOWN,payee=UNKNOWN,channel=UNKNOWN,evidence='NO_EXPLICIT_DIRECTION'
 if(/公共入口|官方入口|平台入口|商户收银台/.test(t)){channel='PLATFORM_OR_PUBLIC_ENTRY';evidence='CHANNEL_ONLY'}
 const personPattern='(?:'+['我','你',...people.filter(x=>x!=='我'&&x!=='你'&&/^[\p{Script=Han}A-Za-z0-9]{1,12}$/u.test(x)),'小[\\p{Script=Han}]{1,2}'].join('|')+')'
 const direct=t.match(new RegExp('('+personPattern+')(?:愿|先|就|得|要|必须|不|没|未|有|会|再|想|已|已经|准备|可以|都|需要|向|把)*?(?:付|转|交|给)(?:给|到|向|了)?('+personPattern+')(?:那|这|人民币|款|钱|币|这里|账户|账号)?\\s*(?:[0-9零〇一壹二贰三叁四肆五伍六陆七柒八捌九玖十拾百佰千仟])','u'))
 const denied=t.match(new RegExp('不是('+personPattern+')(?:付|转|交|给)('+personPattern+')$','u'))
 const m=t.match(/(我|你)(?:先|得|就|再|必须|需|要|需要|不|没|可|会|可以|把|都|还|给|真的|如果|一定|才|别|也|又|仍|只|愿意)*?(?:付(?:款|钱|费|了)?|交(?:费|钱|了)?|转(?:账|币)?|给)(?:到|给|向|了)?(我|你)(?:这里|账户|账号|手里)?/)
 if(denied){payer=act(denied[1]);payee=act(denied[2]);evidence='DENIED_ACTOR_PROPOSITION_NOT_ACTUAL'}
 else if(direct){payer=act(direct[1]);payee=act(direct[2]);evidence='EXPLICIT_ACTOR_AND_RECIPIENT'}
 else if(m){payer=act(m[1]);payee=act(m[2]);evidence='EXPLICIT_PRONOUNS'}
 else if(/转到我这里|转给我|给我(?:钱|.{0,12}元|.{0,12}币)/.test(t)){payer=other;payee=speaker;evidence='IMPLIED_REQUEST_RECIPIENT'}
 else if(/转到你这里|转给你/.test(t)){payer=speaker;payee=other;evidence='EXPLICIT_RECIPIENT'}
 else if(/(?:你).{0,8}(?:先付|先转|就付|就转|交|给|花|得付|必须付)/.test(t)){payer=other;evidence='PAYER_ONLY'}
 else if(/(?:我).{0,8}(?:先付|先转|就付|就转|交钱|付款|转账)/.test(t)){payer=speaker;evidence='PAYER_ONLY'}
 if(/(?:商家|公司|商户|平台)(?:收款|收钱)|(?:向|给|转至)(?:商家|公司|商户|平台)/.test(t)){payee='DESCRIBED_BUSINESS_OR_PLATFORM';evidence='DESCRIBED_RECIPIENT'}
 if(/^(?:他|她|对方|别人).{0,12}(?:转|付|交|给)/.test(t)){payer=UNKNOWN; evidence='THIRD_PARTY_REFERENCE_UNRESOLVED'}
 const negFlow=scope(t).polarity
 if(negFlow==='DENIED_PAYMENT_ACTOR')evidence='DENIED_ACTOR_PROPOSITION_NOT_ACTUAL'
 if(negFlow==='DENIED_PAYMENT_CLAIM')evidence='DENIED_PAYMENT_PROPOSITION_NOT_ACTUAL'
 if(negFlow==='DENIED_PAYMENT_REQUIREMENT')evidence='WAIVED_PAYMENT_REQUIREMENT_NOT_ACTUAL'
 return {payer,payee,channel,evidence,actualMerchant:UNKNOWN,settlementRecipient:UNKNOWN,paymentState:/(?:没|未)(?:有)?(?:给|付|转|交)|(?:没|未)收到/.test(t)?'NOT_PAID_TEXT_CLAIM':/已经(?:付|交|转|充)|我付了|我转了|我已支付|支付成功|付款成功/.test(t)?'PAID_TEXT_CLAIM_NOT_VERIFIED':UNKNOWN,verifiedActualPayment:UNKNOWN}
}
function assess(input,opts={}){
 let turns;try{turns=parseInput(input,opts.format||'turns')}catch(err){return {level:'U',why:err.message,frames:[],actualMerchant:UNKNOWN,clearance:false,engine:'P21.1'}}
 const people=[...new Set(turns.map(v=>v.speaker).filter(v=>v!==UNKNOWN))]
 const all=turns.flatMap(clauses)
 const frames=[],claim=[],links=[]
 const anchor=c=>({turn:c.turn,clause:c.clause,speaker:c.speaker})
 for(let i=0;i<all.length;i++){
  const c=all[i],t=c.text,p=c.benefit==='PRIVATE'||c.benefit==='MIXED',s=c.benefit==='SERVICE'||c.benefit==='MIXED',neg=c.scope.polarity
  const prior=all[i-1],next=all[i+1]
  const same=d=>d&&d.role==='ASSERTION'&&c.role==='ASSERTION'&&d.turn===c.turn&&d.speaker===c.speaker
  const sameSpeakerPreviousTurn=d=>d&&d.role==='ASSERTION'&&c.role==='ASSERTION'&&c.speaker!==UNKNOWN&&d.speaker===c.speaker&&c.turn-d.turn<=1
  const available=d=>d&&!d.question&&!d.scope.polarity.startsWith('DENIED')&&!/^(?:NEGATED|NEGATED_UNRESOLVED)$/.test(d.scope.polarity)
  const priorPay=(same(prior)||sameSpeakerPreviousTurn(prior))&&available(prior)&&prior.payment
  const nextPay=(same(next)||sameSpeakerPreviousTurn(next))&&available(next)&&next.payment
  if(c.payment||p||s||neg!=='AFFIRMED'){
    const f={...anchor(c),amounts:c.amounts,benefit:c.benefit,negation:c.scope,question:c.question,flow:flow(t,c.speaker,people),condition:'UNRESOLVED',speechAct:c.question?'QUESTION':neg.startsWith('DENIED')?'NEGATION':link.test(t)?'CONDITIONAL_STATEMENT':'STATEMENT',role:c.role}
    if(opts.includeText)f.snippet=t
    frames.push(f)
    if(c.role!=='ASSERTION'||c.question)continue
    if(neg==='DENIED_STATEMENT'||neg==='DENIED_PAYMENT_CLAIM'||neg==='DENIED_CHARGE'||neg==='DENIED_PAYMENT_ACTOR'||neg==='DENIED_PAYMENT_REQUIREMENT'){f.condition=neg;continue}
    if(privateIndependence(t)){f.condition='PRIVATE_INDEPENDENT';claim.push({type:'PRIVATE_INDEPENDENT',...anchor(c)});continue}
    let connected=c.payment||(priorPay&&(!prior.transition||!contrast.test(t)))||(nextPay&&link.test(next.text))
    const paired=priorPay&&p&&(link.test(t)||harm.test(t))
    const nonPay=(c.payment&&refusal.test(t))||(priorPay&&refusal.test(prior.text))
    const cLink=link.test(t),pLink=priorPay&&link.test(prior.text),forwardLink=nextPay&&link.test(next.text)
    if(p&&same(next)&&!next.question&&/(?:不用|不必|无需|不需要).{0,8}(?:付|交|转|充|买|花|给)|(?:和|与).{0,12}(?:无关|没关系)/.test(next.text)){f.condition='PRIVATE_INDEPENDENT';claim.push({type:'PRIVATE_INDEPENDENT',...anchor(c)});continue}
    // A direct service-only claim never becomes private by neighboring wording.
    const scopeService=s&&(c.payment||priorPay||/(?:是|算|包括|含|买|订|购买|报名|下单|改|交付|价格|报价|服务|工费|费用|费|下载|资料)/.test(t))
    const explicitPrivate=personal.test(t.replace(/(?:工|业务|客服|售后)(?:作)?(?:微信|号|联系(?:方式)?|群)/g,''))
    if(p&&connected&&nonPay&&harm.test(t)&&!/(?:不(?:会|影响|必|用|需要)|也(?:能|会|可以|没关系))/.test(t)){
      const q={type:'PRIVATE_WITHHELD_IF_NONPAY',...anchor(c),paymentAnchor:priorPay?anchor(prior):anchor(c)}
      links.push(q);f.condition=q.type;continue
    }
    if(p&&explicitPrivate&&connected&&(cLink||paired||pLink||forwardLink)&&!/(?:不需要|不用|不必).{0,10}(?:付|交|转|花|买)|(?:付款|钱|费用).{0,8}(?:无关|没关系)/.test(t)){
      // Mixed clauses are ambiguous unless there is an explicit personal-side gating predicate.
      if(!scopeService||/(?:私下|私人|单独|个人好友|好友位|私人号|对象|关系|线下见|见我本人|诚意).{0,22}(?:先|才|就|门槛|得|必须|需)|(?:先|才|门槛|就得|才给|才答应).{0,20}(?:私下|私人|单独|个人好友|好友位|对象|关系|线下见|见我本人|诚意)/.test(t)||paired){
       const q={type:'PRIVATE_PAYMENT_GATE',...anchor(c),paymentAnchor:c.payment?anchor(c):priorPay?anchor(prior):anchor(next)}
       links.push(q);f.condition=q.type;continue
      }
    }
    if(scopeService&&(c.payment||priorPay)&&!p){f.condition='SERVICE_DELIVERY';claim.push({type:'SERVICE_DELIVERY',...anchor(c)});continue}
    if(p||s||c.payment)claim.push({type:'UNRESOLVED',...anchor(c)})
  }
 }
 const hi=links.find(x=>x.type==='PRIVATE_WITHHELD_IF_NONPAY'),warning=links.find(x=>x.type==='PRIVATE_PAYMENT_GATE')
 const contradictions=all.filter(c=>c.speaker!==UNKNOWN&&/(?:反话|开玩笑|玩笑话|我撤回|刚才不是.{0,10}(?:付款|收费|条件))/.test(c.text)&&links.some(l=>l.speaker===c.speaker&&(l.turn<c.turn||l.turn===c.turn&&l.clause<c.clause))).map(anchor)
 // Never infer a merchant from a name mentioned in a chat or a screenshot.
 const ordinary=claim.some(x=>x.type==='SERVICE_DELIVERY'||x.type==='PRIVATE_INDEPENDENT')
 const unresolvedPrivate=frames.some(f=>['PRIVATE','MIXED'].includes(f.benefit)&&f.condition==='UNRESOLVED'&&!f.question&&f.role==='ASSERTION'&&f.amounts.length>0)
 let level='U',why='UNRESOLVED_OR_INSUFFICIENT'
 if(hi){level='S';why='EXPLICIT_PRIVATE_WITHHOLDING'}
 else if(warning){level='V';why='EXPLICIT_PRIVATE_PAYMENT_GATE'}
 else if(ordinary&&!unresolvedPrivate){level='I';why='DOCUMENTED_SERVICE_OR_INDEPENDENT_RELATIONSHIP'}
 else if(ordinary&&unresolvedPrivate){level='U';why='SERVICE_KNOWN_PRIVATE_LINK_UNRESOLVED'}
 if(contradictions.length&&(hi||warning)){level=hi?'V':'U';why='CONTRADICTORY_INTENT_NEEDS_REVIEW'}
 return {engine:'P21.1',level,why,frames,links,contradictions,turnMeta:turns.map(t=>({turn:t.turn,speaker:t.speaker,order:t.order,timestamp:t.timestamp||UNKNOWN,speechAct:/^(?:可以|好|明白|知道了|行|收到)[。！!]*$/.test(t.text)?'ACKNOWLEDGEMENT':question(t.text)?'QUESTION':'STATEMENT'})),speakerCount:people.length,turnCount:turns.length,unknownSpeakerCount:turns.filter(t=>t.speaker===UNKNOWN).length,actualMerchant:UNKNOWN,clearance:false,sourceOrder:'SUPPLIED_ONLY'}
}
function inspectReceipt(fields,opts={}){
 // Fields are supplied by a human/authorized OCR or a public document excerpt.
 // This is NOT automated OCR or proof that a transaction actually occurred.
 if(!fields||typeof fields!=='object')return {kind:'RECEIPT',status:'UNREADABLE',actualPayment:UNKNOWN}
 const masked=(k)=>typeof fields[k]==='string'&&/(?:打码|模糊|遮盖|已隐藏|[＊*×•●…]|x{3,})/i.test(fields[k])
 const safe=(k)=>typeof fields[k]==='string'&&fields[k].trim()&&!masked(k)&&! /^(?:UNKNOWN|未见|[-]+)$/.test(fields[k].trim())?clean(fields[k]):UNKNOWN
 const fieldState=k=>masked(k)?'MASKED_OR_PARTIAL':safe(k)===UNKNOWN?UNKNOWN:'PRESENT_NOT_EXPORTED'
 const sourceMode=['VISUAL_PUBLIC','VISUAL_AUTHORIZED','OCR_UNVERIFIED','TEXT_INDEX'].includes(opts.sourceMode)?opts.sourceMode:UNKNOWN
 let amount=safe('amount'), amounts=amount===UNKNOWN?[]:tok(amount)
 return {kind:'RECEIPT',sourceMode,displayState:safe('status'),product:safe('product'),displayMerchant:safe('merchant'),merchantFieldState:fieldState('merchant'),acquirer:safe('acquirer'),clearing:safe('clearing'),channel:safe('channel'),amounts,transactionTime:safe('time'),contractParty:safe('contractParty'),providerMerchantId:fieldState('merchantId'),subMerchantId:fieldState('subMerchantId'),paymentOrder:fieldState('paymentOrder'),merchantOrder:fieldState('merchantOrder'),verifiedActualPayment:UNKNOWN,verifiedLegalMerchant:UNKNOWN,finalFundsRecipient:UNKNOWN,clearance:false,warning:'DISPLAY_FIELDS_ONLY_NO_ORDER_MATCH'}
}
module.exports={assess,tok,parseInput,scope,inspectReceipt}
