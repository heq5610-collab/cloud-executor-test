"use strict";
module.exports=function(f){
 const h="本单订单号：M-21；核查日：2031-04-15；合同方：青禾有限公司；本单收款方：白鹭有限公司；本单已选微信支付。",d="付款前出示代收授权书；授权方：青禾有限公司；受托方：白鹭有限公司；关联订单号：M-21；授权范围：仅本单；有效期：2031-04-01至2031-04-30。";
 const e="Current order ID: QA-41; Review date: 2032-02-29; Contract service provider: Green Hill Ltd; Payee: Yellow Flower LLC; ",w="Before payment: Collection Authorization; principal: Green Hill Ltd; authorized collector: Yellow Flower LLC; order ID: QA-41; scope: this order only; valid 2032-02-01 to 2032-02-29";
 const v=[
 [h+d.replace("付款前","并非付款前"),"PARTIAL"],
 [h+d.replace("付款前","不能证明付款前"),"PARTIAL"],
 [h+d.replace("仅本单","未覆盖本单"),"CONFLICT"],
 [h+d.replace("仅本单","本单仅供参考"),"PARTIAL"],
 [h+d.replace("有效期","记录生成日和打印日"),"PARTIAL"],
 [h+d.replace("受托方","不是受托方"),"PARTIAL"],
 [h+d+"授权已终止","CONFLICT"],
 [h+d.replace("付款前出示","")+"材料可见时间：付款前展示","LINKED",true],
 [h+d.replace("付款前出示","")+"材料可见时间：支付后展示","NONE",false],
 [h+d.replace("有效期","有效期及撤销状态")+"未撤销","LINKED",true],
 [h+d.replace("付款前出示","")+"可见时间未知","PARTIAL",false],
 [e+w.replace("valid","Validity and revocation:")+"; not revoked","LINKED"],
 [h+d+"本单收款方：第三家有限公司","PARTIAL"],
 [h+d.replace("授权范围：仅本单","授权范围：不涵盖本单"),"CONFLICT"],
 [h+d.replace("付款前出示","未出示"),"NONE",false],
 [h+d.replace("2031-04-30","2031-13-30"),"PARTIAL"],
 [h+d.replace("M-21","M-21X"),"CONFLICT"],
 [h+d.replace("受托方：白鹭有限公司","受托方：白鹭有限公司（疑似）"),"PARTIAL"],
 [h+d.replace("仅本单","非本单"),"CONFLICT"],
 [h+d.replace("受托方：白鹭有限公司；","")+"另一份授权书；受托方：白鹭有限公司","PARTIAL"],
 [h+"付款前仅有代收声明；付款后新增材料；"+d.replace("付款前出示","本单"),"NONE",true],
 [h+d+"撤销生效日：2031-04-15","CONFLICT"],
 [h+d+"未撤销","LINKED"],
 [h+d.replace("白鹭","新白鹭"),"CONFLICT"],
 [h+d.replace(/青禾|白鹭/g,x=>x==="青禾"?"白鹭":"青禾"),"CONFLICT"],
 [h+d.replace("仅本单","会员服务但明确不含本单"),"CONFLICT"],
 [h+"付款前未展示代收声明，也未展示授权书","NONE",false],
 [h+d.replace("2031-04-01","2031-02-29"),"PARTIAL"],
 [h+d.replace("M-21","M-210"),"CONFLICT"],
 [e+w,"LINKED",true],
 [e+w+"; revoked effective 2032-02-28","CONFLICT"],
 [e+w.replace("Before payment","After payment"),"NONE",false],
 [e+w.replace("Before payment","Timing unknown"),"PARTIAL"],
 [e+w.replace("Yellow Flower","Yellowflower"),"CONFLICT"],
 [e+w.replace("this order only","excludes this order"),"CONFLICT"],
 [h+d.replace("付款前","历史订单"),"NONE",false],
 [h+d.replace("2031-04-30","2031-04-14"),"CONFLICT"],
 [h+d.replace("2031-04-01","2031-04-16"),"CONFLICT"],
 [h+d+"撤销生效日：2031-04-16","LINKED"],
 [h+"付款前声称收款方代合同服务方收取本款。未出示代收授权书。","NONE",true]
 ];
 return v.map(([text,y,c],i)=>{let z=f(text,{channel_state:"SELECTED"});return {i:i+1,y,p:z.proof,claim:z.claim,checks:z.checks,pass:z.proof===y&&(c===undefined||c===z.claim)&&z.payment_clearance===false&&z.authorization_status==="UNVERIFIED"&&z.channel_state==="SELECTED"}})
};