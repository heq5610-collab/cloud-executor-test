# P21.5 R9.2b　使用与恢复票据

- 仓库 heq5610-collab/cloud-executor-test
- 独立分支 research/previsit-p215-vision-r9-dfef6437-20261229
- 目录 previsit-p215-vision-r9/
- 上轮基点 dfef643794307d19d85d17bb37a0007edfd185bc
- 最终候选 [TianyanPhone9_2b.js](TianyanPhone9_2b.js)。本目录更早的 JS 判定入口只用来复核历史结果。
- 结论为部分封存，P22 未启动。不要把试验文件覆盖到母版或正式手机入口。
- 分支头应包含 seal.json。封存提交 ID 取自 GitHub，不在提交内部自指。用完整提交 ID 读取，先核验 SHA-256，再按尚缺部分续接。

## 手机路径一　已有 Scriptable 和快捷指令时

仅处理本机已有的脱敏竖图，先断网。不要为测试充值、下载收费服务、打开涉事网站、发送图片或支付凭证。本研究未完成真机验收。

1. 在独立研究脚本中保存 [TianyanPhone9_2b.js](TianyanPhone9_2b.js) 和 [PhotoBands9.js](PhotoBands9.js)。分别命名为“天眼核对 R9”和“天眼裁带 R9”。不要在旧脚本中粘贴覆盖。
2. 建立本机快捷指令。输入为一张经过脱敏的竖图。对原图提取文本，存为 full。不要复制到剪贴板，不接入第三方 OCR。
3. 初读用字典 full、top、center、bottom，后三项为空文本。将字典传给“天眼核对 R9”的 Parameter。只把结果当作先暂停的提醒，分区复核前不要按初读数字付钱。
4. 把同一原图放入“天眼裁带 R9”的 Images 参数。返回 ok 必须为真。取 top、center、bottom 三项，各自进行 Base64 解码、从输入获取图像、提取图像文本。切勿展示、记录或分享中间字典，含图片像素。若动作不可用、图太大或处理失败，停止并人工核对。
5. 将 full 和三份识别文字原样放进对应的四个文本字段，同样传入核对脚本。显示返回的提醒。不可跨图凑齐文字，不删改否定词，不将多条消息拼成一句。
6. 保留不同发话人和订单的边界。若画面是投诉详情，沿用前序专门的投诉流程，不能将终止、自报解决或五星评价当作退款凭证。退出后清除中间结果，系统缓存和同步设置由设备管理。

脚本接受宽 360 至 2300、高不超过 4600、高宽比 1.20 至 2.30 的直立单图。三带覆盖高度 0–42%、28–76%、56–100%。脚本会按宽度缩放并限制输出体积。它只做切图，文字识别由本地快捷指令完成。

## 手机路径二　独立 iOS 研究源码

[VisionCompare9.swift](VisionCompare9.swift) 设计为单独的 SwiftUI iOS 16+ 目标，使用 Swift 5.9。主程序保留一个 @main。将同目录最终 JS 原样另存为 PhoneCore.txt，按资源加入 Copy Bundle Resources，保持 UTF-8 字节和换行。Swift 代码校验内置摘要，拒绝异版。无需把私人图片放进工程。本库不提供签名安装包。

选图后执行方向校正、整图识别和三次独立裁图识别。使用准确模式，关闭文字自动纠正，语言为简体中文和英文。先显示整图类别和暂停提示，后显示各带信号及综合结果。分区异常保留初读，费率差异只对玫瑰每条或每句比较。整图无可用内容时不采用孤立分区结论。计时从加载选中资源前开始，到生成结果为止，不含手动选图和屏幕渲染。24 MB 检查发生在读入后。系统照片选择器可能下载云端原图，因此仅用已有本机副本并先断网。

两条路径缩放和 OCR 引擎可能不同。实际评估必须在相同设备、相同图、同一路径内对比，不混合多个引擎当作同图裁切增益。当前仅验证 JS、模拟裁图和接口，不保证可直接编译。

## 复核与续接

在本目录使用 Node 20 或更新环境执行 `node recount.cjs` 即可独立复核内容摘要、承诺、预测及统计，无须载入私人图像或重跑旧模型。已验收的模拟几何测试不必重跑。摘要只验证本次保存的文件，不验证原始素材身份或声称真实付款。

| 比较 | 代码提交 | 承诺提交 | 冻结预测 | 揭盲结果 |
|---|---|---|---|---|
| B | b7cc1f1d4512e215f33a5da3f9c2407dcc9ee171 | dad6b2b2d21cf0db5258eb4ff0f5688e346507e4 | a4539c8f0ec5b0f0783011117b4a0c761a7e4828 | 1b65a6cdd436474f2ea3e7c564476ccf4a280091 |
| J | af6a64918e410dbd2f8babed230e9b9293569405 | 68ade39ded5f8df0b3ad5a36229ca925d474d515 | 8ce3f27933a65e28d861790c0e8277d7c5ab16b5 | b7ac337198decafd3f206263d557fefa92e18c16 |

待验收工作按优先顺序保留。

1. 先做真机同图整图与裁带对照。P4 重点检查费用弹层下的浅色小字，P9 检查每条与每句是否去重、抵券和互关条件，P5 检查余额提醒及独立玩伴邀请。不得把口述两元填成 OCR 结果。所有失败、缺字和新误读保留在分母。
2. 只记录匿名样本键、引擎、设备系统、分区、候选单位、原图目视核查、是否新增误读以及初读和综合耗时。记录全图已读对却被分区破坏的条目。不要公开照片、原始文字、个人信息、支付票据或设备标识。
3. 未见过的新自然场景才进入下轮独立验证。保留初次预测和答案承诺。拒判必须计入风险漏判分母，不能用已知错题回归代替新盲测。
4. 只增量核查已有脱敏订单、商户全称、币种、到账、同笔退款、结算或监管记录。当前身份和佣金均保留未知。不同订单即使金额相同也不合并。不要联系涉事方或创建测试订单。

接口资料见 [Apple Vision](https://developer.apple.com/documentation/vision/recognizing-text-in-images)、[照片选择器](https://developer.apple.com/documentation/photokit/bringing-photos-picker-to-your-swiftui-app)、[JavaScriptCore](https://developer.apple.com/documentation/javascriptcore/jscontext)、[Scriptable 图片输入](https://scriptable.app/docs/reference/args/)、[绘制](https://scriptable.app/docs/reference/drawcontext/)及[输出](https://scriptable.app/docs/reference/script/)。
