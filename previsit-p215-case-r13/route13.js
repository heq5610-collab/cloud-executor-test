function route13(text) {
  const s=String(text||"").normalize("NFKC").toLowerCase()
    .replace(/[\r\n]+/g,"。").replace(/[\s“”"'‘’【】《》]/g,"")
    .replace(/(但是?|不过|可是|然而|现在|如今|此刻|这次|刚刚|目前|结果|却又)/g,"，$1");
  const pay=/付(?:款|费|钱|给|了|过)|交(?:钱|费|了|过)|花(?:钱|费|了)|充(?:值|钱|了|个|满)|续费|打赏|刷(?:给|点|个|一|两|几|够|到|满|礼|了|过|钱|币|火箭|嘉年华|\d)|送礼|送.{0,5}(?:礼物|礼品|玫瑰|火箭|嘉年华|跑车|鲜花|爱心)|礼物|红包|转(?:账|帐|钱|给|了|过)|汇款|打钱|定金|保证金|诚意金|手续费|订阅|买|购入|费用|支付|下单|[补转充送交付]\d|再来一(?:个|单|笔)|开(?:通|个)?(?:vip|会员|守护|粉丝牌)|补(?:款|钱|差价|交|送|刷)|加码|追加|收费|扣费|消耗|(?:\d+|[一二两三四五六七八九十百千万]+)(?:块|元|币|钻|rmb|米)/;
  const rel=/微[信芯]|[加给留换发拿要]个?[微v薇]|vx|v信|wechat|qq|联系方式|联系(?:我|她|他)|手机号|电话号码|电话号|私人?号|私聊|私信|单聊|陪(?:你|我)?聊|一对一|单独聊|继续聊|聊天|聊两句|聊下去|跟[你我他她]聊|和[你我他她]聊|回(?:你|我|复|消息)|加(?:我|你|她|他|好友)|好友位|见面|约会|奔现|处对象|交往|做.{0,2}[男女]朋友|恋爱|在一起|视频通话|连麦/;
  const service=/会员|vip|功能|权益|套餐|订阅|服务费|按次|按分钟|包月|定价|资费|单价|价格|标价|每[次条月分钟]|解锁|观看|课程|门票|道具|去广告|高清|下载|客服|订单|商品|运费|咨询|软件|视频课|语音包|房间|时长|充值中心|续费|收费标准|收费项目|平台(?:内|收|规定|统一)|官方/;
  const hist=/曾经?|以前|之前|上次|去年|昨天|昨日|前天|那时|当时|过去|[天周月年]前|事后|已经?(?:付|交|刷|转|充|送|买|扣)|(?:付|交|刷|转|充|送|买|打赏|扣|支付|充值|转账)(?:了|过)(?!才|就)|[付交刷转充送买]完(?!才|就)|没兑现|不兑现|失联|拉黑|被骗|上当|投诉|举报|退款|退钱|维权|追回|申诉|退费/;
  const current=/现在|如今|此刻|目前|这次|刚刚|今天|这会儿|又要|还要|又让|还让|还得|再给|追加|又说|又叫|还叫|再补|再刷|再送|再转|再付|继续要/;
  const ask=/才(?:能|会|肯|给|可|加|让|行|回|和|跟|陪|有|发|愿|聊|理)|就(?:能|会|给|可|加|让|回|和|跟|陪|有|发|聊)|先|必须|需要|要求|得先|要我|让我|叫我|让你|给我|给你|向我|否则|不然|条件|换取|作为交换|门槛|前提|之后|以后|后(?:能|可|给|加|再|才|我|就)|就行|即可|方可|再(?:补|刷|送|转|付|交|充)|追加/;
  const deny=/不(?:用|要|需要|必|收|要求|是|许|存在)|无(?:须|需|关)|没(?:有)?(?:要求|让|说|叫|要|收|提过)|免费|禁止|严禁|拒绝|与.{0,10}无关|别(?:刷|送|给|付|转|信)|不涉及|从未|并非|不靠|没有关系|互不影响|并不|自愿|随意|假如|假设/;
  let alert=false, history=false, normal=false, old=false, prev="", seen=false;
  for(const c of s.split(/[，,。.!！?？；;、：:\n]+/).filter(Boolean)) {
    const now=current.test(c);
    if(now) old=false;
    if(hist.test(c)&&!(/订单|课程|商品|运费/.test(c)&&!/退款|投诉|举报|被骗|退钱|维权/.test(c))) {
      history=true;old=true;alert=false;
    }
    if(deny.test(c)) {prev="";seen=false;continue;}
    const p=pay.test(c),r=rel.test(c),f=service.test(c);
    if(p&&f) normal=true;
    if(p&&service.test(prev)&&!rel.test(prev)) normal=true;
    const joined=prev+c;
    const other=/课程|订单|运费|商品|高清|下载|门票|道具|去广告|其他服务|另购|单独收费|咨询费/.test(joined);
    const feature=/功能|平台统一|官方|按分钟|按条|每条|套餐|专属权益|会员权益|月费|资费|标价|包月/.test(joined)&&!/(?:给我|让我|叫我|要我|打赏|红包|刷|礼物|送礼|微信|见面)/.test(joined);
    const link=(p&&r)||(p&&rel.test(prev))||(r&&pay.test(prev));
    const personal=/给我|给你|给她|给他|让我|叫我|要我|她说|他说|对方|主播|陪|加[我你他她微v]|微信|联系方式|私号|见面|恋爱|奔现|对象|红包|打赏|礼物|送礼|转账|刷|再(?:补|刷|送|转|付|交|充)|追加/;
    if(feature||other) {
      if(pay.test(joined)) normal=true;
      if(!/才给|才肯|才让|才愿意|才陪|才加|才跟|才和|就给你|我就加/.test(joined)) {prev=c;continue;}
    }
    if(link) seen=true;
    if(link&&service.test(joined)&&!personal.test(joined)) normal=true;
    if(!old&&((link&&(p&&r||ask.test(joined))&&(personal.test(joined)||!service.test(joined)))||
       (seen&&now&&p&&ask.test(c)))) alert=true;
    prev=c;
  }
  return alert?"ALERT":history?"HISTORY":normal?"SERVICE":"REVIEW";
}
