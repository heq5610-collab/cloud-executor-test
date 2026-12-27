"use strict";
// Synthetic display evidence only. No external verification or raw values in output.
const excluded=/历史|旧单|旧订单|上笔|上次|上一单|过往|他单|前次|付款后|付后|支付后|扣款后|事后|交易完成后|回执|previous|historic|archiv|oldorder|priororder|afterpayment|postpayment|post-payment|afterpaying|paidreceipt/;
const doc=/授权书|授权函|授权文件|授权证明|授权凭证|授权委托|委托书|委托函|授权材料|授权协议|代收协议|mandate|authori[sz]ation(letter|document|form|certificate|proof)|letterofauthori|powerofattorney/;
const none=/未(?:提供|展示|见|出示|显示|附|上传|披露)|没有|无授权|无代收授权|不含授权|未授权|notprovided|notshown|nomandate|noauthori|noletter|missingdocument/;
const deny=/不代收|非代收|否认代收|不涉及代收|无代收声明|无第三方代收|未声称|未声明|没有代收|notcollect|noagency|nothirdparty|directpayment/;
const agency=/代收|代为收|代其收|代合同方收|受托收|委托.*收|代.*收款|onbehalfof|collect.*for|third.partycollect|collectionagent|proxycollect|agencycollection/;
const roleC=/合同|签约|合约|服务方|协议主体|contract|serviceprovider|supplier|seller/;
const roleP=/收款|接收方|资金接收|入账方|payee|recipient|receiv|beneficiary|collector/;
const order=/(?:订单(?:编号|号码|号|id)?|单号|order(?:number|no\.?|id|ref)?)[#:=为\-\[]*([a-z0-9][a-z0-9_-]*\d[a-z0-9_-]*)/gi;
const unique=set=>set.size===1?[...set][0]:null;
module.exports=function(raw,extract){
 let block=false,material=false,pre=false,claim=false,denied=false,has=false,invalid=false;
 const c=new Set,p=new Set,ids=new Set,parts=[],clean=[];
 for(let line of raw.normalize("NFKC").toLowerCase().replace(/[ \t]/g,"").split(/\n|[|。;]/)){
 if(!line)continue;
 if(excluded.test(line)){block=!/结束|end/.test(line);material=false;continue}
 if(/本次|当前|本单|本笔|current|checkout|付款前|支付前|beforepayment|prepayment|pre-payment/.test(line))block=false;
 if(block)continue;
 let timing=/付款前|支付前|付前|扣款前|交易前|beforepayment|beforepaying|pre-?payment|prior to payment|priortopayment|prepay/.test(line);
 if(timing)pre=true;
 let document=doc.test(line),negative=deny.test(line);
 if(negative)denied=true;
 if(document&&!none.test(line)){material=true;has=true}
 let field=/授权方|被授权|受托|委托方|受权|范围|有效期|期限|授权人|principal|agent:|scope|valid|grantor|grantee/.test(line);
 let label=line.split(/[:=]/)[0],value=line.split(/[:=]/).slice(1).join(":");
 if(!document&&!field&&!agency.test(line)&&!negative&&(roleC.test(label)||roleP.test(label))&&value){
 let set=roleC.test(label)?c:p;
 if(/未知|缺|遮|不明|无法|未显示|未提供|待核|不详|不可|模糊|unknown|missing|hidden|redacted|unreadable|[?*□]/.test(value))invalid=true;
 else set.add(value);
 clean.push(line);material=false;continue
 }
 if(!negative&&agency.test(line)&&(!none.test(line)||/声称|自称|声明|宣称|claim/.test(line)))claim=true;
 if(document||field||material&&!/支付方式|支付渠道|付款方式|channel|method|隐私/.test(line)){
 if(has)parts.push(line);
 continue}
 if(agency.test(line)||negative)continue;
 for(let m of line.matchAll(order))ids.add(m[1]);
 clean.push(line);
 }
 let parent=extract(clean.join("\n")),a=unique(c),b=unique(p),id=unique(ids),d=parts.join("|");
 let ok=a&&b&&!invalid&&a!==b&&!denied;
 let relation_state=!a||!b||invalid||denied&&claim?"UNKNOWN":a===b?(claim?"UNKNOWN":"DISPLAY_MATCH"):claim?"THIRD_PARTY_CLAIM":"DISPLAY_MISMATCH";
 let did=new Set([...d.matchAll(order)].map(m=>m[1]));
 let scope=/范围.{0,16}(本单|本次|当前|本笔|会员|订单)|覆盖本单|仅限本单|仅本单|适用本单|scope.{0,20}(order|membership)|thisorderonly/.test(d);
 let valid=/有效期内|期内有效|尚在有效期|当前有效|状态:有效|未过期|在有效期|stillvalid|inforce|currentlyvalid|withinvalidity|validnow/.test(d);
 let ordered=!!(ok&&d.includes(a)&&d.includes(b)&&d.indexOf(a)<d.indexOf(b));
 let conflict=/已过期|已撤销|已撤回|已失效|已到期|已作废|超出范围|不含本单|不涵盖|不适用|不包括|不覆盖|无效|revoked|expired|outofscope|notvalid|excludes/.test(d)||!!(id&&[...did].some(k=>k!==id));
 for(let x of d.split(/[|,]/)){
 let m=x.match(/(?:受托方|被授权方|受权方|agent|grantee|委托方|授权方|principal|grantor)[:=]([^:]+)$/);
 if(m&&/公司$|ltd$|llc$|inc$/.test(m[1])&&ok&&m[1]!==(/受托方|被授权方|受权方|agent|grantee/.test(x)?b:a))conflict=true;
 }
 let proof=!has?"NONE":conflict?"CONFLICT":pre&&claim&&ordered&&scope&&valid&&id&&did.has(id)&&!/遮|残缺|不清|缺失|cropped|illegible/.test(d)?"LINKED":"PARTIAL";
 return {...parent,relation_state,claim,proof,authorization_status:"UNVERIFIED",actual_recipient:"UNKNOWN",review_required:true,payment_clearance:false,status:"UNKNOWN REVIEW",evidence_level:"DISPLAY_ONLY"};
};