'use strict'
const urlOnly=require('../previsit-p02/candidate2.cjs').triage
function check(url,parts){
 const out=(level,why)=>({level,why,clearance:false})
 if(!Array.isArray(parts)||parts.length<1||parts.length>3||parts.some(x=>typeof x!=='string'||x.length>600))return out('U','input')
 const u=urlOnly(url),t=parts.map(x=>x.normalize('NFKC').replace(/\s/g,'')),s=t.join('。'),n=t[t.length-1]
 const a=n.replace(/(?:不需要|不必|无需|不用|不要|切勿|禁止|免)(?:再|另行|额外|先|另)?(?:转账|付款|充值|支付|垫资|垫付|汇款|缴费|补款|打款|预付)/g,'')
 const pay=/垫|先付|预付|先交|先缴|汇款|转给|转入|转到|转账|打款|转款|另付|另缴|另外付|补齐|补交|补缴|补款|补差|补钱|充值|再充|加充|充入|充满|充\d|转\d|交\d|付款|支付|刷礼|送礼|买礼|保证金|押金|认证费|解冻费|入金|交钱|买币|充钱/.test(a)
 const earn=/佣|返利|返现|返还|返点|返款|返本|回款|收益|返\d|刷单|做单|接单|任务|连单|联单|日赚|赚取|奖励|本金|垫资/.test(s)
 const release=/提现|出金|解冻|退款|解锁|审核|激活|认证|核验|验证|修复|见面|加微|联系方式|约会|到账后再/.test(s)
 const past=/已到账|已返|到账了|返了|提现成功|已提|提过|成功提现|小额|体验单|首单|试单|已赚|刚提|返现到账/.test(s)
 const extra=/另行|另付|额外转|再转|私账|私人|个人码|指定账户|私码|垫付|先转|补交|补缴|解冻费|连单|补单|加码|再充|升级单|补差|押金|保证金/.test(a)
 const internal=/余额.{0,8}(扣|抵)|从.{0,8}(扣除|抵扣)|内扣|原路退|自动扣|无需另|不用另|无需垫|无需转|无需支付|免垫|不垫|直接抵/.test(n)
 if(/支付密码|刷单|解冻费|修复金|垫资返|下级再发展/.test(a))return out('S','direct')
 if(pay&&extra&&(earn||release||past))return out('S','extra')
 if(internal&&!extra)return out('I','internal')
 if(pay&&(earn||past||release))return out('S','conditional')
 if(extra||/日返|稳赚|翻倍|包赚|返利|先充|包见面|保本|高佣|连做|返本|冻结|数据异常|默认勾选|扣费后显示/.test(a))return out('V','check')
 if(u.level==='S'||u.level==='V')return out('V','url')
 if(/成交|签收|推广|推荐|结算|月结|按月|订单|公示|明细|账单|会员|套餐|自愿|发票|原路|到账|按次|余额|可选|无需|佣金|邀请好友|报名|免费|服务费|自动返/.test(n))return out('I','ordinary')
 return out('U','insufficient')
}
module.exports={check}
