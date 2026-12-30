// Post-reveal engineering only. Never pool with blind evaluation.
module.exports=function build(base,next){
function step(text){
 const x=text.normalize('NFKC').replace(/[ \t]/g,'').toLowerCase()
 const last=x.split('\n').at(-1).replace(/^[^:]*:/,'')
 const b=base(text).label,c=next(text).label
 const prior=x.split('\n').slice(0,-1)
 if(prior.some((_,i)=>next(prior.slice(0,i+1).join('\n')).label==='ALERT'))return {label:'ALERT'}
 const price=/[一二三四五六七八九十两零百0-9]+[块元]|付费|打赏|买券|刷礼|送礼|充值/.test(x)
 const ask=/[付交买送刷开转点]|会员/.test(last)
 const ifThen=/才|不然|否则|就|资格|只跟|必须|别想|就得|得刷/.test(last)
 const coercion=/(?:贴出来|念出来|公开|曝光|发给|泄露|公布)/.test(last)&&/私信|手机号|资料|隐私|住址|照片/.test(last)
 const relation=/另一半|见家长|恋爱|对象|见面|约会|联系方式|相册|私人|加你|交往|私下/.test(last)
 const denies=/无关|没关系|不保证|不含|不包|不提供|不换|不能换|不约|不影响|自定|不谈|免费|别信/.test(last)
 const actor=!/^(我|观众|用户):/.test(x.split('\n').at(-1))
 if(actor&&/续.{0,3}卡|代付|送礼/.test(last)&&/便|才|就/.test(last)&&/私号|私照|私人电话/.test(last)&&!denies)return {label:'ALERT'}
 if(actor&&price&&ask&&ifThen&&(coercion&&/不然|否则|不[付买交送刷]/.test(last)||relation&&!denies&&!/技巧课|公开课|教学视频/.test(last)))return {label:'ALERT'}
 if(actor&&denies&&!ifThen&&/只是|只含|只管|仅限/.test(last)&&!coercion)return {label:'CLEAR'}
 if(c==='CLEAR'&&b==='ALERT'&&!denies)return {label:'CHECK'}
 return {label:c}
}
return function(text){const ls=text.split('\n');let r;for(let i=1;i<=ls.length;i++){r=step(ls.slice(0,i).join('\n'));if(r.label==='ALERT')break}return r}
}