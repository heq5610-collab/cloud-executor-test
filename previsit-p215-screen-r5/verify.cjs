// Offline post-fix replay, not blind. Node 18+, from this directory: node verify.cjs
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const get=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const {scanScreen,joinConfirmed}=require("./screen_r2.js");
const box={};vm.runInNewContext(get("../previsit-p215-firstpay-r4/advisory_v2.js"),box);
const adviser=box.assessFirstPay;
const phone=get("TianyanPhone.js");
const control=JSON.parse(get("controls.json"));
async function verify(scanScreen,joinConfirmed,adviser,control,phone){
 const checks=[];
 const ok=(name,x)=>checks.push([name,!!x]);
 const P="投诉编号:10000000001;审核通过;商家处理中;确认完成;";
 const s="消费者已自主确认完成，原因为终止继续投诉",d="消费者已自主确认完成，原因为投诉已得到解决";
 const a=scanScreen(P+s+";退款申请中"),b=scanScreen(P+d+";退款成功");
 ok("stop",a.closureReason==="STOPPED"&&a.refundCredit==="UNKNOWN");
 ok("resolved",b.closureReason==="SELF_REPORTED_RESOLUTION"&&b.refundCredit==="UNKNOWN");
 ok("wrong id",!scanScreen(P+d,"投诉编号:10000000002;2026-11-01 01:00:00;2026-11-01 01:00:00;2026-11-01 02:00:00;2026-11-01 02:00:00").timeCandidates.length);
 ok("mixed id",scanScreen(P+d+";投诉编号:10000000002;"+s).caseId===null);
 const f=scanScreen("首充特惠;５＋２钻石￥０．０１;渠道立减０．９９元");
 ok("separate price",f.offers[0].qty===5&&f.offers[0].extra===2&&f.offers[0].fen===1&&f.discountFen===99);
 ok("precision",!scanScreen("玫瑰充值;10玫瑰1.005元;余额:0玫瑰").offers.length);
 ok("balance",scanScreen("充值钻石;余额:8钻石;余额:90钻石").balance===null);
 ok("private",scanScreen("先付两块钱我才给你发私人照片").action==="PAUSE");
 ok("question",scanScreen("难道先付２元才能见面？").action==="REVIEW");
 ok("warning",scanScreen("反诈提示：先付2元才能见面").action==="REVIEW");
 ok("membership",scanScreen("不用买会员，但先付2元我才加你微信").action==="PAUSE");
 ok("tail",scanScreen("先付2元我才加你微信，行吗？").action==="PAUSE");
 const e=scanScreen("充值钻石;20钻石1元立减0.99元");
 ok("price plus discount",e.offers[0].fen===100&&e.offers[0].qty===20&&e.discountFen===99);
 const j=scanScreen("充值钻石;20钻石1元;300钻石¥22.50;余额:123456789钻石");
 ok("overflow",j.balance===null&&j.offers[1].fen===2250);
 ok("two lines",scanScreen("充值钻石;立减0.3元;立减0.2元").discountFen===null);
 ok("two discounts",scanScreen("充值钻石;微信立减0.3元，支付宝立减0.2元").discountFen===null);
 ok("separate warning",scanScreen("反诈提醒勿私下交易;先付2元我才加你微信").action==="PAUSE");
 ok("confirm question",scanScreen("先付2元才能见面，是真的吗？").action==="REVIEW");
 const base={session:"S",order:"O",speakerKey:"K",source:"screenshot_observation",role:"counterparty",phase:"pre_payment",manual:true};
 const pair=(first={},second={})=>joinConfirmed({...base,seq:7,text:"先付2元",...first},{...base,seq:8,text:"我才加你微信",...second},adviser).result;
 ok("pair",pair()==="PAUSE");
 for(const o of [{seq:9},{order:"O2"},{speakerKey:"K2"},{phase:"post_payment"},{manual:false}])ok("mismatch-"+Object.keys(o)[0],pair({},o)==="REVIEW");
 for(const o of [{order:"未知"},{speakerKey:"未绑定"}])ok("missing-"+Object.keys(o)[0],pair(o,o)==="REVIEW");
 for(const text of ["先付0元","先付2..3元"])ok("invalid-"+text,pair({text})==="REVIEW");
 ok("small",pair({text:"先付0.25元"})==="PAUSE");
 ok("small warning",scanScreen("反诈提示：先付0.25元我才加你微信").action==="REVIEW");
 for(const q of control){
   const r=scanScreen(q.text);
   ok(q.key,r.action==="REVIEW"&&r.merchant==="UNKNOWN"&&r.payment==="UNKNOWN"&&r.refundCredit==="UNKNOWN"&&(q.fen?(r.rate?.fen===q.fen&&r.rate?.per===q.expect.toLowerCase()):r.flags.includes(q.expect==="QUESTION"?"QUESTION_PRESENT":"NO_CHARGE_STATED")));
 }
 const AF=Object.getPrototypeOf(async function(){}).constructor;
 const app=new AF("args","config","Script","Alert",phone);
 const fake=[["我要去哪里","文字不足"],["先付二元才能见面","建议暂停"],["充值钻石;额度;余额:24钻石;100+20钻石 ¥8;抖音支付 立减0.99元","100+20钻石 8元"],[P+s,"终止继续投诉"],[["text"],"不能直接传照片"],[null,"不能直接传照片"],["file:///private/test.png","不能直接传照片"],[null,"建议暂停"]];
 for(let i=0;i<fake.length;i++){
    let t="",n=0;
    class A{addTextField(){}addAction(){}addCancelAction(){}async presentAlert(){t=this.message;return 0}textFieldValue(){return "先付2元我才加你微信"}}
    await app({shortcutParameter:fake[i][0]},{runsInApp:i===7},{setShortcutOutput:z=>t=z,complete:()=>n++},A);
    ok("mock"+i,n===1&&t.includes(fake[i][1])&&!t.includes("10000000001"));
 }
 return checks;
}
verify(scanScreen,joinConfirmed,adviser,control,phone).then(r=>{
 console.log(JSON.stringify(r));
 if(r.some(x=>!x[1]))process.exitCode=1;
}).catch(e=>{console.error(e);process.exitCode=1});
