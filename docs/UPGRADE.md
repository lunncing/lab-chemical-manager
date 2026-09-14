# 就地升级已部署的服务器

本文适用于已经在运行的 Windows / Linux 服务器把程序升级到新版本（例如 V1.9.x → V1.10.0）。数据始终保留在原来的 `data/` 与 `.env` 中，只替换程序文件。

与 [`REMOTE_TO_LOCAL_MIGRATION.md`](REMOTE_TO_LOCAL_MIGRATION.md) 的分工：那一篇是"换机器/换位置"的整机迁移；本篇是"同一台机器换版本"。

## 结论（先看这三条）

1. **停服务再动手**，升级窗口内不要让成员继续入库、调动、审批或采购。
2. **备份整个 `data/` 目录，不只是 `.sqlite` 文件**；`.env` 一起备份。备份要放到另一份存储上，并保留至少 7 天。
3. **升级后必须核对**：登录、柜位与数量、采购与周目录、消息与日志都要与升级前一致；数据库升级是向后兼容的增量建表与幂等回填，正常情况下不会改变既有业务记录。

## 一、升级前

### 1. 记录当前版本

```powershell
Set-Location <应用目录>
git describe --tags --always          # 源码部署
dir docs\RELEASE_NOTES_*.md           # 部署包部署：最新的发布说明文件即当前版本
```

### 2. 停止服务

在运行 `npm start` 的窗口按 `Ctrl+C`；如果用了进程管理器或系统服务，按原来的方式停止。确认原地址已经无法提交业务操作。

### 3. 备份私有状态并算校验值

```powershell
# 停服务后复制；整个目录一起复制，包含 -wal / -shm（如存在）
Copy-Item -Recurse -Force .\data D:\backup\lab-chemical-manager-data-YYYYMMDD
Copy-Item -Force .\.env          D:\backup\lab-chemical-manager-env-YYYYMMDD
Get-FileHash .\data\lab-chemical-manager.sqlite -Algorithm SHA256
```

把哈希值和备份路径记下来；出问题时要靠它确认回滚到的是同一份数据。

> 备份目录里包含真实账号、药品与审计数据，属于敏感文件：不要上传 GitHub、公开网盘或聊天群。

## 二、升级程序

### 方案 A：Release 部署包（推荐，目标机不需要 Node 之外的构建工具）

1. 从 [Releases](../../releases) 下载 `lab-chemical-manager-<版本>-windows-deploy.zip`，解压到**新目录**（例如 `D:\LabChemicalManager\app-v1.10.0`）。
2. 把旧的 `.env` 复制到新目录。
3. 把备份的整个 `data/` 目录复制到新目录。
4. 安装生产依赖并启动：

```powershell
Set-Location D:\LabChemicalManager\app-v1.10.0
npm ci --omit=dev
npm start
```

### 方案 B：源码部署

```powershell
Set-Location <应用目录>
git fetch --tags
git checkout <新版本 tag>        # 例如 v1.10.0
npm ci
npm run build
npm start
```

源码与部署包都不要复制 `node_modules/`：不同目录里的原生模块路径会失效，必须重新 `npm ci`。

## 三、升级后核对

```powershell
Invoke-RestMethod http://127.0.0.1:3000/api/health     # 期望 {"status":"ok"}
```

然后在浏览器里逐项核对（与升级前对比）：

1. 老师和普通成员账号都能登录；
2. A/B 各层、C1/C2、G1/G2 的药品数量与位置一致；
3. 采购申请、待审批、待采购与历史周目录的条数一致；
4. 消息中心与公开改动日志正常显示；
5. 新建一条临时测试数据能实时刷新；核对完成后按业务流程撤销或废弃，不要直接改数据库。

数据库结构、完整性与"打开即零改动"可以用一份**副本**（不是线上库）离线核对：

```powershell
# 复制 data 目录到临时位置，用新版本程序指向副本启动在临时端口
$env:PORT="3193"; $env:DATABASE_PATH="D:\tmp\copy\lab-chemical-manager.sqlite"; npm start
```

核对要点：`PRAGMA integrity_check` 为 `ok`、`PRAGMA foreign_key_check` 无输出、与新建空库对比表/列/索引无结构差异、重新打开后各业务表行数与内容哈希不变。该流程已在 2026-09-14 的实机升级中用真实数据副本执行过一次。

## 四、回滚

升级后若发现数据或功能异常：

1. 停止新版本服务；
2. 把备份的整个 `data/` 与 `.env` 放回原目录；
3. 用**升级前记录的版本**重新部署并启动（方案 A 保留旧目录即可直接切回）；
4. 确认 `/api/health`、登录与药品数量正常后，再排查升级问题。

不要在两套程序之间来回切换同一份 `data/`：同一时间只能有一个进程使用该数据库。

## 五、已知的版本相关注意事项

- V1.9 起，旧酸柜位置 `C` 会自动迁移为 `C1`，并新增 `C2`、`G1`、`G2` 与可空 CAS 字段；迁移是幂等的，重复启动不会重复执行。
- V1.10.0 没有数据库结构变更，只需要替换程序文件。
- 从很早的版本（如 V1.6/V1.7）直接升到 V1.10.0 时，首次启动会依次执行中间版本的迁移；务必先完成第 3 步的备份，并在升级后核对第 3 节的清单。
