"use strict";
const prompts=[
 ["entry","消息要我通过新链接、二维码、群聊或指定联系人办理，我还没从原机构独立核实。","先别点开。自己打开原来的应用或查找原机构的公开办事通知，核对活动、经办人和入口。"],
 ["entry","对方让我把验证码、密码或动态口令告诉别人，或在对方发来的页面填写银行敏感信息。","停止输入，不转发验证码或动态口令。若已泄露，立即从银行卡背面或银行官方渠道联系银行。"],
 ["entry","对方要求共享屏幕、远程操控、安装陌生软件或关闭安全防护。","停止操作和共享，不按对方的指引安装或更改设置。"],
 ["pay","为了拿到退款、提现或解冻，对方要我先垫付、凑整数、补差价或再付一笔。","先暂停。核实是商家退给你，还是要求你付出新款。原路退款的字样不能证明补款有依据。"],
 ["pay","约见、交换联系方式、获得工作或证明身份，需要先送礼、充值、交保证金或试转。","先暂停。小额、承诺退回、对公账户字样都不能替代对交易目的的核实。"],
 ["pay","有人要我换到私人或另一个账户付款，或者代收关系无法从原订单、合同或公开通知核对。","先暂停。另从原单位或原订单核对谁收款、谁提供服务、谁授权代收。"],
 ["pay","实际结算页的商户、商品、金额或续费安排仍有一项说不清。","暂缓付款。核对首笔金额、权益、后续收费及取消方法。不可把投诉平台档案或开发者名称当作收款证明。"]
];
function render(choices){
 if(!Array.isArray(choices)||choices.length!==prompts.length||choices.some(x=>!["yes","no","unknown"].includes(x)))throw Error("choices");
 return ["entry","pay"].map(stage=>{
  const indices=prompts.map((x,i)=>x[0]===stage?i:-1).filter(i=>i>=0);
  const selected=indices.filter(i=>choices[i]==="yes"),unknown=indices.filter(i=>choices[i]==="unknown");
  const title=selected.length?(stage==="entry"?"不要继续打开或操作":"先暂停付款"):unknown.length?"有未核实项，暂缓操作":"仍需独立核对";
  const lines=selected.map(i=>prompts[i][2]);
  if(unknown.length)lines.push("还有"+unknown.length+"项未核实，请先弄清这些条件。");
  if(!lines.length)lines.push("没有勾选上述情形。清单不能验证对方身份、网站或付款安全。");
  return {stage,title,lines,clearance:false};
 });
}
module.exports={prompts,render};
