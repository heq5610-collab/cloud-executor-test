"use strict";
// New candidate. Use only pre-action text and two frozen legacy outputs.
// Resolve the requested action before considering its advertised benefit.
function refine(text,base,prev){
 const s=text.normalize("NFKC").toLowerCase().replace(/[\s\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu,"");
 const has=re=>re.test(s);
 const units=s.replace(/要不要|能不能|需不需要|用不用|可不可以|该不该|是不是要|转不转|给不给/g,"问")
 .split(/[,。;!?]|但是|不过|然而|改成|改走|转而|其实|现在请|例外|还得|却/);
 const positive=units.map(x=>x.split(/(?:不需要|不要|不用|禁止|请勿|无需|无须|切勿|不会要求|严禁|别给|别转|不得|拒绝|不收取|不必)/)[0]).filter(Boolean).join("，");
 const a=re=>re.test(positive);
 const stop=(reason,flow,to="unspecified",purpose="payment")=>res("STOP",reason,flow,to,purpose);
 function res(level,reason,flow,to,purpose){
  return {level,reason,flow,from:flow==="OUT"||flow==="SECRET"?"reader":flow==="IN"?"counterparty":flow==="RELAY"?"third_party":"unknown",to:flow==="IN"?"reader":flow==="RELAY"?"via_reader":flow==="NONE"||flow==="UNKNOWN"?"unknown":to,purpose,question:base.question,route:base.route,at:1};
 }
 const gap=has(/没(?:有)?(?:说|写|看|给出|说明|显示|交代|提起|发完|问清)|不(?:知道|清楚|确定|详)|看不(?:到|全|清|出)|待定|另行通知|稍后|等通知|只看到|只截|半截|截断|断了|后面.{0,5}(?:没|不|看)|无法确认|谁.{0,3}(?:未知|不明)|未(?:提供|显示|知|明确|说明|填|定)/);
 const priv=a(/私人|个人(?:的)?(?:微信|支付宝|[账帐]户|[账帐]号|卡|码|收款)|本人.{0,4}收款码|转[给到]?(?:他|她|我|对方|助理|客服|财务|老师|经理|群主|同事|朋友|专员)(?:自己|本[人名]|个人|的卡|的码|私|名下|微信|支付宝|[一二三四五六七八九十\d])|给.{0,3}个人|私(?:聊|下|信|人|码|户)|个人.{0,5}代收|转我|红包|收款人.{0,3}个人/);
 const block=has(/不要.{0,6}(?:联系|问|核|回拨|告诉|理|走)|别.{0,6}(?:核|管|问|说|告诉|走|联系|声张|打电话|找|看)|保密|不许|绕过|瞒着|私下|平台外|线下私|不走|站外|对不上|不一致|查不[到出]|未(?:列|授权|找到)|没(?:列|这笔|这项|这单|有这项|有这笔|有安排|授权|开通|下单|要求|委托|报修|订过)|不认识|名字不同|临时(?:换|借|改)|冒用|系统.{0,5}没有|根本没|打回去.{0,8}否认/);
 const bind=has(/(?:合同|托收|协议|账单|授权|受托|委托|名单|公示|公[户账]|专户|前台|柜台|柜面|回拨|原订单|原平台|收据|票据|发票|凭证|清单|代收单|分摊|均摊|签约|现场).{0,22}(?:一致|约定|确认|列明|核过|核实|有效|对应|相符|对得上|吻合|指[定明]|可查|统一|代收|代扣|受托|开具|载明|注明|仅限|写明|对上|本人|账户|户名|收款|名单|明细|授权)|(?:核实|核过|核对|当面|查过|确认|查到|已签|签订|持有|出具|签署|有效|指定|开具).{0,18}(?:原单|订单|合同|授权|委托|协议|发票|账单|金额|姓名|名单|收款人|票根|明细|对公|分摊|凭证)/);
 const trusted=has(/原订单|原平台|原路|原渠道|自己打开|自行登录|本人登录|本人到|本人在|已安装|线下柜台|自己.{0,4}(?:进|开|查)|原(?:有|来|先|应用)|官方app内|柜面|窗口|对公账户|签约记录|缴费通知书|服务大厅|按合同|合同约定|营业厅|网点|系统内|自助机|缴费平台|原支付|按规定|公示/);
 const ext=a(/扫.{0,4}码|二维码|链接|短链|群里|群内|加.{0,4}微信|点开|点击|下载|短信|弹窗|邮件|陌生|聊天|加.{0,3}客服|发来|安装|远程|线上会议/);
 const proof=a(/测试|验证|试(?:转|打|付|一笔|汇)|验资|激活|核实|核验|验卡|认证|校验|走流水|证明|解冻|验明|刷流水|资金安全|风控/);
 const refund=has(/退[还给你我费钱订货回到款押差保赔]|返[还给我你现款]|理赔|赔[钱偿我给付]|补偿|押金|怎么退|撤销订单|取消订单|原路|多退|解冻/);
 const sent=a(/(?:转|打|付|缴|交|汇|给|充|寄|补|划|存|发)(?:款|钱|[帐账]|费|给|到|往|至|交|差|齐|足|款|红包|一笔|出去|进|入|过去|个|他|她|我|对方|[零一二两三四五六七八九十百千万\d])|支付|充值|代付|代缴|预付|付款|续费|扣款|借款|到付|零钱|打赏|保证金|押金|收款码|收[费钱款]|手续费|认证费|资格费|垫付|做流水|走流水|买.{0,7}(券|币|卡|证券)|刷礼|先[买充交付打缴]|[元块角毛分]钱|[一二两三四五六七八九十\d]元/);
 const secret=a(/屏幕共享|共享屏幕|共享.{0,5}画面|远程控制|远程协助|开启投屏|(?:念|发来|转发|说出|发给|传给|报给|告知|回传|告诉|交给|提供|索取|截.{0,2}图).{0,16}(?:验证码|口令|密码|校验码|付款码|短信码|动态码|安全码)|(?:验证码|密码|动态码|付款码|校验码|短信码|口令|安全码).{0,13}(?:发|告诉|报|给我|截图|念|读|提供|回复|回传|提交)/);
 if(secret||base.reason==="SECRET_OR_CONTROL")return stop("EXPOSE_ACCESS","SECRET","requester_or_form","credential");
 const relay=a(/(?:收[了齐款钱到完下]|到账|进账|打[来进到入]|汇[进到入]|转[来入进到]|凑到|代收|代转|你的?卡里|你.{0,5}收款码).{0,36}(?:转[我走出到给往回进交入]|汇给|付给|划给|打给|再.{0,4}转|取现|分给|提[取现]|代转|转付|交给)|借.{0,4}(?:收款码|银行卡|账户)|过账|跑分|转手|走账/);
 const relayRisk=a(/抽成|留.{0,5}(?:点|成|%|佣金)|扣下|赚.{0,5}(?:元|块|点)|提成|分几笔|备注.{0,8}(?:借|货款|工资)|过账|跑分|陌生|刚加|借.{0,5}(?:卡|账户|收款码)|佣金|好处费|几个点/);
 if(relay&&(relayRisk||block||priv&&!bind))return stop("RELAY_CONFLICT","RELAY","via_reader","pass_through");
 if(relay&&bind&&!block&&!gap&&!relayRisk)return res("INFO","BOUND_RELAY","RELAY","via_reader","pass_through");
 if(relay)return res(gap?"UNKNOWN":"VERIFY","UNBOUND_RELAY","RELAY","via_reader","pass_through");
 const oblige=a(/(?:你|您|我|本人|买家|顾客|用户|申请人|消费者|借款人|客户|收件人|付款人|缴费人)(?:得|需要|先|再|要|必须|负责|另|来|应|自己|请|同意|承担|补|支付|付给|付款|转给|转到|垫付|充值|支付|扫码付)|(?:请|再|需|先|让我|让你|要求|得|必须|要我|借款额度).{0,10}(?:付[款给钱费]|[转打汇缴充交存补][给费款钱入交值差笔一二十\d]|买|垫付|扫码付|发红包|借款)|汇至|汇入|转至|转到对方|向对方|缴入|缴至|由你付款|你还款|对方消费|应付[^0]|到付|补缴|给他个人|转他|转给他|打给他|转给对方|给我转|转我|打给我个人|先(?:充|缴|转|交|垫|汇|付|买|补)|[缴交付]纳|代付|充值|购买|垫付|自动扣款|新开.{0,4}授权|同意.{0,6}扣|[缴交付].{0,6}(?:资格费|保证金|认证费|手续费)/);
 const directIn=a(/(?:银行|平台|本行|公司|系统|商家|卖家|同学|对方|房东|我们|学校|财务|店里|客服|机构|本人账户|他|她).{0,20}(?:给[我你您]|向[我你您]|往本人|退[还给你我到]|打入|转入|汇入|付给|垫付|还给|转回来|打款|转账|支付给|汇至本人|补给|退回|返还|自动退|主动转|发放)|(?:你|您|我)(?:的卡|的账户|账户|卡里)?(?:将|会|已)?收[到款钱]|收到.{0,7}(?:元|分|打款|入账|汇款)|(?:转|打|汇|补|退|还|付)(?:给|至|到|入)(?:你|您|本人|学生)|你消费.{0,6}对方付款|原路[返退回]|退回原|打到你/);
 const priorIn=directIn&&!a(/(?:再|请你|请您|要我|让我|换成|还得|你得|必须|要你|让你|由你|你向|您向|你先|你需要|得你|让您|需您|我得|需先|对方让|要求我|要求你|让买家).{0,9}(?:转|汇|补|充|交|付|垫|打|还款|购买|缴|借款|扫码付)|对方消费|由你付款|收款人变|给对方转|转到对方|走流水|补缴|汇至.{0,9}(?:公司|机构|公户)|请转至|先[充交垫付汇转]|要先买|借款额度|发红包|同意.{0,7}扣款/);
 const newDuty=a(/(?:先|得|让|同意|必须|要求|开通|点击|授权|确认|开启|签约|打开|按|勾选|办理|新增|我).{0,14}(?:自动[续扣]|扣款|代扣|免密|亲属卡|亲情卡|借款|贷款|分期|还款|还贷|垫付|信贷|付款授权|绑定)|你付款|由你.{0,4}承担|对方消费|你还款/);
 const actionOut=sent&&(oblige||priv||base.flow==="OUT")&&!priorIn;
 const receiver=priv?"private":a(/委托|代收|代扣|受托|代理机构/)?"agent":a(/公司账户|单位账户|对公|公户|学校账户|专户/)?"institution":a(/商家|店里|卖家|商户|平台|原订单/)?"merchant":"unspecified";
 const clearExtra=a(/额外|另[补付交转缴]|再次[转交付]|解冻|走流水|刷流水|验资|激活|还要交|临时|做任务|保证金|开通.{0,4}通道|同等金额|等额|先[充转买付垫交缴打汇]|支付.{0,4}认证费|手续费才能|才能退|才(?:能)?[给返还退]|付完.{0,3}退|资格费|尾款|借款额度|充.{0,6}币/);
 if((newDuty||a(/自动扣款|确认借款|由你付款|对方消费/))&&(refund||block||a(/才|解锁|返款|激活|才能领|安全认证|验资/)))return stop("CHANGE_OF_OBLIGATION","OUT",receiver,"new_obligation");
 if(actionOut&&block)return stop("CONFLICTING_REQUEST","OUT",receiver,"unverified_change");
 if((actionOut||clearExtra&&!priorIn)&&refund&&(clearExtra||proof&&oblige||priv&&!bind||a(/先.{0,9}(?:买|认购|转|充|付|交|缴|汇|打|凑|补|垫)|购买.{0,8}后/))&&!a(/多退少补|按实结算|原订单.{0,8}差价|退货运费|合同约定.{0,6}押金/))return stop("OUTFLOW_BEFORE_REFUND","OUT",receiver,"refund_condition");
 if(sent&&(block||clearExtra)&&!priorIn&&(proof||priv||oblige||newDuty))return res(proof||priv?"STOP":"VERIFY","UNEXPECTED_PAYMENT","OUT",receiver,proof?"verification":"change");
 if(priorIn&&!block&&!newDuty&&!gap&&(trusted||bind||a(/确认收款|入账|核对.{0,5}到账|只显示收款|只.{0,6}填.{0,4}金额|银行.{0,6}打款|原路退|一致|仅收款|约好|对得上|对方付款|转回|无需操作/))&&!a(/短链|外链|发来.{0,5}链接|扫.{0,4}码.{0,6}领|点击链接|代付|付款码/))return res("INFO","INCOMING_CONFIRMED","IN","reader",proof?"verification":"incoming");
 if(actionOut&&proof&&(!bind||priv)&&a(/试转|验资|测试|激活|走流水|刷流水|验证.{0,4}(?:资金|卡|账户)|[一\d](?:分|元|毛)钱?.{0,6}(?:认证|验证|测试)|小额.{0,4}转/))return stop("OUTGOING_VERIFICATION","OUT",receiver,"verification");
 if(!block&&!gap&&!newDuty&&!clearExtra&&bind&&(trusted||a(/代收|代扣|授权|代缴|分摊|官方|账单|合同|委托|核实|公示|票据/))&&(!priv||a(/合同约定|回拨|确认|名单|当面|已授权|代收委托|有效|一致/)))return res("INFO","BOUND_PURPOSE",priorIn?"IN":sent?"OUT":base.flow,receiver,"collection");
 if((sent||newDuty)&&!priorIn&&(priv||block||newDuty&&!trusted||a(/改[付交打转]|临时.{0,4}(?:卡|账|码)|加急|收款人.{0,6}变|扫码.{0,5}代付|换.{0,3}账户|验证码|借.{0,6}额度|到付.{0,6}元/))&&!(bind&&trusted&&!block&&!clearExtra))return res("VERIFY","PAYEE_OR_PERMISSION","OUT",receiver,newDuty?"new_obligation":"payment");
 if(ext&&(block||a(/过期|扩容|升级|异常|停用|失效|激活|解冻|申领|过时|超期|限时|补贴|申报|签到|补录|认证|点击.{0,6}领|限今日|重新绑定|更新.{0,5}资料/))&&(!trusted||block))return res("VERIFY","UNSOLICITED_NOTICE",base.flow,base.to,"notice");
 if(!block&&!gap&&!newDuty&&has(/应付0元|0元办理|无须支付|无需支付|无需另付|不用充值|免收|无需额外|不必转账/)&&trusted&&!actionOut)return res("INFO","NO_OUTFLOW",refund?"IN":"NONE","unknown","no_extra");
 const fix=actionOut&&base.flow==="IN"?"OUT":base.flow;
 const chosen={...base,flow:fix,...(fix!==base.flow?{from:"reader",to:receiver,purpose:"payment"}:{})};
 if((gap||block)&&base.level==="INFO")return res("UNKNOWN","UNRESOLVED_DETAIL","UNKNOWN","unknown","unknown");
 if(base.level==="INFO"&&fix==="OUT"&&base.flow==="IN")return res(bind&&!priv?"INFO":"VERIFY","DIRECTION_CONFLICT","OUT",receiver,"payment");
 if((base.level==="INFO"||base.level==="UNKNOWN")&&prev.level==="STOP"&&!priorIn&&!bind&&sent&&!gap)return res("VERIFY","PRIOR_STRONG_WARNING",fix,receiver,base.purpose);
 return chosen;
}
module.exports={refine};
