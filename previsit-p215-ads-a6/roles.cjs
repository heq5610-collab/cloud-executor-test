// Text only, unique ordered regions, explicit order IDs. Never populate a transaction.
function roles(rows){
 const out=[],labels={"余额不足":"LOW","余额":"BALANCE","应付金额":"DUE","应付":"DUE","实付":"PAID","实际支付金额":"PAID","首期优惠价":"INTRO","自动续费":"RENEW","充值档位":"TIER","赠送":"BONUS","支付失败":"FAILED","未支付订单":"UNPAID","退款申请":"REFUND_REQUEST","退款处理中":"REFUND_PENDING","退款成功":"REFUND_SUCCESS","退款实际到账":"CREDIT_TEXT","米豆":"COIN"};
 let prev=null;
 for(const [id,z,raw] of rows){
  let carry=prev&&id&&prev.id===id&&prev.z+1===z?prev.role:null;prev=null;
  for(let s of raw.normalize("NFKC").replace(/−/g,"-").replace(/\s/g,"").split(/。|;|,(?!\d)/)){
   const key=Object.keys(labels).find(k=>s.startsWith(k));
   let role=key?labels[key]:carry||"UNKNOWN";carry=null;
   let rest=key?s.slice(key.length):s;rest=rest.replace(/^:/,"");
   if(!rest&&key){prev={id,z,role};continue}
   prev=null;
   let m=rest.match(/^¥?(-?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?|[零一二三四五六七八九两]))(元|金币|米豆)?$/);
   if(!m||(!key&&role==="UNKNOWN"&&!/^¥|元$|米豆$|金币$/.test(rest)))continue;
   let n=m[1].replace(/,/g,"").replace(/[零一二三四五六七八九两]/,x=>"零一二三四五六七八九".indexOf(x==="两"?"二":x));
   const coin=/金币|米豆/.test(m[2]||"")||role==="COIN";
   if(coin&&role!=="BONUS")role="COIN";
   let [a,d=""]=n.split(".");
   out.push([id,role,coin?n:a+"."+d.padEnd(2,"0")]);
  }
 }
 return out;
}
if(typeof module!=="undefined")module.exports=roles;
