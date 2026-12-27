# 天眼 V0.3 P01 首次访问前离线比对

2026-12-27 上海。部分完成。境内网页端没有满足全部条件的样本。以下为境外补充线索。未访问目标。无人确认当前网页收银可用，未认定具体网站违法或安全。有限监管检索没有发现就这六项陈述明确作出的官方定性，不能推出全球无记录。

从仓库根目录使用 require('./previsit-p01/check.cjs').check(url)。冻结 R33 规则和原表。只在内存追加六条公开陈述。使用精确主机，不把根域、www、其他子域合并。三个根域的原判定都是未知。补充后的结果仅验证已收录线索的查回，未做泛化能力或盲测统计。新提醒不授权访问或付款。

|编号|来源与日期|说明|
|---|---|---|
|P01|[BBB 1502791](https://www.bbb.org/scamtracker/lookupscam/1502791) 12月16日、[TP](https://www.trustpilot.com/review/asiavibe.com?page=7) 10月31日、[TP](https://www.trustpilot.com/review/asiavibe.com?page=4) 11月12日|分别称反复购币并申报损失850美元、聊天中才得知要付费、聊天花费20美元符号计价。双平台触发 SUSPECTED。来源分开不保证用户独立。|
|P02|[TP](https://www.trustpilot.com/review/lauradate.com?page=5) 12月10日|自述花费19元美元符号计价后很快需续购。历史[网页测评](https://datingspot24.com/reviews/lauradate.com-experience/)描述付费消息机制，不能计成第二起投诉。|
|P03|[TP](https://www.trustpilot.com/review/dating.com?page=7) 12月11日、[TP](https://ca.trustpilot.com/review/dating.com?page=2) 12月23日|先后两人自述两天花73英镑、五分钟聊天花60加元。拒绝的另一次收费不计。|

TP 为 Trustpilot。页码可漂移。日期为报告或评价显示日期，published 统一采用本次收录日。金额均为自述，不汇总。平台回复说明有自选付费项目、按额度消费或提供账目核查。单纯计价争议无法证实诱导。P02 和 P03 仅触发核费提示，原判断均保持 UNKNOWN。新数据中的 paidOn 均为空，网页付款实证数固定为本批次的零，不是交易检测功能。BBB 1475494 涉多个品牌且缺精确域名，排除。

验证使用隔离 JS 和等价 SHA-256 接口，非原生 Node 环境。三个域名各测原主机、大小写与路径、www、伪后缀、用户信息和查询参数共18项。无误关联。公开来源链接可识别所涉网站，摘要不构成匿名保护。不保留评价人资料或私人链接。下一步需同期网页聊天、结账渠道与同笔付款的合法公开证据。不得主动访问、测试支付或据此更新生产名单。
