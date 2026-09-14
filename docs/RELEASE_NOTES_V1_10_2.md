# V1.10.2 发布说明

日期：2026-09-14。**版本身份统一 + 守卫测试：无功能改动，无数据库结构或迁移变更；已部署实例无需升级。**

## 版本身份统一

- package.json 的 version 从 1.0.0 更新为 1.10.2，作为唯一版本事实源。
- README.md 的当前发布版本从 V1.10.0 更新为 V1.10.2。
- README.md 的 Windows 部署包示例从 v1.9.0 更新为 v1.10.2，并提示以 Releases 页面最新版本为准。

新增本发布说明，与版本事实源对应。历史迁移文档仅增加指向 [UPGRADE.md](UPGRADE.md) 和最新下载的指引，历史内容保持不变；升级手册继续使用版本占位符。

## 防漂移守卫

新增 server/test/version-consistency.test.ts，覆盖五项断言：版本必须为三段数字；README 仅有一条发布版本行且数值与 package.json 一致（V/v 均可）；仅有一个 Windows 部署 zip 文件名且版本一致；对应发布说明文件存在（补丁号为 0 时省略文件名中的补丁段）；README 不得残留其他版本的部署包示例。

测试从 import.meta.url 解析根目录，以 UTF-8 读取文件并容忍 CRLF。失败信息直接指出文件中的版本及 package.json 的版本。RED、GREEN 和完整验证矩阵记录于 [TDD_EVIDENCE.md](TDD_EVIDENCE.md) 的 “V1.10.2 version consistency” 小节。
