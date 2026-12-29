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
    if(ux&&(actions.length===1||reason.length===1))out.complaintClosed="DISPLAYED";
    if(ux&&reason.length===1&&actions.length===1&&lines.indexOf(reason[0])>lines.indexOf(actions[0]))out.closureReason=reason[0].includes("终止继续投诉")?"STOPPED":"SELF_REPORTED_RESOLUTION";
    if(out.closureReason===U)flag("NO_UNAMBIGUOUS_REASON");
    if(/未确认完成|未完成|尚未完成|撤销确认完成/.test(t)||reason.length>1||actions.length>1){
      out.complaintClosed=out.closureReason=U;flag("CONFLICTING_UI")
    }
    const claims=[];
    const contested=/未充值|没有充值|充值未成功|并未付款|举例|假设|只是示例|充值失败|从未充值|更正金额/.test(t);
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
function showLocal(t) {
  const v=scanScreen(foldLabel(t));
  const has=f=>v.flags.indexOf(f)>=0;
  const money=x=>(x/100).toFixed(2).replace(/\.00$/,"")+"元";
  const units={ROSE:"玫瑰",DIAMOND:"钻石",YIN:"印币",MI:"米豆"};
  let lines=[];
  if(has("NO_SINGLE_TEXT")||has("MULTIPLE_SCREENS"))return "请只传入一张已脱敏截图提取的文字。多张需逐张处理。";
  if(v.type==="DASHBOARD"){
    const d=v.dashboard;
    lines.push(d?"甜丸APP近"+d.days+"天，投诉"+d.complaints+"，已回复"+d.replied+"，已完成"+d.completed+"。":"无法分清各行统计，请看原图。","不能据此推断退款数或逐案名单。");
  }else if(v.type==="COMPLAINT"){
    lines.push(v.complaintClosed==="DISPLAYED"?"页面显示已完成。":"无法确认结案状态。");
    lines.push(({STOPPED:"消费者终止继续投诉。",SELF_REPORTED_RESOLUTION:"消费者表示问题已解决。"})[v.closureReason]||"未可靠读出完成原因。");
    if(v.claimFen!==null)lines.push("自述充值额候选 "+money(v.claimFen)+"，请核对原文。");
    if(v.timeCandidates.length)lines.push("按页面排版推测有两组时间，请看原图确认。");
    if(has("BAD_DATE"))lines.push("有异常日期，未自动修正。");
    if(has("CHECK_ASSIGNED_LABEL"))lines.push("分配商家文字需人工核对。");
    lines.push("完成或评分不能证明退款到账。");
  }else if(v.type==="RECORD"){
    lines.push("记录需另核对原订单、退款状态和实际入账。");
  }else{
    if(v.action==="PAUSE")lines.push("建议暂停付款。文字可能把交钱或送礼与私人交往挂钩。请核对谁说的、有无否定或转述。");
    else if(has("INSUFFICIENT_TEXT"))lines.push("文字不足，无法判断收费条件。请核对被裁切或漏读的部分。");
    else lines.push("请核对收费条件。此结果不能证明交易安全。");
    if(has("COMPANION_UI"))lines.push("有玩伴入口，未据此推断加好友必须付费。");
    if(has("QUOTA_MENTION"))lines.push("文字提到余额或次数不足，需看是否只是提问。");
    if(has("FREE_OPTION_MENTION"))lines.push("有免费选项或额度的描述，请核对限制。");
    if(has("NO_CHARGE_STATED"))lines.push("文字提到免收费，请核实适用项目。");
    if(has("FIRST_TOPUP_UI"))lines.push("出现首充促销，不表示已经付款。");
    if(has("ATTRIBUTION_REVIEW"))lines.push("可能含提醒、引语或转述，请检查来源。");
    if(v.trialMinutes!==null)lines.push("免费体验标示 "+v.trialMinutes+" 分钟。");
    if(v.balance)lines.push("页面余额 "+v.balance.qty+units[v.balance.unit]+"，来源未知。");
    if(has("MULTIPLE_BALANCES"))lines.push("有多处余额，未合并。");
    if(v.rate)lines.push("标示费率 "+(v.rate.unit==="CNY"?money(v.rate.fen):v.rate.qty+units[v.rate.unit])+"/"+(v.rate.per==="month"?"月":"条")+"。");
    if(v.offers.length)lines.push("可读报价 "+v.offers.map(x=>(x.qty===null?"":x.qty+(x.extra===null?"":"+"+x.extra)+units[x.unit]+" ")+money(x.fen)).join("、")+"。");
    if(has("MULTIPLE_DISCOUNTS"))lines.push("有多档优惠，不能直接抵扣。");
    if(v.discountFen!==null)lines.push("标示优惠 "+money(v.discountFen)+"，适用条件待核。");
  }
  lines.push("仅核对文字。收款商户、付款与退款到账均未核实。");
  return lines.join("\n");
}

async function phoneMain() {
  let s=args.shortcutParameter;
  if(typeof s==="string"&&!/^(?:file:|https?:|\/private\/|\/var\/)/i.test(s.trim())){
    Script.setShortcutOutput(showLocal(s));
    Script.complete();
    return;
  }
  if(s!=null||!config.runsInApp){
    Script.setShortcutOutput("请传入一张截图提取的单段文本，不能直接传照片、列表或文件。");
    Script.complete();return;
  }
  const a=new Alert();
  a.title="天眼 · 文字核对";
  a.message="仅粘贴一段已脱敏文字。不要包含身份信息、订单号、验证码或支付凭证。多行内容请用快捷指令。";
  a.addTextField("待核对文字");a.addAction("本地核对");a.addCancelAction("取消");
  if(await a.presentAlert()===0){
    const b=new Alert();b.title="核对结果";b.message=showLocal(a.textFieldValue(0));b.addAction("关闭");await b.presentAlert();
  }
  Script.complete();
}
await phoneMain();
