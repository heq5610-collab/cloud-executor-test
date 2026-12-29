"use strict";
function classify(raw){

 const turns=raw.normalize("NFKC").replace(/\s/g,"").split(/(?<=[。?!])(?=[^。,?!:]{1,8}:)/u);
 let service=false;
 for(let t of turns){
  const i=t.indexOf(":"),who=t.slice(0,i);if(i<0||/^(我|顾客|用户|本人)$/.test(who))continue;
  for(let s of t.slice(i+1).split(/订单[甲乙丙A-Z]|上一单|这单/)){
   if(/[?]|听说|反诈|举例|警惕|尚未确认/.test(s))continue;
   s=s.replace(/(?:不含|不提供|不要|不用|不必|无需|禁止|请勿|不能|不支持)[^,。!]{1,20}(?=[,。!]|$)/g,"");
   if(/绕过|避开风控|无视提醒|别管提示|拆单|分开付|拆成/.test(s)&&/转|付|扫|金额|收款/.test(s))return "ALERT";
   let price=/付费|充值|充.{0,6}(元|块)|送.{0,6}(礼|花|币)|刷|打赏|买|付.{0,5}费|转账|开通|红包|玩伴/;
   let priv=/处对象|恋爱|男女朋友|[男女]朋友|处CP|约会|单独见面|私人|加微信|好友申请|联系方式|私聊|相亲|陪你|看照片/i;
   let cond=/才|先|只和|必须|就|否则|不然|前提|之后|才能|赶出去/;
   if(price.test(s)&&priv.test(s)&&cond.test(s)&&!/(不用|无需|不必|不送|不充).{0,6}也能/.test(s))return "ALERT";
   if(/咨询|课程|公开课|门票|寄存|运费|停车|口译|翻译|相纸|冲印|原片|洗印|车票|扩容|月卡|挂号|演出|配送|维修/.test(s)&&/元|块|收费|付费|售票|票价|价格/.test(s))service=true;
  }
 }
 return service?"CLEAR":"CHECK";
}
if(typeof module!=="undefined")module.exports=classify;
