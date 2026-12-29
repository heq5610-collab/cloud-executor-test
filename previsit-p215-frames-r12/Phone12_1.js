// Tianyan P21.5 R12.1 research. Offline, same-image OCR inputs only.
// Tianyan R10.1 independent research. Mobile entry phone10.
// R9.2b line boundaries. The four-part dictionary is the mobile entry.
// R9.2a guard wrapped negations, exemptions and ambiguous OCR glyphs.
// P21.5 R9.2 development guard, no device validation.
// R9.1 region comparison; JS only, no external resources.
// Tianyan R9 blind candidate. R8.2b embedded.
// P21.5 R8.2b research only. Includes unmodified R7.1a parser.
// Tianyan P21.5 R7.1a standalone research build; embedded R6.3 below.
// Tianyan V0.3 P21.5 R6.3 research. Inherits R5. One input = one screen. No storage, network, or account access.
// Accept raw OCR text, never treat captions/summaries as direct text.
function scanScreen(input, secondPass) {
  const U="UNKNOWN";
  const out={type:U,action:"REVIEW",speaker:U,phase:U,payment:U,refundCredit:U,merchant:U,commission:U,authenticated:false,
    complaintClosed:U,closureReason:U,claimFen:null,caseId:null,timeCandidates:[],dashboard:null,
    offers:[],balance:null,discountFen:null,rate:null,trialMinutes:null,flags:[]};
  const flag=x=>{if(!out.flags.includes(x))out.flags.push(x)};
  function clean(s){
    if(typeof s!=="string"||s.length>32000)return "";
    s=s.normalize("NFKC").replace(/\r\n?/g,"\n").trim();
    const block=s.match(/(?:^|\n)OCR:[ \t]*([^\n]*)/i);
    if(block)return (s.match(/(?:^|\n)OCR:/ig)||[]).length===1?block[1].trim():"";
    if(/(?:^|\n)(?:Caption|PhotoCategory|Summary|Query|Topic|Source|Subtopic):/im.test(s))return "";
    return s;
  }
  const txt=clean(input), t=txt.replace(/[ \t]+/g,""), lines=t.split(/[;\n]+/).filter(Boolean);
  if(!t){flag("NO_SINGLE_TEXT");return out}
  if(/展示近\d+天数据/.test(t)&&/投诉编号/.test(t)){flag("MULTIPLE_SCREENS");return out}
  function fen(s) {
    if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(s))return null;
    const p=s.split(".");return Number(p[0])*100+Number(((p[1]||"")+"00").slice(0,2));
  }
  function unique(x){return Array.from(new Set(x))}
  if(/展示近\d+天数据/.test(t)&&/投诉量/.test(t)){
    out.type="DASHBOARD";
    const rows=Array.from(t.matchAll(/(?:^|[;\n])甜丸APP[;\n]*投诉量(\d{1,7})已回复(\d{1,7})已完成(\d{1,7})(?!\d)/ig));
    const windows=unique(Array.from(t.matchAll(/展示近(\d+)天数据/g),x=>x[1]));
    if(rows.length===1&&windows.length===1){
      const [a,b,c]=rows[0].slice(1).map(Number);
      if(a>=b&&a>=c)out.dashboard={days:+windows[0],complaints:a,replied:b,completed:c};
    }
    if(!out.dashboard)flag("AMBIGUOUS_DASHBOARD");
    flag("NO_INDIVIDUAL_LINK");return out;
  }
  if(/投诉编号|黑猫消费者服务平台|自主确认完成|已分配商家/.test(t)){
    out.type="COMPLAINT";
    const ids=unique(Array.from(t.matchAll(/投诉编号[:#]?(\d{11})(?!\d)/g),x=>x[1]));
    if(ids.length!==1||(t.match(/投诉编号/g)||[]).length!==1){flag("CASE_KEY_MISSING_OR_MULTIPLE");return out}
    out.caseId=ids[0];
    if(/已分配商家甜丸APP(?:[;\n]|$)/i.test(t))flag("EXACT_ASSIGNED_LABEL");
    else if(/已分配商家/.test(t))flag("CHECK_ASSIGNED_LABEL");
    const actions=lines.filter(l=>/^(?:[\u4e00-\u9fff]{1,5}喵)?确认完成$/.test(l));
    const reason=lines.filter(l=>/^消费者已自主确认完成,?原因为(?:终止继续投诉|投诉已得到解决)[。.]?$/.test(l));
    const ux=/审核通过/.test(t)&&/商家处理中/.test(t);
    if(ux&&actions.length===1&&reason.length===1&&lines.indexOf(reason[0])>lines.indexOf(actions[0]))out.complaintClosed="DISPLAYED";
    else if(ux&&actions.length===1&&reason.length===0&&lines.slice(lines.indexOf(actions[0])+1).some(l=>/^(?:[\u4e00-\u9fff]{1,5}喵)?(?:评价|评分)$/.test(l))&&!/点击|请确认|按钮|是否确认/.test(t))out.complaintClosed="LABEL_WITH_RATING";
    if(ux&&reason.length===1&&actions.length===1&&lines.indexOf(reason[0])>lines.indexOf(actions[0]))out.closureReason=reason[0].includes("终止继续投诉")?"STOPPED":"SELF_REPORTED_RESOLUTION";
    if(out.closureReason===U)flag("NO_UNAMBIGUOUS_REASON");
    if(/未确认完成|未完成|尚未完成|撤销确认完成/.test(t)||reason.length>1||actions.length>1){
      out.complaintClosed=out.closureReason=U;flag("CONFLICTING_UI")
    }
    const claims=[];
    const contested=/未充值|没有充值|充值未成功|并未付款|举例|假设|只是示例|充值失败|从未充值|更正金额|并未扣款|未扣款|没有扣款|未支付|未付款|没有支付|没有付款|没付款|没支付|没扣款|投诉要求[;\n](?:充值|付款)/.test(t);
    if(contested)flag("CONTESTED_CLAIM");
    for(const l of lines){
      if(/没|不|未|退|要求|如果|假如|预计|拟|需要|还需|吗|[?]|充值失败|取消|申请|尚欠|计划|应付|待付|待充/.test(l))continue;
      const m=l.match(/^(?:累计|合计|本人已|共计|已)?充值(?:共计|累计|合计)?(\d{1,7}(?:\.\d{1,2})?)元(?:RMB)?[。.]?$/i);
      if(m)claims.push(fen(m[1]));
    }
    if(!contested&&claims.length===1)out.claimFen=claims[0];
    // Compare native OCR timeline only when the *same* case ID anchors both views.
    const raw=clean(secondPass===undefined?txt:secondPass);
    const anchors=unique(Array.from(raw.replace(/[ \t]+/g,"").matchAll(/(?:^|[^\d])(1\d{10})(?!\d)/g),x=>x[1]));
    if(anchors.length!==1||anchors[0]!==out.caseId){flag("NO_TIME_JOIN");return out}
    const dates=[];if(/(?:^|[^\d])(?!20)\d{4}-\d\d-\d\d \d\d:\d\d:\d\d/.test(raw))flag("BAD_DATE");
    for(const row of raw.split(/[;\n]/)){
      const m=row.trim().match(/^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})$/);if(!m)continue;
      const iso=m[1].replace(" ","T")+"Z", d=new Date(iso);
      if(!/^20\d\d-/.test(iso)||isNaN(+d)||d.toISOString().slice(0,19)!==iso.slice(0,19)){flag("BAD_DATE");continue}
      dates.push(m[1]);
    }
    const pairs=dates.filter((v,i)=>i>0&&dates[i-1]===v);
    if(ux&&out.complaintClosed==="DISPLAYED"&&pairs.length===2&&pairs[0]<pairs[1]&&dates.every((v,i)=>!i||dates[i-1]<=v)&&dates[dates.length-1]===pairs[1]&&dates.filter(x=>pairs.includes(x)).length===4){
      out.timeCandidates=pairs;flag("TIME_BY_LAYOUT_ONLY")
    } else flag("NO_UNIQUE_TIME_PAIR");
    return out;
  }
  if(/补充投诉|投诉要求|退款成功|退款中|退款到账|已退回|退款已|退款失败|交易成功|支付成功|交易单号/.test(t)){out.type="RECORD";flag("UNVERIFIED_RECORD");return out}
  const fee=/首充|充值|钻石余额|余额不足|聊天券|扣除|玫瑰\/[条句]|付费|[¥]|元\/[条月]|RMB\d+\/月/.test(t);
  if(fee)out.type="FEE_CONTEXT";
  if(/余额不足|免费聊天次数已用完|钻石不足|聊天券不足/.test(t))flag("QUOTA_MENTION");
  if(/免费领钻石|免费赚钻石|互关后免费|免费用户|免费配额/.test(t))flag("FREE_OPTION_MENTION");
  if(/立[即刻]成为玩伴|组玩伴/.test(t))flag("COMPANION_UI");
  if(/首充/.test(t))flag("FIRST_TOPUP_UI");
  if(/不收取任何费用/.test(t))flag("NO_CHARGE_STATED");
  if(/(?:吗|么)[?？]|[?？]/.test(t))flag("QUESTION_PRESENT");
  const free=t.match(/可免费体验(\d{1,3}(?:\.\d+)?)分钟/);
  if(free)out.trialMinutes=Number(free[1]);
  const price=t.match(/(\d{1,4})玫瑰\/[条句]/);
  if(price)out.rate={qty:+price[1],unit:"ROSE",per:"message"};
  const ui=/首充大礼包|首充特惠|充值钻石|玫瑰充值/.test(t);
  const balances=Array.from(t.matchAll(/(?:^|[;\n])余额:(\d{1,8})(钻石|玫瑰)(?=[;\n]|$)|(?:^|[;\n])(\d{1,8})[;\n](钻石|玫瑰)余额(?=[;\n]|$)/g));
  const bal=balances.length===1?balances[0]:null;
  if(ui&&balances.length>1)flag("MULTIPLE_BALANCES");
  if(ui&&bal)out.balance={qty:+(bal[1]||bal[3]),unit:(bal[2]||bal[4])==="玫瑰"?"ROSE":"DIAMOND"};
  const discounts=[];
  if(ui)for(let l of lines){
    const ds=Array.from(l.matchAll(/立减(\d+(?:\.\d{1,2})?)元/g));
    if(ds.length){for(const d of ds)discounts.push(fen(d[1]));l=l.replace(/[,]?立减\d+(?:\.\d{1,2})?元$/,"")}
    const m=l.match(/^(\d{1,8})(?:\+(\d{1,8}))?(玫瑰|钻石|印币|米豆)(?:¥(\d{1,7}(?:\.\d{1,2})?)元?|(\d{1,7}(?:\.\d{1,2})?)元)$/);
    if(m){out.offers.push({fen:fen(m[4]||m[5]),qty:+m[1],extra:m[2]?+m[2]:null,unit:({"玫瑰":"ROSE","钻石":"DIAMOND","印币":"YIN","米豆":"MI"})[m[3]]});continue}
    const single=l.match(/^¥(\d{1,7}(?:\.\d{1,2})?)$/);
    if(single)out.offers.push({fen:fen(single[1]),qty:null,extra:null,unit:U});
  }
  if(discounts.length===1)out.discountFen=discounts[0];
  if(discounts.length>1)flag("MULTIPLE_DISCOUNTS");
  if(!ui){
    const m=t.match(/(?:^|[^\d.])(?:RMB(\d{1,6}(?:\.\d\d?)?)|(\d{1,6}(?:\.\d\d?)?)元)\/(月|条)/i);
    if(m&&!/立减|立省|节省|减免|优惠券/.test(t))out.rate={fen:fen(m[1]||m[2]),unit:"CNY",per:m[3]==="月"?"month":"message"};
  }
  function personalTerm(x) {
    const amount="(?:(?:[1-9][0-9]{0,6}(?:[.][0-9]{1,2})?|0[.](?:[1-9][0-9]?|0[1-9])|[一二两三四五六七八九十百千]{1,8})(?:元|块钱?|米豆|钻石|玫瑰))?";
    const payment="(?:充(?:值)?|付(?:款)?|转(?:账)?|送(?:我)?礼物|刷(?:个)?礼物|送礼)"+amount+"(?:送礼|刷礼物)?";
    const bridge="(?:之后|以后|后|了)?[,]?(?:我|你|我们)?(?:就|才|才能|就能|才会|就会|才可以|即可|就可以)";
    const reward="(?:给你|跟你|和你|把我的|给我)?(?:加(?:你|我|个)?(?:微信|私人联系方式)|添加微信|发(?:我的|私人|本人|私密)照片|线下见面|见面|做你女朋友|处对象)";
    return new RegExp("(?:先|必须|只有|需要|要先|^|你|请|,)(?:给我)?"+payment+bridge+reward).test(x);
  }
  // Do not turn a warning/example into an instruction. Keep alternative fees
  // distinct from membership denial. Do not concatenate unrelated OCR lines.
  const warning=/反诈|防骗|诈骗|防范|骗术|骗局|警惕|示例|举例|例子|教程|警示|宣传案例|谨防|小心|提醒|勿信|举报|聊天记录示范|转述|谣言|说法|冒充|如果有人|听说|[“”「」"]/;
  if(warning.test(t))flag("ATTRIBUTION_REVIEW");
  let priorHeading=false;
  for(const line of t.split(/[;\n。!]+/)){
    const blocked=priorHeading||warning.test(line);
    priorHeading=warning.test(line)&&(/[:：]$/.test(line)||/示例|例子|防骗话术|反诈提示$|风险提示$/.test(line));
    if(blocked)continue;
    let x=line.replace(/[,](?:行|可以|好|没问题|知道了)(?:吗|么|吧|不)[?]?$/,"");
    if(/[?]|吗|么|怎么|为何|为什么|是否|难道|凭什么|哪怕|即使|就算|假设|如果有人/.test(x))continue;
    const parts=x.split(/,?(?:但(?:是)?|不过|只是|可还是|然而)/);
    if(parts.length===2&&/^(?:你|我|这个|这里)?(?:可以)?(?:不需要|不用|无需|不必|不买|不开|不要|不收|不想)(?:开通|买|购买|办|订|充|开|交)?(?:会员费?|年费|月费|礼物|服务费|VIP|手续费)[,]?$/i.test(parts[0]))x=parts[1];
    if(/不|没|无需|别|勿|未|拒绝|无法|并非|莫要|被|取消|禁止|从来没|反对/.test(x))continue;
    if(personalTerm(x)){
      flag("PERSONAL_CONDITION_CANDIDATE");out.action="PAUSE";out.type="CONDITIONAL_TEXT";
    }
  }
  if(!out.offers.length&&!out.rate&&!free&&out.flags.every(x=>x==="QUESTION_PRESENT"))flag("INSUFFICIENT_TEXT");
  return out;
}


// Rejoin at most two lines only when they form an entire, known closure label.
// Do not merge messages, arbitrary numbers, dates or table cells.
function foldLabel(x){
  if(typeof x!=="string"||x.length>32000)return "";
  const label=/^消费者已自主确认完成,?原因为(?:终止继续投诉|投诉已得到解决)[。.]?$/;
  const lines=x.normalize("NFKC").split(/\r?\n/),out=[];
  for(let i=0;i<lines.length;i++){
    const a=lines[i].replace(/[ \t]/g,""),b=(lines[i+1]||"").replace(/[ \t]/g,"");
    if(a.startsWith("消费者已")&&b&&!label.test(a)&&label.test(a+b)){
      out.push(a+b);i++;
    }else out.push(lines[i]);
  }
  return out.join("\n");
}
// R6 layer. One OCR text at a time. No inference of payment, identity or safety.
// Link only two explicit edges through the same metric in a single clause.
// Multiple actions or alternative paths still require checking the actual rule.
function meterCondition(t){
  if(/反诈|防骗|诈骗|警惕|举例|示例|如果有人|勿信|谨防|骗局|别信|提醒|不要|未必|[?]/.test(t))return null;
  for(let piece of t.split(/[;\n。!]/)){
    if(piece.length>250||/不|没|免|无须|无需|别|勿|未|拒绝|取消|禁止|也能|照样|吗|能否|是否|或者|也可以|任选|上次|上笔|另一笔|另一个|他人代付/.test(piece))continue;
    const x=piece.replace(/[“”「」"']/g,"");
    const nouns=[...new Set(x.match(/亲密度|恋爱值|CP值|亲密值|心动值|亲密等级/ig)||[])];
    if(nouns.length!==1)continue;
    const metric=nouns[0];
    const gain="(?:提升|提高|增加|涨|累积|积攒)";
    const spend="(?:充值|充钱|送礼物?|刷礼物?|打赏|付费)";
    const reward="(?:加微信|添加微信|见面|线下见面|私下见面|获得联系方式|(?:显示|交换|解锁)(?:主播|对方|私人)?(?:联系方式|微信号|手机号))";
    const edge1=new RegExp(spend+"(?:以|来|去|能|可以|就能|才能|后|用来)?"+gain+metric);
    const edge2=new RegExp(metric+"(?:达标|达到[0-9]+|够了|足够|到[0-9]+级)?(?:平台)?(?:才|才能|才会|方可|即可|就能|才可以)"+reward);
    const a=edge1.exec(x), b=edge2.exec(x);
    if(!a||!b)continue;
    // Share a single metric token, or permit only a subject-free connector
    // between two occurrences. Same name alone cannot identify a recipient.
    if(/(?:给|对|和|跟|与)[^,，]{1,9}(?:送礼|刷礼|打赏)/.test(x)&&
       /(?:另|换|[甲乙丙丁]|[A-Za-z]号|和.{1,8}的|跟.{1,8}的)/.test(x.slice(a.index+a[0].length)))continue;
    const forward=a.index+a[0].length;
    if(b.index===forward-metric.length)return "METER_PATH";
    if(b.index>=forward&&/^(?:,?(?:等到|等|然后|当|只有)?)$/.test(x.slice(forward,b.index)))return "METER_PATH";
    if(a.index>=b.index+b[0].length){
      const gap=x.slice(b.index+b[0].length,a.index);
      if(/^(?:、(?:见面|线下见面|加微信))?(?:为由)?,?(?:诱使|引导|要求|让|需要|请)?(?:被害人|消费者|用户|你)?(?:持续|不断|反复|先)?$/.test(gap))return "METER_PATH";
    }
  }
  return null;
}
function reviewTerms(input) {
  const folded=foldLabel(input);
  const split=/下一张(?:截图|图片|照片|图)|(?:^|[\n;])[-= ]*(?:截图|图片|照片|第)\s*[二三四五六七八九2-9]\s*(?:张|[:=\-]|$)/m.test(folded);
  const badMetadata=/(?:^|\n)OCR:/i.test(folded)&&folded.split("\n").some(l=>l.trim()&&!/^(?:OCR|Caption|PhotoCategory|Summary|Query|Topic|Source|Subtopic):/i.test(l));
  const v=scanScreen(split||badMetadata?"":folded);
  const out={route:"REVIEW",why:"INSUFFICIENT",scope:[],possibleCounts:[],risk:"UNKNOWN",trigger:"UNKNOWN",screen:v};
  const end=(route,why)=>{
    out.route=route;out.why=why;
    v.action=route==="PAUSE"?"PAUSE":"REVIEW"; // conservative legacy advice, separate from terms recognition
    if(route==="PAUSE")out.risk="PAUSE";
    return out;
  };
  if(v.flags.some(x=>x==="NO_SINGLE_TEXT"||x==="MULTIPLE_SCREENS"))return end("REVIEW","BAD_INPUT");
  if(["COMPLAINT","DASHBOARD"].includes(v.type))return end("OUT_OF_SCOPE",v.type);
  const raw=folded.replace(/[ \t]+/g,"");
  const m=raw.match(/(?:^|\n)OCR:([^\n]*)/i);
  const t=m?m[1]:raw;
  if(/(?:^|[;\n,])(?:付款成功|支付失败|退款处理中|退款审核中|退费处理中)(?:[;,。\n!]|$)/.test(t)||/(?:订单状态|交易状态|退[费款]状态|售后状态)[:;,]?(?:已申请|退款申请中|退款处理中|退款待到账|退款审核中|退款待处理|已完成|处理中|待支付|待付款|未支付|已支付|已退款|支付失败)/.test(t)){
    v.type="RECORD";
  }
  if(v.type==="RECORD"){
    // A receipt does not neutralise a second explicit request. Do not join rows.
    if(!/警惕|防骗|反诈|请勿|举例|示例|冒充|别信|历史|上次|曾经|之前|刚才|当时|事后|截图示范|不需要|不用/.test(t)){
      for(const row of t.split(/[;\n。!]+/)){
        if(!/^(?:请|还得|请你|你|需要)?(?:再|先|另|另外|还要|还需|继续|补)(?:先)?(?:[付送充转刷]|支付|打赏)/.test(row))continue;
        const ask=row.split(/[,](?:支付|付款|交易)成功后/)[0];
        if(/[?]|吗|是否|历史|已付款|已支付|已扣款|[“”「」"']/.test(ask))continue;
        if(!/付款成功|退款|交易成功|支付成功|订单状态|交易单号|退费|交易状态|售后状态|已退回|投诉|审核通过|退回|已支付|支付失败|已完成|处理中|待付|未支付/.test(ask)&&scanScreen(ask.replace(/^(?:请|还得|请你|你|需要)?(?:再|先|另|另外|还要|还需|继续|补)(?:先)?/,"先")).action==="PAUSE")return end("PAUSE","ADDITIONAL_REQUEST");
      }
    }
    return end("OUT_OF_SCOPE","RECORD");
  }
  const flag=x=>v.flags.includes(x);
  if(/(?:免费聊天次数已用完|聊天券不足|钻石不足)/.test(t)&&/(?:立即充值|马上充值|继续聊天将扣除)/.test(t))out.trigger="QUOTA_PROMPT";
  else if(/余额不足,?是否充值/.test(t)&&/取消/.test(t)&&/确定/.test(t))out.trigger="BALANCE_DIALOG";
  else if(flag("FIRST_TOPUP_UI")&&/确认支付/.test(t))out.trigger="CHECKOUT_OFFER";
  else if(v.offers.length)out.trigger="PRICE_LIST";
  else if(v.trialMinutes!==null)out.trigger="TRIAL_NOTICE";
  else if(flag("COMPANION_UI"))out.trigger="INVITE_ONLY";
  const rows=t.split(/[;\n]+/).filter(Boolean);
  // Require a repeated alternating block anchored to the offer header.
  // Never infer unit, bonus or verified quantity from unlabeled adjacent numbers.
  if(flag("FIRST_TOPUP_UI")&&v.offers.length>=2&&v.offers.length<=12&&
     v.offers.every(p=>p.qty===null)&&!v.balance&&!/余额|倒计时|订单|单号|手机|编号|账号|折扣|立减|赠送|验证码/.test(t)){
    const i=rows.findIndex(r=>/^(?:首充特惠|首充大礼包)$/.test(r));
    const a=rows.slice(i+1).filter((x,j)=>j!==0||x!=="首充特惠");
    const n=v.offers.length;
    if(i>=0&&a.length>=2*n&&a.slice(2*n).every(x=>!/^\d|¥/.test(x))&&a.slice(0,2*n).every((x,j)=>j%2?/^¥\d{1,6}(?:\.\d\d?)?$/.test(x):/^[1-9]\d{0,4}$/.test(x))){
      const z=v.offers.map((p,j)=>({adjacent:+a[2*j],fen:p.fen,unit:"UNKNOWN"}));
      if(z.every((p,j)=>p.fen>0&&(!j||(p.fen>z[j-1].fen&&p.adjacent>z[j-1].adjacent))))out.possibleCounts=z;
    }
  }
  const context=/反诈|防骗|诈骗|骗局|冒充|警惕|谨防|勿信|聊天记录示范|提醒|假设|举例|示例|教程|如果有人|举报|不要相信|不可信|假的|谣言|曾经|事后|当时|已付款|已扣款|已支付|别信|骗人|请勿|以防|辨别|不要上当|切勿/.test(t);
  const question=/[?]|是否|能否|怎么|为什么|为啥|可以吗|行吗|是不是|(?:吗|么)(?:[;,。!]|$)/.test(t);
  const personal=/微信|私聊|加好友|加我|见面|拍拖|相亲|约会|私信|交往|加你|网恋|奔现|联系方式|私照|照片给你|私人|交友|玩伴|女朋友|男朋友|恋爱|聊天|牵手|处对象|亲密度|加V|加微|加群|约见|线下|私下|交个朋友|给你发|视频通话|搭讪|缘分|对象|交朋友|陪你|陪我|手机号码?|电话号|联络|私号|加QQ|通讯录|相处|谈朋友|约你|CP值/i;
  const solicitation=/礼物|送礼|打赏|刷[个]?礼|米豆|钻石|玫瑰|送火箭|红包|转账|充值|收款码|扫码|私付|代付|私账|垫付|补款|给我钱|加钱|解锁|返利|返现|保证金|押金|手续费|验证码|银行卡|提现|首充|现金余额|余额不足|免费体验|回款|赠金|支付链接|付款码|https?:|二维码|(?:付|转|给我|充)(?:给?[我她他])?[零一二两三四五六七八九十百千.\d]+(?:元|块)/;
  const denied=/不|别|勿|无需|未|没|拒绝|无须|禁止|免于|无关|假如|哪怕|即使|并非|无法|除非/;
  const quote=/[“”「」‘’"']|声称|宣称|转述|听说|据说|表示|要求我|告诉我|她说|他说|对方说|说只要|说先/;
  // A clear exchange inside a reported sentence is an indicator only.
  // Never rewrite quotations into a verified instruction or identify a speaker.
  if(!context&&meterCondition(t))return end("PAUSE","METER_PATH");
  if(!context&&!/(?:^|[;\n])(?:不要|别|不必|不需要|不用|无须|无需|不可以|不能|拒绝|不建议|请勿)[:;,\n]/.test(t)){
    for(const segment of t.split(/[;\n。!]+/)){
      const row=segment.replace(/^(?:你|这里)?(?:不必|不用|无需|不需要)(?:开通|办|办理|买|购买)?(?:会员费?|年费|服务费|月费),(?=先|请先|你先)/,'');
      if(!row||/^(?:我(?:给你|给他|给她)?(?:转|付|充|送|刷)|我愿意|我打算)/.test(row)||/[?]|是否|能否|怎么|为什么|吗|么/.test(row)||denied.test(row))continue;
      const pay=/(?:刷|送|打赏)(?:给)?(?:我|你|她|他)?(?:一?个|点|个小|份)?(?:礼物|火箭|鲜花|玫瑰|红包)|送礼|(?:开通|购买|办(?:理)?|开)(?:付费|平台|VIP|月度|年度)?会员|(?:转账?|充(?:值)?|支付|付(?:款)?|打赏)(?:给?[我他她])?(?:[1-9]\d{0,6}(?:\.\d{1,2})?|0\.(?:[1-9]\d?|0[1-9])|[一二两三四五六七八九十百千]+)(?:元|块钱?|钻石|米豆|玫瑰)/;
      const z=pay.exec(row);
      if(!z)continue;
      const suffix=row.slice(z.index+z[0].length);
      const link=/^(?:之后|以后|后|了)?,?(?:我|我们|你|她|他)?(?:才|就|就可|才能|即可|可以|就能|才会|才可以|就可以|就有机会|就会)(?:和你|跟你|给你|给我|跟我|和我|告诉你|告诉我|与主播|与我|和她|跟她|与她|把我的)?(?:加(?:我|你|个)?(?:微信|好友)|添加微信|见面|线下见面|发(?:我的|本人|私人|私密)照片|做你女朋友|处对象|奔现|网恋|交换联系方式|给联系方式|拿到联系方式|获得联系方式|(?:我的|本人)?(?:手机号(?:码)?|私人电话|电话号)|做你(?:对象|男朋友)|跟你谈恋爱)/;
      if(link.test(suffix)&&!/^(?:我|本人)(?:要|想|先|能|可以|愿意)/.test(row)&&(!z[0].includes("会员")||!/免费|不收费|免单|试用|赠送会员/.test(row)))return end("PAUSE",quote.test(row)?"REPORTED_EXCHANGE":"PERSONAL_EXCHANGE");
    }
    if(v.action==="PAUSE"&&!quote.test(t)&&!/(?:^|[;\n])(?:我|本人)(?:要|想|先|能|可以|愿意)/.test(t)&&!/(?:^|[;\n])我(?:给你|给他|给她)?(?:转|付|充|送|刷)/.test(t))return end("PAUSE","PERSONAL_EXCHANGE");
  }
  if(flag("COMPANION_UI"))return end("REVIEW",flag("QUOTA_MENTION")?"COMPANION_AND_PROMPT":"COMPANION_ONLY");
  if(v.offers.length||flag("FIRST_TOPUP_UI"))return end("REVIEW","OFFER");
  if(v.trialMinutes!==null)return end("REVIEW","TRIAL");
  if(flag("QUOTA_MENTION"))return end("REVIEW","QUOTA");
  if(context||quote.test(t)||flag("ATTRIBUTION_REVIEW"))return end("REVIEW","ATTRIBUTION");
  if(question)return end("REVIEW","QUESTION");
  if(personal.test(t)||solicitation.test(t))return end("REVIEW","MIXED");
  // Require a service object plus local fee evidence. No blanket free/safe claim.
  const subject=/资费|套餐|消息|短信|通信费|电话费|话费|每用户|免费配额|流量|宽带|云存储|\d(?:GB|TB)|会员|电子相片|证件照|复印|打印|文印|扫描|图书馆|图书|租车|租用|停车|公交|地铁|票价|门票|租金|每人次|服务费|借阅|快递|运费|寄递|挂号|水费|电费|用电|燃气|公共交通|服务由|场馆|明码标价|讲解|场次|收费标准|租赁|阅览|公共服务|报刊|月租/i;
  const price=/(?:^|[^\d.\-])(?:RMB\d{1,6}(?:\.\d{1,2})?|[¥]\d{1,6}(?:\.\d{1,2})?|\d{1,6}(?:\.\d{1,2})?元)\/(?:人次|分钟|小时|月|天|日|年|次|条|份|张|件|公里|人|页|度|吨|GB)(?![A-Za-z\d])/i;
  const free=/(?:不收取(?:任何)?费用|免收(?:服务费|手续费|费用|票费|停车费)|免费(?:提供|租用|开放|借阅|使用|入场|参观|乘坐)|(?:扫描|接收|入场|借阅|参观|停车|小时内|分钟内)免费)/;
  const fixed=/(?:收费标准|票价|资费标准|每(?:分钟|小时|次|人|张|月|条|年|人|场|件)|收取|收费|单价|租金)(?:为|是|:|收取|人民币|按|均为){0,3}\d{1,6}(?:\.\d{1,2})?元(?![.\d])|为收费服务/;
  if(t.length>500||/不(?:是|再|要|能|可|应|按|只|仅|会|用|等于|需要)|非免费|并非|未|取消收费|不免费|没有|没收|不收取任何费用.{0,5}(?:是假的|不实)|错误|作废|原价|涨至|已过期|暂停|终止|退款|退费|缴费成功|扣费成功|到账|转给|付给|打款|汇款|单号|登录密码|代扣|收款|代收/.test(t))return end("REVIEW","CONFLICT");
  const parts=t.split(/[;\n。!]/).filter(Boolean);
  // Bare fee/free contradictions with the same subject are not a tariff schedule.
  if(/\d(?:\.\d+)?元/.test(t)&&/(?:^|[,;。\n])(?:停车|公交|地铁|门票|短信|话费|会员|套餐|图书|快递|借阅|复印|打印|租用|宽带)?(?:均|纯|全程|完全|全部|当天)?(?:免费|免收费用|不收费)(?:$|[,;。\n!])/.test(t))return end("REVIEW","CONFLICT");
  const tagged=parts.filter(p=>subject.test(p)&&(price.test(p)||free.test(p)||fixed.test(p)));
  // Permit a wrapped tariff line only within a short service card.
  const wrapped=parts.length<=3&&parts.some((p,i)=>i>0&&subject.test(parts[i-1])&&price.test(p)&&p.length<=24);
  if(!tagged.length&&!wrapped)return end("REVIEW","NO_BOUND_TERMS");
  if(price.test(t))out.scope.push("UNIT_RATE");
  if(fixed.test(t))out.scope.push("SCHEDULE");
  if(free.test(t))out.scope.push("LIMITED_FREE");
  if(/赠送|赠费|赠话费|优惠|减免|折扣/.test(t))out.scope.push("PROMOTION");
  if(/服务由|服务商|第三方/.test(t))out.scope.push("PROVIDER_LIMIT");
  if(/发送/.test(t)&&/接收/.test(t))out.scope.push("DIRECTION");
  return end("TERMS","SERVICE_TERMS");
}
function showLocal(t) {
  const result=reviewTerms(t);
  const v=result.screen;
  const has=f=>v.flags.indexOf(f)>=0;
  const money=x=>(x/100).toFixed(2).replace(/\.00$/,"")+"元";
  const units={ROSE:"玫瑰",DIAMOND:"钻石",YIN:"印币",MI:"米豆"};
  let lines=[];
  if(has("NO_SINGLE_TEXT")||has("MULTIPLE_SCREENS"))return "请只传入一张已脱敏截图提取的文字。多张需逐张处理。";
  if(result.route==="PAUSE"){
    lines.push("建议先别付款或送礼。请核对说话人和前后文。");
    lines.push(({
      METER_PATH:"文字把消费、关系数值和私人联系串在一起。核对是否有非付费途径，别为达标追加充值。",
      REPORTED_EXCHANGE:"转述里提到用消费换私人交往。先核实原话，不能据此认定有人正在索款。",
      ADDITIONAL_REQUEST:"存在用另一笔付款换私人联系的表述。请把旧订单和新要求分开。",
      PERSONAL_EXCHANGE:"文字可能把付款或送礼作为私人联系或见面的条件。"
    })[result.why]||"请核对具体付款条件。");
  }else if(result.route==="TERMS"){
    lines.push("读到了服务收费或免费条款，交易安全性未知。");
    const hints={UNIT_RATE:"有按单位标出的费率，核对适用对象和计费单位。",SCHEDULE:"有资费说明，按项目核对。",LIMITED_FREE:"免费的范围有限，请核对具体项目。",PROMOTION:"赠送或折扣有条件，未从标价中扣除。",PROVIDER_LIMIT:"免收声明只适用于列明的提供方，其他服务可能收费。",DIRECTION:"发送和接收分别计费，注意各自的免费范围。"};
    for(const scope of result.scope)if(hints[scope])lines.push(hints[scope]);
    if(v.rate&&v.rate.unit==="CNY")lines.push("读到一处标价 "+money(v.rate.fen)+"/"+(v.rate.per==="month"?"月":"条")+"，可能还有其他档位。");
  }else if(v.type==="DASHBOARD"){
    const d=v.dashboard;
    lines.push(d?"甜丸APP近"+d.days+"天，投诉"+d.complaints+"，已回复"+d.replied+"，已完成"+d.completed+"。":"无法分清各行统计，请看原图。","不能据此推断退款数或逐案名单。");
  }else if(v.type==="COMPLAINT"){
    lines.push(v.complaintClosed==="DISPLAYED"?"页面有确认完成及原因文字。":v.complaintClosed==="LABEL_WITH_RATING"?"看到了确认完成和评价标签，缺少明确的完成原因。":"无法确认结案状态。");
    if(v.complaintClosed!=="LABEL_WITH_RATING")lines.push(({STOPPED:"消费者终止继续投诉。",SELF_REPORTED_RESOLUTION:"消费者表示问题已解决。"})[v.closureReason]||"未可靠读出完成原因。");
    if(v.claimFen!==null)lines.push("自述充值额候选 "+money(v.claimFen)+"，请核对原文。");
    if(v.timeCandidates.length)lines.push("按页面排版推测有两组时间，请看原图确认。");
    if(has("BAD_DATE"))lines.push("有异常日期，未自动修正。");
    if(has("CHECK_ASSIGNED_LABEL"))lines.push("分配商家文字需人工核对。");
    lines.push("完成或评分不能证明退款到账。");
  }else if(v.type==="RECORD"){
    lines.push("记录需另核对原订单、退款状态和实际入账。");
  }else{
    if(result.trigger!=="UNKNOWN")lines.push(({QUOTA_PROMPT:"次数或余额不足与充值入口同时出现。先看免费选项，不要为继续聊天急着付钱。",BALANCE_DIALOG:"看到了余额不足的充值确认框。无法确定是哪一步触发，先取消。",CHECKOUT_OFFER:"首充礼包和确认支付同时出现。先核对后续费用。",PRICE_LIST:"显示的是报价。不要把标价当作扣款。",INVITE_ONLY:"读到玩伴邀请，未读到相关价格。",TRIAL_NOTICE:"留意试用结束后的收费。"})[result.trigger]);
    else if(result.why==="QUESTION")lines.push("这段文字含有问题，不能从提问推断已经扣费或已存在付款条件。");
    else if(has("INSUFFICIENT_TEXT"))lines.push("文字不足，无法判断收费条件。请核对被裁切或漏读的部分。");
    else lines.push("请核对收费条件。此结果不能证明交易安全。");
    if(has("COMPANION_UI")&&result.trigger!=="INVITE_ONLY")lines.push("有玩伴入口，未据此推断加好友必须付费。");
    if(has("QUOTA_MENTION")&&result.trigger==="UNKNOWN")lines.push("文字提到余额或次数不足，需看是否只是提问。");
    if(result.why==="CONFLICT")lines.push("有冲突或限制文字，请核对相应服务和生效时间。");
    if(has("FREE_OPTION_MENTION"))lines.push("有免费选项或额度的描述，请核对限制。");
    if(has("NO_CHARGE_STATED"))lines.push("文字提到免收费，请核实适用项目。");
    if(has("FIRST_TOPUP_UI"))lines.push("出现首充促销，不表示已经付款。");
    if(has("ATTRIBUTION_REVIEW"))lines.push("可能含提醒、引语或转述，请检查来源。");
    if(v.trialMinutes!==null)lines.push("免费体验标示 "+v.trialMinutes+" 分钟。");
    if(v.balance)lines.push("页面余额 "+v.balance.qty+units[v.balance.unit]+"，来源未知。");
    if(has("MULTIPLE_BALANCES"))lines.push("有多处余额，未合并。");
    if(v.rate)lines.push("标示费率 "+(v.rate.unit==="CNY"?money(v.rate.fen):v.rate.qty+units[v.rate.unit])+"/"+(v.rate.per==="month"?"月":"条")+"。");
    if(v.offers.length)lines.push("可读报价 "+v.offers.map(x=>(x.qty===null?"":x.qty+(x.extra===null?"":"+"+x.extra)+units[x.unit]+" ")+money(x.fen)).join("、")+"。");
    if(result.possibleCounts.length)lines.push("价格旁的数字 "+result.possibleCounts.map(p=>p.adjacent+" ↔ "+money(p.fen)).join("、")+"。币种、数量与赠送关系待核。");
    if(has("MULTIPLE_DISCOUNTS"))lines.push("有多档优惠，不能直接抵扣。");
    if(v.discountFen!==null)lines.push("标示优惠 "+money(v.discountFen)+"，适用条件待核。");
  }
  lines.push("仅核对文字。收款商户、付款与退款到账均未核实。");
  return lines.join("\n");
}


// R7. Keep input data inside this invocation. No OCR metadata or raw IDs in the result.
function r7Text(v){
  if(typeof v!=="string"||!v.trim()||v.length>32000)return null;
  const t=v.normalize("NFKC").replace(/\r\n?/g,"\n").trim();
  if(/^(?:file:|https?:|\/private\/|\/var\/)|(?:^|\n)\s*(?:OCR|Caption|Summary|PhotoCategory|Query|Topic|Source|Subtopic):|下一张(?:截图|图|照片)|[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/im.test(t))return null;
  return t;
}
function r7Summary(route,why,extra){
  return Object.assign({route,why,risk:route==="PAUSE"?"PAUSE":"UNKNOWN",payment:"UNKNOWN",refundCredit:"UNKNOWN",merchant:"UNKNOWN",commission:"UNKNOWN",reason:"UNKNOWN"},extra||{});
}
// Only OCR blocks containing the full key AND workflow cues are eligible.
// A common ID is a case anchor, never a guarantee of image origin or authenticity.
function r7Case(raw){
  const t=raw.replace(/[ \t]/g,""), ids=Array.from(t.matchAll(/投诉编号[:#]?(\d{11})(?!\d)/g));
  if(ids.length!==1||(t.match(/投诉编号/g)||[]).length!==1||/展示近\d+天|撤销(?:投诉|确认|完成)|取消(?:投诉|确认|完成)|已撤销|未确认完成|尚未完成|(?:点击|点选|选择|按下|请|尚未|尚未点|未点击|还没|已取消|撤回|不再|不是|是否).{0,5}确认完成|确认完成(?:按钮|[?]|后可)|取消确认完成|未完成|示例|模板|伪造|假设|多个案件/.test(t.replace(/[;\n]/g,'')))return null;
  const rows=t.split(/[;\n]+/).filter(Boolean);
  const by=rx=>rows.map((v,i)=>rx.test(v)?i:-1).filter(i=>i!==-1);
  const audit=by(/^(?:黑猫消费者服务平台)?审核通过$/),assigned=by(/^(?:黑猫消费者服务平台)?商家处理中$/);
  const done=by(/^(?:[\u4e00-\u9fff]{1,6}喵)?确认完成$/);
  const rating=by(/^(?:[\u4e00-\u9fff]{1,6}喵)?(?:评价|评分)$/);
  if([audit,assigned,done,rating].some(v=>v.length!==1)||!(audit[0]<assigned[0]&&assigned[0]<done[0]&&done[0]<rating[0]))return null;
  if(rows.findIndex(s=>s.includes("投诉编号"))>=audit[0])return null;
  const targets=rows.filter(x=>/^已分配商家/.test(x));
  if(targets.length>1)return null;
  const seg=rows.slice(done[0]+1,rating[0]);
  const times=seg.filter(v=>/^20\d\d-\d\d-\d\d\d\d:\d\d:\d\d$/.test(v));
  if(times.length>1)return null;
  if(times.length){
    const date=times[0].slice(0,10)+"T"+times[0].slice(10)+"Z";
    const x=new Date(date);
    if(!Number.isFinite(+x)||x.toISOString().replace(".000","")!==date)return null;
  }
  const reason=seg.filter(v=>!times.includes(v)).join("").replace(/[。.]$/,"");
  const reasonRx=/^消费者已自主确认完成,?原因为(终止继续投诉|投诉已得到解决)$/;
  const match=reason.match(reasonRx);
  const reasonCount=(t.replace(/[;\n]/g,"").match(/消费者已自主确认完成|终止继续投诉|投诉已得到解决/g)||[]).length;
  if((!match&&(reasonCount||reason))||(match&&reasonCount!==2)||seg.length>5)return null;
  return {key:ids[0][1],target:targets[0]||null,time:times[0]||null,
    reason:match?(match[1]==="终止继续投诉"?"STOPPED":"SELF_REPORTED_RESOLUTION"):"UNKNOWN"};
}
function r7Closure(full,enlarged,kind){
  const a=r7Case(full), b=enlarged===undefined?null:r7Case(enlarged);
  const reject=why=>r7Summary("REVIEW",why);
  if(!a||(!b&&enlarged!==undefined))return reject("UNBOUND_CASE");
  if(b&&(a.key!==b.key||(a.target&&b.target&&a.target!==b.target)||(a.time&&b.time&&a.time!==b.time)))return reject("CASE_MISMATCH");
  if(b&&a.reason!=="UNKNOWN"&&b.reason!=="UNKNOWN"&&a.reason!==b.reason)return reject("REASON_CONFLICT");
  const reason=a.reason!=="UNKNOWN"?a.reason:b?b.reason:"UNKNOWN";
  const evidence=reason==="UNKNOWN"?"NEED_ORIGINAL":a.reason!=="UNKNOWN"?"PRIMARY_TEXT":kind==="manual"?"TRANSCRIPTION_ONLY":"SECONDARY_TEXT";
  return r7Summary("OUT_OF_SCOPE","CLOSURE_LABEL",{reason,evidence,paired:!!b});
}
// Additional semantic slots. Test each utterance separately. No global keyword vote.
function r7Slots(t){
  if(t.length>1200||/[?？]|吗|能否|是否|为何|怎么|难道|反诈|举例|截图示范|警惕|骗局|提醒|谨防|诈骗|勿信|别信|不要|禁止|不可信|假的|虚假|谣言|千万别|切勿|拒绝|上次|上一笔|前一单|假设|如果有人|被骗|并未|没必要|已支付/.test(t))return null;
  const personal="(?:加(?:你|我|对方)?微信|(?:见面|线下见面|奔现|处对象|做你女朋友)|(?:交换|加上|添加|查看|获取|取得|提供|拿到|给出|告诉你|发给你|解锁)(?:我|她|对方|主播|美女|男方|女方|嘉宾|私人)?(?:的)?(?:联系方式|私人电话|手机号|微信号|微信))";
  const spend="(?:(?:完成|做完|做)?(?:[1-9][0-9]{0,2}|[两一二三四五六七八九十]+)次(?:打赏|送礼|充值)(?:任务)?|(?:送|刷|赠送|打赏)(?:虚拟|指定|一个|一份)?(?:礼物|鲜花|玫瑰)|刷礼|送礼|打赏|充值(?:金币)?|付费)";
  const negative=/没有|无需|不用|不必|别|不准|免于|没|无须|无关|不再|未|免付|拒付|并非|并不|不需要|不送|不充|不付|不能|不可以|不要求|不强制|不代表|无法|可选|任选|自愿|不会|即使|就算|或者|也能|否认|不一定/;
  const onward=new RegExp("^(?:你|请|你要|你得|需要|必须|只有|请你)?(?:先|再)?("+spend+")(?:后|之后|以后)?,?(?:我|你|平台)?(?:才会|才可|才可以|才能|方可|才|就能|就可以|即可)("+personal+")");
  const reverse=new RegExp("^(?:想要|想|若想|要想|为了|如需|要|你想|你要)?("+personal+"),?(?:就得|就要|才需要|得先|需要|需|必须|得|要)(?:先|再)?(?:不断|持续|一直|不停地|反复)?("+spend+")");
  for(let s of t.split(/[;\n。!]/)){
    if(!s||s.length>180||negative.test(s)||/["“”「」‘’]|之前|过去|客服热线|投诉|退款|(?:^|,)我(?:先|想|打算|愿意)/.test(s))continue;
    for(let unit of s.split(/、|,(?!才|就|方可|即可|我才|需要|必须|得|要)/)){
      const a=onward.exec(unit),b=reverse.exec(unit);
      const hit=a||b;
      if(!hit)continue;
      const tail=unit.slice(hit[0].length);
      if(tail&&!/^(?:哦|吧|啦|啊|呢|的|了|[.~…]+)$/.test(tail))continue;
      return r7Summary("PAUSE",a?"PAY_BEFORE_CONTACT":"CONTACT_REQUIRES_PAY",{direction:a?"spend_then_benefit":"benefit_requires_spend"});
    }
  }
  if(/联系方式|手机号|微信|送礼|送虚拟|恋爱|约会|见面|私下|充值|打赏|扫码|转账|赠送|收款|加我|售后|押金|退款|服务费|提现|返现|红包|折扣|原价|余额|银行|验证码|划扣|代付|支付|补款|返还|返款|承诺|好友/.test(t))return null;
  // A ticket schedule must be self-contained; do not trust a price with a stray second sentence.
  const table=t.match(/^(?:单次票|次票|票价|票务|门票|入场券|入场票|参观票)(?:价格|收费标准)?[:]?([^;\n。!]+)[。]?$/);
  if(table){
    const rows=table[1].split(/[、,]/),rates=[];
    for(let row of rows){
      const m=row.match(/^(?:校内|本校|本地|外地|本馆|校外)?(?:学生|职工|教工|教职工|成人|普通|儿童|老人|游客|团体|散客|会员|公众)?(?:票|价)?[:]?(\d{1,5}(?:\.\d{1,2})?)元\/(人次|人|次|张|场)$/);
      if(!m)return null;
      const a=m[1].split(".");
      rates.push({fen:Number(a[0])*100+Number(((a[1]||"")+"00").slice(0,2)),per:m[2]});
    }
    if(rates.length>0&&rates.length<=8)return r7Summary("TERMS","TICKET_SCHEDULE",{rates});
  }
  if(/^(?:一些|部分|本市|当地|该|本)?(?:国有|公共|公立|市级|公益性){0,3}(?:博物馆|图书馆|展览馆|纪念馆|美术馆|文化馆)(?:面向|向)?(?:公众|社会|市民|游客)?免费开放,?(?:实行|采取|出台|实施)?[“「"]?免费不免票[”」"]?(?:政策|制度|办法)?[。.]?$/.test(t))return r7Summary("TERMS","TICKET_REQUIRED");
  return null;
}

// R7.1: a scoped numerical condition yields a quote, never a transaction.
// Constraints deliberately require a single utterance and one explicit money marker.
function r71Threshold(s){
  if(s.length>150||/[;\n!?]|。.+|不要|上次|别|并非|反诈|警惕|警示|举例|据说|如果有人|骗局|示例|没|未|不|无需|拒绝|除非|可选|无须|即使|已付款|已充|退款|或者|任选|[“”"]/.test(s))return null;
  const n="(?:0|[1-9][0-9]{0,6})(?:[.][0-9]{1,2})?(?:万|千)?";
  function scale(x,money){
    const u=x.endsWith("万")?10000:x.endsWith("千")?1000:1;
    const a=(u>1?x.slice(0,-1):x).split(".");
    let scaled=(Number(a[0])*100+Number(((a[1]||"")+"00").slice(0,2)))*u;
    if(!Number.isSafeInteger(scaled)||scaled<=0||(!money&&scaled%100))return null;
    return money?scaled:scaled/100;
  }
  const contact="(?:添加|加|解锁|拿到|获取|交换|查看|提供)(?:女主播|男主播|主播|对方|女方|男方|我的|她的|他的|私人)?(?:的)?(?:微信号?|联系方式|手机号码?)";
  const need="(?:需要|需|要|必须|得|须)(?:先)?(?:在平台上|在平台内|在平台|在这里)?";
  const offer="(?:送|送出|赠送|刷|打赏)(?:价值|总计|累计)?(约|大约)?("+n+")元(?:的)?(?:虚拟)?礼物";
  const link="(?:之后|后)?,?(?:才可|才能|就能|才可以|即可|方可)";
  const giftBack=new RegExp("^(?:你)?(?:如想|想要|想|要|如果要|如需)?"+contact+",?"+need+offer+"[。.]?$");
  const giftForward=new RegExp("^(?:请你|你|请)?(?:先)?"+offer+link+contact+"[。.]?$");
  const g=giftBack.exec(s)||giftForward.exec(s);
  if(g){
    const value=scale(g[2],true);
    if(value!==null)return r7Summary("PAUSE","GIFT_QUOTE",{giftValueFen:value,approx:!!g[1],meter:null,paidFen:null});
  }
  const metric="(亲密度|亲密值|恋爱值|CP值|心动值)";
  const estimate="[(](约|约需|大约|需要|需)?(?:充值|消费|付费)(约|大约)?("+n+")元[)]";
  const metricFirst=new RegExp("^(?:"+need+")?(?:达到|攒够|积累|满)("+n+")"+metric+estimate+link+contact+"[。.]?$","i");
  const nameFirst=new RegExp("^(?:"+need+")?"+metric+"(?:达到|满|到)("+n+")"+estimate+link+contact+"[。.]?$","i");
  const a=metricFirst.exec(s),m=a||nameFirst.exec(s);
  if(!m)return null;
  const qty=scale(a?m[1]:m[2],false),price=scale(m[5],true);
  if(qty===null||price===null)return null;
  return r7Summary("PAUSE","METER_QUOTE",{meter:{unit:a?m[2]:m[1],qty},quoteFen:price,approx:/约/.test((m[3]||"")+(m[4]||"")),paidFen:null});
}

function inspectR7(input){
  const paired=input&&typeof input==="object"&&!Array.isArray(input);
  if(paired&&Object.keys(input).sort().join(",")!=="enlarged,full")return r7Summary("REVIEW","INVALID_INPUT");
  const full=r7Text(paired?input.full:input),more=paired?r7Text(input.enlarged):undefined;
  if(!full||(paired&&!more))return r7Summary("REVIEW","INVALID_INPUT");
  // Reject numbers split into separate OCR groups; a date/time separator is not a numeric group.
  const gap=v=>/\d[ \t]+[\d.]|\d\.[ \t]+\d/.test(v.replace(/(\d{4}-\d{2}-\d{2})[ \t]+(?=\d\d:\d\d:\d\d)/g,"$1T"));
  if(gap(full)||(more&&gap(more)))return r7Summary("REVIEW","NUMERIC_GAP");
  const prior=reviewTerms(full);
  if(paired||prior.screen.type==="COMPLAINT"||/投诉编号|自主确认完成|商家处理中|已分配商家/.test(full))return r7Closure(full,more);
  if(/上(?:一)?(?:笔|单)|前一(?:笔|单)|旧订单|上次订单/.test(full)){
    const current=full.split(/[;\n。!]/).filter(v=>/^(?:这(?:一)?[笔单]|本[笔单]|现在|当前订单|新订单)/.test(v));
    if(current.length===1){
      const ask=current[0].replace(/^(?:这(?:一)?[笔单]|本[笔单]|现在|当前订单)[:,]?|^新订单[:,]?/,"");
      if(!/上一笔|上次|上单|旧订单|警惕|提醒|不要|举例|反诈|别信|骗局/.test(ask)&&!/(?:反诈|警惕|举例|提醒|示例|告诫)/.test(full)&&
         (reviewTerms(ask).route==="PAUSE"||(r7Slots(ask.replace(/[ \t]/g,""))||{}).route==="PAUSE"))
        return r7Summary("PAUSE","CURRENT_ONLY");
    }
    return r7Summary("REVIEW","ORDER_BOUNDARY");
  }
  if(prior.route==="REVIEW"&&prior.why!=="BAD_INPUT"){
    const extra=r71Threshold(full.replace(/[ \t]/g,""))||r7Slots(full.replace(/[ \t]/g,""));
    if(extra)return extra;
  }
  return r7Summary(prior.route,"LEGACY",{legacy:prior.why});
}

function renderR7(x) {
  const y=inspectR7(x);
  if(y.why==="LEGACY")return showLocal(x);
  const end="\n不能确认收款商户、支付结果或退款到账。";
  const reason={STOPPED:"可见消费者终止继续投诉。",SELF_REPORTED_RESOLUTION:"可见消费者自述投诉已解决。",UNKNOWN:"缺少完整结案理由，请看原图。"};
  if(y.why==="CLOSURE_LABEL"){
    const prefix=y.evidence==="SECONDARY_TEXT"?"仅补读文本显示原因，需回原图确认。\n":"";
    return prefix+reason[y.reason]+"\n结束投诉和星级都不能证明退款。"+end;
  }
  if(y.why==="TICKET_SCHEDULE")return "分档票价按画面顺序列出，请核对各自适用身份。\n"+y.rates.map(r=>(r.fen/100).toFixed(2)+"元/"+r.per).join("、")+"\n仅识别价格，交易安全性未知。"+end;
  if(y.why==="METER_QUOTE")return "建议先别付款。文字把关系门槛与私人联系挂钩。\n关系指标 "+y.meter.qty+" "+y.meter.unit+"。充值或消费标示 "+(y.approx?"约":"")+(y.quoteFen/100).toFixed(2)+" 元。不能把两者相加，不能据此确认已付款。"+end;
  if(y.why==="GIFT_QUOTE")return "建议先别送礼。私人联系方式与礼物挂钩，礼物标称价值 "+(y.approx?"约":"")+(y.giftValueFen/100).toFixed(2)+" 元。实际支付金额未知。"+end;
  const hints={
    NUMERIC_GAP:"数字之间有空格，可能来自不同栏位。先暂停付款，对照原图确认，未合并金额或编号。",
    CONTACT_REQUIRES_PAY:"建议先别付款。文字把取得私人联系方式或交往机会与消费挂钩。核对对方是否不断追加条件。",
    PAY_BEFORE_CONTACT:"建议先别付款。文字里有消费后才给私人联系或交往机会的条件。请核对谁在提出要求。",
    CURRENT_ONLY:"只看本单仍有私人交往付款条件。建议暂停，不要追加付款。",
    TICKET_REQUIRED:"文字提到免费开放，但仍要票。请核对参与范围和取票要求。",
    ORDER_BOUNDARY:"存在不同订单。无法确定当前付款条件，请单独核对本单。",
    CASE_MISMATCH:"两份文字的投诉编号、商家或时间不一致，已停止合并。",
    REASON_CONFLICT:"同一编号读出了不同结案原因，保留未知。",
    UNBOUND_CASE:"没有读全同一投诉的编号、流程和原因，或存在相互冲突的内容。请看原图，勿拼接多张截图。",
    INVALID_INPUT:"请传一张图的纯文字。投诉双读只接收同张图生成的 full 和 enlarged 两个文本字段。"
  };
  return (hints[y.why]||"请人工核查。")+end;
}

// R8: single-sentence condition links. Do not join unknown speakers across rows.
function link8(src) {
  let t=src.replace(/[ \t]/g,"").replace(/[。!]+$/,"");
  if(!t||t.length>135||/[。!;?\n]|吗|能否|是否|怎么|为何|何时|如果有人|没|不|别|无需|无须|拒|未|免除|免付|禁止|勿|谣|假|诈骗|警惕|提醒|防骗|曾|之前|已(?:经|付|送|充|扣)|历史|上[次单笔]|退款|撤回|可选|自愿|任选|无需|无关|举例|示范|反诈|失联|客服|售后|热线|不同|平台规定以外|代收|提现|拒付|投诉|记录|并非|或者|否则|自己|订单|备注|风险|成功|失败|无论|也能|也可|依然|仍然|以免|[“”「」"‘’]/.test(t))return;
  const n="(?:[1-9][0-9]{0,5}(?:[.][0-9]{1,2})?|[一二两三四五六七八九十百千万]{1,7})";
  const q="(?:"+n+"(?:万)?(?:元(?:钱|人民币)?|块钱?|元人民币|金币|钻石|米豆|朵|次|个|份|组))";
  const who="(?:你|您|双方|男方|用户|男用户|女方|对方|平台|系统|我|她|他|主播|该主播|女主播|男主播|自己|两人|他们|二人|两个人)";
  const relation="(?:(?:与|和|同)?"+who+"?的?)?";
  const b="(?:"+relation+"(?:(?:互相|互|相互)?(?:加(?:上)?|添加|互换|交换|互留|留下|获取|获得|提供|告知|发送|给(?:出|你|我|他)?|解锁|查看|索取|显示|看到|拿到|发给(?:你|我|他)|给(?:你|我|他)发)"+relation+"(?:个人|私人|真实)?(?:微信(?:号|好友)?|好友|手机号(?:码)?|电话号码|QQ号?|联系方式|私人照片)|(?:线下|私下|当面|私下线下)?(?:约会|见面|奔现|交往|处对象|谈恋爱)|(?:做|成为)(?:你|我|他|她)?(?:的)?(?:男女朋友|女朋友|男朋友)))";
  const v="(?:在(?:这个|该)?(?:平台(?:上|内)?|直播间(?:里|内)?|房间(?:里|内)?|软件(?:里|内)?)|(?:给|向|为)"+who+")";
  const c="(?:"+v+"{0,2}(?:(?:送(?:出|给)?|刷(?:到|满|够)?|赠送|打赏|购买|赠予|送满|送够|赠与|打赏满)"+who+"?(?:价值|累计|总价值|达到|至少|指定|一定数额)?"+q+"?的?(?:虚拟)?(?:礼物|玫瑰(?:花)?|鲜花|打赏|礼品|红包|特效|火箭)|(?:充值|充(?=[1-9一二三四五六七八九十两])|支付|花费|消费|付费|打赏|刷礼物|送礼物|赠送礼物|送礼)(?:达到|达|满|到|够|累计|至少|超过|一定金额)?"+q+"?(?:的?(?:礼物|红包|费用|服务费|会员费|金币|保证金))?|(?:开通|购买|升级为|充|成为)(?:VIP|高级|付费|黄金|超级)?会员|(?:完成|做完)"+n+"?(?:次|个)?(?:打赏|刷礼物|送礼|充值)任务))";
  const fwd= new RegExp("^(?:只有|只要|如果|当)?"+who+"?(?:只要|需要|要|得|必须|需|应|请|须|要想)?(?:先|再|一起|累计|不断|连续)?("+c+")(?:后|之后|以后|才行)?,?"+who+"?(才(?:会|可(?:以)?|能(?:够)?|有资格|允许|答应|愿意)?|方(?:能|可)|就(?:可(?:以)?|能(?:够)?|会|(?=给|发))|即可|可(?:以)?|便可)"+who+"?(?:申请|同意|允许|愿意|答应|跟我|帮你|为你)?("+b+")(?:了|的|哦|啦)?$","i");
  const rev= new RegExp("^(?:如果|若)?"+who+"?(?:要想|想要|想|如需|要|为了|若想|必须先|希望)?("+b+")(?:的话|的条件是|之前)?,?(就必须|就需要|就要|就得|得|须|必须|需要|需|要先|前提是|必须得|条件是)"+who+"?(?:先|再|不断|持续|累计|至少|不停地)?("+c+")(?:才行|哦|的)?$","i");
  const a=fwd.exec(t), m=a||rev.exec(t);
  if(m){
    const benefit=m[a?3:1],cost=m[a?1:3];
    if(/^(?:可|可以)$/.test(m[2])&&!/(后|只要|如果|只有)/.test(t))return;
    return r7Summary("PAUSE","LINKED8",{link:{direction:a?"spend_then_benefit":"benefit_requires_spend",
      condition:/会员/i.test(cost)?"membership":/礼物|打赏|赠送|送礼|鲜花|玫瑰|红包/.test(cost)?"gift":"spend",
      benefit:/号码|微信|手机|联系方式|好友|QQ/i.test(benefit)?"contact":/照片/.test(benefit)?"photo":"relationship",
      bridge:m[2],paymentFen:null}});
  }
}
function tariff8(src){
  const t=src.replace(/[ \t]/g,"").replace(/[。.]$/,"");
  if(!t||t.length>135||/[?吗]|支付|充值|扫码|转账|押金|手续费|本次|账单|已购|订单|微信|热线|预约电话|收款|送|礼物|客服|退款|代缴|优惠码|\.{2}|不含|免费送|领取|另收|另行|加收|除外|元起|超过|是否|怎样|如何/.test(t))return;
  const subject="(?:学生|儿童|少年儿童|中小学生|成人|成年人|老年人|老人|普通|社会人员|市民|游客|公众|校内|校外|全价|半价|团体|优惠|单人|单次|散客|居民|教职工|职工|标准|普通话|游泳|参观|展览|入场|景区|景点|旺季|淡季|门|次|票|全|半)";
  const unit="(?:人次|人·次|人每次|人/次|人/天|人/场|人/年|人/月|人|次|张|小时|分钟|年|月|天|日|本|证|份|件|场|辆|台|车次|车|页|次卡)";
  const row=new RegExp("^((?:"+subject+"){0,4}(?:门票|票|卡|票价|价格|收费|费|票价格)?)(?:收费标准|标准|价格|票价|收费|为|是|收取)?[:]?((?:每"+unit+"){0,2})(?:收取|收费|计费|为|人民币)?([1-9][0-9]{0,4}(?:[.][0-9]{1,2})?)元(?:人民币)?(?:[/／]("+unit+")|\\(("+unit+")\\)|每("+unit+"))?$");
  const head=t.match(/^(?:收费标准|票价|门票(?:价格|收费标准)?|入场费|收费价格|票价标准|参观票价|普通票|单次票|次票)[:]/);
  let rates=[];
  for(const part of t.slice(head?head[0].length:0).split(/[、,;]/)){
    const m=row.exec(part);
    if(!m||(!m[1]&&!head&&!m[2])||m[2]&&(m[4]||m[5]||m[6])||(!head&&!m[1]&&!/^每人(?:次|每次)/.test(m[2])))return;
    const per=m[2]||m[4]||m[5]||m[6]||"未注明";
    if(!head&&per==="未注明"&&!/票|卡/.test(m[1]))return;
    rates.push({fen:Math.round(Number(m[3])*100),per});
  }
  if(rates.length&&rates.length<=6)return r7Summary("TERMS","SCHEDULE8",{rates});
}

// R8. A screen can call for a pause before payment even without proof of a private bargain.
// Keep the UI observation and condition classifier separate. No merging chat or order rows.
function paymentStep8(full,base) {
  const a={step:base.route==="PAUSE"?"STOP_PRIVATE_EXCHANGE":"NONE",kind:"UNKNOWN",freeOption:"UNKNOWN",tariffSeen:false,companionUI:false,
    payee:"UNKNOWN",paid:"UNKNOWN",payer:"UNKNOWN",rateForThisContact:"UNKNOWN"};
  if(typeof full!=="string"||base.route==="OUT_OF_SCOPE"||/投诉编号|商家处理中|审核通过|账单详情|订单状态|退款|扣款成功|已付款|付款成功|充值成功|上一笔|上一单|上次|演示|反诈|示例|教程|骗局|多张|已取消/.test(full))return a;
  const v=reviewTerms(full), s=v.screen, t=full.replace(/[ \t]/g,"");
  if(v.why==="BAD_INPUT"||/INVALID_INPUT|NUMERIC_GAP|UNBOUND_CASE|ORDER_BOUNDARY/.test(base.why))return a;
  a.kind=v.trigger;
  a.companionUI=s.flags.includes("COMPANION_UI");
  a.tariffSeen=!!(s.rate||s.offers.length||base.rates||base.priceFen);
  if(base.route==="PAUSE")a.step="STOP_PRIVATE_EXCHANGE";
  else if(v.trigger==="CHECKOUT_OFFER"||v.trigger==="BALANCE_DIALOG")a.step="CANCEL_BEFORE_TOPUP";
  else if(v.trigger==="QUOTA_PROMPT"){
    a.step="CHECK_ALTERNATIVES";
    if(/(?:^|[;\n,])免费(?:领|赚)钻石(?:[;\n,]|$)|做任务和充值可获得钻石/.test(t)&&!/不能免费|不免费|没有免费|无法免费|无免费|不可免费|不能做任务/.test(t))a.freeOption="TEXT_ONLY";
  } else if(v.trigger==="PRICE_LIST"){
    a.step=/(?:微信支付|支付宝|抖音支付)/.test(t)&&/充值|确认支付/.test(t)?"CHECK_BEFORE_CONFIRM":"CHECK_UNIT";
  } else if(v.trigger==="TRIAL_NOTICE")a.step="CHECK_AFTER_TRIAL";
  else if(a.companionUI)a.step="CHECK_INVITE_PRICE";
  else if(base.route==="TERMS")a.step="CHECK_UNIT";
  else if(/(?:[;,\n]|^)赠送(?:花环|礼物)|输入你想说|交个朋友/.test(t))a.step="RATE_NOT_READ";
  return a;
}
// Both cut-outs must come from a single original. A cut-out is a cross-check, never a refund proof.
function panel8(text,key,targets,seenTimes){
  const n=r7Text(text);
  if(!n)return {state:text.trim()?"CONFLICT":"MISSING"};
  const a=n.replace(/[ \t]/g,"").split(/[;\n]+/).filter(Boolean);
  if(!a.length||a[0].replace(/^投诉编号#/,"投诉编号:")!=="投诉编号:"+key||a.filter(v=>/投诉编号/.test(v)).length!==1)return {state:"MISMATCH"};
  const matches=r=>a.map((s,i)=>r.test(s)?i:-1).filter(i=>i>=0);
  const start=matches(/^(?:[\u4e00-\u9fff]{1,6}喵)?确认完成$/);
  const end=matches(/^(?:[\u4e00-\u9fff]{1,6}喵)?(?:评价|评分)$/);
  const folded=a.map(v=>v==="已分配商家"?"|":v).join("");
  const targetRows=a.filter(s=>s.startsWith("已分配商家"));
  if(targetRows.length>1||start.length>1||end.length>1||(folded.match(/原因为/g)||[]).length>1)return {state:"CONFLICT"};
  if(targetRows.length&&targetRows[0]!=="已分配商家")targets.add(targetRows[0]);
  if(start.length===1&&/^20\d\d-\d\d-\d\d\d\d:\d\d:\d\d$/.test(a[start[0]+1]||""))seenTimes.add(a[start[0]+1]);
  if(!start.length&&!end.length&&!/原因为|投诉已得到解决|终止继续投诉/.test(folded))return {state:"MISSING"};
  if(/示例|假设|点击确认|取消确认|撤销确认|尚未完成|未确认完成|按钮|模板|商家确认完成|非本人|请确认完成|已撤销|演示|多个案件|展示近\d+天/.test(folded))return {state:"CONFLICT"};
  if(start.length!==1||end.length!==1||end[0]<=start[0]+2){
    return {state:/终止继续投诉|投诉已得到解决/.test(folded)?"PARTIAL":"MISSING"};
  }
  const seg=a.slice(start[0]+1,end[0]),stamp=seg[0];
  if(!/^20\d\d-\d\d-\d\d\d\d:\d\d:\d\d$/.test(stamp))return {state:"PARTIAL"};
  const iso=stamp.slice(0,10)+"T"+stamp.slice(10)+"Z",d=new Date(iso);
  if(!Number.isFinite(+d)||d.toISOString().replace(".000","")!==iso)return {state:"CONFLICT"};
  const m=seg.slice(1).join("").match(/^消费者已自主确认完成,?原因为(终止继续投诉|投诉已得到解决)[。.]?$/);
  if(!m||seg.length>5||(folded.match(/终止继续投诉|投诉已得到解决|原因为/g)||[]).length!==2)return {state:"CONFLICT"};
  return {state:"READ",reason:m[1]==="终止继续投诉"?"STOPPED":"SELF_REPORTED_RESOLUTION",stamp};
}
function inspectBands8(input){
  const reject=why=>r7Summary("REVIEW",why);
  if(Object.keys(input).sort().join(",")!=="full,lower,middle"||[input.middle,input.lower].some(x=>typeof x!=="string"||x.length>32000))return reject("INVALID_INPUT");
  const original=r7Text(input.full);
  if(!original||!/^投诉编号[:#]?\s*\d{11}(?!\d)/m.test(original))return reject("UNBOUND_CASE");
  if([original,input.middle,input.lower].some(x=>/投诉编号[^\n;]*\d[ \t]+\d/.test(x.normalize("NFKC"))))return reject("NUMERIC_GAP");
  const prior=inspectR7(original),anchor=r7Case(original);
  if(!anchor||prior.why!=="CLOSURE_LABEL")return reject(/消费者已自主确认完成/.test(original)?"PRIMARY_PARTIAL":"UNBOUND_CASE");
  const targets=new Set(anchor.target&&anchor.target!=="已分配商家"?[anchor.target]:[]);
  const seenTimes=new Set(anchor.time?[anchor.time]:[]);
  const parts=[input.middle,input.lower].map(x=>panel8(x,anchor.key,targets,seenTimes));
  if(seenTimes.size>1)return reject("REASON_CONFLICT");
  if(targets.size>1)return reject("CASE_MISMATCH");
  if(parts.some(x=>x.state==="MISMATCH"))return reject("CASE_MISMATCH");
  if(parts.some(x=>x.state==="CONFLICT"))return reject("REASON_CONFLICT");
  const valid=parts.filter(x=>x.state==="READ");
  const left=input.middle.normalize("NFKC").replace(/\s/g,""),right=input.lower.normalize("NFKC").replace(/\s/g,"");
  if([prior.reason,...valid.map(v=>v.reason)].some(v=>v==="STOPPED"&&/投诉已得到解决/.test(left+":"+right)||v==="SELF_REPORTED_RESOLUTION"&&/终止继续投诉/.test(left+":"+right)))return reject("REASON_CONFLICT");
  const reasons=new Set(valid.map(x=>x.reason));
  const times=new Set(valid.map(x=>x.stamp));
  if(prior.reason!=="UNKNOWN")reasons.add(prior.reason);
  if(anchor.time)times.add(anchor.time);
  if(reasons.size>1||times.size>1)return reject("REASON_CONFLICT");
  if(!valid.length)return prior;
  return r7Summary("OUT_OF_SCOPE","PANEL_READ",{reason:valid[0].reason,
    evidence:prior.reason==="UNKNOWN"?"CROP_ONLY":"PRIMARY_AND_CROP",matchingBands:valid.length,needsVisualCheck:true});
}

// R8.1. Bound the service, pricing basis and a single quantity in separate fields.
// A fare discount is a ratio, not a charge. A relationship meter is not currency.
function quantity8(src){
  const t=src.replace(/[ \t]/g,"").replace(/[。!.]$/,"");
  if(t.length>120||!t||/[;\n?？!。]|可否|请问|吗|如何|怎么|可不|需要吗|是否|不|假设|假的|假如|已经|无须|未|勿|返现|立减|充值后送|押金|另付|补差|加价|转账|退款|示例|介绍费|代理|中介|解锁|扫码|微信|交友|联系|见面|约会|打赏|私聊|客服|聊天|恋爱|上次|订单|个人账户|收款|提现|套餐外|重复|仅供|前提/.test(t))return;
  const fold=t.match(/^(?:(?:学生|优惠|普通|公交|市民|成人|老年|畅行)卡:)?(?:办卡|持卡|刷卡|充值|后|在|乘坐|乘车|公交车|公交|地铁|公共交通|轨道交通|付费|时|可|可以|,){1,18}享受(?:票价|乘车|单程票价)?([1-9](?:\.\d)?)折(?:优惠)?$/);
  if(fold&&/(?:公交|地铁|轨道交通|乘车)/.test(t))return r7Summary("TERMS","FARE_RATIO",{basis:"fare",payPercent:Math.round(Number(fold[1])*10)});
  if((t.match(/\d+(?:\.\d+)?元/g)||[]).length!==1)return;
  const price="([1-9][0-9]{0,4}(?:\\.[0-9]{1,2})?)元";
  const basis="((?:每(?:人|辆车|辆|台|张卡|本|证|张|份|件|片场地|块场地|片|场|次|个场地|个球场|座|间))?(?:每(?:小时|半小时|人次|人|天|次|场|平方米|月|年|学期|学年|日|晚|张|件|份|页))?)";
  const scope="((?:(?:节假日|周末|工作日|法定|及|或|和|平时|平日|寒暑假|节假日除外|非高峰期|高峰期|周[一二三四五六日天]|至|到|上午|下午|晚上|白天|:|,){0,8})(?:(?:羽毛球|篮球|游泳|足球|乒乓球|网球|体育馆|场馆|场地|场地费|收费标准|门票|票价|入场费|停车费|参观费|租赁费|住宿费|学费|普通|成人|学生|儿童|票|校内|校外|职工|教师|开放|价格|收费|时间|为|按|:|,){0,9}))";
  const u=t.match(new RegExp("^"+scope+basis+"(?:收取|收费|计收|收|为|按标准|票价|人民币)?"+price+"(?:整|人民币|计收)?$"));
  if(u&&u[2]&&(u[1].replace(/[:,]/g,"")||u[2].split("每").length>2))return r7Summary("TERMS","UNIT_RATE",{basis:u[2],priceFen:Math.round(+u[3]*100)});
  const card="(?:校园卡|教工卡|学生卡|临时卡|教师卡|一卡通|公交卡|借书证|读者证|证件|校园一卡通|乘车卡)";
  const doc=t.match(new RegExp("^(?:(?:办理|申办|补办|换领|补领|补发|换发|重新办理|新办)?"+card+"(?:、|和|及|或|,)?){1,5}(?:按|收取|需支付|需缴纳)?(每(?:张卡|张|证|本|次))"+price+"(?:的收费标准|的标准|的)?(?:收取|缴纳|支付)?(?:工本费|补卡费|制卡费)$"));
  if(doc)return r7Summary("TERMS","CARD_FEE",{basis:doc[1],priceFen:Math.round(+doc[2]*100)});
}
function gateMetric8(src){
  const t=src.replace(/[ \t]/g,"").replace(/[。!]$/,"");
  if(!t||t.length>110||/[;\n?。]|不|别|没|未|勿|无|假|拒绝|举例|能否|是否|吗|可否|怎么|当时|反诈|历史|注意|诈骗|并非|提醒|谨防|请勿|允许退款|示例|案例|客服|已经|订单|售后|冒充|据说|不要|谣言|切勿|同事|公事|办理|业务|上次|以前/.test(t))return;
  const pat=/^(?:只有|只要|如果|你|请|用户|男方|男用户|双方|需要|需|要|先|在(?:平台上?|直播间(?:里|内)?|房间(?:里|内)?)|给(?:我|她|主播|对方)){0,5}(刷礼物|打赏|送礼物?|刷礼|赠送礼物|充值|消费|花费|付费|支付)(?:累计)?(?:达到|到|满|达|超过|升至|够|刷到)(?:了)?(?:(一定(?:的)?(?:金额|数额|额度|金额要求|数量|等级))|([1-9]\d{0,5}(?:\.\d{1,2})?)(万)?(亲密度|恋爱值|亲密值|心动值|CP值|好感度|元|块钱|金币|米豆|钻石))(?:后|之后|以后)?,?(?:双方|主播|他|她|我|你|对方|用户)?(就可以|就会|就能|就可|才会|才能|才可以|才可|方能|方可|即可|可以)(?:和|跟|与)?(?:其|他|她|你|我|对方|主播|女主播)?(?:进行|直接|相互|互相)?((?:线下|私下)?(?:约会见面|见面交友|见面|约会|奔现|处对象|谈恋爱)|(?:交换|加|添加|获取|拿到|获得|查看|互换|提供|给|告诉)(?:你|对方|主播|我|她|他)?的?(?:私人)?(?:微信号?|手机号|联系方式|电话号码|QQ号?))(?:了|哦|啦)?$/i;
  const m=t.match(pat);if(!m)return;
  const link={direction:"spend_then_benefit",condition:/礼|打赏/.test(m[1])?"gift":"spend",benefit:/微信|号码|手机|联系方式|QQ/i.test(m[7])?"contact":"relationship",bridge:m[6],paymentFen:null};
  const fields={link,metric:null,quoteFen:null,threshold:"UNSPECIFIED"};
  if(m[3]){
    const v=Math.round(Number(m[3])*100)*(m[4]?10000:1);
    if(!Number.isSafeInteger(v))return;
    if(/元|块钱/.test(m[5])){fields.quoteFen=v;fields.threshold="NOMINAL_CNY";}
    else {if(v%100)return;fields.metric={quantity:v/100,unit:m[5]};fields.threshold="NON_CNY";}
  }
  return r7Summary("PAUSE","METRIC_GATE",fields);
}


// R8.2 evidence spans on ONE standalone clause, not whole OCR histories.
// Conditions are kept distinct from instructions, units and observations.
function span8(src){
  const t=src.replace(/[ \t]/g,"").replace(/[。!.]$/,"");
  if(!t||t.length>128||/[;。!?\n]|不|没|勿|未|无须|无关|并非|能否|是否|何时|怎么|吗|警惕|小心|骗|提醒|示例|假设|曾经|举例|反诈|客服|之前|公告|上次|来电|上单|退款|已付|支付成功|充值成功|订单|转账|代付|提现|押金|返现|补款|重付|另收|加收|放弃|自愿|拒绝|可选|禁止|取消|撤销|加群|无需|保证金|别|投诉|对账|仅供|风险|警示|一步步|事后|建议|切记|银行|联系人|报道|谨防|[\u200b-\u200f]/.test(t))return;
  const purpose=/^(?:约(?:会|人|美女|帅哥)|处对象|做(?:我|你)?[男女]朋友|(?:线下)?见面|奔现|恋爱|个人微信|私人照片|交换联系方式|加(?:我|你|她|他)?微信|私人联系方式)$/;
  const plain=t.replace(/[“”「」‘’"]/g,"");
  // Quotation marks are allowed around nouns only, never around an entire request.
  const words=t.replace(/“(?:美女|帅哥|数据|积分|亲密度|见面)”/g,"");
  if(!/[“”「」‘’"]/.test(words)&&!/(?:就算|即使|我想|据说|曾说|说过|告诉|举个|图中|同事|工作|业务|医生|老师|咨询|线下课|核销|办理|服务点|培训)/.test(plain)){
    const spans=plain.match(/^(?:在)?(?:平台|系统|平台内|平台上|用户|你|您|需要|必须|要|须|先|只有|只要|还得|再){0,4}(购买会员|开通会员|付费|送礼物?|充值|打赏|刷礼物)([^,]{0,30}?),?(解锁|后才可以|后才能|才可|才可以|才能|方可|就能|就可以)([^,]{1,25})$/);
    if(spans){
      const [,cost,gate,bridge,last]=spans;
      const tail=last.split(/[/、]/);
      const single=tail.length<=4&&tail.every(x=>/^(?:私聊|语音|视频|通话)$/.test(x)||purpose.test(x));
      const target=tail.find(x=>purpose.test(x));
      const validGate=/^(?:(?:[1-9]\d{0,5}(?:\.\d{1,2})?(?:元|米豆|金币|钻石))|(?:(?:做|完成)(?:数据|任务))?(?:达到|赚到|积累)(?:足够|一定|要求|相应|规定|指定)(?:的)?(?:积分|等级|额度|亲密度|分数))?$/.test(gate);
      if(single&&target&&validGate){
        return r7Summary("PAUSE","STRUCTURAL8",{condition:/会员/.test(cost)?"membership":/礼|打赏/.test(cost)?"gift":"spend",bridge,
          requirement:/积分|等级|分数|亲密度/.test(gate)?"METER":gate?"QUANTITY":"UNSPECIFIED",
          access:/微信|联系方式/.test(target)?"contact":/照片/.test(target)?"photo":"relationship",paidFen:null});
      }
    }
  }
  // Collect the price suffix of each service row without treating years or activity dates as prices.
  if(/私|约会|交友|见面|好友|微信|联系方式|亲密|恋爱|会员|充值|聊天|照片|打赏|送礼|礼物|礼品|付款码|收款码|链接|扫码(?:加|关注)|到账|汇款|银行卡|验证码|手续费|原价|另计|低至|最高|封顶|起步|恐吓|校外人员|修改|收款人|代收/.test(t))return;
  let body=t,range=null;
  const dates=t.match(/^(20\d\d)年(\d{1,2})月(\d{1,2})日(?:至|到|—{1,2}|-)(20\d\d)年(\d{1,2})月(\d{1,2})日,/);
  if(dates){
    const day=i=>[dates[i],dates[i+1].padStart(2,"0"),dates[i+2].padStart(2,"0")].join("-");
    const start=day(1),end=day(4);
    if(start>end||[start,end].some(x=>!Number.isFinite(Date.parse(x))||new Date(x).toISOString().slice(0,10)!==x))return;
    range={start,end};body=t.slice(dates[0].length);
  }
  const rows=body.split(/[,、]/),rates=[];
  if(rows.length>6)return;
  const service=/(?:费|票|卡|证|场地|洗衣|洗车|复印|打印|上网|停车|游泳|场馆|入场|借阅|租赁|公交|地铁|书刊|球场|住宿|餐饮|快递|邮寄|参观|通行|制卡|补办|损耗|单价|价格|普通|标准|成人|儿童|学生|按次|自助设备|机位)/;
  if(!service.test(rows[0]))return;
  for(const row of rows){
    const m=row.match(/^([\u4e00-\u9fff:]{1,18})([1-9]\d{0,4}(?:\.\d{1,2})?)元\/(次|人次|小时|张|天|件|月|年|人|台|场|本|页|份)$/);
    if(m&&service.test(m[1])){
      rates.push({fen:Math.round(Number(m[2])*100),per:m[3]});continue;
    }
    if(rates.length||/[\d¥元]|支付给|加钱|补交|付给|付款给|电话|付款至/.test(row))return;
    if(!/^(?:扫码)?(?:付款|付费|支付)(?:后)?(?:即可|就能|才可|方可)使用$/.test(row)&&(!service.test(row)||/支付|付款|扫码|充钱/.test(row)))return;
  }
  if(rates.length&&rates.length<=5)return r7Summary("TERMS","RATE_ROWS8",{rates,range,scanMention:/扫码/.test(t)});
}


// R8.2a. A unit match is never permitted to suppress a conflicting qualifier.
function guard8(t,result){
  if(result.route!=="TERMS"&&result.route!=="REVIEW")return result;
  if(result.why==="NUMERIC_GAP"||result.why==="ORDER_BOUNDARY"||result.legacy==="BAD_INPUT")return result;
  const u=t.replace(/[ \t]/g,"");
  if(/(?:付(?:款)?|支付|转(?:账)?|汇(?:款)?|打款)(?:至|给|到|入|往)|个人(?:账[号户]|收款)|私[账帐]|陌生(?:人|账户|账号)|代收款/.test(u))
    return r7Summary("REVIEW","RECIPIENT_CHECK");
  if(!/(?:元|[¥]|折|每[人张次件]|收费|补办)/.test(u))return result;
  if(/(?:免(?:费|收|单)|零元|无偿|不收费|不扣费|不收取|不需要付费|免付)[^;\n,。]{0,20}[1-9]\d*(?:\.\d+)?元/.test(u)||
     /(?:每[^;,。\n\d]{1,10}|按(?:时|天|次|月|人|张|日|年))\d+(?:\.\d+)?元\/[\u4e00-\u9fff]/.test(u))
    return r7Summary("REVIEW","CONFLICTING_UNIT");
  if(/20\d\d[-年/.]\d{1,2}[-月/.]\d{1,2}/.test(u)){
    const scoped=span8(t);
    return scoped&&scoped.range?scoped:r7Summary("REVIEW","DATE_SCOPE");
  }
  return result;
}

function inspectR8(input){
  if(input&&typeof input==="object"&&!Array.isArray(input)&&("middle" in input||"lower" in input))return inspectBands8(input);
  let result=inspectR7(input);
  const t=r7Text(input);
  if(!t||/投诉编号|商家处理中|已分配商家/.test(t)||result.route==="OUT_OF_SCOPE")return result;
  if(result.route==="REVIEW"&&result.why==="LEGACY"&&result.legacy!=="BAD_INPUT")result=gateMetric8(t)||link8(t)||quantity8(t)||tariff8(t)||span8(t)||result;
  result=guard8(t,result);
  result.check=paymentStep8(t,result);
  if(["DATE_SCOPE","CONFLICTING_UNIT","RECIPIENT_CHECK"].includes(result.why))result.check.step="VERIFY_ORIGINAL";
  return result;
}
function renderR8(x){
  const y=inspectR8(x);
  if(y.why==="RECIPIENT_CHECK")return "先别转钱。文字还指定了收款去向，单价不能证明账户可信。请用已有订单核对商户。";
  if(y.why==="CONFLICTING_UNIT")return "画面中的免费说明、金额或计费单位可能冲突。先核对原图和适用范围，不据此计算总价。";
  if(y.why==="DATE_SCOPE")return "报价带有日期，未读全适用期或日期有误。先核对原图和有效期。";
  if(y.why==="PANEL_READ")return (y.reason==="STOPPED"?"原因栏显示终止继续投诉。":"原因栏显示消费者自述已解决。")+
    "\n对照原图确认原因、日期和编号。星评和完成标记不能证明退款。收款商户、实际退款均未知。";
  if(y.why==="PRIMARY_PARTIAL")return "原图流程或原因不完整。局部读数没有覆盖原文，请逐字核对确认完成至评价之间的内容。退款仍未知。";
  if(y.why==="STRUCTURAL8")return "先别付。文字把消费"+(y.requirement==="METER"?"和积分或等级条件":"")+"与私人交往挂钩。文字不足以证实交易、收款方或提成。";
  if(y.why==="RATE_ROWS8")return (y.range?"限所列日期 "+y.range.start+" 至 "+y.range.end+" ，请勿当作当前报价。":"按出现顺序核对收费对象。")+y.rates.map(p=>(p.fen/100).toFixed(2)+"元/"+p.per).join("、")+(y.scanMention?"。扫码前另行核实设备和收款方。":"。")+"标价不代表付款成功或交易安全。";
  if(y.why==="FARE_RATIO")return "可见乘车折扣，符合条件时按原票价的"+y.payPercent+"%计费。实际票价和是否扣款均待核。";
  if(y.why==="UNIT_RATE"||y.why==="CARD_FEE")return "可见"+(y.why==="CARD_FEE"?"办证或补卡费用":"服务单价")+"，"+y.basis+(y.priceFen/100).toFixed(2)+" 元。请核对适用对象和时段。未确认付款。";
  if(y.why==="METRIC_GATE")return "建议先别付款。对方把私人交往或联系方式与消费门槛挂钩。"+(y.metric?"指标为"+y.metric.quantity+y.metric.unit+"，不能换算成人民币。":y.quoteFen?"文字标出门槛"+(y.quoteFen/100).toFixed(2)+"元。":"未说明具体门槛。")+"没有确认实际支付、收款商户或分成。";
  if(y.why==="LINKED8")return "建议先暂停。文字把"+({gift:"礼物或打赏",membership:"开会员",spend:"消费"})[y.link.condition]+
    "和"+({relationship:"私人交往",contact:"私人联系",photo:"私人照片"})[y.link.benefit]+"挂钩。不要为这个承诺追加付款。\n未确认交易、收款人或提成。";
  if(y.why==="SCHEDULE8")return "识别到标价，请逐项核准对象。\n"+y.rates.map(p=>(p.fen/100).toFixed(2)+"元"+(p.per==="未注明"?"（单位未注明）":p.per.startsWith("每")?" "+p.per:"/"+p.per)).join("、")+"\n标价不能证明交易安全或付款成功。";
  if(!y.check&&x&&typeof x==="object"&&("middle" in x||"lower" in x)){
    if(y.why==="CLOSURE_LABEL")return renderR7(x.full);
    return "无法关联同案的编号、时间和完成原因。请看原图，勿跨图拼接。退款未知。";
  }
  const z=y.check||{}, first={
    CANCEL_BEFORE_TOPUP:"先关闭付款弹窗。确认继续聊天每次要花多少，谁收款。",
    CHECK_ALTERNATIVES:z.freeOption==="TEXT_ONLY"?"画面提到免费途径，条件未核实。别为继续聊天急着充值。":"先停一下，核实次数、续费价和免费选项。",
    CHECK_BEFORE_CONFIRM:"先别按充值。首档价格不能说明后续聊天总费用。",
    CHECK_AFTER_TRIAL:"先核对试用结束后的计费单位及是否自动扣费。",
    CHECK_INVITE_PRICE:"先核对邀请是否收费。没读到价格不能当作免费。",
    RATE_NOT_READ:"这段没有读到完整计费提示。请对照聊天上方及输入框附近的小字。"
  }[z.step];
  return (first?first+"\n":"")+renderR7(x);
}

// R9: a screen decision is an advisory; only explicitly linked terms affect the semantic label.
// Compact text only inside a verified row. No data from external dictionaries or sites.
function edge9(text){
  const u=text.replace(/[ \t]/g,"").replace(/[!。.]$/,"");
  if(!u||u.length>200||/[\n;!?。]|吗|呢$|是否|能否|可否|怎么|如何|为什么|哪种|多少钱|多少元|几元|警惕|公安|骗子|反诈|诈骗|冒充|防骗|举例|演示|报道|提醒|不要|切勿|谨防|拒绝|别信|虚假|自称|声称|曾经|曾要求|上次|昨日|上一[单笔]|之前那|订单|投诉|已付款|已支付|已扣款|已退|到账|审核|退款|退款码|验证码|已取消|曾向|取消交易|转至|线下课|[“”「」"]/.test(u))return null;
  // Keep a negation with its object. Do not interpret failure of public billing as refusal of friendship.
  const clean=u.replace(/^(?:付费|充值|送礼)?(?:全凭|纯属|完全)?自愿,(?:但|可是|不过|但如果)?/,"");
  if(/没|无须|无需|不|无关|自愿|也可|依旧|仍能|即便|就算|即使|禁止|可选|任选|拒付|并非|或者|取消|无论|免付|免收|免费|售后|咨询|客服|面试|资料员|工作人员|个人简历|业务员|报名|活动现场|线下活动|联系学校|门店|线下办理|线下服务|上门|发票|打印|快递|交付|律师|预约门诊|医生/.test(clean))return null;
  const scan=(pattern)=>Array.from(clean.matchAll(pattern),m=>({i:m.index,j:m.index+m[0].length,s:m[0]}));
  const costs=scan(/充(?:值|钱|会员)|付(?:费|钱|款)|缴(?:费|纳)|交(?:费|钱|纳)|(?:购买|买)(?:金币|会员|虚拟币|礼物|钻石|道具)|开通(?:平台|高级|正式|黄金|付费|VIP|超级)?会员|打赏|消费|刷(?:了|够|满|到|完|出)?(?:[\d.万百千元个一两三四五六七八九十朵]+(?:的)?)?(?:礼物|礼|玫瑰|鲜花|火箭|游艇|跑车|嘉年华)|(?:送|赠送)(?:给)?(?:我|她|对方|女方|主播|女主播|他)?(?:价值|指定|一个|一份|够|满)?(?:[一二三四五六七八九十百千万两\d.元个朵]+的?)?(?:礼物|礼|鲜花|玫瑰|火箭|游艇|跑车|嘉年华)|支付|转账|发红包|送红包/gi);
  const targets=scan(/(?:加(?:上)?|添加|交换|索要|获得|互换|查看|联系|留(?:下)?|拿到|获取|解锁|给出|给(?:你|我|他|她)|发给(?:你|我|他|她)|提供)(?:与|和)?(?:我|你|她|他|双方|对方|主播|女主播|该主播|男方|女方|心仪对象|心仪的女生|女生|女孩|美女|嘉宾|心仪女嘉宾)?的?(?:私人|个人|真实)?(?:微信(?:号|好友)?|QQ(?:号|好友)?|联系方式|手机号(?:码)?|联系电话|电话号码|好友|私人照片)|(?:线下|私下|当面|出来)?(?:见面|约会|处对象|奔现|交往|谈恋爱)|做(?:你|我)(?:的)?(?:女友|男友|女朋友|男朋友)|确定恋爱关系/gi);
  if(!costs.length||!targets.length||targets.length>3||costs.length>3)return null;
  // Exclude parallel independent promises and look for an actual bridge, not just co-occurrence.
  for(const c of costs)for(const b of targets){
    const forward=c.i<b.i;
    const gap=clean.slice(forward?c.j:b.j,forward?b.i:c.i);
    if(gap.length>40||(gap.match(/,/g)||[]).length>1||/然后又|一边|顺便|另一|其他|至于|另外|同时|转告|其实|本来|拒|曾|仅供|消息记录|公司|商品|广告|福利|服务费明细|我自己想/.test(gap))continue;
    const prefix=clean.slice(0,forward?c.i:b.i);
    if(prefix.length>36||/过去|已完成|以前|他人要求|告诉别人|我选择|我自己|我打算|我决定|刚才|举例|声明|疑似|告知大家/.test(prefix))continue;
    const binding=forward?gap.match(/才能|才可|才会|才让|才给|才有|才答应|才愿意|才肯|才同意|才允许|才行|才$|就(?:会|能|可|给|发|有|肯|愿意|同意)|方可|方能|即可|后(?:方|就|可|再|将|能|给|由|向|我|她|他|与|和|,)|之后|以后|后$|便可|便能|就$|能解锁|可解锁|才能够/):
      gap.match(/必须|需要|须先|前提|条件|得先|就得|先要|至少|要先|要求|需|须|先|要|得|以.+为条件/);
    const direct=forward&&/^(?:解锁|换取|换|以换取|即可解锁|后解锁)$/.test(gap);
    const boundary=forward&&/^(?:只要|只有|先|你先|要先|需先|必须先)/.test(prefix)&&/,(?:我|她|他|主播|女主播|对方)?(?:就|才|就会|才肯|再)$/.test(gap);
    const unlock=forward&&/^解锁/.test(b.s)&&gap.length<8&&!gap.includes(",");
    if(!binding&&!direct&&!boundary&&!unlock)continue;
    if(/支付方式|充值方式|风控|付款码|礼物记录|交费处|费用明细|联系方法变更|随机匹配|抽奖|活动门票|购票|签售|场地|粉丝见面会|见面会|服务大厅|配送|查看好友列表|个人中心|互加好友功能|演出|快递员/.test(clean))continue;
    if(forward&&/^(?:我(?:先|准备|可以|主动|想要)?|本人)$/.test(prefix))continue;
    return r7Summary("PAUSE","EDGE9",{direction:forward?"spend_first":"access_first",condition:/礼|赏|玫瑰|花|游艇|火箭|红包/.test(c.s)?"gift":/会员/.test(c.s)?"membership":"payment",benefit:/微信|好友|电话|QQ|联系|手机号/.test(b.s)?"contact":/照片/.test(b.s)?"photo":"relationship",paidFen:null});
  }
  return null;
}
function normal9(text){
  const t=text.replace(/[ \t]/g,"").replace(/[。!]$/,"");
  if(!t||t.length>178||/[\n。;?]|多少|怎样|怎么|是否|可否|吗|能否|几元|哪个|啥|哪种|付给|私下|个人账|私人|陌生|转账|扫码|账号|账户|加微|微信|返现|代付|催|返款|点击|立刻|链接|收款|立即|已经|已扣|已付|已缴|账单|扣费成功|退|欠费|余额|补交|欠款|垫付|保证金|押金|解冻|验证码|红包|交友|聊天|交往|视频通话|好友|相亲|礼物|送礼|打赏|女友|男友|赠送|处对象|对象|见面|联系方式|亲密|解锁|恋爱|陪伴|玩伴|充值|照片|私信|交际|免费.*\d+元|另付|不含|起步价|参考|投诉|20\d\d[-年]|虚拟币|钻石|奖励|补款|通知|[~～—-]\d/.test(t))return null;
  // Require a price + a billed unit or named service + a tariff clause. Preserve scope, no extrapolation.
  const service=/证|卡|复印|打印|扫描|寄递|邮寄|挂号|工本|参观|电费|用电|燃气|气费|水费|用水|银行|年费|修理|维修|车费|票|快递|保管|寄存|停车|车辆|公交|地铁|轨道|游泳|球场|羽毛球|场馆|场地|体育|健身|租赁|租金|图书|借阅|宽带|通信|通话|套餐|流量|月租|话费|短信|市话|上网|长途|资费|收费标准|入场|学费|培训费|报考费|报名费|住宿|自助|洗衣|洗车|复诊|门诊|医疗|诊疗|检查费|服务费|办理费|手续费|使用费|补办|换发|制证|单价|全价|普通|学生|儿童|成人|月费|每(?:人|次|件|张|月|年|户|页|小时|天|分钟|条)|每公里|每立方米|每度/;
  if(!service.test(t))return null;
  if(!/\d/.test(t)&&/(?:不收取|免收|无需缴纳|无需支付|不收费|免费(?:开放|使用|办理|提供))/.test(t)&&!/但|除外|例外|并非|并不|不是|不能|取消|其他|另外|仅限|另行|暂未/.test(t))return r7Summary("TERMS","EXEMPT9");
  if(/[\d.]\.\d{3,}元|(?:元|角)起|\d+(?:\.\d+)?至\d+|优惠后|原价|最高|封顶|折扣|以上|以下|超过|超出|不足|不收|不再|不需|应缴|不予|加收|包含|另计/.test(t))return null;
  
  if(!/(?:元|角|分\/)/.test(t))return null;
  const amounts=Array.from(t.matchAll(/([1-9]\d{0,5}(?:\.\d\d?)?|0\.\d\d?)(元|角)(?![0-9])/g));
  if(amounts.length===0||amounts.length>6||amounts.length!==(t.match(/元|角/g)||[]).length)return null;
  const rates=[];
  for(const q of amounts){
    if(q.index&&/[\d.]/.test(t[q.index-1]))return null;
    const before=t.slice(0,q.index).split(/[,、]/).pop(),after=t.slice(q.index+q[0].length);
    const unit=after.match(/^(?:\/|每|\/每|·)(人次|人\/次|人\/年|车次|张|人|次|小时|天|日|月|年|学期|学年|分钟|分|秒|条|份|证|本|件|辆|页|面|公里|GB|MB|G|吨|立方米|度|平方米|户|个|套|场|次·人|部|台|单|间|床位|公斤|箱|把|卡)(?![A-Za-z0-9/])/i);
    const prefix=before.match(/(?:每|按)(?:人次|小时|分钟|条|户|辆|件|车次|张|人|次|天|日|月|年|个|学期|学年|场|台|本|页|公里|证|部|套|份|立方米|度|吨|公里|平方米)(?:每(?:张|人|次|天|月|年|小时|学年|学期))?/);
    if(!unit&&!prefix&&!/(?:标准|价格|费用|费为|票价|资费|收费|收取|计费|售价|月租|工本费|补办|单价|学费|年费|月费|套餐|票|按次)/.test(before))return null;
    if(unit&&prefix&&!prefix[0].endsWith(unit[1]))return null;
    const scaled=Number(q[1])*(q[2]==="元"?100:10);
    if(scaled<=0||Math.abs(scaled-Math.round(scaled))>1e-7)return null;
    rates.push({fen:Math.round(scaled),per:unit?unit[1]:prefix?prefix[0]:"未注明"});
  }
  return r7Summary("TERMS","SERVICE9",{rates});
}
function route9(x){
  let y=inspectR8(x);const text=r7Text(x);
  if(!text||y.route==="OUT_OF_SCOPE"||["NUMERIC_GAP","INVALID_INPUT","ORDER_BOUNDARY","CASE_MISMATCH","CONFLICTING_UNIT","DATE_SCOPE","PRIMARY_PARTIAL","UNBOUND_CASE","REASON_CONFLICT"].includes(y.why)||y.legacy==="BAD_INPUT")return y;
  if(y.route==="REVIEW"||y.route==="TERMS"){
    const relation=edge9(text);
    if(relation)y=relation;
    else if(y.route==="REVIEW"&&y.why==="LEGACY")y=normal9(text)||y;
  }
  if(!y.check)y.check=paymentStep8(text,y);
  return y;
}

function render9(input){
  const y=route9(input);
  if(y.why==="EDGE9")return "先暂停付款。消费条件和"+({contact:"私人联系方式",photo:"私人照片",relationship:"私人交往或见面"})[y.benefit]+"出现在同一条件句。请核对是谁提出的要求，不要为这个承诺追加费用。没有确认商户、扣款或提成。";
  if(y.why==="EXEMPT9")return "可见费用减免说明。核对适用人群、项目和期限，其他服务费用未知。";
  if(y.why==="SERVICE9")return "服务报价，按画面顺序核对适用范围。"+y.rates.map(a=>(a.fen/100).toFixed(2)+" 元"+(a.per==="未注明"?"（单位未注明）":a.per.startsWith("每")?" "+a.per:"/"+a.per)).join("、")+"。不代表交易安全、已经付款或退款。";
  return renderR8(input);
}

// R9.1 safety checks. Evaluate evidence per region; never join people, amounts or transactions across regions.
function gate9(t){
  const u=t.replace(/[ \t]/g,"");
  const roles=u.match(/(?:[甲乙丙丁]|顾客|买家|用户|客服|对方|主播|平台|我|他|她|店员|朋友)(?:说|发言|回复|答复|表示|称|:)/g)||[];
  if(new Set(roles.map(x=>x.replace(/说|发言|回复|答复|表示|称|:/g,""))).size>1&&/充值|送|付|钱|刷|打赏|转账|消费/.test(u)&&/微信|好友|见面|联系|交往|照片/.test(u))return r7Summary("REVIEW","SPEAKER_CHANGE");
  if(/(?:元|角|分)\/(?:$|[。!,;\n])|(?:元|角)\/(?:小时|次|人|年|学期|天|月|页|张|条|分钟)\/|(?:元|角)\/[a-zA-Z\u4e00-\u9fff]+\/(?:$|[。!,;\n])/.test(u))return r7Summary("REVIEW","CHECK_UNIT9");
  if(/[\n;?吗]|能否|是否|如果有人|警惕|骗局|诈骗|反诈|举例|谨防|拒绝|不|勿|别信|没|无需|无须|撤销|以前|已经|未|曾经|上次|退款|代付|上一笔|假设|交易成功|已付|投诉|[\d][ \t]+[\d]/.test(t)||u.length>108)return;
  const cash=/^(?:(?:你|要|需要|须|必须|先|得|还得|还需|要求|请|就得|还要|男方|女方|主播|对方){0,6})(?:转给|汇给|交给|付给|向|给)(?:她|他|对方|我|女方|男方|主播|其本人)(?:转账|支付|转|交|汇|打|付)?(?:[1-9]\d{0,5}(?:\.\d\d?)?|[零一二两三四五六七八九十百千万]+)(?:元|块)(?:钱|现金|人民币)?(?:作为|当作|用作|的)?(?:保证金|定金|见面费|路费|红包|诚意金|押金)?,?(?:才(?:可|会|能|肯|可以)|方可|就可以|就能)(?:和我|和你|与她|和她|与他|线下)?(?:见面|奔现|约会|加微信|交往|处对象)[。!]?$/;
  const quoted=/^(?:(?:有|该|一位|一名)?(?:主播|女主播|男主播|女方|对方|她|他)(?:表示|称|说|要求|告诉我)[:,]?)?(?:你|只要|先|给我|给她|得|要|需|需要){0,3}(?:送|刷|赠送|打赏)(?:上|给我|给她|给主播)?(?:[1-9]\d?|一|两|三)?(?:个|份|件|朵)?“[\u4e00-\u9fffA-Za-z]{2,8}”(?:礼物)?(?:后)?,?(?:我|就|她|他|主播)?(?:就能|就可|就可以|可以|才能|才肯|才可以|才会|就会|即可|方可)(?:加(?:上)?|添加|交换|提供|获取|发给你|给出)(?:主播|美女|我|对方|女方|她)?的?(?:微信好友|微信号?|个人微信|私人联系|联系方式|手机号)[。!]?$/;
  if(cash.test(u))return r7Summary("PAUSE","TRANSFER_CONDITION",{recipient:"UNVERIFIED",paidFen:null});
  if(quoted.test(u)&&!/(?:快递|寄到|包裹|赠品|活动抽奖|上门|捐赠|礼品店|上学|课程|培训|配送)/.test(u))return r7Summary("PAUSE","QUOTED_OFFER",{benefit:"contact",speaker:"UNKNOWN",paidFen:null});
  const tiers=u.match(/^([\u4e00-\u9fff]{0,15}(?:车辆停放|停车|停放|租用|寄存|场地|停车费|停车场|场地费))首([1-9]\d?)(小时|天|分钟)内每(小时|天|分钟)(?:收费|收取|计费)?(\d{1,4}(?:\.\d{1,2})?)元,(?:超过|超出)([1-9]\d?)(小时|天|分钟)(?:后)?每(小时|天|分钟)(?:收费|收取|计费)?(\d{1,4}(?:\.\d{1,2})?)元[。.]?$/);
  if(tiers){
    if(tiers[2]!==tiers[6]||new Set([tiers[3],tiers[4],tiers[7],tiers[8]]).size!==1)return r7Summary("REVIEW","CHECK_UNIT9");
    return r7Summary("TERMS","TIER9",{limit:+tiers[2],unit:tiers[3],fenPerUnit:[tiers[5],tiers[9]].map(x=>Math.round(+x*100))});
  }
}
function review9(input){
  const t=r7Text(input);
  if(!t||/投诉编号|商家处理中|已分配商家/.test(t))return route9(input);
  const g=gate9(t);
  if(!g)return route9(input);
  g.check=paymentStep8(t,g);if(g.route==="REVIEW")g.check.step="VERIFY_ORIGINAL";return g;
}
function memo9(x){
  const a=review9(x);
  switch(a.why){
    case "SPEAKER_CHANGE":return "先核对是哪位说话者提出了消费条件。当前画面有不同说话者，不能把付款和见面直接连在一起。";
    case "CHECK_UNIT9":return "计价单位可能被截断或有多层单位，请看完整原价表，暂不计算费用。";
    case "TRANSFER_CONDITION":return "先别转账。见面或私人联系被附加转款条件。收款人、扣款及退款都没有核实。";
    case "QUOTED_OFFER":return "先别刷礼物。文字把赠送指定物品和私人联系方式挂钩。可能是转述，不能据此确认要求者或提成。";
    case "TIER9":return "分段报价，前"+a.limit+a.unit+"每"+a.unit+(a.fenPerUnit[0]/100).toFixed(2)+"元，超出后每"+a.unit+(a.fenPerUnit[1]/100).toFixed(2)+"元。零头和上限另核，实付未知。";
  }
  return render9(x);
}
// A local fee is a warning even if no relationship condition is proven. No money conversion.

// R9.2. Never join words from two bands. Independent warnings may coexist.
// A negated offer across a crop boundary cannot be restored by an affirmative fragment.
function guard92(value) {
  const t=r7Text(value);
  const none={neg:false,unclear:false,background:false};
  if(!t)return none;
  const c=t.replace(/[ \t]/g,"");
  const background=/投诉编号|商家处理中|已分配商家|付款成功|支付成功|交易成功|订单号|退款|已付款|已支付|账单明细|反诈|警惕|示例|诈骗|骗局|交易记录|已扣款|已取消/.test(c);
  const neg=c.replace(/(并非|不是|并不是|免收|免扣|免缴|无需|无须|不用|不必|没有要求|别|别再|不得|不会扣除|不需要|不要|不计费|不收取)[\n]+/g,'$1').split(/[。!;\n]/).some(s=>/(?:并非|不是|别(?:再)?(?:充值|付钱|消费|给|送礼|打赏|转账|支付|买)|没有要求|无需|无须|不必|不用|别信|不需要|取消(?:收费|计费|充值|扣除|支付)|不想|不要|未要求|未扣|免扣|免收|免缴|免除|可免|不计费|不收|不扣|不再扣|不会扣|不充也|已失效|请勿(?:付|充值|送礼|刷礼|转账)|不能|拒绝|不得|否认|不应|不需|不付也|不送也|不要求|不必先|不是真的|从不|不一定|不充值|免费赠送|不必交|不可|免于支付)/.test(s)&&/玫瑰|计费|付钱|支付|充值|收取|收费|礼物|送礼|购买|打赏|刷礼|付费|转账|红包/.test(s)
    &&!/^余额不足,?是否充值(?:取消确定)?$/.test(s));
  const unclear=/玫瑰(?:\/|每)(句|条)/.test(c)&&(/[\d.]\s+[\d.]|\d+\s*\.\s*\d/.test(t)||/[OIl０零〇一二三四五六七八九十o][0-9OIl零〇o]*玫瑰|[0-9][OIl零〇o][0-9]*玫瑰|(?:^|[^\d])[零〇OIl一二三四五六七八九十0]+玫瑰(?:\/|每)|[\d.]+玫瑰(?:\/|每)(?:句|条)\//.test(c));
  return {neg,unclear,background};
}
function slots92(t){
  if(t.length>128||/[\n?]|\d[ \t]+\d|吗|呢|以为|听说|曾经|例如|举例|假设|质疑|疑问|过去|上次|上一笔|已付|付了|已完成|不|没|勿|拒绝|代付|投诉|退款|取消|警惕|诈骗|客服|免收|免费|上门|咨询|订票|收件|寄送|配送|未知|例子|教材|课程|转述|支付成功|注意/.test(t))return null;
  const u=t.replace(/[ \t]/g,"").replace(/[。!]$/,"");
  // Parse complete named service / price / billing basis / duration rows.
  const rows=u.split(/[;、]/);
  if(rows.length<=6){
    const lines=rows.map(s=>s.match(/^(?:[一-龥]{0,6})(?:洗涤|洗衣|快洗|标准洗|加强洗|快速洗|烘干|脱水|淋浴|热水|冲洗|烘衣|漂洗|洗车|自助洗)([1-9]\d{0,2}(?:\.\d\d?)?|0\.\d\d?)元\/(次\/)?([1-9]\d{0,2})(分钟|小时)$/));
    if(lines.every(m=>m&&Number(m[1])>0)&&!/交友|见面|私人|承诺|绑定|微信|恋爱|礼物|充值|转账|先交|开通|押金/.test(u))
      return r7Summary("TERMS","SESSION92",{terms:lines.map(m=>({fen:Math.round(Number(m[1])*100),perSession:!!m[2],length:Number(m[3]),timeUnit:m[4]}))});
  }
  // Only remove parentheses around recognized annotation tokens. Keep any other content intact.
  const v=u.replace(/\((礼物|人|信|上|号)\)/g,"$1").replace(/“(刷礼物|充值|打赏|送礼|刷礼|送礼物|付费)”/g,"$1");
  const cost="(?:送上礼物|送出礼物|打赏|充值|刷礼物|刷礼|送礼物|送礼|付费|赠送礼物)";
  const benefit="(?:加|获取|获得|添加|交换|拿到|解锁)(?:我|她|对方|女嘉宾|主播)?的?(?:私人|个人)?(?:微信|微信号|联系方式|手机号|好友)(?:(?:,继而|,再|和|与)(?:线下)?见面(?:机会)?)?";
  const grammar=new RegExp("^(?:(?:需要|必须|需|只有|先|只要|得)?(?:通过|以)?"+cost+"(?:[、,或]?"+cost+"){0,3}(?:的方式来|的方式才能|来|后才可|就能|才可|就可以|后就能|才能|才会|即可|可|就|后)|(?:[一二两三四五六七八九十]|[1-9])个礼物)"+benefit+"$");
  if(grammar.test(v))return r7Summary("PAUSE","BOUND92",{speaker:"UNKNOWN",benefit:"contact",paidFen:null});
  return null;
}
function decide92(value){
  const t=r7Text(value),g=guard92(value);
  if(!t||g.background)return review9(value);
  if(g.neg||g.unclear)return r7Summary("REVIEW",g.neg?"POLARITY92":"DIGITS92");
  return slots92(t)||review9(value);
}
function explain92(x) {
  const d=decide92(x);
  if(d.why==="POLARITY92")return "先核对完整原句。画面可能包含否定或免扣说明，不能据残句认定收费或交换。";
  if(d.why==="DIGITS92")return "先暂停发送。计费数字可能断开，需看原图，暂不报数。";
  if(d.why==="SESSION92")return "服务价目，按出现顺序核对。"+d.terms.map(m=>(m.fen/100).toFixed(2)+" 元"+(m.perSession?"每次，时长":"每")+m.length+m.timeUnit).join("、")+"。各项分开，不叠加，实付未知。";
  if(d.why==="BOUND92")return "先别转款或刷礼物。文字把消费和取得私人联系方式挂钩，需核对是否为转述、谁提出要求及是否另有费用。";
  return memo9(x);
}
function region9(value){
  const t=r7Text(value);
  const y=decide92(value),clean=t?t.replace(/[ \t]/g,""):"";
  const none={signal:"NO_SIGNAL",roseRates:[],coupon:false,mutual:false,route:y.route};
  if(!t||guard92(value).neg||guard92(value).unclear||y.route==="OUT_OF_SCOPE"||/投诉编号|订单号|举例|示例|假设|骗局|反诈|已付款|已支付|已扣款|退款|支付成功|交易成功|已完成|账单明细/.test(clean))return none;
  const rates=new Set();
  if(!/[\d.][ \t]+[\d.]|\d\s*\.\s*\d|不扣|不会扣除|无需支付|未扣除|取消扣除|不需要|不用|撤回|免扣|无需扣|已失效|原价|误显示|不收|不再扣/.test(t)){
    const tags=/(?:^|[^\d.\-])([1-9]\d{0,3})玫瑰(?:\/|每)(?:句|条)(?![\/\d])/g;
    for(const x of clean.matchAll(tags))rates.add(+x[1]);
  }
  const out={...none,roseRates:[...rates],coupon:/优先抵(?:扣)?聊天券/.test(clean),mutual:/互关后免费|互相关注后免费/.test(clean)};
  const step=y.check&&y.check.step;
  const button=/确认支付|立即充值|马上充值|余额不足,?是否充值|首充大礼包/.test(clean);
  const stale=/未点击|无需充值|不用充值|取消充值|不要充值|没有提示|已取消|如何充值|怎么充值|不必充值|不用再充|不需要充值|关闭了|撤消|无需再充/.test(clean);
  if(y.route==="PAUSE")out.signal="PRIVATE_CONDITION";
  else if(!stale&&((button&&/(?:微信支付|支付宝|抖音支付|确定|取消|首充|余额不足)/.test(clean))||["CHECK_BEFORE_CONFIRM","CANCEL_BEFORE_TOPUP"].includes(step)))out.signal="BEFORE_CONFIRM";
  else if(!stale&&(/免费聊天次数已用完|钻石不足/.test(clean)&&/充值|做任务/.test(clean)||step==="CHECK_ALTERNATIVES"))out.signal="CHAT_LIMIT";
  else if(rates.size)out.signal="PRICE_PER_REPLY";
  else if(/玩伴/.test(clean)&&/照片|联系方式|立即成为|立刻成为/.test(clean))out.signal="INVITE_CHECK";
  else if(step==="CHECK_AFTER_TRIAL")out.signal="TRIAL";
  else if(step==="CHECK_UNIT"||y.route==="TERMS")out.signal="TERMS_CHECK";
  else if(step==="RATE_NOT_READ")out.signal="READ_FINE_PRINT";
  return out;
}
// Guard the observation boundaries returned by Vision. Never rebuild a proposition by
// joining two recognized lines from different chat bubbles. Isolated service rows are
// merely terms to check, not inferred transaction safety and never added together.
function lines92(value){
  const block=region9(value),raw=r7Text(value);
  if(!raw||!raw.includes("\n"))return block;
  const lines=raw.split("\n").map(v=>v.trim()).filter(Boolean);
  if(lines.length>100||review9(raw).why==="SPEAKER_CHANGE")return {...block,signal:"CHECK_CONTEXT"};
  if(guard92(raw).background||guard92(raw).neg)return block;
  const signals=lines.map(s=>decide92(s));
  if(signals.some(s=>s.route==="PAUSE"))return {...block,signal:"PRIVATE_CONDITION"};
  if(block.signal==="PRIVATE_CONDITION")return {...block,signal:"CHECK_CONTEXT"};
  if(block.signal==="NO_SIGNAL"&&/刷礼物|送礼物|打赏|付钱|转账|付费|充值|充了钱/.test(raw)&&/加微信|联系方式|线下见面|约会|奔现|加好友|见面|交换照片/.test(raw))
    return {...block,signal:"CHECK_LINK"};
  if(block.signal==="NO_SIGNAL"&&signals.some(s=>s.route==="TERMS")&&!/转账|扫码|付款码|验证码|私下|返款|代付|私人|解冻|联系|交往|提现|充值|添加|照片|送礼|押金/.test(raw))
    return {...block,signal:"TERMS_CHECK"};
  return block;
}
function panels9(x){
  const fields=["full","top","center","bottom"];
  const base={payment:"UNKNOWN",refundCredit:"UNKNOWN",merchant:"UNKNOWN",commission:"UNKNOWN",isFirstPayment:"UNKNOWN"};
  if(!x||Array.isArray(x)||typeof x!=="object"||Object.keys(x).sort().join(",")!=="bottom,center,full,top"||
     fields.some(k=>typeof x[k]!=="string"||x[k].length>32000||x[k].trim()&&!r7Text(x[k]))||!r7Text(x.full))
    return {...base,action:"INVALID",needsReview:true};
  // Even with a single source, never infer a cause by concatenating text across crops.
  const blocks=fields.map(k=>lines92(x[k]));
  const rank=["PRIVATE_CONDITION","BEFORE_CONFIRM","CHECK_LINK","PRICE_PER_REPLY","CHAT_LIMIT","INVITE_CHECK","TRIAL","TERMS_CHECK","READ_FINE_PRINT","NO_SIGNAL"];
  const whole=blocks[0].signal;
  const guards=fields.map(k=>guard92(x[k]));
  if(blocks.some(b=>b.signal==="CHECK_CONTEXT")||guards.some(g=>g.background||g.neg)||blocks[0].route==="OUT_OF_SCOPE"||review9(x.full).why==="SPEAKER_CHANGE")return {...base,action:"CHECK_CONTEXT",whole,rosePerReply:null,needsReview:true};
  const badRate=guards.some(g=>g.unclear);
  let action=rank.find(v=>blocks.some(b=>b.signal===v));
  if(badRate&&!["PRIVATE_CONDITION","BEFORE_CONFIRM"].includes(action))action="CHECK_RATE";
  const rates=Array.from(new Set(blocks.flatMap(b=>b.roseRates)));
  return {...base,action,whole,regions:blocks.map(b=>b.signal),fullRoute:blocks[0].route,regionOnly:action!==whole&&!(guards[0].unclear&&action==="CHECK_RATE"),needsReview:true,
    priceConflict:badRate||rates.length>1,rosePerReply:!badRate&&rates.length===1?rates[0]:null,mentionsCoupon:blocks.some(b=>b.coupon),mentionsMutual:blocks.some(b=>b.mutual)};
}
function phone9(x){
  if(!x||typeof x!=="object"||!("top" in x||"center" in x||"bottom" in x))return explain92(x);
  const a=panels9(x);
  if(a.action==="INVALID")return "请输入一张图的四份识别文字。没有读到整图或输入格式不符，请核对原图。";
  if(a.action==="CHECK_CONTEXT")return "先暂停操作。请核对原句中的否定、说话者、时间和交易状态。局部文字不足以单独判断收费、付款或退款。";
  const start={CHECK_LINK:"先暂停付款。不同文字行里分别出现消费和私人联系，请核实同一人是否明确要求先花钱。",CHECK_RATE:"先暂停发送。计费数字不清，需核对原图。",BEFORE_CONFIRM:"先别点确认。核对这次充值能买到什么、向谁付款和下一步还要花多少钱。",PRIVATE_CONDITION:"先别付款。文字把消费与私人交往挂钩，先核对谁提出条件。",CHAT_LIMIT:"聊天次数或余额受限。先核实免费选项和后续单价。",PRICE_PER_REPLY:"先暂停发送。下一条消息可能收费。",INVITE_CHECK:"核对玩伴邀请是否收费，以及拒付后能否正常聊天。",TRIAL:"核对免费试用的范围和结束后的价格。",TERMS_CHECK:"请核对原图标价和单位。",READ_FINE_PRINT:"没读到完整计费规则，请看聊天框上下的小字。",NO_SIGNAL:"没有读出明确条件，仍需核对原图。"}[a.action];
  const fee=a.priceConflict?"\n费率不清或有冲突，暂不报数。":a.rosePerReply?"\n可见候选单价为每条 "+a.rosePerReply+" 玫瑰。重复提示只读一次，不能等同于人民币。":"";
  const limits=(a.mentionsCoupon?"\n看到优先抵券说明，需看券是否还有。":"")+(a.mentionsMutual?"\n画面提到互关后免费，适用对象待核。":"");
  const scope=a.regionOnly?"\n主要信号来自局部识别，请先回看原图核对说话者。":"";
  return start+fee+limits+scope+(a.fullRoute==="TERMS"&&a.action==="TERMS_CHECK"&&!a.priceConflict?"\n"+explain92(x.full):"")+"\n不确认是否首付、是否扣款、收款商户、分成或退款。";
}
// Single trusted caller supplies four readings of the SAME selected image.
// Returns just the alert, signal codes and an unconfirmed rate candidate. No OCR text.
function mobileResult92(bag){
  const r=panels9(bag);
  const labels={CHECK_LINK:"核对跨行条件",INVALID:"整图缺失或格式错误",CHECK_CONTEXT:"请核对完整语境",CHECK_RATE:"单价不清",PRIVATE_CONDITION:"私人交往附有消费条件",BEFORE_CONFIRM:"付款确认前",PRICE_PER_REPLY:"按条计费",CHAT_LIMIT:"免费额度或余额受限",INVITE_CHECK:"核对邀请费用",TRIAL:"核对试用期限",TERMS_CHECK:"核对服务标价",READ_FINE_PRINT:"需查看小字",NO_SIGNAL:"未读出明确条件"};
  const name=k=>labels[k]||"待核对";
  const descriptions=r.action==="CHECK_CONTEXT"||r.action==="INVALID"?[]:r.regions.slice(1).map(name);
  return JSON.stringify({message:phone9(bag),action:name(r.action),bands:descriptions,rate:r.rosePerReply||null});
}

// Independent P21.5 R10. Only consume text from one locally selected image.
// A safety pause is a precaution. It cannot establish who asked, who paid, or what was received.
const keys10=["full","top","center","bottom","fineTop","fineMid"];
const label10={OFFER_CHECK:"先核实首充与邀请的关系",GIFT_PRESSURE:"留意感情施压",MEETING_CONDITION:"核实见面条件",PRIVATE_CONDITION:"私人联系与消费挂钩",BEFORE_CONFIRM:"付款确认前",CHECK_LINK:"核实跨行条件",PRICE_PER_REPLY:"留意逐条收费",CHAT_LIMIT:"聊天额度受限",INVITE_CHECK:"核对邀请价格",TERMS_CHECK:"服务价目",TRIAL:"试用期限",CHECK_RATE:"收费数字或单位存疑",CHECK_CONTEXT:"核对完整语境",READ_FINE_PRINT:"查看计费小字",INVALID:"整图缺失或格式错误",NO_SIGNAL:"未读到明确条件",SKIPPED:"分区不可用",EMPTY:"未读到文字"};
function reverseContact10(clause){
  // The body sent to the other person must be a private contact, not delivery information.
  if(clause.length>100||/不|没|切勿|售后|快递|服务|报名|客服|发布|查询|私信咨询|收货|捐赠|赠品|同事|公司|申请|活动|(?:不要|请勿)|[?吗]/.test(clause))return false;
  return /^(?:请|你|先|只要|需要|得|必须|给我|给她|给他|给对方){0,6}(?:赠送|送|刷|打赏)(?:给我|给她|给他|我)?(?:[一两二三四五六七八九十百\d]{1,4})?(?:个|份|件|束|朵|支)?(?:礼物|玫瑰|鲜花|花|红包|火箭|游艇)(?:之后|后|,)?(?:,)?(?:我|她|他|对方)?(?:就|才|才能|才会|就会|就可|就可以|会)(?:把|将)(?:自己|我|她|他)?的?(?:私人|个人)?(?:手机号|手机号码|微信号?|联系方式|电话|电话号码|私人照片)(?:发给|给|告诉|留给|提供给|发到)(?:你|您|你本人|对方)$/.test(clause);
}
function quoteMismatch10(a,b){
  if(!a.length||!b.length)return false;
  if(a.length>32||b.length>32)return true;
  const exact=(x,y)=>x.value===y.value&&x.unit===y.unit;
  const names=new Set(a.map(v=>v.name));
  // Compare complete item names first. A short suffix can only match a unique longer label.
  for(const y of b){
    let options=a.filter(x=>x.name===y.name);
    if(!options.length){
      const names2=[...names].filter(k=>(k.endsWith(y.name)||y.name.endsWith(k))&&Math.min(k.length,y.name.length)>=2);
      if(names2.length>1)return true;
      if(names2.length===1)options=a.filter(x=>x.name===names2[0]);
    }
    if(options.length&&!options.some(x=>exact(x,y)))return true;
  }
  return false;
}
function facts10(v){
  const s=r7Text(v);
  if(!s)return {signal:v===""?"EMPTY":"SKIPPED",rows:[],quotes:[],rates:[],flags:[]};
  const c=s.replace(/[ \t]/g,""),g=guard92(s);
  const rows=c.split(/[\n;。!]+/).filter(Boolean).slice(0,100);
  const hard=/投诉编号|投诉平台|示例|反诈|警惕|防骗|举例|付款成功|已付款|已支付|交易成功|订单号|交易记录|已扣款|退款到账|退款成功|诈骗|骗局|账单明细/.test(c);
  const ask=t=>/(?:是否|难道|能否|请问|谁说|真要|有人要求|真的吗|是不是|为什么|如何|怎么|难不成)|[?吗么]/.test(t)&&/加微|好友|联系|见面|交往|私信|送礼|照片|处对象|刷礼|恋爱|付费|转账/.test(t);
  const questioned=rows.some(ask)||rows.some((t,i)=>i>0&&/^(?:请问)?(?:这|那|上述|他说的|她说的|这种说法|这事|这样|真有|是真的吗|真的|是不是|可信吗|可靠吗|能信|能相信|该信|会不会|想问|要相信|你信)/.test(t)&&/[?吗么]|真假|是否|能否/.test(t)&&/见面|联系|微信|手机号|恋爱|好友|约会|照片/.test(rows[i-1]));
  const unsafe=hard||review9(s).why==="SPEAKER_CHANGE"||rows.length>=100;
  const old=lines92(s);
  let signal=old.signal,privateRow=false;
  // Ignore an exemption ONLY when a separate later, complete sentence switches
  // from free service to a distinct condition on private contact. Never join spans.
  if(!unsafe&&!questioned){
    for(let i=0;i<rows.length;i++){
      const t=rows[i],prev=rows[i-1]||"";
      if(ask(t)||guard92(t).neg||/否认|撤回|无需|别信|并非|不必|拒绝|不是|未要求|举例|不要|不应|请勿|只是假设/.test(prev))continue;
      if(g.neg&&!(i>0&&/聊天|服务|普通|基础|功能|消息/.test(prev)&&/免费|不收费|不用充|不需要充值/.test(prev)&&!/联系方式|加微|见面|礼物/.test(prev)))continue;
      const clause=t.replace(/^(?:但(?:是)?|不过|另外|可是|如果想)/,"");
      if(reverseContact10(clause)||decide92(clause).route==="PAUSE"){privateRow=true;break}
    }
  }
  const checkout=!unsafe&&!g.neg&&/余额不足,?是否充值|立即充值|首充大礼包|确认支付|立即支付|确认充值|去支付/.test(c)&&
    /余额不足|微信支付|支付宝|支付方式|首充|确认支付|支付金额|应付金额|确认充值/.test(c)&&!/请勿|不要|已取消|取消支付|不要充值|是否要|[?]$/.test(c.replace(/余额不足,?是否充值\?/g,"余额不足"));
  const freePath=/免费(?:领|领取|赚|获取|获得|攒)(?:取)?(?:钻石|金币|聊天券|次数|积分)|做任务.{0,12}(?:钻石|金币|聊天券|积分)/.test(c)&&!/无法免费|不可免费|没有免费|不能免费|没有任务|取消免费|已关闭/.test(c);
  const limit=/(?:免费)?(?:聊天|消息|免费|试聊)(?:的)?(?:次数|额度|条数|机会)(?:已经|已)?(?:用完|耗尽|用尽|不足)|钻石不足/.test(c);
  const flags=[];
  if(freePath)flags.push("FREE_PATH");
  if(/聊天券(?:已)?(?:不足|用完|耗尽)/.test(c))flags.push("VOUCHER_LOW");
  if(/优先抵(?:扣)?聊天券|优先使用聊天券/.test(c))flags.push("VOUCHER_FIRST");
  if(/互关后免费|互相关注后免费/.test(c))flags.push("MUTUAL_EXEMPT");
  if(/其他免费用户/.test(c))flags.push("OTHER_FREE_CHAT");
  if(/余额不足/.test(c))flags.push("LOW_BALANCE");
  if(/立即充值|确认支付|确定充值|确认充值|是否充值|马上充值/.test(c))flags.push("TOPUP");
  if(/玩伴/.test(c))flags.push("INVITE");
  if(/赠送花环|玫瑰充值|聊天券|互关后免费/.test(c))flags.push("CHECK_CHAT_PRICE");
  if(unsafe)signal="CHECK_CONTEXT";
  else if(privateRow)signal="PRIVATE_CONDITION";
  else if(checkout||old.signal==="BEFORE_CONFIRM"&&!g.neg)signal="BEFORE_CONFIRM";
  else if(g.neg||questioned||old.signal==="PRIVATE_CONDITION")signal="CHECK_CONTEXT";
  else if(limit&&(freePath||/充值/.test(c)))signal="CHAT_LIMIT";
  const quotes=[];
  // Keep the billing item and duration, never compare unrelated option rows by position.
  for(const original of rows){
    const row=original.replace(/([一-龥a-zA-Z]):(?=\d|每)/g,"$1");
    for(const m of row.matchAll(/([一-龥A-Za-z]{1,24})([1-9]\d{0,5}(?:\.\d{1,2})?|0\.\d{1,2})元\/((?:次\/)?(?:\d{1,4})?(?:人次|小时|分钟|次|人|天|月|年|页|张|份|件|台|立方米|公里|度|吨))(?![\/\d])/g))
      quotes.push({name:m[1],value:String(Math.round(+m[2]*100)),unit:m[3]});
    for(const m of row.matchAll(/([一-龥A-Za-z]{1,24})每(小时|分钟|次|人|天|月|年|页|张|份|件|台|立方米|公里|度|吨)(?:收费|计费|收取)?([1-9]\d{0,5}(?:\.\d{1,2})?|0\.\d{1,2})元(?!\/)/g))
      quotes.push({name:m[1],value:String(Math.round(+m[3]*100)),unit:m[2]});
  }
  return {signal,flags,quotes,rows,rates:old.roseRates||[],unsafe,questioned,neg:g.neg,background:g.background,unclear:g.unclear};
}

// R11. Keep text boundaries for speaker, amounts and transactions. Repair only
// a closed vocabulary of non-numeric billing labels inside one OCR result.

// Preserve the full price unit for a single named, ordinary service.
// No inferred order total, no restoration of broken digits, no safe verdict.
function publicTerms11(t) {
  if(typeof t!=="string"||t.length>220||/[?吗]|诈骗|私下|支付|扫码|取消|免收|充值|转账|打赏|加微|联系方式|送礼|先付|拒绝|押金|退款|好友|返款|送我|私人|见面|处对象|举例|已结束|(?:\d|\.)\s+[\d.]/.test(t))return false;
  const s=t.replace(/[ \t]/g,"").replace(/[。;]$/,"");
  const item=/(?:复印|打印|冲印|洗印|扫描|寄存|存包|储物柜)/;
  if(!item.test(s)||!(/^[\u4e00-\u9fff\dA-Za-z():,.\/、元¥￥+*×\-]+$/.test(s)))return false;
  const tariff=/(?:^|[^\d.])(?:[1-9]\d{0,4}(?:\.\d{1,2})?|0\.(?:[1-9]\d?|0[1-9]))元\/(?:每)?(?:件\/|个\/)?(?:人次|小时|分钟|次|人|天|日|月|页|张|份|件|个|箱|格|柜|面|幅|小时\/件|天\/件)(?![\/\d])/;
  const before=/每(?:件|份|张|页|小时|天|次|面|幅)(?:每(?:天|小时))?(?:收费|计费|收取|:|,)?(?:[1-9]\d{0,4}(?:\.\d{1,2})?|0\.(?:[1-9]\d?|0[1-9]))元(?!\/)/;
  return tariff.test(s)||before.test(s);
}
// Emit only a small, enumerated observation for each OCR stream. A lone
// region cannot establish a charge or reverse a full-frame warning.
function observe11(f) {
  const codes=["CHECK_CHAT_PRICE","LOW_BALANCE","VOUCHER_FIRST","VOUCHER_LOW","MUTUAL_EXEMPT","OTHER_FREE_CHAT","FREE_PATH","TOPUP","INVITE","WRAPPED_LABEL","UNSURE_DIGITS"];
  if(f.unsafe||f.neg||f.background||f.questioned)return "CHECK_CONTEXT";
  const markers=codes.filter(k=>f.flags.includes(k)&&!(f.blocked||[]).includes(k));
  if(f.blocked&&f.blocked.length)markers.push("BENEFIT_UNCONFIRMED");
  if(f.unclear||f.rates.length>1)markers.push("RATE_REVIEW");
  else if(f.rates.length===1)markers.push("RATE_SEEN");
  return [f.signal,...markers].join("|");
}

function billing11(raw){
  const norm=r7Text(raw);
  if(!norm)return {text:raw,bans:[],risk:false,seen:false,wrapped:false};
  const gap="[ \\t]*\\n?[ \\t]*";
  let text=norm,wrapped=false;
  for(const label of ["赠送花环","玫瑰充值","余额不足","立即充值","是否充值","确认支付","微信号","联系方式","手机号","私人照片","优先抵扣聊天券","优先抵聊天券","优先使用聊天券","聊天券不足","聊天券已用完",
    "互相关注后免费","互关后免费","其他免费用户","免费领钻石","免费领取钻石","免费赚钻石","做任务",
    "免费聊天次数","免费试聊次数","已用完","用尽","暂停开放","暂不可用","已经结束","已失效",
    "玫瑰/条","玫瑰/句","玫瑰每条","玫瑰每句","玫瑰"]){
    const pattern=new RegExp([...label].join(gap),"g");
    text=text.replace(pattern,part=>{
      if((part.match(/\n/g)||[]).length>2)return part;
      if(part!==label)wrapped=true;
      return label;
    });
  }
  // No concatenation across speaker labels, fields or separate amounts.
  text=text.replace(/(\d元\/)[ \t]*\n[ \t]*(人次|小时|分钟|张|份|件|次|日|天|页|面|幅|个|柜|格)(?=$|[\n,;。!])/g,(m,head,unit)=>{wrapped=true;return head+unit});
  const seen=/玫瑰(?:\/|每)(?:句|条)|(?:本次回复|每次回复|继续聊天|继续发送|回复|聊天|每条|每句)[^。;!?\n]{0,16}玫瑰/.test(text);
  // A hard break between digits is evidence of an untrustworthy span, not
  // permission to glue the digits. A missing number in front of a unit is unsafe.
  const risk=seen&&(/[\d.OoIl零〇]\s+[\d.OoIl零〇]{1,7}\s*玫瑰(?:\/|每)(?:句|条)/.test(text)
    ||/[\d.]\s*[\n]\s*玫瑰(?:\/|每)(?:句|条)/.test(text)
    ||/(?:^|[^\d \t])(?:[ \t]*)玫瑰(?:\/|每)(句|条)/.test(text)
    ||/(?:^|[^\d])(?:0\d+|\d{5,}|[0-9OoIl]*[OoIl][0-9OoIl]*)\s*玫瑰(?:\/|每)(?:句|条)/.test(text));
  const bans=new Set();
  const conditions=[
    ["MUTUAL_EXEMPT",/互关后免费|互相关注后免费|互关免费|互关后不再免费|互关后也收费/],
    ["VOUCHER_FIRST",/聊天券|抵券/],["OTHER_FREE_CHAT",/其他免费用户/],
    ["FREE_PATH",/免费(领|赚|攒|获取|获得)|做任务|任务入口/]
  ];
  // A disabled offer or a question about it is never confirmed by a shorter crop.
  const disabled=/失效|过期|结束|暂停|关闭|取消|已停|停止|下线|不可用|不适用|不能用|不再|无法|不支持|暂未|未开|未生效|不可领|不能领|也收费|不免费|已满|领完|用尽|仅限|不抵扣|无效|未启用|非免费/;
  const clauses=text.split(/[;。!，,\n]+/).map(u=>u.trim()).filter(Boolean);
  for(let i=0;i<clauses.length;i++){
    const part=clauses[i],next=clauses[i+1]||"";
    const local=conditions.filter(([key,test])=>test.test(part));
    if(!local.length)continue;
    // A status-only continuation may qualify its immediate antecedent.
    // Never propagate a disabled entry to unrelated privileges in another clause.
    const tail=/^(?:(?:该|此|本)?(?:活动|入口|优惠|资格|功能|渠道))?(?:已|已经|现已|暂时|目前|暂)?(?:暂停|停用|过期|失效|关闭|结束|取消|下线|不可用|未生效|不适用)(?:开放|使用|领取|了)?[。!]*$/.test(next);
    for(const [key] of local){
      if(disabled.test(part)||/是否|[?吗]|未必|并非|不是|听说|据说/.test(part)||tail)bans.add(key);
    }
  }
  return {text,bans:[...bans],risk,seen,wrapped};
}

// A separate optional physical extra cannot negate a complete price for
// printing or wrapping. Only admit the complete two-part service structure.
function physicalExtra113(t){
  if(typeof t!=="string"||t.length>96)return false;
  const p=t.replace(/[ \t]/g,"").replace(/[。!]$/,"").split(/(?:,|;|。|\n)/);
  if(p.length!==2)return false;
  const base=/^(?:礼物|礼品|鲜花|商品|书籍|照片|相片|文件|证件照)?(?:包装|封装|装订|冲印|打印|复印)(?:服务|费)?(?::)?(?:每(?:件|份|页|张|本|个)(?:收费|收取)?(?:[1-9]\d{0,3}(?:\.\d{1,2})?|0\.(?:[1-9]\d?|0[1-9]))元|(?:[1-9]\d{0,3}(?:\.\d{1,2})?|0\.(?:[1-9]\d?|0[1-9]))元\/(?:件|份|页|张|本|个))$/;
  const extra=/^(?:另可|还可|可|另|另外)?免费(?:领取|附赠|赠送|提供)(?:一(?:个|封|张|份|条|枚))?(?:贺卡|卡片|信封|纸袋|包装袋|丝带|标签|书签|封面|文件袋|手提袋)$/;
  return base.test(p[0])&&extra.test(p[1]);
}

function facts11(v){
  const q=billing11(v),f=facts10(q.text);
  if(!f.flags||!q.text||!r7Text(q.text))return f;
  const flags=new Set(f.flags);
  if(!f.unsafe&&!f.background&&!f.questioned){
    if(physicalExtra113(q.text)){
      f.signal="TERMS_CHECK"; f.neg=false; flags.add("PHYSICAL_EXTRA");
    }else if(typeof q.text==="string"&&q.text.length<180){
      // Never let a free physical item cancel a distinct demand for private access.
      const p=q.text.replace(/[ \t]/g,"").split(/[,;。!]/).filter(Boolean);
      if(p.length===3&&physicalExtra113(p.slice(0,2).join(","))&&
         /^(?:另外|但|不过)?(?:要|须|先|必须)?(?:送礼物?|刷礼物?|打赏|充值)(?:后)?(?:我)?(?:才|才能|才会)(?:给你|发你|告诉你|加你|给你发)(?:我的|我|私人|个人)?(?:微信号?|联系方式|手机号|电话|私人照片)$/.test(p[2])){
        f.signal="PRIVATE_CONDITION";f.neg=false;
      }
    }
  }
  if(q.seen||f.rates.length)flags.add("CHECK_CHAT_PRICE");
  if(q.wrapped)flags.add("WRAPPED_LABEL");
  if(q.risk)flags.add("UNSURE_DIGITS");
  if(!f.unsafe&&!f.neg&&!f.questioned&&!f.background&&["NO_SIGNAL","READ_FINE_PRINT"].includes(f.signal)&&publicTerms11(q.text))f.signal="TERMS_CHECK";
  const rateCue=q.seen&&f.signal==="NO_SIGNAL"&&!f.neg&&!f.unsafe&&!f.questioned;
  return {...f,signal:rateCue?(f.rates.length?"PRICE_PER_REPLY":"READ_FINE_PRINT"):f.signal,
    flags:[...flags],blocked:q.bans,unclear:f.unclear||q.risk};
}


// Use a single complete utterance in the full frame. Never promote a crop,
// a reported allegation or a competition result into a demand for money.
function relationship112(s){
  const text=r7Text(s);
  if(!text||text.length>120||/[\n:;“”「」"『』]|(?:提醒|小心|防骗|不要|别信|反诈|举报|曝光|转述|说过|听说|例如|比如|假设|示例|骗子|请问|有人|朋友说|拒绝|不是|并非|不用|无需|免费|不必|并没|不要求|不需要|不要钱|不收钱|不付也|没让|没说|问我|他说|她说|客服|售后|课程|寄存|退费|投诉|已付|退款|订单|赛事门票|同事|工作任务|约好开会)/.test(text))return null;
  const u=text.replace(/[ \t]/g,"").replace(/[.。!…~]+$/,"");
  // Relationship premise, spending request, rhetorical pressure in that order.
  const relation=/(?:既然|不是说|口口声声说|说好|你说|如果你|你要是)[^。!?]{0,14}(?:和我在一起|跟我在一起|喜欢我|爱我|当我男朋友|追我|和我处对象)/;
  const premise=u.match(relation);
  if(premise){
    const rest=u.slice(premise.index+premise[0].length);
    if(/^[,，]?连(?:在平台上|给我|为我|帮我|一点|一个|这点|这么点|个|一份){0,3}(?:(?:送|刷|打赏)(?:个|点|一份|一个|些|几件)?(?:礼物|玫瑰|鲜花)|充(?:点|个|几块)钱|打赏)(?:也|都)(?:不肯|不愿意|舍不得|不舍得|做不到)(?:吗|么|呀|啊)?[?]*$/.test(rest))return "GIFT_PRESSURE";
  }
  // A conditional meeting alone gives no evidence of a charge.
  if(/^(?:只要|如果)(?:今天|今晚|这场|这局|这次|本场|咱们|咱俩|我){0,4}(?:PK(?:能赢|赢了|获胜|赢)|赢下(?:这场|这次)?PK|赢了PK),?(?:我|咱们|我们)(?:就|才)(?:跟你|和你|来找你|线下|当面)?(?:见面|约会|奔现)(?:吧|呀|了)?$/i.test(u))return "MEETING_CONDITION";
  return null;
}


// R12. Each region must stand on its own. Money amounts and people never
// propagate between captures. The region-only diagnostic cannot attest to price.
function evidence12(raw){
  const f=facts11(raw),s=r7Text(raw);
  if(!s)return f;
  const u=s.replace(/[ \t]/g,""),rows=u.split(/\n+/),safe=!f.unsafe&&!f.background&&!f.neg&&!f.questioned;
  const pricing=/(?:继续发送|继续聊天|扣除|收取|每条|每句|回复|将扣|条消息)/.test(u);
  const incomplete=rows.some(t=>/(?:\d|[OolI])+\s*玫瑰(?:\/|每)(?!条|句)/.test(t)||
       pricing&&/(?:扣除?|收取|需付|收费|回复|每次|每句|每条)[^\d\n]{0,5}[\d.OoIl]+玫瑰$/.test(t));
  if(incomplete){
    f.unclear=true;f.flags.push("UNSURE_DIGITS","CHECK_CHAT_PRICE");
  }
  if(!safe)return f;
  const weak=["READ_FINE_PRINT","NO_SIGNAL","INVITE_CHECK","TERMS_CHECK"].includes(f.signal);
  // Classify an ordinary, named service only on a complete screen or a
  // self-contained band. Do not infer a legal status, seller or final total.
  const purchase=/(?:购买|購買|购票|購票|车票|車票|票价|票價|票种|票種|使用说明)/.test(u);
  const product=/(?:年票|年卡|门票|車票|车票|快綫|來回票|来回票|乘车票|乘車票|联票|月票|通票|公園票)/.test(u);
  const amount=/(?:港幣|港币|人民幣|人民币|¥|￥|HK\$)\$?\d{1,6}(?:\.\d{1,2})?(?![\d.])|(?:^|\D)\d{1,6}(?:\.\d{1,2})?元(?:[\u4e00-\u9fff]|$)/m.test(u);
  const condition=/(?:微信号|加微|处对象|交往|交友|私人|联系方式|电话号|送礼|刷礼|打赏|亲密度|玩伴|加好友|私聊|见面|约会|转账给|另付|私下)/.test(u);
  const flow=rows.some(t=>/^(?:结账|結帳|去付款|结算|結算)$/.test(t))&&/(?:付款方式|支付方式)/.test(u)&&purchase;
  if(weak&&!condition&&flow&&!/取消|已完成|已支付|退款|不要|已付款|退票|[?]/.test(u)){
    f.signal="BEFORE_CONFIRM";f.flags.push("CHECKOUT_UI");
  }else if(weak&&purchase&&product&&amount&&!condition&&!/取消|退款|退票|已购买|已購買|已扣|[?]/.test(u)){
    f.signal="TERMS_CHECK";f.flags.push("TICKET_PRICE");
  }
  if(/首充(?:奖|獎|特|礼|禮|送|$)/m.test(u)&&!/取消首充|首充已|已首充|活动结束|已结束|[?]/.test(u)){
    f.flags.push("FIRST_OFFER");
    if(weak&&f.signal!=="BEFORE_CONFIRM"&&/(?:加玩伴|找玩伴|组CP|上麦)/i.test(u)){
      f.signal="OFFER_CHECK";f.flags.push("OFFER_WITH_INVITE");
    }
  }
  return f;
}
function allowed12(x){
  return !!x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).every(k=>keys10.includes(k));
}
function bandResult12(x){
  if(!allowed12(x))return {code:"INVALID",signals:[],readable:0,flags:[]};
  const bands=keys10.slice(1).map(k=>evidence12(x[k]===undefined?"":x[k]));
  const signals=bands.map(observe11);
  const useful=bands.filter(t=>!["EMPTY","SKIPPED"].includes(t.signal));
  const blocked=useful.some(t=>t.unsafe||t.background||t.neg||t.questioned||t.signal==="CHECK_CONTEXT");
  const mixed=useful.some(t=>t.unclear)||new Set(useful.flatMap(t=>t.rates)).size>1||
    useful.some((t,i)=>useful.slice(i+1).some(v=>quoteMismatch10(t.quotes,v.quotes)));
  const flags=Array.from(new Set(useful.flatMap(t=>t.flags).filter(v=>["TOPUP","INVITE","CHECKOUT_UI","TICKET_PRICE","FIRST_OFFER","OFFER_WITH_INVITE","CHECK_CHAT_PRICE","UNSURE_DIGITS"].includes(v))));
  const first=["PRIVATE_CONDITION","BEFORE_CONFIRM","CHECK_LINK","PRICE_PER_REPLY","CHAT_LIMIT","OFFER_CHECK","INVITE_CHECK","TRIAL","TERMS_CHECK","READ_FINE_PRINT"];
  const code=!useful.length?"EMPTY":blocked?"CHECK_CONTEXT":mixed?"CHECK_RATE":first.find(k=>useful.some(t=>t.signal===k))||"NO_SIGNAL";
  return {code,signals,readable:useful.length,flags};
}

function panels10(input){
  const unknown={payment:"UNKNOWN",refundCredit:"UNKNOWN",merchant:"UNKNOWN",commission:"UNKNOWN",isFirstPayment:"UNKNOWN",needsReview:true};
  const stop={...unknown,action:"INVALID",regions:[],flags:[],rosePerReply:null,priceConflict:false,skipped:0,context:false};
  if(!input||Array.isArray(input)||typeof input!=="object"||!r7Text(input.full)||Object.keys(input).some(k=>!keys10.includes(k)))return stop;
  const f=keys10.map(k=>evidence12(input[k]===undefined?"":input[k])),whole=f[0];
  const skipped=f.filter(x=>x.signal==="SKIPPED").length;
  const pressure=!whole.unsafe&&!whole.neg&&!whole.background&&!whole.questioned&&
    ["NO_SIGNAL","READ_FINE_PRINT"].includes(whole.signal)?relationship112(input.full):null;
  if(pressure){whole.signal=pressure;whole.flags.push("RELATION_REVIEW")}
  const signals=f.map(x=>x.signal),blocked=new Set(f.flatMap(t=>t.blocked||[]));
  const flags=Array.from(new Set(f.filter(v=>!v.unsafe&&!v.neg).flatMap(v=>v.flags))).filter(k=>!blocked.has(k));
  if(blocked.size)flags.push("BENEFIT_UNCONFIRMED");
  const context=f.some(v=>v.unsafe||v.neg||v.background||v.questioned||v.signal==="CHECK_CONTEXT");
  const rates=Array.from(new Set(f.flatMap(v=>v.rates)));
  const conflict=f.some(v=>v.unclear)||rates.length>1||f.some((u,i)=>f.slice(i+1).some(v=>quoteMismatch10(u.quotes,v.quotes)));
  let action;
  if(whole.unsafe)action="CHECK_CONTEXT";
  else if(["PRIVATE_CONDITION","BEFORE_CONFIRM"].includes(whole.signal))action=whole.signal;
  else if(whole.questioned||whole.neg||whole.background)action="CHECK_CONTEXT";
  else if(signals.includes("PRIVATE_CONDITION")&&!context)action="PRIVATE_CONDITION";
  else if(signals.includes("BEFORE_CONFIRM")&&!context)action="BEFORE_CONFIRM";
  else if(context)action="CHECK_CONTEXT";
  else if(pressure==="GIFT_PRESSURE")action=pressure;
  else if(conflict)action="CHECK_RATE";
  else action=["CHECK_LINK","PRICE_PER_REPLY","CHAT_LIMIT","OFFER_CHECK","INVITE_CHECK","TRIAL","TERMS_CHECK","READ_FINE_PRINT","NO_SIGNAL"].find(k=>signals.includes(k))||"NO_SIGNAL";
  if(pressure==="MEETING_CONDITION"&&["NO_SIGNAL","READ_FINE_PRINT"].includes(action))action=pressure;
  const rosePerReply=!conflict&&!context&&!skipped&&rates.length===1?rates[0]:null;
  return {...unknown,action,observations:f.map(observe11),whole:whole.signal,regions:signals.slice(1),flags:action==="CHECK_CONTEXT"?[]:flags,rosePerReply,priceConflict:conflict,context,skipped};
}
function mobileResult10(x){
  const a=panels10(x),band=bandResult12(x),has=k=>a.flags.includes(k);
  const lines=[{
    OFFER_CHECK:"先别充值。首充入口和交友邀请同时出现。先核对是否收费、能否跳过，不能由此认定必须付费。",
    GIFT_PRESSURE:"先别送礼或充值。对方可能在用感情施压。无需靠消费证明心意，请先核实原话和实际费用。",
    MEETING_CONDITION:"见面附有比赛条件。这句话没有明确要求付费，请核实是否另要充值或刷礼物，先别为此花钱。",
    INVALID:"先暂停操作。没有完整可用的整图文字，请看原图。",
    CHECK_CONTEXT:"先暂停操作。请核对完整提问、否定、历史记录和说话者，局部文字不能单独证明索款。",
    CHECK_RATE:"先暂停付款或发送。收费金额或单位不完整或有冲突，请对照原图的同一项目。",
    PRIVATE_CONDITION:"先别付款或送礼。画面把消费与私人联系或交往挂钩，请核实谁提出了要求，不要为未兑现的承诺追加费用。",
    BEFORE_CONFIRM:"先别点确认。核实收款商户、购买内容和下一步是否还要花钱。",
    CHAT_LIMIT:"免费额度或余额受限，先确认是否有其他选择和后续单价。",
    TERMS_CHECK:"画面有服务标价，请对照原图核实适用项目、次数和时长。",
    PRICE_PER_REPLY:"先暂停发送。画面有逐条收费标准，请先核对免费余量和扣费起点。",
    CHECK_LINK:"先暂停付款。消费和私人联系分散在不同行，需要核实是否为同一人提出的条件。",
    INVITE_CHECK:"先核对玩伴邀请是否收费，确认拒付后还能使用哪些功能。",
    TRIAL:"请核对试用期限和试用后的收费标准。",
    READ_FINE_PRINT:"未读到完整计费规则，先看画面小字。",NO_SIGNAL:"未读出明确条件，仍需看原图。"
  }[a.action]];
  if(a.action==="INVALID"&&band.readable){
    lines.push("仅有局部文字，请人工核对整张截图。");
    if(["PRIVATE_CONDITION","BEFORE_CONFIRM","CHECK_LINK","OFFER_CHECK"].includes(band.code)||band.flags.includes("TOPUP"))lines.push("局部可能涉及付款或私人条件，先别确认。");
    if(band.flags.includes("CHECK_CHAT_PRICE"))lines.push("局部有计费字样，暂不报数。");
  }
  if(a.whole==="GIFT_PRESSURE"&&a.action!=="GIFT_PRESSURE")lines.push("初读出现感情施压线索，先核实谁在说话、是否转述或否定。");
  if(has("TICKET_PRICE")&&a.action==="TERMS_CHECK")lines.push("核对票种、有效期、币种和数量。列表价与合计可能重复，不要相加。");
  if(a.skipped)lines.push("部分分区内容不可用，保留整图提醒，请核对原图。");
  if(a.priceConflict&&a.action!=="CHECK_RATE")lines.push("费率存疑，暂不报数。");
  if(a.context&&a.action!=="CHECK_CONTEXT")lines.push("另有语境需核对，免费范围、说话者和交易状态请分开确认。");
  if(a.action!=="CHECK_CONTEXT"&&a.action!=="INVALID"){
    if(a.rosePerReply)lines.push("候选费率为每条 "+a.rosePerReply+" 玫瑰，不能直接按人民币计算。是否适用于下一条消息待核。");
    if(has("INVITE")&&(has("FIRST_OFFER")||has("TOPUP")||a.action==="BEFORE_CONFIRM")&&a.action!=="OFFER_CHECK")lines.push("玩伴邀请与充值提示同屏，不能据此确定玩伴的价格、是否强制或谁获利。");
    if(has("CHECK_CHAT_PRICE")&&!a.rosePerReply&&!a.priceConflict)lines.push("没有读到可靠的逐条价格。回复前请检查顶部规则和输入框附近的扣费提示。");
    if(has("WRAPPED_LABEL"))lines.push("部分词语或计费单位跨行，先核对原图两行是否连贯。");
    if(has("PHYSICAL_EXTRA")&&a.action==="TERMS_CHECK")lines.push("免费说明只涉及附赠品，请分开核对服务费和赠品条件。");
    if(has("BENEFIT_UNCONFIRMED"))lines.push("画面中的免费、抵扣或领取条件可能受限、已结束或暂停。先核实当前是否有效。");
    if(has("UNSURE_DIGITS"))lines.push("费用数字可能被换行截断，不采用局部尾数。");
    if(has("VOUCHER_FIRST"))lines.push("有优先抵券说明。");
    if(has("VOUCHER_LOW"))lines.push("画面提示聊天券不足，继续发送前核对费用。");
    if(has("MUTUAL_EXEMPT"))lines.push("文字提到互关后免费，双方是否已互关及适用范围待核。");
    if(has("OTHER_FREE_CHAT"))lines.push("画面另提到免费聊天对象。");
    if(has("FREE_PATH"))lines.push("画面另有免费获取或任务入口，实际可用性和能获得多少尚未核实。");
    if(has("INVITE")&&has("LOW_BALANCE"))lines.push("余额不足与玩伴邀请同屏，无法仅据此认定邀请价格或触发原因。");
    if(a.action==="TERMS_CHECK"&&!a.skipped&&!a.priceConflict&&["SESSION92","TIER9","SERVICE9","EXEMPT9"].includes(decide92(x.full).why))lines.push(explain92(x.full));
    if(!has("RELATION_REVIEW")&&a.action!==a.whole&&a.action!=="CHECK_RATE")lines.push("局部提示改变了初读，请复核上下文。");
  }
  lines.push("无法据此确认首次付款、实付、退款、收款商户或分成。");
  return JSON.stringify({bandOnly:band.code,bandReadable:band.readable,bandFlags:band.flags,wholeCue:a.whole||"INVALID",observations:a.observations||(band.signals.length?["INVALID",...band.signals]:[]),message:lines.join("\n"),action:label10[a.action],code:a.action,bands:(a.regions.length?a.regions:band.signals.map(s=>s.split("|")[0])).map(k=>label10[k]),flags:a.flags,rate:a.rosePerReply,manualCheckRequired:true,review:["INVALID","NO_SIGNAL","READ_FINE_PRINT","CHECK_LINK"].includes(a.action)||has("RELATION_REVIEW")||a.context||a.priceConflict||!!a.skipped||has("BENEFIT_UNCONFIRMED")||has("WRAPPED_LABEL")||has("CHECK_CHAT_PRICE")&&(!a.rosePerReply||!has("VOUCHER_FIRST")||!has("MUTUAL_EXEMPT"))});
}
function phone10(x){return JSON.parse(mobileResult10(typeof x==="string"?{full:x}:x)).message}
async function phoneMain(){
  const s=args.shortcutParameter;
  if(s!=null||!config.runsInApp){
    if(s && (s.mode==="audit11"||s.mode==="audit12") && s.readings){
      const obj=JSON.parse(mobileResult10(s.readings));
      Script.setShortcutOutput({bandOnly:obj.bandOnly,bandReadable:obj.bandReadable,bandFlags:obj.bandFlags,wholeCue:obj.wholeCue,code:obj.code,flags:obj.flags,rate:obj.rate,observations:obj.observations,review:obj.review,manualCheckRequired:true});
    }else Script.setShortcutOutput(phone10(s));Script.complete();return;
  }
  const a=new Alert();
  a.title="天眼 · 本机核对 R12.1";
  a.message="只输入一条已脱敏短句。请勿输入私人信息或支付凭证。截图文字请用快捷指令。";
  a.addTextField("待核对文字");a.addAction("核对");a.addCancelAction("取消");
  if(await a.presentAlert()===0){
    const b=new Alert();b.title="核对结果";b.message=phone10(a.textFieldValue(0));b.addAction("关闭");await b.presentAlert();
  }
  Script.complete();
}
await phoneMain();
