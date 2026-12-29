# P21.5 R12.1 恢复票据

仓库 heq5610-collab/cloud-executor-test  
分支 research/previsit-p215-frames-r12-8fe6de30-20261229  
基线 8fe6de30229e49e6ca98030f6484a4a0f747961c  
目录 previsit-p215-frames-r12/  
状态 PARTIAL_SEALED。P22 未启动。

先找到该分支首次新增 seal.json 的提交。读取其清单、REPORT.md、audit.json、evidence.json，校验固定提交中所有清单项的 UTF-8 原始字节。只在本目录使用 Node 20 或更高版本运行 `node verify.cjs`。此命令只校验摘要、锁定题面和已保存分数，不调用模型、不打开录像、不重新跑旧测试。seal.json 自身摘要由提交后回读另给。私人图片、完整识别文字和局部模板没有入库，不能从汇总文件恢复原图。

## 独立入口

1. [QuickCheck12.html](QuickCheck12.html) 是单文件本地实验页。下载原始文件，以允许本地脚本的浏览器打开，断网后选一张脱敏竖图，或粘贴同一画面的本机识别文字。GitHub 代码页和手机文件预览器不等于可执行浏览器。浏览器缺少可用 TextDetector 时只做小数位置检测，中文必须由本机文字识别后手动提供。支持接口也不保证能识别中文。文字核对会清除输入。页面无联网、存储、剪贴板读取或自动提交代码，不能阻止别的应用扣款。输入法和系统剪贴板是否同步需在本机确认。仅 V8 模拟回调测试，未运行真实浏览器或手机。
2. iOS 16+ 独立 SwiftUI 目标只加入 [VisionCompare12_1.swift](VisionCompare12_1.swift) 作为唯一 @main。把 [Phone12_1.js](Phone12_1.js) 原始字节以 PhoneCore.txt 加入 Copy Bundle Resources。SHA-256 应为 cb8afbdcbfc78c481f77142e63d18b400987ff9b82feffce02f5baa4040ae7f1。不要混入保留的初稿或修改正式入口。未编译、签名、安装或计时。此路径是系统 Vision 实验入口，未使用三标签模板和实验小数识别器。
3. 如已经使用 Scriptable 与本机快捷指令，可沿用 [R10 的分区说明](../previsit-p215-mobile-r10/RESUME.md)。本轮脚本参数仍为 full、top、center、bottom、fineTop、fineMid。仅传 full 可先给初读；需要诊断时用 `{"mode":"audit12","readings":{"full":"已脱敏文字"}}` 并补入各区。严禁拼接不同图片或把其他人的消息当作自己发出的请求。

## 待补证

* 同图同版本比较仍需真机跑 Vision。先选对照模式，再选已有脱敏原图。记录首次提醒和最终提醒累计时间、每区行数、整图、仅分区和综合枚举。零行表示未见文字，负数表示失败。空白区不等于出错，可能仍显示其他区域读到的候选价。任何候选都要回看原图。对照模式六次读取不代表六次全部可用。
* 只增补未覆盖过的原生收费图与真实私人交换条件。重点核对计费单位、抵券范围、是否还能免费、是否把另一段对话的索款误配到本单。X22 未取回，不补造。
* 未经独立来源验证的实际商户和分账全部 UNKNOWN。只使用原有可合法取得且脱敏的账单与结算材料，无须注册、充值或进入平台。停止重复抽样同两个视频和同流程样例。
