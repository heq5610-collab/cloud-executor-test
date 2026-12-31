# TG-CLOUD-01-B · 1.0 候选协议

公开合成数据。只允许人工确认导入和回传。禁止执行仓库代码。test-input/TGC01B-DEMO-001.json 是已知示范，不能计作云端盲测。正式输入等待本地冻结。结果放入 test-results/同编号.json，回执放 receipts/，复核放 verification/。

UTF-8 无 BOM，最多 64 KiB，拒绝重复键、额外字段、空数组及布尔冒充整数。根字段严格为 schema_version、project、task_id、data_type 和对应载荷。版本字符串 1.0，项目 TG-CLOUD-01-B，编号须完整匹配 TGC01B-[A-Z0-9-]{1,40}。固定提交读取，输入 SHA256 按原文件字节含换行计算。同编号同摘要复用，不同摘要拒绝。

- TEST_SUM_V1、TEST_BATCH_V1 使用 values，1 至 4096 个绝对值不超过 1000000 的整数。输出 sum、min、max、平均值的分子和分母，计数见 record_count。批量每 64 条单独确认。
- TEST_TABLE_V1 使用 rows，1 至 256 行，每行仅 id、due_cents、paid_cents。id 为 1 至 12 位大写字母数字，金额为 0 至 100000000 整数分。逐行计算实付减应付，重复编号全部转复核，缺键拒绝。
- TEST_INTEGRITY_V1 使用 values 同求和范围，核验原始文件与确认时固定的外部摘要。

结果字段 schema_version、project、task_id、input_sha256、processor_version、status、record_count、result、validation_status、result_sha256。最后一项取移除自身后 JSON 递归按键排序、无多余空白、UTF-8 无尾换行的 SHA256。仅允许整数和 ASCII 字符串等无浮点歧义的数据。预览与回传字节必须一致。未复算不得宣称闭环。
