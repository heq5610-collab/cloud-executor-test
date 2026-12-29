"use strict";
// Single-card text preview. Never transfer an amount from even a correct OCR read.
function review(input,source="MIXED"){
 const s=typeof input==="string"?input.normalize("NFKC").replace(/\s+/gu,"").toLowerCase():"";
 const roles=[];
 const result=(level,why)=>({level,why,roles,amount:null,merchant:null,paid:"UNKNOWN",refundReceived:"UNKNOWN",firstPayment:"UNKNOWN"});
 if(!s||s.length>800)return result("CHECK","LENGTH");
 if(/首充|充值/.test(s))roles.push("TOPUP_PROMPT");
 if(/余额/.test(s))roles.push("BALANCE");
 if(/待付|应付|确认支付|待支付|立即支付|去付款/.test(s))roles.push("DUE_LABEL");
 if(/首月|首期|体验价/.test(s))roles.push("INTRO");
 if(/次月|续订|续费|后续以/.test(s))roles.push("RENEWAL");
 if(/(?:支付|付款)(?:成功|完成)?后|若(?:已)?(?:支付|付款)|如已付款/.test(s))roles.push("CONDITIONAL");
 else if(/支付成功|付款成功|实付|已付款/.test(s)&&!/(?:未|没|不|是否|尚未)(?:显示|确认)?(?:已)?(?:支付|付款)|[?？]/.test(s))roles.push("PAID_LABEL");
 if(/退[款费]|退回/.test(s)){
  if(/预计|预期|将于|待入账|未入账|到账时间|未到账|没到账|处理中|受理|等待|原路退回中|申请|审核中|待退|未收到/.test(s))roles.push("REFUND_UNRESOLVED");
  else if(/退款(?:已)?到账/.test(s)&&!/[?？]|是否|并非|如果|到账后|可能|了吗|没[有]?到|了没|何时|几时|多久|什么时候|能否|大约/.test(s))roles.push("REFUND_CREDIT_LABEL");
  else roles.push("REFUND_TEXT");
 }
 if(/终止.*投诉|确认完成|撤诉/.test(s))roles.push("CASE_STATUS");
 if(source==="HISTORY")return result("HISTORY","REPORTED");
 if(source!=="CARD"||/上一笔|另一笔|另一个订单|不同订单|订单[ab甲乙]|他人代付/.test(s))return result("CHECK","SCOPE");
 if(/投诉|客服回复|已充值|累计消费|付完了|我已付|已支付|已经刷|已扣款|(?:昨天|上周|之前|上个月|刚刚).{0,15}(?:充了|付了|送完|刷了|转了)|(?:刷|送)完礼.{0,10}没加/.test(s)||roles.some(v=>/^(PAID_|REFUND_|CASE_)/.test(v)))return result("HISTORY","STATUS_TEXT");
 if(/假如|警惕|反诈|防骗|诈骗|谨防|不要相信|别信|被骗|举例|有人说|请勿|不代表|不保证|并不能|无法|[?？]/.test(s))return result("CHECK","VERIFY");
 const parts=s.split(/但是|不过|然而|但|只是/);
 const end=parts[parts.length-1];
 // Limit a refusal to the object it negates; do not erase a later offer.
 const scoped=end.replace(/^(?:我)?不(?:提供|给|留)(?:电话|邮箱|地址|手机号|号码|住址)[,。!]+/,"");
 const last=scoped.replace(/^(?:我)?(?:不要|不用|无需|不需要)(?:你)?(?:转账|充钱|充值|付费|送礼)[,。!]+/,"");
 const price=/(?:充(?:值|钱|[0-9])|付(?:款|钱|费)|刷(?:礼物|花|币)|把礼物送|送(?:给)?(?:我|她|他)?(?:[一二两三四五六七八九十\d]+(?:颗|个|枚|朵|束|支)(?:星星?|爱心|花|钻石|火箭)|礼物?|花|鲜花|(?:一朵|一束|一支)?玫瑰)|开(?:通)?会员|转(?:账|钱)|打赏|(?:[0-9]+|[一二两三四五六七八九十百千万]+)(?:元|块|米豆|金币))/;
 const benefit=/(?:(?:跟你|陪你|和你|跟我|陪我|和我)(?:继续)?聊|加(?:我|你|个|上|对方|好友|微信|微|v|联系方式|玩伴)|把(?:私人|我的)?(?:微信|联系方式)(?:给|发)|换(?:我|你)?(?:的)?(?:微信|联系方式)|给(?:你|我)(?:发)?(?:我的|私人)?(?:照片|私照|微信|联系方式)|发(?:私照|照片)|留(?:微信|联系方式)|私聊|线下见面|见面|处(?:对象|cp)|做(?:我|你)(?:的)?(?:恋人|女友|男友)|交往)/;
 const neg=/(?:无[须需]|不必|不需|不要求|不收|不用|不想|不愿|不要|不充值|不付|不送|别充|拒绝|免费|无需)/;
 const reverse=/不(?:充|转|付|送|刷)[^,。!;不]{0,12}(?:就别想|别想|就不|休想|没法|就没法|就不能).{0,10}/;
 const bind=/(?:才(?:能|可|给|肯|会|行|发|让|跟|陪|和)|才加|就(?:能|可|给|加|发|和|跟|把)|前提|必须|先.{0,20}(?:再|然后|后)|换取|条件|方可)/;
 // Direction matters. An earlier contact offer cannot satisfy a later negative condition.
 const rev=last.match(reverse);
 const tail=rev?last.slice(rev.index).split(/[。!;]/)[0]:"";
 const bound=rev?tail:last;
 const privateDeal=/(?:跟你|陪你|和你|跟我|陪我|和我)(?:处|聊|见面)|处对象|发私照|私人微信|加我微信|跟我见面/.test(bound);
 const service=/(?:客服|售后|工作号|官方账号|订单通知|官方群|商家|快递|开发票|预约服务)/.test(bound)||
    (!privateDeal&&/(?:会员功能|云盘|月卡|包月|运费|车票|课程|停车)/.test(bound));
 const denial=/不能加|不给|不会给|不提供|不能换|不换|不能见面/.test(last);
 if(!service&&benefit.test(bound)&&(rev||(!denial&&!neg.test(last)&&price.test(last)&&bind.test(last)))){
    const i=rev?0:bound.search(price),j=bound.search(benefit),k=rev?0:bound.search(bind);
    if(Math.max(i,j,k)-Math.min(i,j,k)<=48)return result("PAUSE","PRIVATE_CONDITION");
 }
 if(roles.includes("CONDITIONAL"))return result("CHECK","CONDITIONAL");
 const noGift=/(?:不用|无须|无需|不必|不)(?:送礼|充值|付费)(?:物)?(?:也)?(?:能|可以|照样)(?:加好友|加微信|私聊)/;
 const billing=s.replace(noGift,"").replace(/不(?:含|提供|包括)(?:加微信|交换联系方式|私人微信|私聊|发照片|发私照|见面)/,"");
 if(roles.includes("BALANCE")||roles.includes("DUE_LABEL"))return result("CHECK","LABEL_ONLY");
 if(/首充|余额不足|是否充值|立即充值|玩伴|充值|送礼|刷礼物|打赏/.test(billing))return result("CHECK","PRICE_PROMPT");
 if(/订阅|会员|套餐|云盘|扩容|课程|车票|月卡|停车|续订|续费|按月|次月|首月|运费/.test(s)&&
    /[0-9]+(?:\.[0-9]+)?(?:元|块)|[¥￥][0-9]/.test(s)&&!benefit.test(billing))
   return result("SERVICE","TERMS");
 return result("CHECK","VERIFY");
}
if(typeof module!=="undefined")module.exports=review;
