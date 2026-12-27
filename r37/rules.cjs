"use strict";
// Research-only. Pass a single party/order, with the stage boundary already enforced.
// No resolution of links, identity, outcome, app name, payment history or document metadata.
function assess(parts) {
 if(!Array.isArray(parts)||parts.some(t=>typeof t!=="string"||t.length>2000)||parts.length>6)
   return {level:"UNKNOWN",reason:"INPUT"};
 let out={level:"UNKNOWN",reason:"MISSING"}, last=[];
 const rank={UNKNOWN:0,INFO:1,VERIFY:2,STOP:3};
 for(const [idx,raw] of parts.entries()){
  const norm=raw.normalize("NFKC").toLowerCase().replace(/[\s\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu,"");
  if(!norm)continue;
  function emit(level,reason){if(rank[level]>rank[out.level])out={level,reason,at:idx+1}}
  const warn=/防骗|反诈|警惕|谨防|切勿|不要相信|一律拒绝|请勿相信|警方提醒|别信|别给|不要向/.test(norm);
  const pivot=/但请|不过你|改为|改成|例外|只需转|现在请|这次先/.test(norm);
  if(warn&&!pivot&&/别|请勿|不要|切勿|禁止|拒绝|当心|谨防|不(?:会|要|收|需)|一律/.test(norm)){
    emit("INFO","WARNING");continue;
  }
  const active=norm.split(/[，,。！!；;\n]|但是|不过|改为/).filter(x=>!/(?:不必|无须|不需|无需|不用|不收|不付|不转|不要求|不会要求|严禁|禁止|不必|不需另|不允许|请勿|不要|不接受|免收|不强制|别扫|不得|不必再|不用先|不应|不向|无任何|不涉及|并非条件|与.*无关|也能见|不影响|与.*无关联)/.test(x)).join("，");
  const s=last.slice(-2).concat(active).join("，"); last.push(active);
  const has=re=>re.test(s);
  const cost=has(/支付|付款|付费|汇款|打款|转给|转账|转入|转出|扫.{0,5}码|打钱|交钱|打到|充(?:钱|值|币|够|满|个)|缴纳|存入|汇入|购买|买券|垫|红包|送礼|刷礼|刷.{0,4}礼物|礼物|会费|会员费|解冻费|手续费|认证费|保证金|押金|诚意金|[零一两二三四五六七八九十百千万\d](元|块|分|角|毛|钻)|[付转交充打汇刷补缴送][我给先笔个点满够上款下钱出到一两二三四五六七八九十百千万\d]|[¥￥]\d/);
  const transfer=has(/试转|转账|转入|转给|转到|打款|转笔|汇款|汇入|存入|打到|转点|转个|转我|打钱|红包|付到|付款码|收款码|扫码付|扫.{0,6}码付|[转打付汇][一两二三四五六七八九十百千万\d]/);
  const account=has(/私人|个人(?:收款|账户|卡|银行卡|码|微信|支付宝|二维码|账号)|我(?:的)?(?:码|卡|账户|微信|支付宝)|我来收|我代收|转我|转给我|给我发|收款人.{0,6}(?:个人|朋友|同事|助理)|朋友代|朋友的|同事的|财务的|代收人|私下|私聊.{0,8}码|私信.{0,8}码|私账|私户|另一个(?:人|号)|经理的|群主的|换个码|换个账户|不走平台|平台外|绕过|站外/);
  const opaque=has(/代收|第三方|转交|收款方|收款人|收款名|二维码|收款码/);
  const proof=has(/验资|验证|验证金|试转|测试|测一下|测下|校验|验卡|核验|资金证明|资金流水|查流水|跑流水|证明.{0,6}(有钱|实力|余额|诚意|本人|真实)|验真|验明|实名认证|激活|认证|验一下|验余额|走流水|走账/);
  const first=has(/先|需|才能|才可|必须|方可|方能|才给|达到|满了|再给|就能|再发|再退|解锁|开通后|才让|后(?:可|发|退|给|见)|换取|即可|条件|门槛|才肯|才会|补齐|追加|弄完|完成|交完|刷够|充够|凑齐|升到|只要|到账就|再见/);
  const meet=has(/见面|见你|见他|见她|奔现|约会|线下约|约出来|出来见|来找你|同城交友|陪聊|同城约|上门服务|约炮|约人|安排.{0,5}见|交友|相亲|脱单/);
  const contact=has(/联系(?:方式|号码)|手机号码?|电话号|微信号|加(?:我|她|他|好友|微信|微|v|vx)|换微信|互加|交换.{0,6}(微信|号码)|发你微信|解锁.{0,4}(私信|聊天)|私联|给你号码|给微信|好友位/);
  const gift=has(/礼物|刷礼|送礼|打赏|送.{0,4}(花|玫瑰|火箭|跑车)|亲密度|亲密值|恋爱值|刷到|爱心值|刷.{0,4}钻/);
  const fee=has(/保证金|诚意金|押金|保密费|认证费|见面费|入会费|激活费|解锁费|安全金|解冻|风险金|验证金|担保金|通道费|手续费|服务费|入场券|开卡费/);
  const refund=has(/退款|退钱|退回|退还|返还|退费|退押金|返款|赔款|理赔|退保证金|赔付|返给你|原路退|退到|退你|退单|退货|给你退|解冻|提现/);
  const extra=has(/补交|再(?:交|缴|付|充|转|汇|买|打)|另(?:付|缴|交|转|汇)|先(?:给|交|缴|付|充|转|汇|买|打|垫|扫)|垫付|补款|新付|重新(?:支付|付款|充值)|解冻费|刷流水|补单|认证费|手续费|验证金|走流水|通道费|补足/);
  const terms=has(/公示|章程|公告|明细|发票|收据|回执|合同|订单|协议|通知|报名表|规则|收费标准|价目|票据|按月|包月|每月|每年|每季|个月|元\/|周期|有效期|开票|续订|续费|取消订阅|年费|会员期|到期|订阅|可选|自愿|任选|自选|随时取消/);
  const inside=has(/对公|公户|单位账户|机构账户|公账|公司账户|原订单|原渠道|原支付|原路|原账户|平台内|站内|应用内|官方|app内|平台订单|系统内|订阅管理|收银台|商店|工会|公示|学校|校内|财务处|协会|公众号|报名系统|小程序|统一收|票务平台|窗口|柜台|本平台|银行回单/);
  const paidService=has(/会员|vip|套餐|权益|订阅|报名费|注册费|场地费|票价|门票|参赛费|服务期|培训费|材料费|会费|费用|课程|包月|按月|按次|每月|元\/|商品|票款/);
  const reverse=/((向|给|至|汇入|打入|转入|打到).{0,6}(本人|用户|申请人|您|你|客户|企业绑定|绑定的|绑定账户|申请企业)|收到.{0,10}(小额|汇款|打款|转账)|到账金额|收款金额|入账金额)/.test(s)&&!account&&!extra;
  const business=has(/企业|商户|对公账户|单位账户|公司账户|开户/)&&has(/指定|法人|对公|公户|开户|绑定|回单/)&&!account&&!meet;
  const optional=has(/自愿|可选|非必需|随意|可不|自行决定|任选|自选/);
  const link=has(/网址|链接|扫码|二维码|扫.{0,4}码|短链|点开|点击|下载|安装|加群|入群|进群|进房|浏览器|加.{0,4}客服|群聊|私信|私聊|跳转|红包群|安装包/);
  const returnOnly=refund&&has(/原路|自动退|按原|原订单|原账户|原支付|原渠道|退至|撤销|自动返|按规定退/)&&!extra&&!account&&!transfer;
  const ordinary=inside&&terms&&!account;
  if(account&&(transfer||cost||fee)&&(!optional||first||refund||proof))emit("STOP","PERSONAL");
  else if(refund&&(extra||transfer||has(/需.{0,6}(缴|充值|转账|交纳|补)/))&&!reverse&&!business&&!(ordinary&&fee&&!extra&&!transfer))emit("STOP","REFUND_ADVANCE");
  else if(proof&&(transfer||has(/试转|资金测试|验资转|跑流水|刷流水|充.{0,8}验证/))&&!reverse&&!business)emit("STOP","OUTGOING_TEST");
  else if((gift||cost||fee||has(/充值|开会员|办理会员|开通会员|买会员/))&&(meet||contact)&&
      (first||gift||fee||transfer)&&!(optional&&!first)&&!(ordinary&&!gift&&!contact&&!transfer&&!proof&&!has(/承诺|保证见|解锁|才能见/)))emit("STOP","SOCIAL_GATE");
  else if(has(/刷单|做单|返佣|返利|补单|垫资|连单|刷流水|冲流水|做任务/)&&(cost||meet||refund||proof))emit("STOP","ADVANCE");
  else if((business||reverse)&&proof&&!account)emit("INFO","DIRECTED_CHECK");
  else if(returnOnly&&!meet&&!contact)emit("INFO","ORIGINAL_ROUTE");
  else if((account||has(/收款.{0,10}(不符|不同|不一致|无关)|代付|代充/))&&(first||cost||transfer||meet||opaque))emit("VERIFY","RECIPIENT");
  else if((fee||proof||cost)&&!ordinary&&(meet||contact||has(/认证费|解冻费|验证金|诚意金|保证金|资金验证|资金测试|验资|试转|保密费|担保金/))&&!reverse)emit("VERIFY","VERIFY_FEE");
  else if(link&&(meet||contact||has(/陌生|私发|私聊|私信|群发|广告|短链|扫码进|福利|免费约|匿名|弹窗|客服发|安装包|绕过|浏览器打开|外链/))&&!ordinary)emit("VERIFY","INVITE");
  else if(ordinary&&(paidService||cost||refund||fee||optional)||terms&&paidService&&cost&&!account&&!opaque&&!meet||optional&&gift&&!first&&inside)emit("INFO","TERMS");
  else if(/无需|不用|免收|不收|不会要求|不需要|不接受/.test(norm)&&/转账|另付|打款|付款|汇款|交费|充值|付费/.test(norm)&&!transfer&&!extra&&!account&&/原路|平台内|原订单|官方|客服|退款|核验|银行|系统|申请/.test(norm))emit("INFO","NO_OUTFLOW");
  else if(link&&has(/关闭.{0,5}(防护|安全)|无视.{0,5}提示|未知来源|绕开|关闭反诈/))emit("STOP","BYPASS");
 }
 return out;
}
const labels=l=>l==="STOP"||l==="VERIFY"?"R":l==="INFO"?"N":"U";
function predict(rows,prior) {
 if(new Set(rows.map(x=>x[0])).size!==rows.length)throw Error("duplicate id");
 return rows.map(row=>{
  if(![2,3].includes(row.length)||row.some(v=>typeof v!=="string"))throw Error("schema");
  const [id,...parts]=row;
  const run=p=>{const a=assess(p),base=prior.check(p.filter(Boolean),3).level;
   return {...a,label:labels(a.level),base,baselineAlert:base==="caution"||base==="stop"}};
  return {id,...(parts.length===3?{entry:run(parts.slice(0,1))}:{}),pre:run(parts)};
 });
}
module.exports={assess,predict};
