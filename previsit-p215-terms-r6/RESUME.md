# P21.5 R6 恢复票据

- 仓库 heq5610-collab/cloud-executor-test
- 独立分支 research/previsit-p215-terms-r6-114859c7-20261229
- 目录 previsit-p215-terms-r6/
- 上游 R5 114859c7dd9ba1fa97d5bf44c0fac48a762ca827
- 状态 PARTIAL_SEALED。最终提交以分支 tip 与 seal.json、提交差异共同核对。清单记录内容提交，不包含清单自身。不得用工作目录猜测完成进度。

## 快速核对

在 GitHub 按不可变提交号读取本目录及封存清单。先检查继承和增量路径，再按 UTF-8、LF、文件末尾换行原样校验 SHA-256。在保留原字节的本地副本中可用 Node 18+ 执行 `node recount.cjs`。它只复算承诺、已存结果和逐文件摘要，不下载图片，不重跑旧工程。实际验收使用 V8 调用同一 recount 函数。未做本机 Node 或真机测试。

| 文件或节点 | 作用 |
|---|---|
| holdout.json 和 commitmentK.json | 首轮两组答案承诺。H 题面已知，K 题面后发 |
| 301b7ecbbd14b9fbefcdee10f85d8a9d79b993f9 | 首版 core.js |
| deaf96126594eebc27f66a1cea6a73be26c2bdae | 首轮预测，先于揭盲 |
| commitmentV.json | 第二次出题的答案承诺 |
| ff1a73414492e63c4e898f410bc2eb2324e6f027 | 修订 candidate.js |
| 35c8f7556e9255bcf6ecabd17eddcecbb4c0e196 | V 组预测，先于揭盲 |
| 2630df3927bb91a0411107e0980ffc43043b7bab | 揭盲后的 review.js，有跨人误接，保留审计 |
| 3c5ffbaf2b9b648862b64768ae148e34dffe20c3 | TianyanPhoneR6.js 为最新 R6.3 独立研究入口。其余历史脚本均不是当前入口 |

## 手机文字试用

限设备已有 Scriptable 且可免费操作时。新建一个独立脚本，使用同目录 [TianyanPhoneR6.js](./TianyanPhoneR6.js) 的完整内容。可以直接在弹窗输入短句，或在系统快捷指令中依次选择一张本地脱敏截图、从图像中提取文本、运行独立 Scriptable 脚本并传入提取后的文本、显示结果。勿接发送、打开链接或上传步骤。可断网测试非敏感文字。未安装或接入正式入口。

只传纯文字。不要传图片、聊天文件、网址或多个屏幕。收到带 OCR 标签的机器描述时只读取一段带标签文字，未标明归属的额外正文将被拒绝。脚本没有文档或图片读写、网络请求、剪贴板读取和支付功能。系统输入法及设备同步不在核对范围。取图操作和接口依据见 [R5 使用说明](../previsit-p215-screen-r5/PHONE.md)。

- 简单提示试例可用“你先付2元才跟你见面”，预期暂停。普通费率可用“短信套餐0.08元/条”，预期为条款提醒，不构成安全授权。
- 开发者读取 reviewTerms(text) 的 route、risk、why、scope、trigger 和 screen。保守旧字段 screen.action 为 PAUSE 或 REVIEW。trigger 只标画面共现，未验证操作链。possibleCounts 只存待核数字。LABEL_WITH_RATING 只表示标签与评价共现。
- 即使屏幕显示确认完成或处理成功，实际收款与退款入账仍须独立凭证。已见投诉不重新编号。不可上传私人截图、支付单或脱敏前的文本。

## 后续只做增量

优先获得同一图像的真实设备识别输出和未见正常业务对照，尤其是免费门槛、档位及跨人跨单。下一次独立验证须在收到新题之前冻结 R6.3 或后续代码，按来源去重，保留原失败分母。已过开发例不用重跑。未证实订单和分账按 evidence.json 的字段核对；不得为了取证充值、主动进入目标页面、联络人员或触发自动任务。维持研究分支，P22 与生产变更均不在当前授权中。
