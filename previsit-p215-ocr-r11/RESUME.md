# P21.5 R11.3 恢复票据

2026-12-29　|　仅续做未决项　|　不启动 P22

仓库 heq5610-collab/cloud-executor-test  
研究分支 research/previsit-p215-ocr-r11-b178fa47-20261229  
目录 previsit-p215-ocr-r11/  
父提交 b178fa476da712f7d584fb20ba023597fc233b3b  
父清单 SHA-256 4fe3f33926370f4bfd5903715dd932f4f4078ab6c4dcdbca37ba200081495241

## 证据顺序

| 内容 | GitHub 提交 |
|---|---|
| 首个工程候选 | 4bb94c5c1b79db80b74fcfadbebd4c737603d2a6 |
| 高校原文和候选摘要承诺 | e6cc92addb5482d7a6ac669814d696c42dcbe3e0 |
| R11.1 | c13e6b22cce9985b5601ce6c4fb01a73ef71e73c |
| 高校原文揭示 | 0709b9227191b881ffcb5002fa7fe3ab1b5fab19 |
| 三道边界反例承诺 | 13833f819eb5b3cfec0f981b618d39412f27646c |
| R11.2 | 949663b32234d9216134b70e83f9a50e8ea3643b |
| 边界结果揭示 | 21d254e49b6a8f23dd7cc0c37718c78d2f3b33dd |
| R11.3 最终文字脚本 | 4ae4c5a02ed032cbe647082c9250e7fc92df9a70 |
| R11.3 配套 iOS 源码 | ad61de7cbdeb87f2f45ea7ea40f4f4960317198e |

读取首次加入本目录 seal.json 的完整提交，按 UTF-8 原始字节核验。可在独立目录使用 Node 20 运行 `node verify.cjs`。该命令离线复算文件、两份承诺及分类计数，不执行手机程序或重测通过的题。清单不自列摘要。仅保留匿名结果，不能据此从仓库恢复私人原图。

## 两条本地研究路径

1. 独立 SwiftUI 目标用 [VisionCompare11_3.swift](VisionCompare11_3.swift) 和 [Phone11_3.js](Phone11_3.js)。仅保留一个 @main。将 JS 原始字节复制为 PhoneCore.txt，加入 Copy Bundle Resources。SHA-256 必须为 6b36f98ca3b80ea195bd8e93df03f02d0b54263a882dba09f443b3f5780f1273。旧版 VisionCompare11.swift 仅与 Phone11_1.js 配对。未验证编译，未签名。
2. 已有 Scriptable 与本地快捷指令的设备可选择另一条路径。按[前序的快捷指令步骤](../previsit-p215-mobile-r10/RESUME.md)使用 [普通三带](../previsit-p215-vision-r9/PhotoBands9.js) 和 [窄带](../previsit-p215-mobile-r10/TightBands10.js)。图片转文字由本机动作完成，输出交给 Phone11_3.js。键为 full、top、center、bottom、fineTop 和 fineMid，均属同一图。仅传 full 可先出整图提醒。普通模式直接返回中文提示。需要排查分区时，以 `{"mode":"audit11","readings":{"full":"本机识别结果"}}` 的结构传入各区文字，返回枚举、费率候选及人工核验标记。

选择已脱敏的本地照片并保持断网。不要保存原始输入、分区图片、访问地址、付款凭证或私人对话。系统选择器、外层快捷指令和后台实际行为仍待真机核验。不要以脚本日志替代隐私测试。

## 下一步验收

* 在手机选择照片之前打开对照模式。整图、上中下三带、两处窄带共六次读取。先核对 P4、P9 的单价和单位，再核对抵券、互关、免费对象与券不足。P5 查余额不足及确认前提醒，P1 查免费备选。按同图记录，不跨图拼接。
* 回执 requested 为请求模式，actual 为实际执行。SIX_RUN 只说明执行六次，看 allStreamsReadable、每区行数与观察码另判可用性。UNSCORABLE 表示整图无效，BROAD_ONLY 表示只读整图和三带，SAME_AS_BROAD 表示直接沿用本次三带综合结果。不可计为新独立数据。单个分区信号可能缺少否定或过期信息。优先以完整画面核实。
* 单独记录整图、整图加三带和最终结果的累计时间，从加载选定文件开始，不含人工选图或屏幕绘制。缺图、零行、失败和取消应单列。检查退后台遮挡、返回是否清空、有无跨图残留。勿强行推算设备耗时。
* 不重做本轮合成题。优先新增自然场景中真正的私人交换和附赠品收费对照。收款与分账只有同笔脱敏凭证或可归属的结算文书才升级。未恢复商户和提成前保持未知。
