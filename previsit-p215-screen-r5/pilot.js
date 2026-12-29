// Tianyan V0.3 P21.5 R5. One input = one screen. No storage, network, or account access.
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
    if(ux&&(actions.length===1||reason.length===1))out.complaintClosed="DISPLAYED";
    if(ux&&reason.length===1&&actions.length<=1)out.closureReason=reason[0].includes("终止继续投诉")?"STOPPED":"SELF_REPORTED_RESOLUTION";
    if(out.closureReason===U)flag("NO_UNAMBIGUOUS_REASON");
    if(/未确认完成|未完成|尚未完成|撤销确认完成/.test(t)||reason.length>1||actions.length>1){
      out.complaintClosed=out.closureReason=U;flag("CONFLICTING_UI")
    }
    const claims=[];
    for(const l of lines){
      if(/没|不|未|退|要求|如果|假如|预计|拟|需要|还需|吗|[?]|充值失败|取消|申请|尚欠|计划|应付|待付|待充/.test(l))continue;
      const m=l.match(/^(?:累计|合计|本人已|共计|已)?充值(?:共计|累计|合计)?(\d{1,7}(?:\.\d{1,2})?)元(?:RMB)?[。.]?$/i);
      if(m)claims.push(fen(m[1]));
    }
    if(claims.length===1)out.claimFen=claims[0];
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
  const bal=t.match(/余额:(\d{1,8})(钻石|玫瑰)|(?:^|[;\n])(\d{1,8})[;\n](钻石|玫瑰)余额/);
  if(ui&&bal)out.balance={qty:+(bal[1]||bal[3]),unit:(bal[2]||bal[4])==="玫瑰"?"ROSE":"DIAMOND"};
  if(ui)for(const l of lines){
    const d=l.match(/立减(\d+(?:\.\d{1,2})?)元/);
    if(d){out.discountFen=fen(d[1]);continue}
    const m=l.match(/^(\d{1,8})(?:\+(\d{1,8}))?(玫瑰|钻石|印币|米豆)(?:¥(\d{1,7}(?:\.\d{1,2})?)元?|(\d{1,7}(?:\.\d{1,2})?)元)$/);
    if(m){out.offers.push({fen:fen(m[4]||m[5]),qty:+m[1],extra:m[2]?+m[2]:null,unit:({"玫瑰":"ROSE","钻石":"DIAMOND","印币":"YIN","米豆":"MI"})[m[3]]});continue}
    const single=l.match(/^¥(\d{1,7}(?:\.\d{1,2})?)$/);
    if(single)out.offers.push({fen:fen(single[1]),qty:null,extra:null,unit:U});
  }
  if(!ui){
    const m=t.match(/(?:^|[^\d.])(?:RMB(\d{1,6}(?:\.\d\d?)?)|(\d{1,6}(?:\.\d\d?)?)元)\/(月|条)/i);
    if(m&&!/立减|立省|节省|减免|优惠券/.test(t))out.rate={fen:fen(m[1]||m[2]),unit:"CNY",per:m[3]==="月"?"month":"message"};
  }
  function personalTerm(x) {
    const amount="(?:[0-9一二两三四五六七八九十百千.]+(?:元|块钱?|米豆|钻石|玫瑰))?";
    const payment="(?:充(?:值)?|付(?:款)?|转(?:账)?|送(?:我)?礼物|刷(?:个)?礼物|送礼)"+amount+"(?:送礼|刷礼物)?";
    const bridge="(?:之后|以后|后|了)?[,]?(?:我|你|我们)?(?:就|才|才能|就能|才会|就会|才可以|即可|就可以)";
    const reward="(?:给你|跟你|和你|把我的|给我)?(?:加(?:你|我|个)?(?:微信|私人联系方式)|添加微信|发(?:我的|私人|本人|私密)照片|线下见面|见面|做你女朋友|处对象)";
    return new RegExp("(?:先|必须|只有|需要|要先|^|你|请)(?:给我)?"+payment+bridge+reward).test(x);
  }
  // Restrict personal conditions to a single clause with a visible condition.
  for(const x of t.split(/[;\n。!]/)){
    if(/[?]|[被说称]我|怎么|为何|为什么|是否|难道|真的假的|还要|凭什么|不[给用付充]|莫要|警惕|骗局|不靠/.test(x))continue;
    if(/不是|不必|不用|无需|没有|不需要|不要求|不收|别|请勿|未曾|拒绝|提醒|谨防|小心|不要|诈骗|冒充|例子|示例|谣言|如果有人|不代表|听说|转述|举报|教程|说法|勿信|无法|不能|不会|勿|未|哪怕|即使|并非|不想|不愿|不再|不应该|不可以|不加|不见|就算|吗|么|[“”「」"]/.test(x))continue;
    if(personalTerm(x)){
      flag("PERSONAL_CONDITION_CANDIDATE");out.action="PAUSE";out.type="CONDITIONAL_TEXT";
    }
  }
  if(!out.offers.length&&!out.rate&&!free&&out.flags.every(x=>x==="QUESTION_PRESENT"))flag("INSUFFICIENT_TEXT");
  return out;
}

if (typeof module!=='undefined') module.exports={scanScreen};
