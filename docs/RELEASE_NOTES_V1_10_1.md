# V1.10.1 发布说明

日期：2026-09-14。**许可与文档版本：无功能改动，无数据库结构或迁移变更，行为与 V1.10.0 完全相同。**

## 本版本内容

- 新增 [`LICENSE`](../LICENSE)：本项目以 **MIT** 许可发布，版权归 NoWr（柳毅）。
- 新增 [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md)：列出随分发包发布或部署时安装的第三方组件（React、React DOM、Socket.IO 客户端、Express、Socket.IO、Zod）的版本、版权与 MIT 许可正文；开发与构建工具（TypeScript、Vite、Vitest 等）单独列出。
- `package.json` 增加 `"license": "MIT"` 字段；`"private": true` 保持不变，仍不会发布到 npm。
- 新增 [`UPGRADE.md`](UPGRADE.md)：就地升级手册（版本确认、整目录 `data/` 与 `.env` 备份及校验、Release/源码两条升级路径、升级后核对清单、用副本做离线验证、回滚）；README「更新版本」已链接。
- README 增加「许可证」一节。

## 为什么单独发一个版本

V1.10.0 的部署包在打包时尚未包含许可文件。为让**已发布的部署产物**本身满足 MIT 许可对"随附版权与许可声明"的要求，本版本用完全相同的代码重新打包，并在包内加入 `LICENSE` 与 `THIRD_PARTY_NOTICES.md`。

已经部署 V1.10.0 的服务器**无需升级**即可继续使用；下次升级时新包会自带许可文件。

## 验证

- `npm test`、`npm run lint`、`npm run build` 通过。
- 浏览器产物与 V1.10.0 逐字节一致（本次仅文档与元数据变化）。
- 部署包内容审计：成员清单齐全，含 `LICENSE` 与 `THIRD_PARTY_NOTICES.md`，不含 `data/`、`.env`、`node_modules`。
