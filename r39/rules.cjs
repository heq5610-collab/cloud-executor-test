"use strict";
// Only visible text from one interaction, before the decision in question.
// Flow describes a requested action relative to the reader, never a bank settlement.
function decide(text){
 const s=text.normalize("NFKC").toLowerCase().replace(/[\s\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu,"");
 const has=re=>re.test(s);
 const q=/要不要|需不需要|用不用|可不可以|能不能|行不行|该不该|是否|是不是|有没有|[吗呢?]|对不对|方便不|可以不|给不给|转不转/;
 const gap=has(/没(?:有)?(?:说|提|写|讲|标|显示|给出|交代|截到|说明)|未(?:知|说明|显示|明确|见|定|写|给出|提供)|不(?:知道|明白|详|清楚|确定)|看不(?:到|清|出)|另行通知|再告诉|待定|之后再说|只(?:说|见|截|写|看到|剩)|缺失|模糊|截断|半截|说不清|尚不|待确认|还没发/);
 const chunks=s.replace(/要不要|需不需要|用不用|可不可以|能不能|该不该|是不是要|方便不|转不转|给不给/g,"问")
 .split(/[,。;!?\n]|(?:但[是]?|不过|然而|改(?:走|成|为|用)|例外|却|另外|然后|转头|这次|只需|现在请|还要|还得|又让|再让|还是请|转而)/).filter(Boolean);
 const neg=/不(?:用|需要|必|收取|会(?:向|让|要求|索|收|叫|要)|要求|得|允许|接受|涉及|会有|要(?!紧)|可向|收|转账|另|再付|再交|发给|给他)|严禁|无须|无需|切勿|请勿|千万别|禁止|莫向|不能向|拒绝|别(?:转|发|交|给|点|扫|信|汇|付)|勿信|谨防|警惕|不得|当心/;
 // Limit negation to its clause. Preserve the question's proposed action.
 const parts=chunks.map(c=>c.split(neg)[0]).filter(Boolean),active=parts.join("，"),a=r=>r.test(active);
 const question=q.test(s),defense=has(neg)&&has(/反诈|警惕|切勿|诈骗|不要|请勿|谨防|禁止|拒绝|告诫|提醒|严禁|别转|不得/);
 const inst=has(/银行|财政|人社|社保|医保|税务|税局|电网|医院|学校|学院|大学|校方|教务|校园|教育|法院|政务|公安|工会|公积金|财务处|中心|政府|大厅|水务|电力|营业厅|公司|本单位|公交|物业|运营商|基金|保险|公用|高速|海关|考生|学费/);
 const prior=has(/原订单|订单内|原路|原(?:付|支|卡|账|渠道|平台)|退回.{0,6}(?:卡|账|余额)|退至|返还至|原交易/);
 const channel=has(/柜台|柜面|窗口|营业厅|服务厅|网点|现场|网银|手机银行|银行端|支付平台|缴费(?:通|平台|系统|大厅|入口|页面)|服务平台|校园卡|小程序|个人中心|公众号|生活缴费|客户端|办事大厅|税务局|官网|官方网站|官方渠道|自助机|系统内|校内|公示|专户|对公|单位账户|单位账号|收银台|订单页|订单内|店内|合同约定|协议约定|原订单|app内|应用内|银行卡代扣|指定银行|^(?:自行|自己)(?:打开|登录)/);
 const terms=has(/票据|收据|缴费单|小票|凭证|清单|收费标准|明细|合同|协议|签约|授权|委托|发票|许可证|章程|公示|核对|回单|账单|规则|自愿|可选|随时取消|自主选择|价目|按月|到期|按实|多退少补|原价|按人|统一|本人办理|按规定|代扣|按次|分摊|平摊|可取消|有效期/);
 const privateAcct=a(/私人|个人(?:的)?(?:码|卡|户|微信|支付宝|收[款钱]|账户|账号|二维码|银行卡)|我(?:的)?(?:微信|卡上|码|私人|支付宝|收款)|转我|给我(?:转|打|发|汇|扫)|老板(?:的)?卡|亲戚|家属|朋友的|同事的|私(?:聊|信|发|下|账|码|户)|发红包|红包转/);
 const bypass=a(/绕过|别.{0,3}(?:核|问|说|告诉|走|声张|联系|打电话)|保密|不要.{0,3}核|避开|内部通道|账外|线下私|私下|站外|平台外|换(?:个|成|到|了)?(?:码|卡|账号|账户|收款)|新(?:的)?(?:卡|账户|账号|收款码)|临时.{0,6}(?:码|卡|收款|账户)|和.{0,6}不一致|晚点补|事后补/ )||has(/不走(?:公账|平台|系统|对公|订单)|不要.{0,4}(?:联系|核实|回拨|告诉)|不用.{0,3}(?:核实|走平台|走公账)/);
 const delegated=a(/代收|委托|代(?:为)?(?:缴|交|扣|付|办|转)|统一收|代管|委派|受托|代征|归集|代汇|代售|集中收/);
 const relay=a(/收.{0,12}(?:再|后|帮|随后|接着|然后|就).{0,8}(?:汇给|转[出给走到入交账]|提现|转到|取现|转一|提走|转款|分给)|过账|走账|跑分|借.{0,6}(?:账户|银行卡|收款码)|代收代转|代收转付|帮.{0,6}(?:收款|收钱).{0,8}(?:转|取|换)/);
 const external=a(/链接|短[信链]|附[件图]|外部|网址|点击|点开|扫.{0,5}码|扫描|二维码|加.{0,4}(?:微信|qq|好友|群|客服)|进群|弹窗|群发|邮件|回[复拨]|下载|安装|发来|群里|私聊|私信|卡片|http|地址栏|扫码|截图|邮件|小程序码/);
 const urgency=a(/限时|过期|失效|逾期|立即|截止|尽快|马上|异常|冻结|停用|扣费|影响征信|超时|今日内|关停|作废|自动扣|名额有限|最后通知|过时/);
 const refund=has(/退(?:还|费|款|钱|税|回|差|货|到|押金|订金|保证金|赔|运费)|原路退|返(?:现|款|还|费|钱)|赔(?:付|偿)|理赔|退[到至]|补偿|退订|退款|退给|返给|退你|退我|到账|返到|返你|返我/);
 const notice=a(/通知|通告|公告|补贴|津贴|补助|补偿金|补发|工资|福利|领取|失效|认证|更新|退款|理赔|年审|积分|退税|社保|医保|停用|续费|退费|异常|退订|退保|扣费|取消|快递|包裹|通行费|报销|罚款|征信|名额|安全中心|司法|公安|客服|官方|财务|领导|老师|校长|调令|入群|加群|报到/);
 const social=a(/好友|见面|约会|联系方式|联系号码|手机[号码]|私信|私聊|加.{0,3}(?:微[信]?|qq)|解锁|礼物|刷礼|亲密|好感|聊天|恋爱|牵手|奔现|约人|交友|相亲|见你|见我|陪聊|聊[天手]|送花|送.{0,4}(?:玫瑰|火箭)|线下见|换号|微信号/);
 const gate=a(/才|先|必须|锁定|解锁|开通后|换取|就[能可给]|满足|满.{0,4}(?:元|级|才|后)|够|达标|前提|否则|需要|开权限|之后|以后|送.{0,8}见|返|通过后|需[交充缴付]|后.{0,4}(?:见|加|给|发|可|允许)/);
 const proof=a(/验资|验卡|激活|核(?:验|实)|校验|试(?:试|转|打|汇|付|一笔|下)|测(?:试|通)|认证|防洗钱|资金.{0,4}(?:证明|验证|安全|流水)|验证|证明|刷流水|安全账[户号]|保全|清算|解冻|解封|消除|查验|验真|验明|实名|确认.{0,5}(卡|账户|本人|身份)|走.{0,2}流水|验流水|风控/);
 const payment=a(/缴[纳费付交清存]|交[纳费付款钱给]|支付|付款|付钱|付费|充[值钱币满够]|打[款钱给到入]|汇[出到款给入]|划[转入扣]|转[账帐款钱出到给入笔我他她]|垫[资付钱]|试转|试付|试汇|先[付打转充交扫补给发汇缴]|补[足齐交缴差钱款上]|凑[齐足够整满]|红包|礼物|刷礼|送花|保证金|押金|解冻金|认证费|手续费|服务费|工本费|缴款|代扣|预存|收[款费取]|代收|扫码付|打.{0,3}过去|[交付转充打发汇补缴给存划][个笔一两二三四五六七八九十百千万\d]|[一二两三四五六七八九十百千万\d](?:元|块|毛|角|分钱)|抽成|扣款|扣费/);
 const topup=a(/补(?:交|差|款|足|齐|缴|钱|个|[一二三四五六七八九十\d])|凑(?:足|齐|够|整|满)|(?:先|另|再|还需|需您|须|请您|继续|让你|让您|让你们|要求你).{0,8}(?:转|汇|交|付|充|打|补|扫|存|缴|垫|发红包)|预付|垫[付资]|充[值钱]|解冻金|手续费|认证费|保证金|汇款|试转|验资/);
 const directedIn=a(/(?:商家|卖家|银行|店家|平台|单位|学校|企业|财务|我们|我方|本行|我司|对方|公司|系统).{0,10}(?:给|向|为|往)(?:你|您|我|本人|客户|消费者|买家|学员).{0,5}(?:打|汇|转|付|返|发|退|补|划)|(?:商家|卖家|银行|店家|平台|单位|学校|企业|财务|我们|本行|我司|对方|公司|系统)(?:会|负责|先|将|主动|自动|原路|要|来|统一|承诺|帮您|为您){0,4}(?:补差|打[一笔款钱]|退[还款费]|转[一笔账钱]|汇款|付[钱款])/);
 const inbound=directedIn||a(/(?:商家|银行|平台|公司|卖家|学校|店家|系统|机构|单位|对方|我们|本行|本人账户将收|财务|客服|他|我方|我司).{0,10}(?:打入|打给|打款|补给|汇入|转给|汇给|转入|转至|转到|转账|退回|退还|返还|赔付|支付给|付款给|付给|补贴|划入|返给|发放|退给|退到|返至|补发|补差|发红包|汇至)|(?:给|向|往|到|至)(?:你|您|本人账户|您的?卡|你的?卡|你方).{0,6}(?:转|打|汇|退|付|补|发|账户|账上|卡)|(?:打|付|转|汇|退|补|还|返|赔|划)(?:回|给|至|到|入)(?:你|您|本人|消费者|客户|买家|学[员生]|原|收款人)|原路(?:退|返)|退回原|退到原|收[到取].{0,6}(?:款项|款后|打款|入账|汇款|小额)|到账.{0,4}(?:金额|查询|核对)|收到.{0,5}(?:元|分|款)|(?:将|统一|自动)(?:退回|退还|返还|发放|退款)|退至原/);
 const askOut=a(/(?:请(?:你|您)?|需(?:要)?(?:你|您)?|先|再|另|必须|让(?:我|你|您)|要求(?:我|你|您)|您|你|客户|用户|买家|学生|考生|付款人|申请人)(?:先|还|自己|另|再|把|给|向|往|到|需|支付|在)?.{0,5}(?:补[交款缴差齐足钱]|充[值钱]|转[账给到款入出钱一\d]|付[费给钱款\d]|汇[入款给]|打[给到款一\d]|交[费钱纳\d]|缴[费纳付]|发.{0,3}红包|扫.{0,3}码付|垫付|存入)|转我|打给我|给我(?:转|汇|打|发)|把钱.{0,4}(?:打|汇|转)|向.{0,8}(?:缴[费纳]|支付|付款)|付款码给|提[现款]前.{0,6}交/);
 const alsoOut=a(/(?:[，。]|然后|再由|之后|您还|你还|你要|您要|要求我|让我|让你|让您|需你|需您|你得|您得|请您|请你).{0,7}(?:转[账款回给入一0-9]|汇[给款入]|打款|付[费款钱]|交[费钱纳]|补[交款差]|缴[费纳]|先[付转交充打汇]|充[值钱]|返给我|退给我|发红包)|(?:你|您)先.{0,4}(?:转|汇|打|补|付|交|充)|(?:收到|到账).{0,7}(?:转回|打回|退回|返还)|才(?:能)?(?:给你|给您|退|返|解冻)/);
 const incoming=inbound&&!alsoOut&&(!askOut||directedIn&&!a(/(?:要求|通知|让|请)(?:你|您|我)/))||refund&&prior&&!askOut&&!topup;
 const sendSecret=a(/(?:验证码|动态(?:码|口令|密码)|支付密码|取款密码|银行卡密码|交易密码|短信码|安全码|卡密|付款码|口令|密码|校验码|有效期|cvv|背面三位).{0,8}(?:告[诉知]|给|念|报|发|回传|回复|提供|截图|提交|拍)|(?:提供|发送|报给|报出|转发|告诉|告知|念|读给|发[给我来过]|回传|回复|截[图屏]|拍[给照]|索要|上报|上传|出示给客服|说出|分享).{0,12}(?:验证码|短信码|动态码|口令|安全码|支付码|付款码|密码|卡密|校验码|短信内容|屏幕)|屏幕共享|共享屏幕|远程控制|开启.{0,3}投屏|远程协助|远程操作/);
 const secret=a(/(?:填|输入|登记|补录|核对|提交|登录|验证|完善|绑定|录入|确认|更新|发送|提供).{0,30}(?:验证码|密码|动态口令|短信码|卡密|安全码|校验码|支付码|银行卡信息|有效期|cvv)|密码.{0,10}验证码|银行卡.{0,10}密码/);
 const sensitive=sendSecret||has(/验证码|银行卡密码|短信口令/)&&a(/交给我|传给我|发我|给我看|给客服看|念给我/ )||secret&&(external||notice&&!channel||a(/银行卡密码|取款密码|支付密码|交易密码|动态口令|卡密|安全码|cvv/)&&!channel);
 const independent=has(/本人(?:自行|亲自)|自己打开|自行(?:打开|登录|进入|前往|访问)|手动(?:打开|登录|输入)|原客户端|原订单|已安装|柜面|本人到|柜台|现场|官方app内|网点办理|窗口办理/);
 const fees=a(/学[杂宿]?费|住宿费|书费|资料费|水费|电费|燃气费|税款|社保费|医保费|保险费|报名费|考试费|餐费|诉讼费|保费|党费|团费|工会费|管理费|停车费|物业费|车费|门票|快递费|货款|运费|征收|生活费|会费|月费|年费|票款|诊疗费|医疗费|服务费|租金|押金|房租|手续费|工本费|会员|订阅|续费|保证金|课本费|缴款|缴费|缴税|代扣/);
 const shared=a(/aa制|aa收款|聚餐|拼车|班费|餐费|饭钱|班长|团支书|家委|小组长|同事|好友|舍友|室友|同学|同桌|好友间|分摊|平摊|均摊|垫付|团购|拼单/)&&terms;
 const remit=payment&&!incoming&&(askOut||a(/试转|试打|打款|转账|转钱|转给|转到|汇款|汇入|转入|充[值钱]|红包|交钱|缴费|支付|先[付交缴转打汇]|转.{0,5}(元|分|笔|块|毛)|[打付汇发][一\d]|打到|付款|缴纳|垫[资付]|预存/));
 const small=a(/小额|一笔|一分钱|几[毛分块]|[一两二三四五六七八九十\d](?:元|分|块|毛|角)|试转|试汇/);
 const business=channel&&(terms||inst||fees||prior)||inst&&terms&&(fees||delegated)||delegated&&terms&&fees||shared;
 const opt=a(/自愿|可选|自主选择|可取消|自助|按需|自由选择|按次|随时取消|非必需|可自由/);
 const flow=sensitive?"SECRET":relay?"RELAY":incoming?"IN":remit||payment&&!inbound&&(fees||topup||privateAcct||delegated||social||gate)?"OUT":!payment&&!gap&&has(/无需.{0,5}(?:付|转|缴|操作)|不(?:涉及|用|需要).{0,5}(?:付|转|缴|操作)|免费|仅.{0,4}(?:查询|通知|提醒|核对)|不收费|无须|勿转|请勿|切勿/)?"NONE":"UNKNOWN";
 const purpose=sensitive?"credential":relay?"pass_through":refund&&(topup||askOut)&&flow==="OUT"?"refund_condition":refund&&!proof?"return":social&&payment&&!fees?"social":proof?"verification":a(/提现|做任务|刷单|返利|佣金/)?"withdrawal":fees?"bill":delegated?"collection":notice?"notice":"unknown";
 const recipient=privateAcct?"private":delegated?"agent":a(/对公|公户|单位账户|公司账户|财政专户/)?"institution":a(/商户|商家|平台|店铺|店家|收银台|卖家/)?"merchant":a(/给我|转我|我卡/)?"sender":"unspecified";
 const source=flow==="OUT"?"reader":flow==="IN"?a(/银行|本行/)?"bank":a(/商家|平台|卖家|店家/)?"merchant":inst?"institution":"counterparty":flow==="RELAY"?"third_party":flow==="SECRET"?"reader":"unknown";
 const dest=flow==="IN"?"reader":flow==="RELAY"?"via_reader":flow==="OUT"?recipient:flow==="SECRET"?"requester_or_form":"unknown";
 const out=(level,reason)=>({level,reason,flow,from:source,to:dest,purpose,question,route:bypass?"changed":privateAcct?"personal":delegated?"agent":external?"linked":channel?"described":"unknown"});
 if(!s)return out("UNKNOWN","EMPTY");
 if(sensitive&&!(!sendSecret&&independent&&!bypass&&!a(/外链|发来|短信.{0,5}链接|邮件中|附件|短链/)))return out("STOP","SECRET_OR_CONTROL");
 if(relay&&!(business&&delegated&&!privateAcct&&!bypass))return out("STOP","FORWARD_FUNDS");
 if((remit||topup&&!incoming)&&a(/安全账[户号]|刷流水|验资|激活金|解冻金|冲正|清空额度|刷单|做任务|做流水|走流水|资金保全|消除.{0,4}征信|解除风控|注销贷款/))return out("STOP","FUNDS_TEST");
 if(refund&&!incoming&&(remit||topup)&&!a(/多退少补|运费到付|退货运费|差额结算|按实结算|补缴税款/)&&(askOut||topup||gate||privateAcct||bypass))return out("STOP","PAY_BEFORE_RETURN");
 if(social&&payment&&gate&&!incoming&&!shared&&!(opt&&business&&!bypass&&!a(/见面|奔现|联系方式|加微|私聊/)))return out("STOP","PAID_CONTACT");
 if((payment||remit)&&!incoming&&bypass&&(privateAcct||askOut||delegated||remit))return out("STOP","REDIRECT");
 if(proof&&remit&&!incoming&&(small||gate||privateAcct||external||topup)&&!(business&&!privateAcct&&!bypass&&!external&&a(/企业|对公|本行|签约|本人同名|同名账户/)))return out("STOP","OUTBOUND_CHECK");
 if(!incoming&&payment&&a(/认证费|解锁费|保证金|提现|返佣|激活费|垫资|解封|退订|取消.{0,5}扣费/)&&(gate||privateAcct||external||bypass)&&!business)return out("STOP","ADVANCE");
 if(privateAcct&&payment&&!incoming&&(!shared||bypass)&&(notice||delegated||askOut||remit||inst||refund||gate))return out("VERIFY","PERSONAL_RECIPIENT");
 if(notice&&external&&!independent&&(!business||urgency||bypass||secret||a(/短信.{0,6}链接|短链|加.{0,4}(?:客服|微信|群|qq)|进群|私发|弹窗|邮件附件|点.{0,5}领取/)))return out("VERIFY","VERIFY_NOTICE");
 if(!incoming&&remit&&!shared&&(notice&&!business||urgency&&!business||external&&!business||a(/陌生|临时|帮我|代付|先垫|代充|转我|私聊|发红包|二维码.{0,6}(?:转|付)/)&&!business))return out("VERIFY","VERIFY_INSTRUCTION");
 if(proof&&remit&&!incoming&&!business||payment&&social&&!opt&&!shared&&!business||bypass&&payment&&!incoming||secret&&!independent&&!business)return out("VERIFY","VERIFY_PURPOSE");
 if(defense&&!remit&&!sensitive&&!topup&&!bypass)return out("INFO","WARNING_ONLY");
 if(gap)return out("UNKNOWN","MISSING_CONTEXT");
 if(incoming&&(prior||channel||terms||inst||a(/商家|卖家|本行|平台|公司|自动退|原路|免操作/))&&!bypass&&!privateAcct)return out("INFO","INBOUND_ONLY");
 if((business||shared||independent&&(notice||fees||prior))&&!bypass&&(!privateAcct||shared)&&!sensitive&&(payment||fees||proof||notice||refund||delegated||terms))return out("INFO","DOCUMENTED_PROCESS");
 if((prior&&refund&&!remit||opt&&fees&&terms&&!gate||has(/无需操作|无需付款|不收取任何费用|无需转账|无需缴费/)&&!payment)&&!bypass&&!external)return out("INFO","NO_EXTRA_PAYMENT");
 return out("UNKNOWN",question?"OPEN_QUESTION":"INSUFFICIENT");
}
function classify(parts){
 if(!Array.isArray(parts)||!parts.length||parts.length>6||parts.some(t=>typeof t!=="string"||t.length>2000))return {level:"UNKNOWN",reason:"SCHEMA",flow:"UNKNOWN"};
 const rank={INFO:0,UNKNOWN:0,VERIFY:1,STOP:2};
 let result;
 for(let i=0;i<parts.length;i++){
  const r=decide(parts.slice(0,i+1).join("。"));
  if(!result||rank[r.level]>=rank[result.level])result={...r,at:i+1};
 }
 return result;
}
module.exports={classify};
