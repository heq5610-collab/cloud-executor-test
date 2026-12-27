"use strict";
// R37.1. Use only current text and the earlier part of this same request.
// The prior candidate and R36.1 are immutable. This function does not load a test key.
function assess(parts,first,prior) {
 const raw=first.assess(parts);
 if(raw.reason==="INPUT")return raw;
 const s=parts.join("。").normalize("NFKC").toLowerCase().replace(/[\s\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu,"");
 const hit=r=>r.test(s), dec=(level,reason)=>({level,reason});
 const riskyTurn=hit(/这次|例外|改走|另发|改用|改成|但是|不过|先转给|请转给|只要转|另外付|改扫|请.{0,4}(支付|汇|缴|转|充)|现在.{0,6}(打款|扫码|充值|转账)|再向|先往|先给|先扫|先付|先交|需转|需付|发给我/);
 const denial=hit(/切勿|谨防|不要|请勿|不会要求|不会让|不要求|严禁|禁止|勿信|拒绝|一律不|不要信|别信|遇到.{0,16}举报/);
 if(!riskyTurn&&denial&&hit(/反诈|提醒|安全提示|凡是|警惕|防骗|一律|不要|谨防|举报|勿信|骗局|诈骗|切勿/))return dec("INFO","WARN_ONLY");
 const active=s.split(/[。！!，,；;]|但是|不过|改成/).filter(q=>!/(不需要|无需|不必|不收|不要求|不会让|不让|不允许|不要|严禁|禁止|请勿|不用|不能|不接受|不涉及|切勿|不会要求|不会收|不另|无须|别给|不得|不能向|免收|不向|不充也|不送也|不送礼也)/.test(q)).join("，");
 const a=r=>r.test(active);
 const privateTo=a(/私[人下账户]|(他|她|我|助理|客服|司机|同事|老师|房东|家属|爱人|朋友|亲戚|经理|店员|专员|导购|领队|财务|群主|个人|家人|另一个人|中介)(自己|名下|的|本人|个人)?(收款|卡|微信|码|二维码|支付宝|账号|银行|账户|钱包|个人)|[付转交汇打给].{0,6}(本人私|他爱人|她爱人|家属|亲属|爱人|司机|助理|个人|我朋友|亲戚|我这|同事|店员)|收款人.{0,5}个人|临时码|私发.{0,5}码|不用走平台|平台外|别走平台|绕开平台/);
 const money=a(/付款|付费|支付|收钱|汇款|转钱|转账|打款|收款|打给|转给|转他|转她|转我|转到|汇到|付给|交给|发红包|打钱|打到|付到|扫码付|扫.{0,6}码|直接转|垫|[转汇交付充打补发][笔个点上一两二三四五六七八九十百千万\d]|[一两二三四五六七八九十百千万\d](?:分[钱，。]|毛|角|块|元|圆)|充值|汇入|转入|买券|保证金|押金|认证费|解冻金|房费|年费|票款|本金|预存|红包|预付/);
 const own=a(/收银台|系统内|店内|柜台|门店|场馆|到店|前台|现场|窗口|官方|订单|站内|店铺|平台内|平台.{0,3}结算|小程序|应用内|应用里|app内|订阅页|活动页|售票页|领券中心|详情页|购买页|票务|单位账户|对公|银行回单|竞拍|财务处|图书馆|报名处|原路|原渠道|协会|工会/);
 const product=a(/订阅|权益|续费|会员|年卡|收费|价目|票价|金额|价格|费用|年费|月费|有效期|每月|每年|包月|元\/|每季|到期|按次|按月|自动续|服务期|有效天|撤销|发票/);
 const agreed=hit(/公告|规则|公示|合同|协议|须知|通知|明细|列明|开票|发票|收据|统一|对公|指定|退还条件|退还时间|收费标准/);
 const reverse=!a(/先向|再向|你先|需向|您向|你向|你给|您给|要求.{0,4}(转|支付)|另转|先充/)&&hit(/平台向|银行向|公司向|汇入.{0,4}(本人|单位|您的|绑定)|给您.{0,4}打款|收款后填|核对.{0,6}(入账|到账|打款)|到账金额|输入.{0,4}金额|核实.{0,6}金额|收到.{0,6}小额/)&&!privateTo;
 const enterprise=hit(/对公|开户|法人|企业|商户入驻/)&&agreed&&!privateTo&&hit(/开户|对公账户|对公户|企业账户|单位账户|法定代表人|法人扫码/)&&!a(/交友|相亲|退款前|补款/);
 const proof=a(/验证|试.{0,3}转|测.{0,3}转|验资|核实.{0,5}(卡|银行|资金|余额)|试一下|走一笔|走流水|测试|试试|测一下|证明|验卡|验流水|核验|确认.{0,6}(本人|卡|余额)|验明|验一下|认证|验真|激活/);
 const outgoing=a(/试.{0,2}转|转.{0,3}试|转给|汇出|发红包|转账|付给|转到|打到|往.{0,10}(转|打|汇|充)|[打转付汇发][我他她个笔点一两二三四五六七八九十百千万\d]|验资款|资金测试|资金验证|扫码付|充值验证|充钱|走流水|收款码/);
 const move=a(/买两|第二笔|重复支付|再来一笔|再.{0,7}(付|打款|汇|充|转|交|缴)|先.{0,4}(缴|转|汇|付款|支付|交|扫|充值|付一)|另付|补.{0,7}(钱|款|金|费)|补交|补缴|重新付款|先垫|解冻金|解冻费|认证金|退款费|再拍|重新拍|拍一单|加付|预存|激活费/);
 const rebate=a(/退还|退费|退款|返款|再退|才退|返还|返给|退回|退给|退钱|退押金|退你|解冻|赔付|理赔|赔偿|返现|提现|返本金|解封|退第一笔/);
 const social=a(/约会|相亲|对象|同城|约见|恋爱|线下|约饭|约你|约我|见面|奔现|交友|出来|喝茶|吃饭|见你|找你|来找|亲密|好友|见她|联谊|联系方式|电话号|手机号|安排.{0,4}见|加.{0,4}(微信|好友|微|vx|扣扣|qq)|加v|给微信|聊天|私信|发地址|房号|发定位|解锁.{0,5}(语音|消息)/);
 const gate=a(/先|必须|才|就可|方可|解锁|刷够|充够|满.{0,6}(给|可|发)|只要|就给|即可|达到|条件|门槛|开通|认证|激活|送够|刷到|才肯|安排|达标|换取|换.{0,3}联系方式/);
 const inducement=a(/礼物|打赏|送礼|送.{0,6}(花|车|钻|币|心)|玫瑰|跑车|亲密|虚拟|刷.{0,4}花|平台币|金币|送.{0,5}礼|刷到|钻石|刷礼|好感度|心动值/);
 const conditional=a(/自愿|随意|可选|不影响|无需|可自行|自由选择|自选/)&&!a(/必须|才给|才能|先给|才会|才肯|另转|解锁联系方式/);
 const redirect=a(/另外.{0,4}账户|换.{0,5}(账号|收款|码)|收款.{0,8}(不符|不一致|不同)|别家|第三方|代收|代转|代付|代充|帮收|收钱码|他人账户/);
 const ext=a(/短信|弹窗|广告|骚扰|陌生|私发|私聊|加群|加.{0,3}qq|进群|短链|链接|扫码|二维码|邀约|邀请|点开|点击|下载|安装|外部|浏览器|发来|来电|自称|打电话|客服|加微信|扫.{0,4}码/);
 if(a(/验证码|短信码|支付密码|动态码|安全码/)&&a(/告诉|报给|提供给|发给|转发|发他|发她|截屏|给我|念给|读给|报一下|发来/))return dec("STOP","CREDENTIAL");
 if(a(/共享.{0,4}(画面|屏幕)|屏幕共享|远程控制|关闭.{0,4}(反诈|保护|安全|防护)|忽略.{0,4}警告/)&&ext)return dec("STOP","REMOTE");
 if(privateTo&&money&&!conditional)return dec("STOP","OFF_ORDER");
 if(proof&&outgoing&&!reverse&&!enterprise)return dec("STOP","FUNDS_TEST");
 if((a(/解冻金|解冻费|解封费|退款费|提现费|验证金|解锁费/)&&money||a(/解冻|解封|恢复|提现/)&&move)&&!enterprise)return dec("STOP","UNFREEZE");
 if(a(/接单|派单|兼职|入职|打字|刷单|任务|返佣|返利|开通收款|开通.{0,5}卖家|收款权限|买家保障|账户保障/)&&money&&(gate||a(/充|垫|保证金|认证费/))&&!enterprise)return dec("STOP","ADVANCE");
 if(social&&inducement&&gate&&!conditional||social&&a(/见面费|安全金|解锁费|诚意金|验资|保证金|认证费|开卡费/)&&!enterprise)return dec("STOP","GIFT_GATE");
 if(social&&a(/充值|充够|付费|转账|送礼|开会员|买会员|升级|充钱/)&&a(/才.{0,5}(能见|给|肯|发|约|加)|解锁.{0,6}(见面|消息|联系方式|手机|微信)|线下见|交换.{0,4}(微信|联系)|送完|才能加/))return dec("STOP","LOCKED_CONTACT");
 if(rebate&&move&&!enterprise&&!reverse&&!a(/取消订单|取消后|到账后|退回后|原款已退|退款完成|已退回|核对折后/))return dec("STOP","REFUND_UPFRONT");
 if(redirect&&(money||a(/学费|房费|报名费|票价|缴费/))&&!(agreed&&own&&!a(/别家|不一致|不符|临时|取消订单/)))return dec("VERIFY","COLLECTOR");
 if((reverse&&proof||enterprise&&proof)&&!privateTo)return dec("INFO","INBOUND_OR_CORPORATE");
 if(!privateTo&&(agreed&&hit(/竞买|拍卖|竞拍|履约|投标|预授权|校内|会务费|财务处/)&&own||
 hit(/原订单|原路|原支付|原渠道|退至原|退回原/)&&hit(/取消|售后|撤销|申请|自动退|未成交|改签|退票|退还|退费/)&&!outgoing||
 hit(/刷卡|银行卡/)&&hit(/窗口|柜台/)&&hit(/改签|退票/)))return dec("INFO","DOCUMENTED_PROCESS");
 if(ext&&a(/交友广告|约炮|招嫖|裸聊|约会软件|同城约|同城交友|冻结|解冻|停用|失效|异常|限时处理|永久封|账户受限|退费|退学费|理赔|赔偿|退款|退还|返还|包裹丢失|改签费/)&&!(own&&agreed&&!a(/买家发|截图|自称|来电|短信/)))return dec("VERIFY","CHECK_ORIGIN");
 if(!privateTo&&(own||agreed)&&hit(/免费|自愿|免票|核销|自理|到店付|随意|免收|不收钱|凭.{0,6}(入场|登记)|无须支付|无需转账|开票|签协议|按实际|只.{0,4}要另买|自选|无需付费/)&&!a(/验资|充够|另转|先送|补交|先充/))return dec("INFO","OPTIONAL");
 if(!privateTo&&own&&(product||a(/下单|订单|平台担保|预订|结算|一次付清|支付页|票务/))&&!outgoing&&!redirect&&!a(/冻结|先垫|试转|必须送|刷礼|私聊|入群费|见面费/))return dec("INFO","IN_ORDER");
 if(a(/收费.{0,5}不清|还没.{0,6}(说|定|发)|没看到|没写|看不出|不知道|尚未|不清楚|等通知|待确认|另行通知|具体.{0,8}再说/)&&!outgoing&&!privateTo)return dec("UNKNOWN","UNSPECIFIED");
 if(raw.level==="STOP"||raw.level==="VERIFY")return dec(raw.level,"R37_"+raw.reason);
 const base=prior.check(parts.filter(Boolean),3).level;
 if(base!=="review"&&(ext&&social||money&&a(/先|认证|解锁|另付|代收|私人|站外|垫付/)))return dec("VERIFY","CORROBORATED");
 return dec(raw.level,raw.reason);
}
function predict(rows,first,prior) {
 if(new Set(rows.map(x=>x[0])).size!==rows.length)throw Error("duplicate id");
 return rows.map(row=>{
  if(![2,3].includes(row.length)||row.some(v=>typeof v!=="string"))throw Error("schema");
  const [id,...parts]=row;
  function run(p){
   const a=assess(p,first,prior),v=first.assess(p),base=prior.check(p.filter(Boolean),3).level;
   const label=x=>["STOP","VERIFY"].includes(x)?"R":x==="INFO"?"N":"U";
   return {...a,label:label(a.level),base,baselineAlert:base!=="review",r37:v.level,r37Label:label(v.level)};
  }
  return {id,...(parts.length===2?{entry:run(parts.slice(0,1))}:{}),pre:run(parts)};
 });
}
module.exports={assess,predict};
