"use strict";
// Inputs are the R20 and R21 display-only outputs and the R21 extractor for isolated text.
module.exports=function fuse(raw,a,b,extract){
 if(typeof raw!=="string"||!raw.trim()||raw.length>16000||raw.split(/\r\n?|\n/).length>400)return b;
 let text=raw.normalize("NFKC").toLowerCase().replace(/[ \t]+/g,"");
 let relation=b.relation_state,privacy=b.privacy_state,channel=b.channel_state,counts=b.evidence_counts;
 const other=/另一(?:笔|单|订单|交易)|其他订单|不同订单|别的订单|第二笔|differentorder|otherorder|unrelatedorder/;
 const uncertainRole=/别名|别称|同名|曾用名|简称|关系未明|关系没有澄清|主体冲突|不同收款|多个收款|身份不明|alias|contradict|conflicting/;
 const cancelled=/已撤销|已终止|已过期|已失效|未声称|未声明|否认|绝非|并非|未经授权|expired|revoked|denies/;
 const agency=/代收|代理收款|受托|代为收款|onbehalf|collectionagent/;
 if(other.test(text)||uncertainRole.test(text)||b.source_scope==="CONFLICT"||agency.test(text)&&cancelled.test(text)||a.relation_state!=="UNKNOWN"&&a.relation_state!==relation)relation="UNKNOWN";
 const personal=/(?:个人|登录|支付|用户|会员|客户|安全|交易|身份|私人|personal|user|account|login|customer|security|id)(?:[a-z\u4e00-\u9fa5]{0,9})(?:标识|编号|账户|账号|号码|令牌|口令|密钥|验证码|代码|密码|凭据|id|number|identifier|code|token|password|pin|key|address|name)[:=→]/;
 if(a.privacy_flag||personal.test(text))privacy="PRESENT";
 else if(privacy!=="PRESENT"&&(/(?:个人|隐私|敏感|private|personal|privacy).{0,45}(?:残|模糊|截|挡|遮|不全|不确定|不详|未拍|丢失|难辨|无法|未知|缺|cropp|hidden|obscur|unknown|unclear)/.test(text)||a.privacy_state==="UNKNOWN"))privacy="UNKNOWN";
 const current=/本次|本笔|当前|本单|此单|本订单|现行|现用|本页|current|thisorder|thistransaction/;
 const route=/付款方式|支付方式|付款通道|支付渠道|付款渠道|结算方式|支付工具|支付选项|本单方式|本单渠道|可选|可用|已选|选中|勾选|paymentmethod|checkout|paymentchannel|paymentoption|acceptedmethod/;
 const historical=/历史|过往|上次|上笔|旧页|旧订单|广告|宣传|新闻|教程|示例|previous|historical|advertis|example/;
 let active=[],general=[],blocked=false;
 for(let line of text.split(/[\n;|。]|,(?=本次|本单|当前|此单|现行|现用|本笔|current|thisorder)/)){
  if(!route.test(line)||other.test(line)||historical.test(line))continue;
  if(/收款主体|合同主体|收款方|签约方|payee|contractparty/.test(line))continue;
  if(/冲突|矛盾|无法确认|尚待确认|未选定|取消选中|未能确认|无法确定|疑似|contradict|unclear|unknown/.test(line))blocked=true;
  if(current.test(line))active.push(line);else general.push(line);
 }
 const isolated=active.length?active:general;
 if(blocked&&isolated.length)channel="UNCERTAIN";
 else if(isolated.length&&(b.source_scope!=="CONFLICT"||active.length)){
   const q=extract(isolated.join("\n"));
   const positive=x=>x==="SELECTED"||x==="OFFERED";
   const explicit=active.length&&q.channel_state==="SELECTED"&&/[:=→]|已选|选中|勾选|指定|selected/.test(active.join(""));
   if(positive(q.channel_state)&&(q.channel_state===a.channel_state||q.channel_state===channel||explicit||q.channel_state==="OFFERED"&&active.length)){
    if(!positive(channel)||channel===q.channel_state){channel=q.channel_state;counts=Object.freeze({...counts,route:q.evidence_counts.route});}
    else channel="UNCERTAIN";
   }
 }
 if(/(?:选中|已选|selected).{0,40}(?:取消|未选|notselected)/.test(text)&&!/(?:备选|可选|选项)/.test(text))channel="UNCERTAIN";
 return Object.freeze({...b,channel_state:channel,relation_state:relation,privacy_state:privacy,privacy_flag:privacy==="PRESENT",evidence_counts:counts});
};