# ADS-A4 恢复票据

2026-12-29，天眼 · 反诈 P21.5。母版、手机入口及历史版本继续冻结。不启动 P22。

仓库 heq5610-collab/cloud-executor-test

分支 research/previsit-p215-ads-a4-6acf7b38-20261229

基点 6acf7b381fe476b89d71e27a54b7743211353a67

证据及审计 b8328f56187ae599d6da9ff5a7b9f34670c49c04

以外部回执 SHA 回读 [seal.json](seal.json)。清单指向上一内容提交，不将自身摘要填入自身。再读 [报告](REPORT.md)、[证据](evidence.json) 和 [分组审计](audit.json)。

1. 不重复定位 D18、360 两版开发者、旧版应用和四家企业许可。创盛不是新主体。时讯历史公示已核。只补新的同单商户、代收、实际结算、广告展示或举报回执。CL-1202 标题和 CL-1228 列表摘要之间没有已证关联。
2. 只有合法获得、已脱敏的原件才用于新增实证。禁主动进入目标、接触人员、试付或上传原件。现有环境未读取私人像素。不能将手录、公开 UI、测试程序和真机验证合并。
3. 不把六张图再次当作未见样本。下一步优先处理真实中文业务中余额、应付、已付、待退款和已到账的字段关系。缺负号、整数、区域标点和正常收费实证。明确禁止根据相同读数自动写入交易金额。
4. 保留 LF，固定副本本目录无额外文件时，`node verify.cjs 外部seal摘要` 仅核文件与冻结预测，未调用 OCR。此轮由 V8 实际执行核心逻辑，未测试 Node 文件系统入口。
5. 需要追溯时，按 protocol.json 或 supplement.json 顺序核对已有本地图像 Base64 字符串摘要。第一组离线入口 run.cjs，第二组 run2.cjs，各接收三份 PNG 路径。第二组使用 glyphs.json。生成训练参照时调用 fit.cjs 的 fit(legacy,frames,labels)，legacy 是 Decimal13.js 实例，frames 为同序 RGBA 白底合成后的 RGB，labels 见 fit-labels.json。只在确需排错时运行，不重复已通过工程项目。
