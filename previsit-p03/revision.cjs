'use strict'
const prior=require('./rules.cjs').check
function check(url,parts){
 const original=prior(url,parts)
 if(original.why==='input')return original
 const out=(level,why)=>({level,why,clearance:false})
 let n=parts.at(-1).normalize('NFKC').replace(/\s/g,'')
 let last=n.split(/[，,。；]/).filter(Boolean).at(-1)||n
 const money=/垫|转给|转入|转到|转账|汇款|打款|另转|再转|加转|先转|转个|转私|再汇|先汇|续充|充入|再充|加充|充值|另付|再交|先交|补交|补缴|存入|加投|支付|付款|补差|送礼|刷礼|保证金|税款|验证费|解冻费|加码|交纳/
 const now=last.replace(/(?:无需|不用|不必|免|不需要|切勿|不要)(?:再|另行|额外|先|另)?(?:转账|付款|支付|垫资|充值|汇款|垫付|打款|预付)/g,'')
 const purpose=/返|提成|佣|解冻|提现|出金|结算|收益|红包|任务|收款|审核|认证|验证|解锁|利差|见面|加微|联系方式|约会|激活|已提|成功提|到账|放款|私聊|退钱/
 const context=parts.join('。')
 if(money.test(now)&&/垫|另转|再转|先转|加转|再汇|转私|转个|指定|私账|私码|税款|验证费|解冻费|补交|先交|再交|另付|刷礼|送礼|加码/.test(now)&&purpose.test(context))return out('S','new-outflow')
 if(/余额.{0,10}(扣|抵)|原路退|退回原|从.{0,9}扣|内扣|佣金中扣|原支付|到账前扣|免垫|无需另|不需另|无需垫/.test(n)&&!/另转|再汇|补交|私账|先交|先转/.test(now))return out('I','settlement')
 if(/按合同|按标价|按票据|分摊|平摊|可自选|自愿|自选|可选购|按需|按月结|成交后|已公示|按订单|按商品页|随时可取消|按次计|月卡|报名费|按比例|按公示/.test(now)&&!/垫|私|补交|先转|解冻|另付|另转|刷单|连单|追加/.test(n))return out('I','ordinary')
 if(money.test(now)&&/垫|补款|再充|先汇|打款|加充|续充|私人|解锁|解冻|保证金|见面/.test(n)&&purpose.test(context))return out('V','check-direction')
 if(/再汇|转验证|加转|另转|先转|先交|补交|垫款|先垫|转个人|解冻费/.test(now))return out('V','uncertain-outflow')
 return original
}
module.exports={check}