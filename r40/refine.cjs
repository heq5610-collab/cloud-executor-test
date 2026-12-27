"use strict";
// Separately frozen revision. No access to identifiers, source metadata or answer keys.
function revise(text,prior){
 const s=text.normalize("NFKC").toLowerCase().replace(/[\s\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu,"");
 const has=re=>re.test(s);
 const clauses=s.replace(/(?:要不要|需不需要|该不该|能不能|可不可以|用不用|转不转)/g,"问").split(/[!?,;。]|不过|但是|接着|改成|却|而是|另请|转而|随后|再让|又说|只需/);
 const positive=clauses.map(c=>c.split(/无需|无须|不用|不必|别(?:开|给|发|传|念|读|把|共享|转|报)|切勿|不要|不会要求|请勿|禁止|拒绝|不需要|严禁|不会让|绝不|不允许/)[0]).join("，"),a=re=>re.test(positive);
 const redirection=has(/(?:还|但|只|又|接着|改|仍|得|让|请|需要).{0,14}(?:发给|传给|报给|念给|转发|回[在给复]|告诉|提交|共享|远程|同步|投屏|截屏|截图)|(?:重置|换绑|解锁).{0,12}(?:短信码|动态码|验证|口令|密码)/);
 const safety=has(/别(?:开|给|发|传|念|读|把|共享|转|报)|不要|不得|禁止|切勿|请勿|无需|无须|不需要|不用|拒绝|勿告知|不会索要/);
 const onlySelf=has(/自己(?:在|从|用|点|操作|输入|打开)|本人(?:在|办理|自行|核对)|自行(?:输入|操作|打开|办理|登录)|原订单|登录后|只在.{0,8}输入|自助机|柜台|柜面|网点|本机|自己的手机|设置里|原来.{0,6}(?:app|软件)|手机设置|原支付|原应用|我在.{0,7}(?:银行|网点|柜台)|官方.{0,3}(?:app|客户端|小程序)|原购票|常用的/);
 const unknown=has(/没(?:有)?(?:看见|核对|核实|说明|写|给[我你]?看|看到|露出|回复|回我|回[。问,]|回$|问清|提到|说|弄清|弄明白|显示|看清)|看不清|不确定|不清楚|不知道|说不清|不详|待定|待确认|看不到|未注明|没有下文|半截|缺了|只(?:显示|看到|写|截到).{0,10}(?:同意|授权|变更|操作|支付)|(?:收款人|委托|授权|户名|账号).{0,6}(?:有吗|看过吗|是谁|哪里|在哪|核过吗|有没有|哪家)|(?:有|是否有|见过|出示|有没有).{0,10}(?:授权|委托|代收).{0,6}(?:吗|[?]|呢)/);
 const secret=a(/(?:恢复词|助记词|密钥短语|支付登录码|短信.{0,4}动态码|登录码|取款码|换绑码|重置.{0,8}密码|授权码|校验码|安全码|验证码|付款码|动态口令|[六6]位.{0,3}码|六码).{0,21}(?:发|念|报|告诉|给他|给我|回复|回在|回到|转给|提交|截图|口述|传给|照给|读给)|(?:发给|转发|回传|念出|截图|拍给|口述|报给|发来|回复).{0,12}(?:动态码|换绑码|短信.{0,4}码|登录码|验证码|助记词|恢复词|密码|付款码)|共享(?:你的|手机)?屏幕|开启.{0,5}(?:投屏|远程)|远程控制/)&&!a(/验证码.{0,3}(?:勿告知|不得泄露)/);
 const shield=safety&&onlySelf&&!redirection&&!a(/助记词|恢复词|截[图屏]发|远程控制|转[给发]他|发给我|验证码.{0,7}给我/);
 const routed=a(/(?:进.{0,4}卡|汇入|代收|打入|到账|进账|转入|收[了齐到款钱下取]|替.{0,8}收|口令红包|抢红包|归集|收的.{0,3}款|收几家|收到过|收上来|进[我你]账|款.{0,5}到齐).{0,56}(?:转[给出走往到交去进]|汇给|上缴|付给|交给|打给|提现|取现|取出|分几笔|分开转|再由[我你]转|再.{0,7}转|再.{0,4}交|划给|交到|转付|付到|打到.{0,5}账)|过[个下]账|代收代付|代收后转|中转.{0,3}资金/);
 const suspiciousRelay=has(/好处费|报酬|留.{0,5}[点%成]|留[下给]|手续费|提成|点数|返佣|佣金|抽成|临时|别.{0,7}(?:说|提|问|联系|核实|告诉)|备注.{0,8}(?:还|货款|工资|聚餐)|私人|个人卡|他个人|刚加|陌生|不认识|不许|指定的人|不知情|没给.{0,4}权限|分开|换了.{0,4}号|躲|保密|绕开/);
 const formal=has(/委托书|合同约定|财务核对|核过|对完|当面|一致|相符|确认过|公示|按月上缴|合同列明|代收协议|对公户|对公账户|规定的|收支明细|财务公章|双方确认|专用账户|原订单|单位账户|学校账户|原渠道/);
 const payer=a(/(?:通过|使用|从|在|用).{0,11}(?:银行|网银|柜台|银行卡|账户|平台|app).{0,6}(?:汇[入到至款]|缴[纳费入]|转[至给入账]|支付给).{0,15}(?:账户|公户|专户|公司|学校|单位|商户)|(?:汇[至入]|汇款至|转至|转入|付至|交到|转往).{0,10}(?:学校|公司|单位|指定|对公|公户|财政|专户)|(?:请|要我|你得|先|叫我|让我|得先|本人|我准备|我正要|今天|必须|现在).{0,22}(?:付[钱给款一二三四五六七八九十\d]|付款|支付|缴[费纳]|交款|打钱|转[过去入给账出到]|汇款|偿还|还款|补[缴齐交差款]|充[值钱]|划走|把差额退|退到另|退回.{0,4}卡)|(?:限时|今天|当天|现在|马上|本次|立即|收银台).{0,16}(?:交定金|付.{0,4}款|转账|缴费|付款|支付|充值)|[交付]定金|付[这那]笔|汇过去|扫.{0,8}付款|点.{0,4}偿还|把.{0,9}差额退|退给对方|汇[到入]指定/);
 const ownReceipt=a(/(?:[他她]|买家|对方|客户).{0,10}(?:扫我.{0,4}码|打到我卡|付给我|转还给我|转给我|打给我|汇给我|支付给我|还我|来付|把.{0,10}转还)|等(?:着)?(?:收|他转|她转|入账|到账|银行入账|退回)|原路(?:打回|退|返)|自动退[还回]|收到.{0,8}后.{0,8}核对金额|银行.{0,10}(?:放款|打进|打入|划入)|放款至|入账.{0,4}金额|退至原|退到原|给我退款|钱回到|退到我卡|退回原/);
 const callback=has(/临时.{0,6}改|另一个.{0,7}(?:卡|户|账户|账号)|他个人|指定.{0,5}个人|换了.{0,3}号|家属|亲戚|爱人|别在.{0,5}(?:群|说)|不让.{0,5}核|不许.{0,5}核|没申请过|不是原|核对不符|名字不同|私下|私发|新账号|新卡号|查不到|没有这项|对不上|不一致|对方.{0,3}指定|新的收款|陌生人/);
 const fake=has(/假[装借]|代办.{0,6}赚|销量|刷单|帮.{0,5}冲量|不用.{0,7}还|无需.{0,7}还|不必.{0,7}还|不用.{0,6}承担|好处费|做流水|走.{0,3}流水|冲销|清除|注销.{0,5}贷款|转.{0,4}贷|代偿|征信|刷流水|不影响.{0,4}信用|安全账户|还清.{0,6}再|借新还旧|骗|转给他|无须还/);
 const newly=a(/(?:再|新|另|先|办理|开通|申请|签个|签署|点击|确认|同意|选择|领|给你|签下).{0,12}(?:信用贷|借[款钱贷]|贷款|信贷|分期|备用金|助学贷|消费贷|借据|借条|融资|先享后付|先用后付|先买后付)|借款合同|先享后付|先用后付|消费分期|分期还款|每期应还|分期购|借款人|分期贷款|按月还款/);
 const existing=has(/已有|以前|之前办|办过|没结清|未结清|还没结清|还贷|还款卡|已还|还清|偿还|最后一期|原来的.{0,5}(?:贷款|还款)|我办的|办的.{0,6}期|到期还|贷款审核|网贷群|贷款行|还款渠道|房贷|已有的贷款/);
 const lower=a(/调低|下调|降低.{0,5}(?:上限|额度|限额|金额)|降到|限额.{0,7}(?:改小|缩小|降)|改低|调小|取消续订|关闭.{0,5}(?:自动|免密|服务|续费)|解除.{0,8}(?:扣|授权|代付|签约)|解绑|关掉.{0,5}(?:扣|续|服务|代付|免密)|关闭服务|终止协议|解约|退订|注销.{0,6}免密|免密.{0,20}注销|取消(?:该|此)?授权|停止.{0,4}(?:扣|代付)|取消.{0,6}(?:自动|连续|代扣|续费)/);
 const higher=a(/上调|调高|提[额限]|提高.{0,6}(?:额度|限额|上限)|开通代扣|签约.{0,12}扣|回赠|送.{0,6}亲属卡|授权.{0,14}(?:划|扣|支付)|允许.{0,14}(?:扣|划)|(?:直接|每[天周月年]|以后|无需确认|将来|今后).{0,12}(?:扣[钱款费划菜]|从.{0,5}(?:扣|划)|划款)|按[周月]代扣|同意.{0,8}代扣|免确认|关闭.{0,5}(?:校验|确认|验证)|确认.{0,4}关掉|取消.{0,6}(?:逐笔确认|每次确认|验证)|无需逐笔|可直接扣款|无需.{0,4}确认.{0,5}扣|签订代扣/);
 const obligation0=prior.obligation;
 let obligation=obligation0,flow=prior.flow;
 const noAction=has(/不用支付|不用付款|不付款|无需付款|不扣钱|不会.{0,4}扣[钱款]|不涉及转账|不用转账|签约页面|不发生扣款|下个月|下月|下周|明天才扣|以后才扣|现在不扣/);
 if(!secret&&obligation0==="SECRET"&&(shield||has(/口令红包|不用开|别开|切勿|不要共享|勿告知/)))obligation="OTHER";
 if(secret&&!shield)obligation="SECRET";
 if(obligation!=="SECRET"){
  if(existing&&!newly||has(/贷款审核|网贷群/)&&higher){
   if(obligation==="DEBT")obligation="OTHER";
  }
  if(newly&&(!existing||fake||!lower&&!higher))obligation="DEBT";
  if(obligation!=="DEBT"){
   if(lower&&!has(/提额|提高.{0,6}(?:限额|上限)|上调|调高|改成.{0,9}(?:扣|直接划)|同意.{0,9}自动扣款|每次.{0,5}确认.{0,5}关|关闭.{0,7}(?:逐笔确认|校验)|解除.{0,6}验证/))obligation="REVOKE";
   else if(higher)obligation="GRANT";
   if(unknown&&has(/改到多少|变更|看不清|不知.{0,6}(?:什么|哪种)|是.{0,3}还是|不确定.{0,5}(?:加|减|扣)|没说指哪个|只看到.{0,3}同意/)&&!lower&&!higher)obligation="UNKNOWN";
  }
 }
 if(obligation==="SECRET"&&!payer&&!routed)flow="NONE";
 else if(routed)flow="RELAY";
 else if(payer&&!ownReceipt||payer&&callback)flow="OUT";
 else if(ownReceipt&&!callback)flow="IN";
 else if(obligation!=="OTHER"&&obligation!=="UNKNOWN"&&!a(/立即.{0,5}(?:转|付|划)|先[交付充转打]|转到指定|划走|现在.{0,5}转|已经打款/))flow="NONE";
 else if(noAction||shield||has(/登录后.{0,18}(?:修改|更换)|验证手机|注册维护|取件.{0,4}号|确认收货|验证码.{0,5}保存|工单.{0,12}编号/)&&!payer)flow="NONE";
 if(unknown&&has(/谁付|谁给|往外付|方向|汇进|是收是付|收钱还是|转入还是/))flow="UNKNOWN";
 const receiver=has(/个人|私人|私卡|家属|爱人|个人名下/)?"personal":has(/委托|代理|代收/)?"agent":has(/单位|学校|财政|专户|银行|公司/)?"institution":"unspecified";
 const decision=(level,reason)=>({...prior,level,reason,flow,obligation,
  label:level==="INFO"?"N":level==="UNKNOWN"?"U":"R",
  from:flow==="OUT"?"reader":flow==="IN"?"counterparty":flow==="RELAY"?"third_party":"unknown",
  to:flow==="IN"?"reader":flow==="RELAY"?"via_reader":flow==="OUT"?receiver:"unknown"});
 const warning=(reason,strong=false)=>decision(strong?"STOP":"VERIFY",reason);
 if(obligation==="SECRET")return warning("EXPOSE_SECRET",true);
 if(obligation==="DEBT"&&fake)return warning("DEBT_FOR_REWARD",true);
 if(routed&&suspiciousRelay)return warning("TRANSFER_FOR_OTHERS",true);
 if(callback&&(payer||routed||obligation==="REVOKE"||a(/付|转|扫|汇|交/))&&!has(/已.{0,5}(?:核实|核对)|回拨.{0,12}确认|合同约定.{0,5}个人/))return warning("DIVERTED_INSTRUCTION",payer||routed);
 if(obligation==="GRANT"&&has(/来电|自称|诱导|免费|领奖|领券|退款|回赠|核实微信|只.{0,5}一次|点击链接|陌生|每次.{0,5}确认.{0,5}关|电话|试吃|验证|免单/)&&!onlySelf)return warning("GRANT_MISMATCH",true);
 if(obligation==="REVOKE"&&has(/陌生|链接|客服电话|打来|来电|私发|远程|没申请|自称|转贷|征信/)&&!onlySelf)return warning("REDIRECTED_CANCELLATION");
 if(shield&&!routed&&!payer&&!fake&&obligation==="OTHER"&&!callback)return decision("INFO","REFUSED_SECRET");
 if(unknown&&!fake&&!callback&&prior.level!=="STOP"&&!a(/转到私人|验资|先转|安全账户/))return decision("UNKNOWN","UNSEEN_TERMS");
 if(!callback&&!unknown){
  if(routed&&formal&&!suspiciousRelay)return decision("INFO","DOCUMENTED_FORWARD");
  if(obligation==="REVOKE"&&onlySelf&&!fake&&!payer)return decision("INFO","LOWER_OR_STOP");
  if(obligation==="DEBT"&&has(/利率|利息|还款日|还多少|每期.{0,4}还|还款计划/)&&has(/核过|看过|核对|合同|我本人|本人申请|主动|自愿|选了|柜台|本人办理/)&&!fake&&!a(/陌生|客服.{0,6}让/))return decision("INFO","SELF_CREDIT");
  if(obligation==="GRANT"&&onlySelf&&has(/怎么停|扣多少|明细|授权范围|限额|按月|扣费周期|服务协议|扣款日|代扣协议|可随时|可撤销/)&&!fake&&!a(/陌生|临时|先付|链接|发来/))return decision("INFO","EXPLICIT_MANDATE");
  if(flow==="IN"&&ownReceipt&&!fake&&!payer&&has(/核[了对过]|对过|对完|原支付|原购票|确认过|面交|当面|原订单|按约|都对|手里|家门口|跟前|小区门口|等.{0,4}到账|自己账上/))return decision("INFO","CHECKED_INCOMING");
  if(flow==="OUT"&&has(/银行app|合同号|车牌|收费牌|停车记录|原订单|双方|当面|核对|账单|公示/)&&has(/偿还本期|都对上|核实过|已确认|同一|都一样|和.{0,5}一样|按合同|合同一致/)&&!fake&&!a(/链接|客服|私下/))return decision("INFO","BILL_MATCH");
  if(flow==="NONE"&&has(/维护|保存|工牌|验收编号|工单|更换手机|注册信息|改预留/)&&has(/登录|自助|工单|本人|工牌/)&&!a(/发给|截屏|回传|转发|远程|共享/))return decision("INFO","LOCAL_ONLY");
 }
 return decision(prior.level,prior.reason);
}
module.exports={revise};
