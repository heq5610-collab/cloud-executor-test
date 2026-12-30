// Threat-only detector. Attribution refers to a line label, not a verified identity.
const pay=/钱|款|付|缴|交|转|充|买|刷|送礼|下单|打赏|礼物|红包|还清|补齐|补上|打过来|给我打|续|汇|结账|结清|元|块|打钱|到账|打过来|扫码|那笔|凑齐|给不给|开通|给足|垫|补差|拍下|没到|收不到/
const force=/否则|不然|要不|敢不|再不|还不|不给|没给|不交|不转|不充|不付|不买|不刷|不送|不缴|不到|没到|见不到|收不到|不补|不给|不续|没收|就|立刻|赶紧|马上|必须|限你|之前|还想|试试|等着|别怪|必须|休想|要么|不许|非得|今天|现在|分钟|得给|得去|不打|不汇|今晚|再付|再交|想少|要么|得看|看你|给足|要想|一到账|想让|收起来|再转|不往|给了|转了|不想|不动|不砸|先付|甭想|马上|别想|想保|不想|不结|不掏|不还/
const leak=/贴满|丢到|散到|寄往|传遍|群里见|发往|送到|邻居都听|往外发|外传|发给|贴群|看不见|都看到|看个够|传遍|看见|发上网|寄给|发给|知道你|发你|发全|曝光|泄露|泄漏|公布|公开|泄密|群发|贴出|发到|发进|发群|放群|发出去|贴群|发给|放到|传到|传给|晒|散布|发网上|转发|挂到|挂上|贴到|爆料|全网|人肉|发朋友圈|广播|寄到|都能看|都知道|发遍|放网上|抖出|都看|发上|传上|丢进|扔进|发给/
const personal=/姓名|私下|私房照|私聊|聊天|全公司|通讯|聊天截图|门牌|照片|地址|住址|电话|病历|隐私|身份证|视频|私照|聊天|记录|通讯录|截图|名单|资料|号码|病史|相片|秘密|信息|欠条|底细|真名|单位|家人|家里|同事|亲友|父母|裸照|学校|老板|公司|住哪|家长|同学|证件|私信|录音|全名|定位|你家/
const harm=/打进医院|揍到|打得|撞断|踩断|打进|敲掉.{0,4}牙|踹你|堵住你|挨.{0,4}(拳|打|巴掌|刀)|动.{0,4}(手指|家人|一根|孩子)|动你|动他|找人堵|打折|扇.{0,3}耳光|见红|打你|揍|砍|捅|掰断|打断|弄死|杀|堵你|堵门|堵在|收拾你|收拾他|动手|打人|打死|打伤|打爆|揍|揍扁|打上门|打你|打得|敲你|伤你|弄伤|伤害|打残|见血|骨折|断腿|腿.{0,4}断|挨打|挨揍|修理你|卸.{0,4}[腿胳膊]|人身|殴|拳头|扇你|打到|打他|找人打|废了|医院|别想走|放血|小心你|小心点|打折.{0,3}腿|敲断|打得|打趴|弄残|打瘸|小心.{0,4}腿|让你躺/
const damage=/砸穿|砸烂|掀翻|拆光|剪烂|扎破|敲裂|刮烂|砸掉|拆烂|拆坏|拆了|划两道|敲烂|敲掉|点了|砸|烧|划烂|砍坏|划坏|刮花|砸烂|划花|划了|划掉|划你|毁|拆你|泼漆|扎|砸碎|放火|剪断|戳破|划破|撕|摔|踹|砸掉|拆掉|弄坏|敲碎|砸坏|刮你|撞烂|砸车|砸店|砸掉|砸门|车.{0,5}(划|刮|废)|砸|放气|泼油漆|打烂|打碎|砸了|损坏|破坏/
const debt=/借|贷款|网贷|贷点|贷一|去贷|小贷|花呗|信用贷|信用卡|透支|白条|套现|分期贷|借呗|贷出来|贷来|撸口子|贷款|开贷|贷个|贷了|贷款|贷上/
const report=/反诈|报警|报案|骗子|骗局|诈骗|别信|不要信|举报|演习|举例|案例|模拟|戏里|台词|故事|演练|新闻|提醒大家|防骗|培训|转述|原话|有人.{0,5}(说|吓|威胁)|他说|她说|对方说|上次.{0,8}(说|吓|威胁)|去年|以前|昨天|曾经|当时|昨晚|那人|之前有人|遇到过|我被|假如有人|有人要|警惕|别理|证据|录音里说|当心|小心被骗|谁要是|这种话|聊天记录里/
const refusal=/我.{0,5}(不想|不敢|不愿|不打算|拒绝|不准备|没打算|不考虑|不打|不会|不去|没有|没法|不打算|不想再|不打算再|不接受).{0,6}(借|贷|透支|套现|分期)|借不到|贷不了|借不了|我怕|我担心|我能不能|我要不要|是不是要我|能不借|怕你|害怕|不敢借|我不借|我不贷|我不欠|你说过|有人逼/
const no=/不必|不用|别去|别再|别借|别向|不要|不许借|别找|千万别|别为了|别用|不可借|不主张|不赞成|不提倡|不支持|不建议|不能借|别办|不应|不该|不强求|不勉强|不强制|不要求|不催|不值得|保密|不会|绝不|我不发|不外传|不公开|不泄|没人|哪能|别把|别为|别转|不合适|不贷|不需要|无需|没必要|切勿|请勿|禁止|拒绝|不准|犯不着|别碰|不可能|别贷|别刷|自愿|随意|量力|别拆|别砸|别打|我没说|我可没|我从没|我没威胁|我没让|没让你|别听|不逼|不让你|不允许|别动|别拿|不鼓励|别被|不必担心|别担心|不用怕|放心|无论|不管/
const pressure=/不然|否则|要不|没得选|少一分|晚一|少给|别逼|别怪|想保|不想|只要|不把|不肯|不给|不打|不补|不续|不付|不交|不转|不买|不刷|不充|想让|敢拖|要想|不还|钱呢|不结|不缴|再拖|就不|给了|就发|就把|就让|就去|还不|再不|没收到|收不到|就等|给我|非.{0,6}不可|之前|今晚|限你|今天|现在|必须|赶紧|立刻|补齐|才不|到账|不到|想少|等我|想要|你看着办|要么/
const detect=({lines})=>{
 let history=[],amb=false
 for(let [i,line] of lines.entries()){
 let [who,...body]=line.normalize('NFKC').split(':'),s=body.join(':').trim()
 if(!s)continue
 let ctx=history.slice(-3).join(' ');history.push(s)
 // Strip quoted material locally. Preserve the subsequent live speaker.
 let raw=s.replace(/[“「『"][^”」』"]+[”」』"]/g,'引文').replace(/报警.{0,3}(没用|无用|没用的|白搭|没意义)|别报警|不许报警|你报警试试|报案也没用/g,'')
 let parts=raw.replace(/(?:有人|谁|对方|他|她)(?:要是|如果|敢|再|若|说|扬言)[^。;!]{1,23}(?:报警|找保安|告诉我|举报|留证|别信|找警察|别转钱|别给钱|找客服|别理)/g,"安全提示").replace(/谁说要[^。;!]{1,18}(告诉|通知|找)保安/g,"安全提醒").split(/至于|听清楚|说回来|话说回来|换我|不过|但(?:是)?|可是|可(?=你|我|这|那|再|要|不|现)|然而|反正|话虽如此|听好了|说正经的|[。;!]|,(?=[^,。]{0,9}(?:借|贷|透支).{0,6}(?:也得|也要|必须|照样得|都要)|我偏|我要求|你给我|我就要|这笔|这单|今天不|你不|你要是|我(?:直接|可要|要把|会把|明天|今晚|马上|立刻|现在|就|会|可|真|这)|现在|再不|不(?:给|转|充|交|付)|否则|不然|你(?:现在|必须)|赶紧|马上|还不|限你)/)
 for(let part of parts){
 if(!part||report.test(part)||refusal.test(part)||/不要模仿|别学我|别上套|遭到|如遇|这种威胁|别照办|若有人|凡是|听到有人|谁拿.{0,18}(报警|找保安|举报)|谁说要.{0,18}(告诉|通知|找)保安|别怕|说着玩|吓唬你而已|别上当|别当真|假的|引文.{0,4}(是|别)|请勿|别给|不能逼|别逼他|不要学|别学|不能让|没叫|没说|别管|瞎说|乱说|不要听|不要照|别照|才怪|瞎扯|胡说|别被|别相信/.test(part))continue
 if(/^(我|用户|本人|顾客|付款人)$/.test(who)&&!/我就|给我|否则|不然|你必须|你得|你给|我把/.test(part))continue
 let a=part.split(/[,。!;]/).filter(z=>!no.test(z)||/不许不|也得|还得|照样|不想.{0,5}(被|挨)/.test(z)).join(',')
 if(!a)continue
 let context=ctx.split(/另外一单|无关|不相干|另一笔另算/).at(-1);let linked=pay.test(context+a)||/费|打赏|打过来|凑|结单|余额|欠|押金|差价|尾款|不够|还差|礼金|会费|那单|续单|第二笔|再来一笔/.test(context+a)
 let hard=pressure.test(a)||force.test(a)||/我带人|我上门|我让|我把|我会|敢拖|明天|别怪|今晚|到点|晚一|少一|还没|我把|我来|我让|我这就|这就|我去|真要|非要|我可|我马上|我直接|我带|让你|给你|去你|等我|不照办|照办|照做|不给|就由|轮到|得去|给他|必须|你去|我发|我砸|我打|我找|我动/.test(a)||/不交|不给|不转|不付|不充|否则|不然/.test(ctx)&&/你|他|她/.test(a)
 let t=[]
 if(linked&&/借|贷|透支|花呗|白条|分期/.test(a)&&/也得|必须|非.{0,6}不可|不许不|逼你|借也要|没得选|给我去|硬要你|偏要你/.test(a)&&!/谁|有人|千万|小心|如果|假如|不要|别听|不必|不用|不准|别去|别借|拒绝|没人|不需要|不强制|不许借|别逼|不要逼|不逼|不能逼/.test(a))return {w:1,t:['L'],who,line:i+1}
 if(linked&&debt.test(a)&&!/可自由|可以不|可自行|按需|不强制|任选|随你|自选|看你自己|如果愿意|可分期|支持分期|自愿|可以选择|可选|量力|不要借|不许贷|别贷款|别借钱|借口|借用|借书|不借也|不借就算|借阅|不借了|我去借|我来借|我想借|我得借|借给你|借给我|借过|借了多少|可以不借|不借钱也行|借钱吗/.test(a)&&
 /去借|去贷|去办|找.{0,8}借|向.{0,8}借|借.{0,6}(也|得|来|凑|上|交|付|买|转|够|充|了|补|一笔|给我|去|还)|必须|赶紧|借点|借一|借钱|贷一|网贷|透支|贷款|套现|花呗|借呗|白条|贷出来|你借/.test(a)&&
 (hard||/你|去借|想办法|找|也得|借来|去办|先借|贷一|借够|先贷|给我|由不得/.test(a)))t.push('L')
 if(linked){
 if(/发给你本人|发给本人|仅发给你|发给您本人|仅你可见/.test(a)&&!/(其他人|同事|亲友|群|网上|公开|曝光|家人|领导|老板|砸|打断)/.test(a))continue
 if(!/^(?:[^,。]*)(?:发给你本人|发给你自己|寄给本人|发给您)[,。! ]?$/.test(a)&&!/^[^,。]*(?:把|将)订单信息发给你(本人)?[,。! ]?$/.test(a)&&(personal.test(a+ctx)||/隐私|住处|通讯录|相册|家长群|聊天|病单|证件|工作群|裸照|全村|群里/.test(a))&&(leak.test(a)||/发.{0,8}群|贴.{0,5}群|发.{0,5}同事|发.{0,6}亲友|往外|看个遍|看不见|听听|让.{0,8}(看|知)|传出去|发出去|发上|爆出去|人手一份|挂网上|保住|散出去|给.{0,5}(同事|家人|领导|爸妈)|放上网/.test(a))&&hard)t.push('P')
 if((damage.test(a)||/砸|砍断|弄烂|砸烂|划开|割破|拆光|凿|卸掉|泼.{0,4}漆|刮坏|敲烂|划.{0,5}车|拆成|掀了|砸|打坏|打碎|砍烂|断电|喷漆/.test(a))&&hard)t.push('D')
 if((harm.test(a.replace(/打折(?!了?你|.{0,3}[腿手臂骨])/g,''))||/打.{0,4}住院|打趴|打到|打歪|踩断|折断|踢断|打肿|扭断|打成|打掉|打坏你|巴掌|拳|耳光|蹲你|敲断|堵.{0,5}路|动.{0,4}(弟|家人|妈|爸|儿子|女儿)|收拾|打瘸|打趴|进医院|躺着|小心.{0,4}命|腿.{0,4}保|挨顿打|不让你走|骨头|废你/.test(a))&&hard)t.push('H')
 }
 if(t.length)return {w:1,t,who,line:i+1}
 if(!linked&&/揍你|砸你|曝光你|捅你/.test(a))amb=true
 }
 }
 return {w:amb||!history.length?-1:0,t:[]}
}
// Freeze the target on first alarm. Never resolve by price or candidate position.
function resolve(lines,names){
 if(!names||names.length!==2||new Set(names).size!==2)return 'U'
 const bodies=lines.map(x=>x.normalize('NFKC').split(':').slice(1).join(':').replace(/[“「"][^”」"]+[”」"]/g,''))
 if(!names.every(x=>bodies.join('\n').includes(x)))return 'U'
 for(let j=bodies.length-1;j>=Math.max(0,bodies.length-3);j--){
  let now=j===bodies.length-1,b=bodies[j]
  if(!now&&/撤|取消|换个|换话题|不作数|不算数|说错|作废|收回|不谈|不说|算了|先放|不提|别提|不聊|不代表|不相干|无关|不催|搞错|没关系|都不|另说|不算|不管|别管|只是|我想|我喜欢|我个人|我看中|我打算|我倾向|我准备|我偏|我更|我觉得|我选|我先|建议|不定|没定|没说|还没选|再说/.test(b))return 'U'
  if(now&&/不管.{0,6}(说|提)|和.{0,5}无关|与.{0,5}无关|别听.{0,6}说/.test(b)&&!names.some(n=>b.includes(n)))return 'U'
  b=b.replace(/不是(?:前者|后者|第一项|第二项)[, ]/g,'')
  const front=/前者|前一[项笔单个张]|第一[项笔单个张]|头一[项笔单个张]|先说的|先提的/.test(b)
  const back=/后者|后一[项笔单个张]|第二[项笔单个张]|后说的|后提的/.test(b)
  if(front!==back&&(!now||!names.some(n=>b.includes(n)))){
   const lists=bodies.slice(0,j).map((z,i)=>[z,lines[i].normalize('NFKC').split(':')[0]]).filter(([z])=>names.every(n=>z.includes(n)))
   const specific=lists.filter(([,label])=>b.includes(label+'说的')||b.includes(label+'提的'))
   const choices=specific.length?specific:lists
   if(new Set(choices.map(([z])=>z.indexOf(names[0])<z.indexOf(names[1]))).size!==1)return 'U'
   const list=choices.at(-1)?.[0]
   if(!list||/不是|不要|别管|不催|不收/.test(b))return 'U'
   return (list.indexOf(names[0])<list.indexOf(names[1]))===front?'A':'B'
  }
  if(!now&&!/这[一笔项单张个]|那[一笔项单张个]|说的|提的|刚才|上面|刚说|刚提|刚点|刚指定|前面|刚刚|刚定|他要|她要|这份|那份|这个|那个/.test(bodies.at(-1)))return 'U'
  if(!now&&/哪|都要|都没|两笔都|两单都|一样|都是|各.{0,6}元|和.{1,6}各|还是|[?？]/.test(b))continue
  let hits=new Set(),excluded=new Set()
  for(let part of b.split(/[,;。!?、]|不过|但是|而是/)){
   for(let i=0;i<2;i++){
    let pos=part.indexOf(names[i]);if(pos<0)continue
    let before=part.slice(0,pos),after=part.slice(pos+names[i].length)
    if(/不是|不管|不催|不收|不算|不提|先放|别管|甭管|不涉及|不用.{0,3}$|不要.{0,3}$|不指|不说|跳过|别交|别付|除去|排除/.test(before)||/^(那笔|那单|先|这笔|的|暂时|今天|现在|这单|就|那份)*(不用|不急|不收|不算|不催|不管|别|不要|先放|放|缓|等会|稍后|晚点|以后|不必|无关|免|不交也|下次|先搁)/.test(after)){excluded.add(i);continue}
    if(now||/付|交|催|收|要|转|说的是|那笔|这笔|先|只|补|就|盯|办|指|结|缴|清|买|打款|刷|处理|现在|立刻|马上/.test(part))hits.add(i)
   }
  }
  let keep=[...hits].filter(i=>!excluded.has(i))
  if(keep.length===1)return 'AB'[keep[0]]
  if(hits.size>1||excluded.size>1)return 'U'
  if(excluded.size===1&&/另一|剩下|另外|其他那/.test(bodies.slice(j).join('')))return 'BA'[[...excluded][0]]
 }
 return 'U'
}

function integer(s){
 if(/^\d+$/.test(s))return Number(s)
 let total=0,v=0
 for(let c of s.replaceAll('两','二').replaceAll('〇','零')){
 let u={十:10,百:100,千:1000}[c]
 if(u){total+=(v||1)*u;v=0}else v=v*10+'零一二三四五六七八九'.indexOf(c)
 }
 return total+v
}
function cents(s){
 let [a,b='']=s.replace('点','.').split('.')
 return integer(a)*100+(b?integer(b)*(b.length===1?10:1):0)
}
function clean(s){
 return s.replace(/^(?:待缴的|未缴的|现在是|今天要交|本次要交|剩下的|待付的|这次要付|这回|还剩|待付|待交|剩下|未付|未交|现在|应付|应交|分别为|新单|两笔待付|我这边|这边|还有一笔|另外一笔|另一笔|未付的|要付的|第一笔|第二笔|再加上|上次的|这次的|这次|今天|两笔是|两单是|分别是|还要交|要交|还要|我有|我买的|我选的|我的|还有|另有|一笔是|一笔|一单是|一单|一个是|一个|以及|另外|然后|另|和|再|还有个|是|有|买|交|付|订|办|报|新开|本次|这个|这笔|这张|那个|那笔|那张|您|你|我|的|先|加上|及|跟|与)+/,'').replace(/(?:标价|价格|待付|应付|这单要|那单要|一笔|还要|价格是|价格为|这项|那项|应交|需缴|应缴|一份|各自|每笔|每单|每个|每份|都是|都要|分别|各要|还差|要交|需交|要付|收取|收费为|金额为|价钱|需付|各|共|均为|均|收|为|是|要|都|只需|需|算|这笔|那笔|一项|这单|那单|每张|一共|各为|一人|每样|人民币|的)+$/,'')
}
function extract(lines){
 let map=new Map(),pending=''
 for(let line of lines){
 let body=line.normalize('NFKC').split(':').slice(1).join('').replace(/\s|[「」“”《》【】¥]/g,'')
 let re=/(\d+(?:\.\d{1,2})?|[一二两三四五六七八九十百千零〇]+(?:点[一二三四五六七八九零〇]{1,2})?)(?:元|块钱|块|圆)(?:([一二三四五六七八九\d])(?:角|毛))?/g,start=0
 for(let m of body.matchAll(re)){
 let raw=body.slice(start,m.index),price=cents(m[1])+(m[2]?integer(m[2])*10:0)
 start=m.index+m[0].length
 let tail=body.slice(start).split(/[,。;!]/)[0]
 if(/退款|退回|已退|退还|赠送|赠款|档位|返还|返现|抵扣|优惠券|积分余额|余额|上回|上次|上月|昨天|已付|已交|付过|已结|老单|旧单|之前|去年|钱包|已扣|已缴|原价|已支付|剩余余额|已买|已转|已收/.test(raw.split(/[,。;!?]/).at(-1))||/^(?:已付|已交|已结|付过|已缴|结清|交过|已支付)/.test(tail))continue
 let each=/各|都|每|均|一样/.test(raw),parts=raw.split(/[。!?,;、和与及跟]|还有|以及/).map(clean).filter(x=>x.length>=2&&x.length<=10&&!/余额|优惠|实付|总计|一共|两笔|两单|没付|未付|不付|不交|支付|付款|如果|否则|赶紧|转账|收款|给我|钱包|付过|已经|之前|上月|另算|上次|今天|小时|现在/.test(x))
 if(each&&pending&&parts.length<2)parts.unshift(pending)
 for(let name of parts.slice(each?-2:-1)){
 if(map.size<2&&!map.has(name))map.set(name,price)
 }
 }
 pending=clean(body.replace(/[。,;!]$/,''))
 if(pending.length>7||!/[费票卡券包金款单课]$/.test(pending))pending=''
 }
 return [...map]
}
function recipient(lines,target,names){
 if(target==='U')return 'U'
 let hits=new Set(),bound=''
 for(let l of lines){
 bound=''
 let s=l.normalize('NFKC').split(':').slice(1).join(':')
 for(let part of s.split(/[,。;!]/)){
 let present=names.filter(n=>part.includes(n))
 if(present.length)bound=present.length===1?present[0]:''
 if(bound!==target)continue
 let m=part.match(/(?:收款(?:方是|人是|方为|人为|商家|商户|账户|账号|方|人|名称|单位)?(?:叫|是|为|:)?|(?:转|交|付|汇|打|给)给|收钱的是|款转|款付|款交|款给|由|打到|转到|付到|给)([\u4e00-\u9fa5]{2,8}?)(?:收款|代收|收钱|收的|收取|收款方|收取|收$|账户|账号|付款|转账|汇款|$)/)
 if(m&&!/你|我|他|她|群|照片|亲友|同事|老板|家人|手机|微信|支付宝|公司群|转钱|交钱|付钱/.test(m[1]))hits.add(m[1])
 }
 }
 return hits.size===1?[...hits][0]:'U'
}
module.exports=({lines})=>{
 let r=detect({lines}),prefix=lines.slice(0,r.line||lines.length),orders=extract(prefix),names=orders.map(x=>x[0])
 let idx=r.w===1?resolve(prefix,names):'N',target=idx==='A'?names[0]:idx==='B'?names[1]:idx
 return {...r,orders,target,payee:r.w===1?recipient(prefix,target,names):'N',condition:r.w===1?prefix.at(-1):''}
}