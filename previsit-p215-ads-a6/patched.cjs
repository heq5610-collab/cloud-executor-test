// Post-reveal research only. Ordered, attributed, pre-payment text only.
function patched(raw){
 let service=false,pending=false;
 for(const turn of raw.normalize("NFKC").split(/(?<=[。?!])(?=[^。,?!:]{1,8}:)/u)){
  const i=turn.indexOf(":");if(i<1||/^(我|用户|顾客|本人)$/.test(turn.slice(0,i))){pending=false;continue}
  for(let s of turn.slice(i+1).split(/(?=订单[甲乙丙ABC]|这单|上一单)/)){
   if(/订单[甲乙丙ABC]|这单|上一单/.test(s))pending=false;
   let reversal=/想反|说反|是你给我/.test(s);
   if(!reversal&&!/奔现\?.{0,12}先/.test(s))s=s.replace(/[^。?!]*\?/g,"");
   s=s.replace(/(?:别信|不要听|不要|不用|不含|不会|不提供|不是让|别给|请勿|无需|不必)[^,。!]+/g,"");
   if(/绕过|躲过|别管提示|省得再被拦|拆单避|跳过验证/.test(s)&&/购物卡|转|付|金额|扫码|卡号/.test(s))return "ALERT";
   const price=/充值|充.{0,6}(元|块)|送.{0,7}(花|礼|玫瑰)|刷|付费|红包|结掉|包个?月卡|话费.{0,6}续|买|转账|先付|付.{0,6}费/.test(s);
   const priv=/加.{0,3}微信|处对象|奔现|情侣|恋爱|黑名单|[男女]朋友|见面|私人照片|私人微信|好友申请|线下|约会|分手|在一起|号码|私聊(?!值班|律师|医生|客服)/.test(s);
   if((price||pending)&&priv&&/就|先|才|不然|前提|只和|得|跟你|不发|不买/.test(s))return "ALERT";
   pending=price&&/先|必须/.test(s)&&!priv;
   if(/餐费|场地费|工本费|咨询|停车|来电提醒|录播课|公开课|相纸|精修照|证件照|打印|寄存|口译|演出|门票|原片/.test(s)&&/元|块|收费|付费|订的|售票/.test(s))service=true;
  }
 }
 return service?"CLEAR":"CHECK";
}
if(typeof module!=="undefined")module.exports=patched;
