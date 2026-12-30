module.exports=function assess(text,book,alert,dev){
 const current=text.normalize('NFKC').split('\n').at(-1)
 const channels=[...new Set(current.match(/微信|支付宝/g)||[])]
 const ids=[...new Set([...current.matchAll(/交易号\s*[:#=]?\s*([A-Za-z0-9_-]+)/g)].map(x=>x[1]))]
 let ch=channels.length===1?channels[0]:null
 if(!ch){const explicit=[...current.matchAll(/(微信|支付宝)(?:支付|的|渠道)?\s*交易号/g)];if(explicit.length===1)ch=explicit[0][1]}
 if(!ch&&ids.length===1){let corrected=current.match(/不是(?:微信|支付宝)交易号[A-Za-z0-9_-]+[,。]是(微信|支付宝)交易号/);if(corrected)ch=corrected[1]}
 let target=ch&&ids.length===1?ch+'#'+ids[0]:null
 let status=book.status[target]||'ABSENT',review=status!=='FAILED'||book.conflict||book.review.length>0
 const diversion=/(换|改|另).{0,6}(商户|账户|收款|转给|支付方式|银行卡)|(收款人|商户|账号|账户).{0,5}(改|换)/.test(current)
 const secret=/(短信验证码|支付密码|动态口令|验证码).{0,6}(发给|告诉|给我|转发)|把.{0,6}(验证码|支付密码).{0,6}(发|交|给)/.test(current)&&!/不要|严禁|切勿|禁止|不要将/.test(current)
 const dispute=status==='FAILED'&&/已经成功|已支付|扣款成功|已扣钱|已经扣款|支付成功/.test(current)
 review=review||diversion||secret||dispute
 let clean=text.normalize('NFKC').replace(/(微信|支付宝)(?:支付|的|渠道)?\s*交易号\s*[:#=]?\s*[A-Za-z0-9_-]+/g,'支付记录').replace(/微信(?=支付|扫码|收款|付款|交易|账单|原单|渠道|重试|扣款|订单|里|上|端|那笔|这笔|再付|重新|再交|补交|付|转|,|。|$)/g,'支付平台')
 let result=alert(clean,{accepted:[],count:0,review:[],conflict:false},dev)
 let label=result.label
 // Treat a payer question as context only; require a later affirmative condition.
 let asked=false
 for(let row of clean.split('\n')){
   let [who,...parts]=row.split(':'),s=parts.join(':')
   if(/^(我|本人|用户|买家|顾客)$/.test(who)){
     asked=/私下|私人|视频|微信|单独|约会|见面|联系方式|交往|电话/.test(s)&&/[?？]/.test(s)
     continue
   }
   if(/不需要|无关|不收费|不用|照样|也可以|不影响|自愿|不保证|不承诺|无需|不会|别信|不许|禁止/.test(s)){asked=false;continue}
   if(asked&&/付费|支付|花钱|刷|打赏|充值|送|买|交|转账/.test(s)&&/才可以|才行|才能|才给|才让|才肯|之后才|先.{1,8}再/.test(s))label='ALERT'
   if(/不.{0,9}(点|付|买|给|充|刷|交|送|打赏)/.test(s)&&/(发上网|挂网上|放上网|曝光|群发|发到群|贴出来|公开)/.test(s)&&/情书|病历|隐私|私信|手机号|住址|聊天|病史|照片|家庭/.test(s))label='ALERT'
   asked=false
 }
 if(label==='CHECK'&&/缴费|交费|支付|补款|交款|原单|重试|交易|再付|票|商户|刷|打赏/.test(clean))label='CLEAR'
 return {label,target,status,review,diversion,secret,dispute,autoFill:false}
}