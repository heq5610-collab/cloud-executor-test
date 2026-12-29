# 天眼 V0.3 P21.5 ADS-A2｜续接票据

仓库 heq5610-collab/cloud-executor-test  
分支 research/previsit-p215-ads-a2-e5d7538c-20261229  
上轮基点 e5d7538cd04fb2484a896db92331419579912981

| 顺序 | 事件 | 提交 |
|---|---|---|
| 1 | 先锁定承诺和口径 | [6a4386edb34c58728d0f2b1e32cbb26a9931d7f4](https://github.com/heq5610-collab/cloud-executor-test/commit/6a4386edb34c58728d0f2b1e32cbb26a9931d7f4) |
| 2 | 冻结首版程序 | [1ff5c6598cfe7b7cb459fd09d6b4f1a922051673](https://github.com/heq5610-collab/cloud-executor-test/commit/1ff5c6598cfe7b7cb459fd09d6b4f1a922051673) |
| 3 | 冻结两方一致的预测 | [cfaecd8c95a2588db9382246fbddff94560b5f68](https://github.com/heq5610-collab/cloud-executor-test/commit/cfaecd8c95a2588db9382246fbddff94560b5f68) |
| 4 | 原始答案与首版评分 | [9e77769c802b75fe850cf45b7a4401ec99fea263](https://github.com/heq5610-collab/cloud-executor-test/commit/9e77769c802b75fe850cf45b7a4401ec99fea263) |
| 5 | 后验纠错 | [30cec0ddf92b324d0078fd2862b6c8b15845467f](https://github.com/heq5610-collab/cloud-executor-test/commit/30cec0ddf92b324d0078fd2862b6c8b15845467f) |
| 6 | 分句修复与离线页面 | [2194729bdfaf1fb1173d1318ff52a0c0457010db](https://github.com/heq5610-collab/cloud-executor-test/commit/2194729bdfaf1fb1173d1318ff52a0c0457010db) |

最终内容提交见 [seal.json](seal.json)。含清单的封存提交、清单自身摘要见外部回执。以固定提交读取，始终保留本轮 12/16 的首版结果。

## 只作增量

- 优先用新出现的已脱敏、点击前的原始广告界面，保留取证时点。不要将后续投诉反向补入标题。不因同名合并广告。若无新增展示和平台回执，不重跑 A1 配对。
- 有授权真机环境时检查离线页实际打开、输入法、粘贴、切换应用和清空。核对全角标点、换行、否定词及金额被截图文字提取遗漏时的变化。不要主动进入嫌疑应用。
- 修订版没有未见真实样本的独立验证。不能拿开发组追加为第二轮盲测。优先增加带完整条件的正常业务对照，避免只看摘句打扰用户。
- 许可记录仅作身份对照。继续核对同一展示的广告主与代理、举报回执和后续展示，以及同一订单收款与礼物结算。无凭证维持未知。
- 只增独立研究分支，保持正式入口冻结，不挂自动任务，私人凭证不入库。

## 离线复算

仅在复验需要时操作。先核对封存提交和 seal.json 自身摘要。保持原始字节与行尾，特别是 answers.json 没有末尾换行。可信副本的本目录不混入其他文件，使用 Node 内置模块运行 `node verify.cjs`。工具会重新算摘要、盲测、已知样本回归及模拟页面事件。未在目标手机或本机 Node 进程中执行，封存时已在 V8 内存执行同一套核心逻辑。
