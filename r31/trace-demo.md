# 合成文书出处示例 B002-CO

本例来自第二轮冻结结果，使用 R31B。订单合同方 Oako 在两份文书里都出现。第一份的受托方与本单收款方都是 Ruvin，第二份记录 Ivalu，且它对应另一订单。不能因为委托方相同就把第二份内容填入第一份。第一份符合表面关联条件，两份的真实性均未验证。

## 逐行原文

以下为合成 OCR 文本。表格中的行号从 1 开始。字符区间使用原始文本的 UTF-16 索引，从 0 开始，包含起点而不含终点。制表符按一个代码单元计算。实际界面可从对应原文切片并高亮，不能用网页渲染后的视觉列宽反算位置。

```text
-- Order review form --
Order ID = BK-81671	Fee item = freight
Contract party = Oako	Payee = Ruvin
Payment channel = mobile banking	Review date = 2025-08-12

-- Collection mandate 1 --
Order ID = BK-81671	Fee item = freight
Grantor = Oako	Agent = Ruvin
Seen date = 2025-08-09
Start date = 2025-07-20	End date = 2025-09-26
Revocation status = Not revoked
Document note = Provided before payment

-- Collection mandate 2 --
Filing note = Historical record only
Order ID = BK-81642	Fee item = material charge
Grantor = Oako	Agent = Ivalu
Seen date = 2024-07-08
Start date = 2024-03-10	End date = 2025-02-17
Revocation status = Not revoked
```

## 原文定位结果

| 文书 | 字段或事件 | 行 | 列 | 区间 | 合成内容 |
|---|---|---:|---:|---|---|
| 当前订单 | order | 2 | 12 | [35, 43) | BK-81671 |
| 当前订单 | fee | 2 | 32 | [55, 62) | freight |
| 当前订单 | contract | 3 | 18 | [80, 84) | Oako |
| 当前订单 | payee | 3 | 31 | [93, 98) | Ruvin |
| 当前订单 | review | 4 | 48 | [146, 156) | 2025-08-12 |
| 授权 1 | HEADER | 6 | 1 | [158, 184) | -- Collection mandate 1 -- |
| 授权 1 | order | 7 | 12 | [196, 204) | BK-81671 |
| 授权 1 | fee | 7 | 32 | [216, 223) | freight |
| 授权 1 | grantor | 8 | 11 | [234, 238) | Oako |
| 授权 1 | agent | 8 | 24 | [247, 252) | Ruvin |
| 授权 1 | seen | 9 | 13 | [265, 275) | 2025-08-09 |
| 授权 1 | start | 10 | 14 | [289, 299) | 2025-07-20 |
| 授权 1 | end | 10 | 36 | [311, 321) | 2025-09-26 |
| 授权 1 | NOT_REVOKED | 11 | 1 | [322, 353) | Revocation status = Not revoked |
| 授权 1 | PRE | 12 | 1 | [354, 393) | Document note = Provided before payment |
| 授权 2 | HEADER | 14 | 1 | [395, 421) | -- Collection mandate 2 -- |
| 授权 2 | HISTORY | 15 | 1 | [422, 458) | Filing note = Historical record only |
| 授权 2 | order | 16 | 12 | [470, 478) | BK-81642 |
| 授权 2 | fee | 16 | 32 | [490, 505) | material charge |
| 授权 2 | grantor | 17 | 11 | [516, 520) | Oako |
| 授权 2 | agent | 17 | 24 | [529, 534) | Ivalu |
| 授权 2 | seen | 18 | 13 | [547, 557) | 2024-07-08 |
| 授权 2 | start | 19 | 14 | [571, 581) | 2024-03-10 |
| 授权 2 | end | 19 | 36 | [593, 603) | 2025-02-17 |
| 授权 2 | NOT_REVOKED | 20 | 1 | [604, 635) | Revocation status = Not revoked |

实际输出仅持久化定位信息和判断，不附原始私人值。示例中特意列出的内容全部为合成值。
