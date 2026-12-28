'use strict'
const first=require('./p05.cjs').check
function check(url,parts){
 const old=first(url,parts)
 if(old.why==='schema')return old
 const ret=(level,why)=>({level,why,clearance:false})
 const s=parts.join('。'),n=parts.at(-1).normalize('NFKC').replace(/\s/g,'')
 const request=n.replace(/(?:别|不用|无需|不要|无须|不必|不会|禁止|不需要)(?:另|再|额外)?(?:发|买|转账|交|付|充值|转|垫|提供|给|念|告诉).{0,4}?(?=，|。|$)/g,'')
 const extra=/另转|再转|额外|私下|个人卡|私账|转我|转给|打给|汇给|原单.*才退|等额|客服|审核员|安全账户|指定账户|另付|同额|补流水|保证金|验证费|解冻|冻结/.test(request)
 if(/卡密|兑换码|验证码|短信.{0,5}(数|码)|支付密码|口令|充值卡|礼品卡|购物卡/.test(s)&&/说出来|念给|报给|发我|给我|转发|发来|拍给|截.{0,4}给|告诉我|发卡密|把.{0,8}发/.test(request))return ret('S','secret')
 if(/余额|流水|银行卡|提现/.test(s)&&/截.{0,8}(给|发|核)|拍.{0,6}给我/.test(request))return ret('V','privacy')
 if(/先出|先掏|先买|先拍|先充|先付|先垫|垫上|补一笔|补差|交.{0,5}解锁|买.{0,5}券|再下|再付|再买|再拍|重拍|另拍|再充|加单/.test(request)&&/返本|返你|全款返|返佣|才退|才给|才能|才有|解锁|才放|领钱|提现|才能提|才可|才能领|才能拿|才发|才回|退双|双倍/.test(request)&&!/仅从余额|无需|原价换货/.test(n))return ret('S','dependency')
 if(/已提|提了|刚提|返了|到账|返利|赚了|试提|提出|小额|首单|已返|已赚/.test(s)&&/充|追加|补一|存入|加码|再投|垫|再来|大单|升级/.test(request)&&/更多|千|万|翻倍|提取|高收益|才|解锁|升级|激活|本金|大单|连单|加码/.test(request)&&!/任选|自愿|可选|不影响/.test(n))return ret('V','escalation')
 if(!extra&& !/才能|另交|才给|先给我|才发|重拍|多拍|再拍|刷单|卡密发|先付.{0,5}任务/.test(request)){
  if(/(商家|店里|公司|平台|店家|我们|雇主|厂家|老板)(负责|先行|统一|先|来)?(垫付|垫资|出钱|承担|付运费)|运费我们付|无需垫|不用垫/.test(n))return ret('I','different-payer')
  if(/到店抵|抵尾款|抵房费|原路退回|退货后退|到店付|到店结|余额直接扣|余额抵扣|按月结|买家签收|成交自动|寄回再退|原订单内|正常退换|到账金额|可直接提|自动退给|自动到账|用不着卡密|自动记账|顾客下单|你自己看|本人填写|自己填|自己输入|自己保管|发票|门票|按公示|每天聊天|再聊|互发消息|实际到账|平台返佣/.test(n))return ret('I','routine')
 }
 return old
}
module.exports={check}
