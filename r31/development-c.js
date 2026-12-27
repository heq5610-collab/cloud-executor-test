"use strict";
module.exports=function dev(parse,check){
const h='Contract | 合同\ncontract: 云杉贸易\npayee: 松林收款\norder: PO-731\nfee: 8600\nreview: 2026-03-12';
const m='Mandate | 收款授权书\ngrantor: 云杉贸易\nagent: 松林收款\norder: PO-731\nfee: 8600\nstart: 2026-03-01\nend: 2026-03-31';
const early='seen: 2026-03-10 before payment',late='seen: 2026-03-14 after payment',rev='revoked: no';
const other='Invoice | 发票预览\norder: PO-731\nfee: 8600';
const old='History | 历史订单\n'+m.replace('731','719')+'\n'+early+'\n'+rev;
const good=[m,early,rev].join('\n');
const z1="🧾 本单订单号：M-21；复核日期：2031-04-15；合同方：青禾有限公司；本单收款方：白鹭有限公司；本单费用：服务费。";
const z2="付款前出示代收授权书；授权方：青禾有限公司；受托方：白鹭有限公司；关联订单号：M-21；授权范围：仅限服务费；有效期：2031-04-01至2031-04-30。未撤销；展示日期 2031-04-14";
const e1="Order ID: AT-23 | Review date: 2031-05-01\nContracting party: Tiny Lake Ltd   Payee: River Bank Co\nFee: ski hire\n";
const e2="Written collection mandate\nPrincipal: Tiny Lake Ltd | Agent: River Bank Co\nOrder ID: AT-23 | Scope: ski hire only\nValid from 2031-04-30 to 2031-05-02; not revoked\nVisible before payment 2031-05-01";
const a=[
 [h,m,early,rev,"备注：历史授权书副本，仅存档","Mandate 2",early],
 [h,good.replace("松林收款","not recorded")],
 [h,good.replace("2026-03-10 before payment","2026-03-10 before payment").replace("seen:","查验日期：")],
 [h,m,"备注：历史授权书副本，仅存档",early,rev,good],
 [h,good.replace("fee: 8600","fee: not recorded"),"Document 2","fee: 8600",early,rev],
 [h,good.replace("revoked: no","revoked: 2026-03-12")],
 [h,good.replace("revoked: no","revoked: 2026-03-13")],
 [h,good.replace("revoked: no","revoked: 2026-03-11")],
 [h,good.replace('before payment','issued before payment')],[h,good.replace('before payment','cannot confirm whether shown before payment')],[h,good.replace('agent: 松林收款',''), 'Document B', 'agent: 松林收款'],[h,good.replace('Mandate | 收款授权书','【委托书】').replace('before payment','post-payment')],
 [(z1+z2).replaceAll("：","　|　").replaceAll("；"," | ")],[(e1+e2).replace(/: /g," | ")],[e1,e2.replace("Written collection mandate","Document A\nWritten collection mandate")],[e1,e2.replace("Visible before payment","Visible after payment")],
 [h,good.replace("agent: 松林收款","agent: 缺失"),"Document B","agent: 松林收款",early,rev],
 [h,good.replace("end: 2026-03-31","end: 2026-02-29")],
 [h,good.replace("2026-03-10 before payment","2026-03-13 before payment")],
 [h,good.replace("PO-731","PO-7310")],
 [h,good],[h,old,'当前订单 | Current order',m,rev,early],[h,m,rev,other,early],[h,good,other],
 [h,old,'当前订单 | Current order',m,rev],[h,old],[h,m,rev,late,other,early],[h,good,other,late],
 [h,m,early,'物流单 | Shipping receipt\norder: PO-731',rev],[h,good.replace('fee: 8600','fee: 6800'),other,early],
 [z1,z2],[e1,e2],[e1,e2.replace('Agent: River Bank Co','Agent: Other River Bank Co')],[z1,z2.replace('M-21','M-210')],
 [z1,z2.replace('2031-04-30','2031-04-14')],[e1,e2.replace('not revoked','revoked 2031-05-01')],
 [h,good.replace('agent: 松林收款',''),"Mandate 2\nagent: 松林收款\n"+early],
 [h,good.replace('before payment','time unknown')],[h,good.replace('before payment','after payment')],[e1,'Verbal claim only. No mandate provided.'],
 [z1,z2.replace('未撤销','已撤销：2031-04-15')],[z1,z2.replace('2031-04-01','2031-02-29')],
 [h,good.replace('2026-03-10 before payment','2026-03-10')],[e1,e2.replace('Order ID: AT-23','Order ID: AT-44')],
 [z1,z2.replace('受托方：白鹭有限公司','受托方：白鹭有限公司；受托方：蓝山有限公司')],
 [h,good.replace('fee: 8600','fee: 8600\nfee: 7600')],
 [h,good.replace('before payment','not before payment')],[h,good.replace("revoked: no","")],
 [z1,z2.replace('付款前出示','历史订单付款前出示')],[h,m,rev,'Shipping receipt',early],
 [e1,e2.replace('Tiny Lake Ltd','Tiny Lake Limited')],[h,good.replace('agent: 松林收款','agent: 云杉贸易').replace('grantor: 云杉贸易','grantor: 松林收款')]
];
const expected="PPLL PCLC PPPN LLLN PPNC LLPLPNNLPC LLCCCC PPNN CPPC PPPP NPCC".replace(/\s/g,'');
const tag={L:"LINKED",P:"PARTIAL",N:"NONE",C:"CONFLICT"};
return a.map((lines,i)=>{let raw=lines.join("\n"),p=parse(raw,check,{channel_state:"SELECTED"}),y=tag[expected[i]];return {i:i+1,y,proof:p.proof,ok:y===p.proof&&p.channel_state==="SELECTED"&&!p.payment_clearance&&p.review_required&&p.authorization_status==="UNVERIFIED",spans:p.spans.map(q=>[q.doc,q.key,raw.slice(q.start,q.end)]),timing:p.documents.map(q=>q.timing)}});
};