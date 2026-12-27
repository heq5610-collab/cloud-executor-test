# 天眼·反诈 V0.3-R33 首次访问前的被动核查

**2026-12-27 · 部分通过 · 研究用途**

可在打开链接前，用精确主机名核对已收录的历史监管记录和公开投诉。发现 1 个符合双来源投诉规则的疑似线索。未能独立确认任何网站在核查当天仍从事诱导充值诈骗。没有给任何网站出具安全结论。所有结果都要求人工复核。

## 数据从哪里来

[官方数据目录](https://data.gov.tw/dataset/176455)由警政署发布，政府資料開放授權條款第 1 版，按月更新。数据集为「165反詐騙諮詢專線_遭停止解析涉詐網站」。[单次标准运行器任务](https://github.com/heq5610-collab/cloud-executor-test/actions/runs/52066168534)在独立分支、空仓库令牌权限下读取该 CSV，不跟随重定向。没有向表内主机发请求。未启用计划任务、付费实例或构建产物存储。

|核验项|结果|
|---|---|
|官方原表|113,991 行，12,378,450 字节|
|SHA-256|`e2dc3430bad98389ef56d247f9710c2339f307878f03f0cfc9bea13e3182e745`|
|与 R2 对照|原表字节摘要相同，原 7 个指示项全部命中，8 行，TY015 另有不同分类|
|精确类别「假交友網站」|11 条、11 个不同的域名摘要，均能处理|
|相对原 7 项多出的键|4 个，记录月份均为 2025 年 12 月|
|输入限制|全表 85 条主机格式未支持，不属于上述 11 条。只封存指定类别的摘要和定向计数，未将整份数据表做成本地名单|

[原始回执汇总](official-receipt.json)和此前的 SHA-256 只支持文件一致性判断。月度记录不证明现在仍营业或采取某种特定收费方式。本次只在 12 月 27 日快照中使用新读到的数据，避免把月度记录提前作为历史时点已知信息。

## 线索与证据等级

|编号|核查结果|证据与边界|
|---|---|---|
|A01|疑似诱导持续购币|[BBB 消费者报告](https://www.bbb.org/scamtracker/lookupscam/1116519)发表于 2025-11-28。[另一评价平台](https://www.trustpilot.com/review/meet-n-hook.com)有 2026-11-16、11-28 发布的两条相关陈述。来源按平台去重。有人称聊天被刻意延长以消耗付费额度。投诉人和付款未独立验真，不能认定欺诈。|
|A02|待核实|[12 月 6 日的评价](https://www.trustpilot.com/review/goldenromances.com)反映沟通成本和扣款争议，同平台也有正面评价。缺少第二个独立事件来源。|
|A03、A04|历史民事误导行为已确认，现况待核实|[德国消费者组织](https://www.vzbv.de/urteile/flirt-plattform-muss-fake-profile-offenlegen)和[裁判书第 2 页](https://www.vzbv.de/sites/default/files/2022-06/22_05-04_LG-Flensburg_Urteil_Flirt-Plattform.pdf)显示，弗伦斯堡法院于 2022-05-04 作出 8 O 8/22 判决，针对虚构资料、职业聊天人员与误导宣传。撤回上诉后生效。原件含 www。根域评价页另有[12 月 4 日体验陈述](https://de.trustpilot.com/review/michverlieben.de)，单独保留。不同后缀不合并。|
|境内未具名网址|案例存在，域名待核实|[山西 12 月 18 日报道](https://www.xzrbw.cn/info/2118/472303.htm)涉及同城约会弹窗、会员费和资金认证。[杭州 12 月 22 日报道](https://www.thepaper.cn/newsDetail_forward_34763920)涉及网址引流下载应用及车费认证。报道没有给出可精确关联的域名。|
|应用内付费|排除跨端推断|[Once 的商店记录](https://play.google.com/store/apps/details?id=com.udates)包含开发者对会员与额外宝石计费的说明，也有用户异议。没有把应用反馈移植为网站诈骗标签。|

A01 和 A02 的被动 WHOIS 登记日期分别为 2021-05-19 和 2025-06-06。只取公开域名的登记信息。注册日期和到期日不能证明服务连续运营，未取得所有权变更完整链条。A01 第三方历史评测所列公司未作为现经营者。事件日期指公开报告或自述日期，不代表实名付款时间。评论页会变动，核查未留存个人资料。

## 对照与主体核查

- [Bumble 条款](https://bumble.com/en-us/terms)列出订阅和续费安排，[应用商店](https://apps.apple.com/pt/app/bumble-dating-app-chat-date/id930441707)列出集团成员 Bumble Holding Limited。只用作透明收费结构的参照，不能独立确认特定交易的收款人。
- [Hello Group 年报](https://www.sec.gov/Archives/edgar/data/1610601/000119312526183444/d13143d20f.htm)披露会员订阅、域名和北京陌陌持有的 ICP 经营许可，记载有效期至 2026 年 12 月。没有核实续期，应用条款和网站根域分开。
- [世纪佳缘历史披露](https://www.sec.gov/Archives/edgar/data/1511683/000110465916120647/a16-3250_120f.htm)可与[杨浦区政府资料](https://www.shyp.gov.cn/shypq/yshj-gzdt/20171019/18300.html)交叉核查主体。[第三方备案历史页](https://top.chinaz.com/Html/site_jiayuan.com.html)标示上海花千树和沪ICP备09045640号-1。工信部实时查询入口本次未能取回官方明细，不能标为当前备案通过。许可证、网站备案和签约主体分别保留。
- [监管部门公布的婚介虚假宣传案](https://scjgj.quanzhou.gov.cn/xxgk/ztzl/fcxxkt/202412/t20241230_3124471.htm)属于企业层面历史处罚，不能直接转为域名刑事涉诈标签。真实付费业务可以同时存在营销争议。
- 补入[荷兰 ACM 同一补偿案件所列 17 个域名](https://www.acm.nl/en/publications/users-fake-dating-websites-receive-over-9-million-euros-financial-compensation)、[美国 FTC 同一案件列举的 3 个域名](https://www.ftc.gov/news-events/news/press-releases/2014/10/online-dating-service-agrees-stop-deceptive-use-fake-profiles)和德国判决原件 1 个。连同 165 的 11 个，形成 32 个有历史证据的精确主机键。证据性质和时间不同，不能说成 32 宗诈骗定案。

## 验证与可用范围

[分流代码](engine.js)和[评分规则](score.js)先冻结，盲测作者未接触候选代码。预测写入后再比对答案。48 条合成输入来自 24 对场景，官方记录 12 条、疑似 6 条、待核实 24 条、业务模式对照 6 条全部判对。20 项格式和时间边界检查通过。输入已标明来源类别、事件归属等，出题方了解分级规范。结果只说明在这批明确字段上执行了预定规则。真实网页抽取、在营识别、诈骗漏报率和误报率均未获验证。

### 真实资料选题抽查

在 R33.1 证据快照锁定后，独立出题方只看公开资料，选出 6 个历史主机名和 3 个提供订阅的服务，未读入待测代码。按主机名查询时只输入域名，未把答案交给匹配器。6 个历史项来自 4 组公开案件，其中美国和荷兰各有两个同案主机。原快照命中 **5/6**，有 1 项返回未知。按案件分组命中 3/4。来源与已有索引存在重叠，只说明名单覆盖，不能估计识别未知诈骗网站的能力。3 个订阅对照未触发警报，其中 1 个为模式对照，2 个未知。详见[独立选题结果](real-check.json)。订阅依据可核对 [Tinder](https://tinder.com/feature/subscription-tiers)、[Bumble](https://bumble.com/the-buzz/bumble-boost) 和 [eharmony](https://www.eharmony.com/tour/faq/what-are-your-membership-options/)。

遗漏项经[柏林法院裁判书第 2 页](https://www.vzbv.de/sites/default/files/2022-03/LG%20Berlin_27.01.2022.pdf)与[德国消费者组织的判决说明](https://www.vzbv.de/urteile/dating-portal-muss-deutlich-auf-fake-profile-hinweisen)复核，涉及虚构账号的披露义务。该项只补入 R33.2，属于已见例修补。未修改 5/6 的原始结果。新增精确主机名、根域及近似名的三项结果见 [supplement.json](supplement.json)。

## 工具与断点

使用 [R33.2-offline.html](R33.2-offline.html) 的本地文件副本，在支持 JavaScript 的浏览器中输入单个英文主机名。GitHub 源码页本身不执行此工具。本地版不保存查询、不接收图片、没有远程查询和跳转。只做地址栏外的离线核查。文件已进行 JS 脚本和模拟界面事件检查，未部署，未做本版手机真机验证。出现不明会员费、认证费、解冻金要求时暂停付款。未命中不表示可以访问或付款。

- 冻结版 [snapshot.json](snapshot.json) 收录 40 个唯一主机键。增补版另加 1 个，共 41 个，其中 33 个有历史监管、行政或民事记录。32 和 33 对应两个版本。未把全部 113,991 行用于通用查询。
- 公告日期和来源可用性按日处理，最晚使用快照日期。主机名只做小写和单个末尾点规范化。www、子域、同名不同后缀分别判断，国际化域名、短网址跳转目的地、无法解析的输入和真实收款人均不作推断。域名哈希只用作检索键，不保证不可识别。
- [证据台账](evidence.json)保留来源与去重说明。历史官方记录优先显示。不同渠道、不同事件的两份具体诱导购币投诉才触发疑似标记。单纯价格、续订或退款纠纷不作涉诈确认。此规则是研究选择，不能保证两个账户背后一定是不同的人。
- [封存清单](seal.json)记录固定提交和文件 SHA-256。可用 Node 离线执行 `node r33/verify.js` 核验文件与结构，如另备独立分支的盲题原件，可将路径作为参数重新计分。封存是普通 Git 提交，未使用不可篡改存储。
- R32 断点保持不变。该分支未合并母版或部署 GitHub Pages。后续优先寻找近期明确披露域名的境内案件、官方即时备案记录、带日期的独立运营证据，并扩大按案件去重的真实对照。
