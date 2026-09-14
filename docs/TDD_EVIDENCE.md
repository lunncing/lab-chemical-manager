# TDD 证据

## 2026-08-29 — Socket.IO same-origin TypeScript repair

RED:

- `npm run lint` exited 1 at `server/src/system.ts:27` with TS2769: `false` is not assignable to Socket.IO's `CorsOptions | CorsOptionsDelegate | undefined`.

Production repair:

- Removed `cors: false` from the Socket.IO constructor and retained `path: '/socket.io'`. Leaving CORS unconfigured is the smallest same-origin configuration: it adds no cross-origin allowance and requires no cast or TypeScript relaxation.

Acceptance-harness repair found while proving GREEN:

- The first acceptance run exited 1 because its JSON helper eagerly consumed every response body for an assertion message and then read it again. The diagnostic read now uses `response.clone()`, without changing application behavior or acceptance coverage.

GREEN:

| Command | Result |
|---|---|
| `npm run lint` | PASS (exit 0; server and client TypeScript checks) |
| `npm test` | PASS (exit 0; 6 files, 12/12 tests) |
| `npm run build` | PASS (exit 0; server TypeScript and client Vite production build) |
| `npm run acceptance` | PASS (exit 0; `ACCEPTANCE OK (16 audit entries verified)`) |

日期：2026-08-29。工作树初始为空。以下命令均在本仓库根目录执行。

## RED 1 — 登录与角色鉴权

命令：`npm test -- --run server/test/auth.test.ts`

结果：RED（退出码 1）— 测试先于实现和依赖安装创建；Windows 报告 `'vitest' is not recognized as an internal or external command`。

## RED 2/3 — 入库、日志、消息、调动、废弃与非法柜层

命令：`npm test -- --run server/test/inventory.test.ts`

结果：RED（退出码 1）— 同一初始依赖前置失败，库存行为测试已存在、生产路由尚未实现。

## RED 4/5 — 采购状态机、目录、危险品路由与偏好

命令：`npm test -- --run server/test/purchases.test.ts server/test/routing.test.ts`

结果：RED（退出码 1）— 同一初始依赖前置失败，采购和路由行为测试已存在、生产路由尚未实现。

## RED 6 — Socket.IO 双客户端

命令：`npm test -- --run server/test/realtime.test.ts`

结果：RED（退出码 1）— 同一初始依赖前置失败，实时行为测试已存在、生产事件路径尚未完成。

## RED 7 — 前端关键组件与角色逻辑

命令：`npm test -- --run client/src/App.test.tsx`

结果：RED（退出码 1）— 同一初始依赖前置失败，组件测试已存在、React 操作台尚未实现。

## 依赖与 GREEN 阻塞证据

命令：`npm install --offline --cache .npm-cache --no-audit --no-fund`

结果：失败（退出码 1，`ENOTCACHED`）— 本工作树没有缓存的 `@types/express` 等 npm 包。任务禁止访问 Web，因此没有回退到 npm registry，也没有从其他仓库或用户目录复制依赖。

最终实际命令：

| 命令 | 结果 |
|---|---|
| `npm test` | 失败（退出码 1）：`vitest` 未安装 |
| `npm run build` | 失败（退出码 1）：`tsc` 未安装 |
| `npm run lint` | 失败（退出码 1）：`tsc` 未安装 |
| `npm run acceptance` | 失败（退出码 1）：前置服务端构建找不到 `tsc` |

因此没有伪造 GREEN 记录，也不能诚实声称完成了严格的运行时 RED→GREEN 循环。依赖可用后应依次重跑每个上方切片命令，修复至 GREEN，再运行全套四条命令。

## 无第三方依赖的本地检查

- `node --experimental-strip-types --check` 检查全部 `server/**/*.ts` 和 `shared/**/*.ts`：PASS。
- 使用 Node 22 内置 `node:sqlite` 从 `server/src/database.ts` 提取并在空内存数据库执行完整 DDL：PASS，创建 8 张预期表。
- PowerShell `ConvertFrom-Json` 解析全部 JSON 配置：PASS。
- `git diff --check`：PASS。

## 2026-08-30 — UI fix V2（采购模式、消息筛选、采购状态中文化）

工作目录：`D:\hermes\worktrees\lab-chemical-manager-ui-fix-v2`

### Slice 1 — `all -> catalog_normal -> all` 与五种采购模式

RED 命令：

```text
npm test -- --run client/src/purchase-view.test.tsx
```

## V1.3.0 注册、采购筛选与展示精简（2026-08-30）

工作树：`D:/hermes/worktrees/lab-chemical-manager-v1-3-registration`

基线检查（改动前）：

```text
$ npm test
Test Files  16 passed (16)
     Tests  46 passed (46)
  Duration  4.09s (transform 1.57s, setup 0ms, collect 8.64s, tests 11.51s, environment 4ms, prepare 2.23s)
退出码 0
```

### Slice 1 — AuditView 精简与 PurchaseTable 提交日期

RED 命令：

```text
npm test -- --run client/src/audit-view.test.tsx client/src/purchase-tasks-ui.test.tsx server/test/routing.test.ts
```

RED 输出（退出码 1）：

```text
❯ client/src/purchase-tasks-ui.test.tsx (5 tests | 1 failed) 34ms
  × purchase task UI > shows a Chinese submission date after applicant in every table mode and safely handles invalid values 20ms
    → (0 , formatPurchaseCreatedAt) is not a function
❯ client/src/audit-view.test.tsx (1 test | 1 failed) 9ms
  × audit log display > keeps the public evidence summary but omits structured details from production DOM 8ms
    → Element type is invalid: expected a string (for built-in components) or a class/function (for composite components) but got: undefined.
❯ server/test/routing.test.ts (2 tests | 1 failed) 856ms
  × catalog and notification routing > notification category switches block only future messages, not audit or business data 313ms
    → expected { cabinet: 'A', shelf: 3, ownerId: 4 } to match object { Object (name, cabinet, ...) }

Test Files  3 failed (3)
     Tests  3 failed | 5 passed (8)
  Duration  1.88s (transform 293ms, setup 0ms, collect 738ms, tests 899ms, environment 1ms, prepare 280ms)
```

注：服务端 RED 是测试预期过度指定；现有审计详情按设计保存 `{ cabinet, shelf, ownerId }`，药品名已在摘要中。修正该断言后，仍由两个缺失的前端能力维持 RED；未为通过测试删除或停止写入服务端 `details_json`。

GREEN 命令及输出（退出码 0）：

```text
$ npm test -- --run client/src/audit-view.test.tsx client/src/purchase-tasks-ui.test.tsx server/test/routing.test.ts
✓ client/src/purchase-tasks-ui.test.tsx (5 tests) 42ms
✓ client/src/audit-view.test.tsx (1 test) 31ms
✓ server/test/routing.test.ts (2 tests) 916ms
Test Files  3 passed (3)
     Tests  8 passed (8)
  Duration  2.04s (transform 289ms, setup 0ms, collect 858ms, tests 989ms, environment 1ms, prepare 295ms)
```

### Slice 2 — 集中角色标签与干净登录页

RED 命令及输出（退出码 1）：

```text
$ npm test -- --run client/src/role-labels.test.tsx client/src/App.test.tsx client/src/purchase-status.test.tsx
FAIL  client/src/role-labels.test.tsx
Error: Cannot find module './role-labels.js'
❯ client/src/App.test.tsx (6 tests | 1 failed) 14ms
  × front-end critical behavior > renders a clean login form with empty credentials and no demo guidance 6ms
    → Element type is invalid
❯ client/src/purchase-status.test.tsx (2 tests | 1 failed) 13ms
  × purchase status labels > maps all seven API status values to Chinese UI labels 11ms
    - "label": "待审批与普通采购人审批"
    + "label": "待普通管理员审批"
Test Files  3 failed (3)
     Tests  2 failed | 6 passed (8)
  Duration  1.05s (transform 190ms, setup 0ms, collect 339ms, tests 27ms, environment 1ms, prepare 311ms)
```

GREEN 命令及输出（退出码 0）：

```text
$ npm test -- --run client/src/role-labels.test.tsx client/src/App.test.tsx client/src/purchase-status.test.tsx
✓ client/src/purchase-status.test.tsx (2 tests) 3ms
✓ client/src/role-labels.test.tsx (2 tests) 7ms
✓ client/src/App.test.tsx (6 tests) 13ms
Test Files  3 passed (3)
     Tests  10 passed (10)
  Duration  838ms (transform 153ms, setup 0ms, collect 407ms, tests 23ms, environment 1ms, prepare 256ms)
```

### Slice 3 — 严格普通成员注册、事务会话与前端自动登录

RED 命令及输出（退出码 1）：

```text
$ npm test -- --run server/test/registration.test.ts client/src/App.test.tsx
❯ client/src/App.test.tsx (8 tests | 3 failed) 21ms
  × front-end critical behavior > renders a clean login form with empty credentials and no demo guidance 12ms
    → expected login markup to contain '注册'
  × front-end critical behavior > renders strict member registration fields without any role control 2ms
    → Element type is invalid
  × front-end critical behavior > posts only registration fields and returns the user used for automatic login 1ms
    → (0 , registerAccount) is not a function
❯ server/test/registration.test.ts (4 tests | 4 failed) 851ms
  × ... atomically creates a hashed member, session, public audit, notification, and compatible cookie
    → expected 401 to be 201
  × ... honors super-admin account notification preferences
    → expected 401 to be 201
  × ... rejects confirmation mismatch, role injection, short passwords, and invalid usernames without side effects
    → expected 401 to be 400
  × ... returns a Chinese 409 conflict for a duplicate username
    → expected 401 to be 201
Test Files  2 failed (2)
     Tests  7 failed | 5 passed (12)
  Duration  1.71s (transform 212ms, setup 0ms, collect 567ms, tests 872ms, environment 0ms, prepare 147ms)
```

GREEN 命令及输出（退出码 0）：

```text
$ npm test -- --run server/test/registration.test.ts client/src/App.test.tsx
✓ client/src/App.test.tsx (8 tests) 16ms
✓ server/test/registration.test.ts (4 tests) 1080ms
  ✓ ... atomically creates a hashed member, session, public audit, notification, and compatible cookie 309ms
Test Files  2 passed (2)
     Tests  12 passed (12)
  Duration  1.90s (transform 200ms, setup 0ms, collect 523ms, tests 1.10s, environment 0ms, prepare 153ms)
```

### Slice 4 — 待采购 requestType 服务端筛选与前端保持筛选

RED 命令及输出（退出码 1）：

```text
$ npm test -- --run server/test/purchase-tasks.test.ts client/src/purchase-view.test.tsx client/src/purchase-tasks-ui.test.tsx
❯ client/src/purchase-view.test.tsx (5 tests | 1 failed) 7ms
  × ... builds exact procurement filter paths without changing the approval path
    → (0 , procurementTaskPath) is not a function
❯ client/src/purchase-tasks-ui.test.tsx (6 tests | 1 failed) 36ms
  × ... renders the purchase-type filter only for procurement tasks
    → Element type is invalid
❯ server/test/purchase-tasks.test.ts (2 tests | 1 failed) 1499ms
  × ... filters procurement tasks by a strictly validated bound request type 716ms
    → expected [ 1, 2 ] to deeply equal [ 1 ]
Test Files  3 failed (3)
     Tests  3 failed | 10 passed (13)
  Duration  2.49s (transform 206ms, setup 0ms, collect 565ms, tests 1.54s, environment 1ms, prepare 251ms)
```

GREEN 命令及输出（退出码 0）：

```text
$ npm test -- --run server/test/purchase-tasks.test.ts client/src/purchase-view.test.tsx client/src/purchase-tasks-ui.test.tsx
✓ client/src/purchase-view.test.tsx (5 tests) 4ms
✓ client/src/purchase-tasks-ui.test.tsx (6 tests) 51ms
✓ server/test/purchase-tasks.test.ts (2 tests) 1864ms
Test Files  3 passed (3)
     Tests  13 passed (13)
  Duration  3.42s (transform 449ms, setup 0ms, collect 975ms, tests 1.92s, environment 0ms, prepare 324ms)
```

实现检查：`PurchaseTaskView` 的 `requestType` 是组件状态；请求路径由该状态计算，加载 effect 依赖 `[path, revision]`。因此 realtime revision 不会清空筛选，并会用当前筛选重新请求。

### Slice 5 — 普通/加急目录危险品隔离与完成权限矩阵

RED 命令及输出（退出码 1）：

```text
$ npm test -- --run server/test/routing.test.ts server/test/purchased.test.ts
❯ server/test/routing.test.ts (2 tests | 1 failed) 1092ms
  × catalog and notification routing > routes approved normal, urgent, and hazardous requests to the correct catalogs 748ms
    → expected [ 3, 1 ] to not include 3
✓ server/test/purchased.test.ts (2 tests) 1521ms
Test Files  1 failed | 1 passed (2)
     Tests  1 failed | 3 passed (4)
  Duration  2.58s (transform 200ms, setup 0ms, collect 780ms, tests 2.61s, environment 0ms, prepare 202ms)
```

GREEN 命令及输出（退出码 0）：

```text
$ npm test -- --run server/test/routing.test.ts server/test/purchased.test.ts
✓ server/test/routing.test.ts (2 tests) 864ms
✓ server/test/purchased.test.ts (2 tests) 1127ms
Test Files  2 passed (2)
     Tests  4 passed (4)
  Duration  1.86s (transform 118ms, setup 0ms, collect 565ms, tests 1.99s, environment 0ms, prepare 130ms)
```

### Slice 6 — acceptance 扩展

RED 命令及输出（退出码 1；扩展验收流程尚缺注册支持 helper）：

```text
$ npm run acceptance
> tsc -p server/tsconfig.json
server/scripts/acceptance.ts(48,28): error TS2552: Cannot find name 'register'. Did you mean 'registered'?
server/scripts/acceptance.ts(55,23): error TS2552: Cannot find name 'register'. Did you mean 'registered'?
server/scripts/acceptance.ts(56,23): error TS2552: Cannot find name 'register'. Did you mean 'registered'?
```

GREEN 命令及输出（退出码 0）：

```text
$ npm run acceptance
PASS health: empty in-memory SQLite database returns 200
PASS roles: five demo logins and server-side 403/200 authorization
PASS registration: strict member-only hashed account, transactional session/audit/notification, cookie auto-login
PASS inventory/realtime: inbound, cross-owner move, invalid shelf, discard, two Socket.IO clients
PASS proxy inbound: pending scopes, authorization/version conflicts, atomic approval, reject/withdraw, realtime
PASS purchase state machine: normal/urgent/hazardous, approve/defer/revise/reject/withdraw, forbidden urgent approval
PASS purchase tasks: server summaries, role-specific approval/procurement queues, hazardous/nonhazardous routing
PASS dangerous-goods routing: normal/urgent catalogs and hazardous buyer queue
PASS purchased lifecycle: permissions/version conflicts, realtime, applicant outcomes, audit, active-queue removal, retained history
PASS preferences/audit: future category blocked while inventory and immutable public audit remain
ACCEPTANCE OK (30 audit entries verified)
```

### V1.3.0 最终验收

```text
$ npm test
Test Files  19 passed (19)
     Tests  60 passed (60)
  Duration  3.08s (transform 923ms, setup 0ms, collect 6.24s, tests 10.90s, environment 3ms, prepare 1.79s)
退出码 0

$ npm run lint
> tsc -p server/tsconfig.json --noEmit && tsc -p client/tsconfig.json --noEmit
退出码 0

$ npm run build
> npm run build:server && npm run build:client
✓ 70 modules transformed.
dist/index.html                   0.44 kB │ gzip:  0.34 kB
dist/assets/index-BawmvEiZ.css   10.55 kB │ gzip:  3.10 kB
dist/assets/index-BzSNXQ80.js   271.56 kB │ gzip: 83.69 kB
✓ built in 622ms
退出码 0

$ npm run acceptance
PASS registration: strict member-only hashed account, transactional session/audit/notification, cookie auto-login
PASS purchase tasks: server summaries, role-specific approval/procurement queues, hazardous/nonhazardous routing
PASS dangerous-goods routing: normal/urgent catalogs and hazardous buyer queue
ACCEPTANCE OK (30 audit entries verified)
退出码 0

$ git diff --check
退出码 0；无空白错误。输出仅为工作区文件的 LF→CRLF 提示。
```

生产 bundle 精确检查：

```text
BUNDLE index-BzSNXQ80.js
REQUIRED [注册] PRESENT
REQUIRED [审批与普通采购人] PRESENT
REQUIRED [提交日期] PRESENT
REQUIRED [采购类型] PRESENT
FORBIDDEN [首测演示凭据] ABSENT
FORBIDDEN [统一密码] ABSENT
FORBIDDEN [Demo1234!] ABSENT
FORBIDDEN [结构化详情] ABSENT
FORBIDDEN [普通管理员] ABSENT
退出码 0
```

范围核对：`git diff -- server/src/database.ts package.json package-lock.json` 无输出；没有数据库 schema 改动、依赖改动或 lockfile 改动。所有 HTTP 测试和 acceptance 使用系统分配的临时端口（`listen(0)`），未访问或修改端口 3000。

RED 输出（退出码 1）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run client/src/purchase-view.test.tsx

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-ui-fix-v2

 FAIL  client/src/purchase-view.test.tsx [ client/src/purchase-view.test.tsx ]
Error: Cannot find module './purchase-view.js' imported from 'D:/hermes/worktrees/lab-chemical-manager-ui-fix-v2/client/src/purchase-view.test.tsx'
 ❯ client/src/purchase-view.test.tsx:2:1
      1| import { describe, expect, it } from 'vitest';
      2| import { purchaseRequestPath, purchaseTabs, type PurchaseViewMode } fr…
       | ^
      3|
      4| describe('purchase view modes', () => {

Caused by: Error: Failed to load url ./purchase-view.js (resolved id: ./purchase-view.js) in D:/hermes/worktrees/lab-chemical-manager-ui-fix-v2/client/src/purchase-view.test.tsx. Does the file exist?

 Test Files  1 failed (1)
      Tests  no tests
```

GREEN 命令：

```text
npm test -- --run client/src/purchase-view.test.tsx
```

GREEN 输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run client/src/purchase-view.test.tsx

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-ui-fix-v2

 ✓ client/src/purchase-view.test.tsx (3 tests) 3ms

 Test Files  1 passed (1)
      Tests  3 passed (3)
```

### Slice 2 — 通知类别与阅读状态组合筛选

RED 命令：

```text
npm test -- --run client/src/notification-filter.test.tsx
```

RED 输出（退出码 1）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run client/src/notification-filter.test.tsx

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-ui-fix-v2

 FAIL  client/src/notification-filter.test.tsx [ client/src/notification-filter.test.tsx ]
Error: Cannot find module './notification-filter.js' imported from 'D:/hermes/worktrees/lab-chemical-manager-ui-fix-v2/client/src/notification-filter.test.tsx'
 ❯ client/src/notification-filter.test.tsx:3:1
      1| import { describe, expect, it } from 'vitest';
      2| import type { NotificationItem } from './types.js';
      3| import { filterNotifications, notificationCategoryOptions, notificatio…
       | ^
      4|
      5| const item = (id: number, category: string, readAt: string | null): No…

Caused by: Error: Failed to load url ./notification-filter.js (resolved id: ./notification-filter.js) in D:/hermes/worktrees/lab-chemical-manager-ui-fix-v2/client/src/notification-filter.test.tsx. Does the file exist?

 Test Files  1 failed (1)
      Tests  no tests
```

GREEN 命令：

```text
npm test -- --run client/src/notification-filter.test.tsx
```

GREEN 输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run client/src/notification-filter.test.tsx

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-ui-fix-v2

 ✓ client/src/notification-filter.test.tsx (2 tests) 2ms

 Test Files  1 passed (1)
      Tests  2 passed (2)
```

## V1.3.0 最终追加记录（2026-08-30）

详细的六个垂直切片 RED→GREEN 原始失败签名和定向 GREEN 结果已记录在本文档上方的“V1.3.0 注册、采购筛选与展示精简”章节。最终命令证据如下：

```text
$ npm test
Test Files  19 passed (19)
     Tests  60 passed (60)
  Duration  3.08s (transform 923ms, setup 0ms, collect 6.24s, tests 10.90s, environment 3ms, prepare 1.79s)
退出码 0

$ npm run lint
> tsc -p server/tsconfig.json --noEmit && tsc -p client/tsconfig.json --noEmit
退出码 0

$ npm run build
✓ 70 modules transformed.
dist/index.html                   0.44 kB │ gzip:  0.34 kB
dist/assets/index-BawmvEiZ.css   10.55 kB │ gzip:  3.10 kB
dist/assets/index-BzSNXQ80.js   271.56 kB │ gzip: 83.69 kB
✓ built in 622ms
退出码 0

$ npm run acceptance
PASS registration: strict member-only hashed account, transactional session/audit/notification, cookie auto-login
PASS purchase tasks: server summaries, role-specific approval/procurement queues, hazardous/nonhazardous routing
PASS dangerous-goods routing: normal/urgent catalogs and hazardous buyer queue
ACCEPTANCE OK (30 audit entries verified)
退出码 0

$ git diff --check
退出码 0；无空白错误，仅有 LF→CRLF 提示。

BUNDLE index-BzSNXQ80.js
REQUIRED [注册] PRESENT
REQUIRED [审批与普通采购人] PRESENT
REQUIRED [提交日期] PRESENT
REQUIRED [采购类型] PRESENT
FORBIDDEN [首测演示凭据] ABSENT
FORBIDDEN [统一密码] ABSENT
FORBIDDEN [Demo1234!] ABSENT
FORBIDDEN [结构化详情] ABSENT
FORBIDDEN [普通管理员] ABSENT
退出码 0
```

## 2026-08-30 — V1.2.1 信息架构 / 导航调整

工作目录：`D:\hermes\worktrees\lab-chemical-manager-v1-2-1-nav`

基线：`8c680d27d5d406f89583426bc25372cb75afed08`

分支：`fix/task-navigation-proxy-buttons-v1.2.1`

开始前 `git status --short` 无输出；基线 `npm test` 为 16 个测试文件、37 项测试全部通过。

### Slice 1 — 一级任务导航角色矩阵 / count / 安全回退

先仅增加角色导航测试，再执行 RED：

```text
npm test -- --run client/src/App.test.tsx
```

RED 输出（退出码 1）：

```text
RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-1-nav

❯ client/src/App.test.tsx (5 tests | 3 failed) 14ms
  ✓ front-end critical behavior > renders two cabinets with five ordered, clickable shelves and chemical entries 7ms
  ✓ front-end critical behavior > maps role affordances to the same approval model used by the server 0ms
  × role-filtered primary navigation > omits task navigation DOM entirely for members 4ms
    → Element type is invalid: expected a string (for built-in components) or a class/function (for composite components) but got: undefined.
  × role-filtered primary navigation > shows only procurement to hazardous buyers and both counted tasks to administrators 0ms
    → Element type is invalid: expected a string (for built-in components) or a class/function (for composite components) but got: undefined.
  × role-filtered primary navigation > uses the server summary path, refreshes on purchase revisions, and falls back from forbidden views 2ms
    → expected undefined to be '/purchases/tasks/summary' // Object.is equality

Test Files  1 failed (1)
     Tests  3 failed | 2 passed (5)
Duration  675ms
```

实现 App 级 summary、角色过滤导航和安全 view 后执行 GREEN：

```text
npm test -- --run client/src/App.test.tsx
```

GREEN 输出（退出码 0）：

```text
RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-1-nav

✓ client/src/App.test.tsx (5 tests) 10ms

Test Files  1 passed (1)
     Tests  5 passed (5)
Duration  661ms
```

### Slice 2 — 采购表 capability / 申请 tabs / 一级任务 endpoint

先仅修改采购视图与表格测试，再执行 RED：

```text
npm test -- --run client/src/purchase-view.test.tsx client/src/purchase-tasks-ui.test.tsx
```

RED 输出（退出码 1）：

```text
RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-1-nav

❯ client/src/purchase-view.test.tsx (4 tests | 2 failed) 7ms
  × purchase view modes > keeps task queues out of purchase-request tabs and marks the current catalog tab as pressed 5ms
    → expected [ 'all', 'mine', 'approvals', …(3) ] to deeply equal [ 'all', 'mine', …(2) ]
  × purchase view modes > defines top-level task pages with their exact server endpoints and Chinese empty states 0ms
    → (0 , purchaseTaskDefinition) is not a function
❯ client/src/purchase-tasks-ui.test.tsx (4 tests | 2 failed) 10ms
  × purchase task UI > maps each view to an exact operation capability set 3ms
    → (0 , purchaseTableCapabilities) is not a function
  × purchase task UI > omits the operation column for all/catalog and renders only mode-specific actions elsewhere 2ms
    → Element type is invalid: expected a string (for built-in components) or a class/function (for composite components) but got: undefined.

Test Files  2 failed (2)
     Tests  4 failed | 4 passed (8)
Duration  554ms
```

首次实现后有一项测试把状态文字“已通过”误判成“通过”操作按钮；仅将该测试收窄为匹配 `<button>通过</button>`，未修改生产行为。随后执行聚焦 GREEN：

```text
npm test -- --run client/src/purchase-view.test.tsx client/src/purchase-tasks-ui.test.tsx client/src/App.test.tsx
```

GREEN 输出（退出码 0）：

```text
RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-1-nav

✓ client/src/purchase-view.test.tsx (4 tests) 4ms
✓ client/src/purchase-tasks-ui.test.tsx (4 tests) 11ms
✓ client/src/App.test.tsx (5 tests) 10ms

Test Files  3 passed (3)
     Tests  13 passed (13)
Duration  696ms
```

该 slice 后 `npm run lint` 退出码 0。

### Slice 3 — 代入库顶部 launcher / 单队列 modal / 柜体后不常驻

先仅增加 pending count、按钮顺序/aria、modal scope/action 与 Inventory DOM placement 测试，再执行 RED：

```text
npm test -- --run client/src/inbound-requests-ui.test.tsx
```

RED 输出（退出码 1）：

```text
RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-1-nav

❯ client/src/inbound-requests-ui.test.tsx (5 tests | 3 failed) 20ms
  × proxy inbound front-end controls > counts only pending requests and renders the three launchers in the required accessible order 3ms
    → (0 , pendingInboundCount) is not a function
  × proxy inbound front-end controls > uses an accessible modal with only the selected queue and its permitted actions 2ms
    → Element type is invalid: expected a string (for built-in components) or a class/function (for composite components) but got: undefined.
  × proxy inbound front-end controls > places launchers before search and cabinets without a permanently rendered queue 6ms
    → expected InventoryView markup not to contain 'proxy-request-list'

Test Files  1 failed (1)
     Tests  3 failed | 2 passed (5)
Duration  651ms
```

实现顶部 launcher、pending count 和使用现有 `Modal` 的单队列弹层后执行 GREEN：

```text
npm test -- --run client/src/inbound-requests-ui.test.tsx client/src/App.test.tsx
```

GREEN 输出（退出码 0）：

```text
RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-1-nav

✓ client/src/inbound-requests-ui.test.tsx (5 tests) 13ms
✓ client/src/App.test.tsx (5 tests) 10ms

Test Files  2 passed (2)
     Tests  10 passed (10)
Duration  681ms
```

### V1.2.1 全量验收

`npm test`（退出码 0）：

```text
Test Files  16 passed (16)
     Tests  46 passed (46)
Duration  3.18s (transform 836ms, setup 0ms, collect 6.11s, tests 8.68s, environment 3ms, prepare 1.57s)
```

即保留原 37 项并新增 9 项测试。

`npm run lint`（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 lint
> tsc -p server/tsconfig.json --noEmit && tsc -p client/tsconfig.json --noEmit
```

`npm run build`（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 build
> npm run build:server && npm run build:client

> lab-chemical-manager-v1@1.0.0 build:server
> tsc -p server/tsconfig.json

> lab-chemical-manager-v1@1.0.0 build:client
> vite build --config client/vite.config.ts

vite v7.3.6 building client environment for production...
✓ 69 modules transformed.
dist/index.html                   0.44 kB │ gzip:  0.34 kB
dist/assets/index-CC9pqaf-.css   10.42 kB │ gzip:  3.08 kB
dist/assets/index-CHW8wuSW.js   269.25 kB │ gzip: 83.30 kB
✓ built in 610ms
```

`npm run acceptance`（退出码 0）：

```text
PASS health: empty in-memory SQLite database returns 200
PASS roles: five demo logins and server-side 403/200 authorization
PASS inventory/realtime: inbound, cross-owner move, invalid shelf, discard, two Socket.IO clients
PASS proxy inbound: pending scopes, authorization/version conflicts, atomic approval, reject/withdraw, realtime
PASS purchase state machine: normal/urgent/hazardous, approve/defer/revise/reject/withdraw, forbidden urgent approval
PASS purchase tasks: server summaries, role-specific approval/procurement queues, hazardous/nonhazardous routing
PASS dangerous-goods routing: normal/urgent catalogs and hazardous buyer queue
PASS purchased lifecycle: permissions/version conflicts, realtime, applicant outcomes, audit, active-queue removal, retained history
PASS preferences/audit: future category blocked while inventory and immutable public audit remain
ACCEPTANCE OK (26 audit entries verified)
```

生产 bundle 标签检查（退出码 0）：

```text
PASS 待审批
PASS 待采购
PASS 待我确认的代入库
PASS 我发起的代入库
PASS 我的审批 absent
```

`git diff --check` 退出码 0、无空白错误；仅报告允许范围内已修改文件的 LF→CRLF 工作区提示。未修改 server、database、shared API enum、package/lockfile、认证或用户 SQLite 数据；未 commit。

## 2026-08-30 — V1.2 Phase B（§3、§4 采购实时、Slices 6–8）

工作树：`D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement`

### Slice 6 — 采购任务摘要与角色化队列

RED 命令：

```text
npm test -- --run server/test/purchase-tasks.test.ts
```

RED 输出（退出码 1，新增接口尚不存在）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run server/test/purchase-tasks.test.ts

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 ❯ server/test/purchase-tasks.test.ts (1 test | 1 failed) 630ms
   × role-specific purchase task queues > derives approval and procurement summaries from server-side role queries 629ms
     → expected 404 to be 200 // Object.is equality

 FAIL  server/test/purchase-tasks.test.ts > role-specific purchase task queues > derives approval and procurement summaries from server-side role queries
AssertionError: expected 404 to be 200 // Object.is equality

- Expected
+ Received

- 200
+ 404

 Test Files  1 failed (1)
      Tests  1 failed (1)
```

GREEN 命令：

```text
npm test -- --run server/test/purchase-tasks.test.ts
```

GREEN 输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run server/test/purchase-tasks.test.ts

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 ✓ server/test/purchase-tasks.test.ts (1 test) 759ms
   ✓ role-specific purchase task queues > derives approval and procurement summaries from server-side role queries  759ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
```

### Slice 7 — approved → purchased 权限、通知、审计、实时与目录移除

RED 命令：

```text
npm test -- --run server/test/purchased.test.ts
```

RED 输出（退出码 1，接口和任务通知路由尚不存在）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run server/test/purchased.test.ts

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 ❯ server/test/purchased.test.ts (2 tests | 2 failed) 842ms
   × approved to purchased transition > enforces hazardous/nonhazardous roles, approved state, and optimistic versions 451ms
     → expected 404 to be 409 // Object.is equality
   × approved to purchased transition > routes approval tasks, broadcasts completion, notifies the applicant, audits it, and removes it only from active queues 390ms
     → expected [] to deeply equal [ 'admin', 'teacher' ]

 Test Files  1 failed (1)
      Tests  2 failed (2)
```

GREEN 命令：

```text
npm test -- --run server/test/purchased.test.ts server/test/purchase-tasks.test.ts server/test/routing.test.ts server/test/purchases.test.ts
```

GREEN 输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run server/test/purchased.test.ts server/test/purchase-tasks.test.ts server/test/routing.test.ts server/test/purchases.test.ts

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 ✓ server/test/purchase-tasks.test.ts (1 test) 788ms
 ✓ server/test/routing.test.ts (2 tests) 818ms
 ✓ server/test/purchases.test.ts (2 tests) 850ms
 ✓ server/test/purchased.test.ts (2 tests) 1041ms

 Test Files  4 passed (4)
      Tests  7 passed (7)
```

### Slice 8 — 前端计数、我的审批、待采购与已采购中文 UI

RED 命令：

```text
npm test -- --run client/src/purchase-status.test.tsx client/src/purchase-view.test.tsx client/src/purchase-tasks-ui.test.tsx
```

RED 输出（退出码 1）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run client/src/purchase-status.test.tsx client/src/purchase-view.test.tsx client/src/purchase-tasks-ui.test.tsx

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 ❯ client/src/purchase-view.test.tsx (3 tests | 3 failed) 9ms
   × purchase view modes > returns to the all-purchases endpoint after opening the normal catalog 6ms
   × purchase view modes > maps all seven modes to their endpoints and applies filters only to list modes 1ms
     → expected '/purchases/catalog/s' to be '/purchases/tasks/approvals' // Object.is equality
   × purchase view modes > exposes only authorized tabs and marks the current catalog tab as pressed 1ms
 ❯ client/src/purchase-status.test.tsx (2 tests | 1 failed) 8ms
   × purchase status labels > maps all seven API status values to Chinese UI labels 6ms

 FAIL  client/src/purchase-tasks-ui.test.tsx [ client/src/purchase-tasks-ui.test.tsx ]
Error: Cannot find module './purchase-tasks-ui.js' imported from 'D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement/client/src/purchase-tasks-ui.test.tsx'

 Test Files  3 failed (3)
      Tests  4 failed | 1 passed (5)
```

GREEN 命令：

```text
npm test -- --run client/src/purchase-status.test.tsx client/src/purchase-view.test.tsx client/src/purchase-tasks-ui.test.tsx
```

GREEN 输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run client/src/purchase-status.test.tsx client/src/purchase-view.test.tsx client/src/purchase-tasks-ui.test.tsx

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 ✓ client/src/purchase-view.test.tsx (3 tests) 4ms
 ✓ client/src/purchase-status.test.tsx (2 tests) 3ms
 ✓ client/src/purchase-tasks-ui.test.tsx (2 tests) 9ms

 Test Files  3 passed (3)
      Tests  7 passed (7)
```

### Phase B 定向回归

命令：

```text
npm test -- --run server/test/purchase-tasks.test.ts server/test/purchased.test.ts client/src/purchase-status.test.tsx client/src/purchase-view.test.tsx client/src/purchase-tasks-ui.test.tsx
```

输出（退出码 0）：

```text
 Test Files  5 passed (5)
      Tests  10 passed (10)
```

### 全量验收

命令：`npm test`

输出（退出码 0）：

```text
 Test Files  16 passed (16)
      Tests  37 passed (37)
   Duration  3.13s (transform 644ms, setup 0ms, collect 5.40s, tests 8.68s, environment 3ms, prepare 1.51s)
```

命令：`npm run lint`

输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 lint
> tsc -p server/tsconfig.json --noEmit && tsc -p client/tsconfig.json --noEmit
```

命令：`npm run build`

输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 build
> npm run build:server && npm run build:client

> lab-chemical-manager-v1@1.0.0 build:server
> tsc -p server/tsconfig.json

> lab-chemical-manager-v1@1.0.0 build:client
> vite build --config client/vite.config.ts

vite v7.3.6 building client environment for production...
transforming...
✓ 69 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.44 kB │ gzip:  0.34 kB
dist/assets/index-CSrtkZIG.css   10.41 kB │ gzip:  3.09 kB
dist/assets/index-DA2cqQsW.js   266.90 kB │ gzip: 82.69 kB
✓ built in 582ms
```

命令：`npm run acceptance`

输出（退出码 0；监听系统分配的随机端口，未使用 3000）：

```text
> lab-chemical-manager-v1@1.0.0 acceptance
> npm run build:server && node server/dist/server/scripts/acceptance.js

> lab-chemical-manager-v1@1.0.0 build:server
> tsc -p server/tsconfig.json

PASS health: empty in-memory SQLite database returns 200
PASS roles: five demo logins and server-side 403/200 authorization
PASS inventory/realtime: inbound, cross-owner move, invalid shelf, discard, two Socket.IO clients
PASS proxy inbound: pending scopes, authorization/version conflicts, atomic approval, reject/withdraw, realtime
PASS purchase state machine: normal/urgent/hazardous, approve/defer/revise/reject/withdraw, forbidden urgent approval
PASS purchase tasks: server summaries, role-specific approval/procurement queues, hazardous/nonhazardous routing
PASS dangerous-goods routing: normal/urgent catalogs and hazardous buyer queue
PASS purchased lifecycle: permissions/version conflicts, realtime, applicant outcomes, audit, active-queue removal, retained history
PASS preferences/audit: future category blocked while inventory and immutable public audit remain
ACCEPTANCE OK (26 audit entries verified)
```

命令：

```text
rg -o "采购待审批|药品待采购|我的审批|待采购|代入库|已采购" client/dist/assets -g '*.js' | Sort-Object -Unique
```

输出（退出码 0）：

```text
client/dist/assets\index-DA2cqQsW.js:采购待审批
client/dist/assets\index-DA2cqQsW.js:代入库
client/dist/assets\index-DA2cqQsW.js:待采购
client/dist/assets\index-DA2cqQsW.js:我的审批
client/dist/assets\index-DA2cqQsW.js:药品待采购
client/dist/assets\index-DA2cqQsW.js:已采购
```

命令：`git diff --check`

输出（退出码 0；无空白错误，仅有工作区 LF→CRLF 提示）：

```text
warning: in the working copy of 'client/src/App.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/notification-filter.test.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/notification-filter.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-status.test.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-status.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-view.test.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-view.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/styles.css', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/types.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/views.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/TDD_EVIDENCE.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/scripts/acceptance.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/src/database.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/src/inventory.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/src/purchases.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/src/system.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/test/inventory.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/test/realtime.test.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'shared/types.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'shared/validation.ts', LF will be replaced by CRLF the next time Git touches it
```

## 2026-08-30 — V1.2 Phase A（代入库）

工作目录：`D:\hermes\worktrees\lab-chemical-manager-v1-2-proxy-procurement`

### Slice 1 — 调动层号 option / payload

RED 命令：

```text
npm test -- --run client/src/inventory-forms.test.tsx
```

RED 输出（退出码 1）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run client/src/inventory-forms.test.tsx

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 FAIL  client/src/inventory-forms.test.tsx [ client/src/inventory-forms.test.tsx ]
Error: Cannot find module './inventory-forms.js' imported from 'D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement/client/src/inventory-forms.test.tsx'
 ❯ client/src/inventory-forms.test.tsx:3:1
      1| import { describe, expect, it } from 'vitest';
      2| import { renderToStaticMarkup } from 'react-dom/server';
      3| import { buildMovePayload, ShelfOptions } from './inventory-forms.js';
       | ^
      4|
      5| describe('inventory form payloads', () => {

Caused by: Error: Failed to load url ./inventory-forms.js (resolved id: ./inventory-forms.js) in D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement/client/src/inventory-forms.test.tsx. Does the file exist?
 ❯ loadAndTransform node_modules/vite/dist/node/chunks/config.js:22739:33

 Test Files  1 failed (1)
      Tests  no tests
   Duration  484ms (transform 28ms, setup 0ms, collect 0ms, tests 0ms, environment 0ms, prepare 57ms)
```

GREEN 命令：

```text
npm test -- --run client/src/inventory-forms.test.tsx server/test/inventory.test.ts
```

GREEN 输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run client/src/inventory-forms.test.tsx server/test/inventory.test.ts

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 ✓ client/src/inventory-forms.test.tsx (2 tests) 7ms
 ✓ server/test/inventory.test.ts (2 tests) 642ms

 Test Files  2 passed (2)
      Tests  4 passed (4)
   Duration  1.35s (transform 89ms, setup 0ms, collect 302ms, tests 649ms, environment 0ms, prepare 122ms)
```

### Slice 2 — 普通入库锁定当前用户

RED 命令：

```text
npm test -- --run client/src/inventory-forms.test.tsx server/test/inventory.test.ts
```

RED 输出（退出码 1）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run client/src/inventory-forms.test.tsx server/test/inventory.test.ts

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 ❯ client/src/inventory-forms.test.tsx (3 tests | 1 failed) 11ms
   × direct inbound ownership > shows the current user as read-only and omits ownerId from the request payload 4ms
     → Element type is invalid: expected a string (for built-in components) or a class/function (for composite components) but got: undefined.
 ❯ server/test/inventory.test.ts (3 tests | 1 failed) 941ms
   × inventory vertical slice > locks direct inbound ownership to the authenticated user and rejects legacy owner overrides 289ms
     → expected 201 to be 400 // Object.is equality

 FAIL  server/test/inventory.test.ts > inventory vertical slice > locks direct inbound ownership to the authenticated user and rejects legacy owner overrides
AssertionError: expected 201 to be 400 // Object.is equality

- Expected
+ Received

- 400
+ 201

 ❯ server/test/inventory.test.ts:34:31

 Test Files  2 failed (2)
      Tests  2 failed | 4 passed (6)
   Duration  1.69s (transform 101ms, setup 0ms, collect 329ms, tests 952ms, environment 0ms, prepare 114ms)
```

GREEN 命令：

```text
npm test -- --run client/src/inventory-forms.test.tsx server/test/inventory.test.ts
```

GREEN 输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run client/src/inventory-forms.test.tsx server/test/inventory.test.ts

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 ✓ client/src/inventory-forms.test.tsx (3 tests) 8ms
 ✓ server/test/inventory.test.ts (3 tests) 939ms

 Test Files  2 passed (2)
      Tests  6 passed (6)
   Duration  1.67s (transform 109ms, setup 0ms, collect 327ms, tests 946ms, environment 1ms, prepare 118ms)
```

### Slice 3 — 代入库 create → pending → target approve

RED 命令：

```text
npm test -- --run server/test/inbound-requests.test.ts
```

RED 输出（退出码 1）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run server/test/inbound-requests.test.ts

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 ❯ server/test/inbound-requests.test.ts (2 tests | 2 failed) 663ms
   × proxy inbound create and approval > creates only a pending request scoped to requester/target, then atomically approves it into stock 381ms
     → expected 404 to be 201 // Object.is equality
   × proxy inbound create and approval > rejects self-targeting and disabled targets 281ms
     → expected 404 to be 400 // Object.is equality

 FAIL  server/test/inbound-requests.test.ts > proxy inbound create and approval > creates only a pending request scoped to requester/target, then atomically approves it into stock
AssertionError: expected 404 to be 201 // Object.is equality

- Expected
+ Received

- 201
+ 404

 ❯ server/test/inbound-requests.test.ts:25:36

 Test Files  1 failed (1)
      Tests  2 failed (2)
   Duration  1.38s (transform 80ms, setup 0ms, collect 250ms, tests 663ms, environment 0ms, prepare 61ms)
```

GREEN 命令：

```text
npm test -- --run server/test/inbound-requests.test.ts server/test/realtime.test.ts
```

GREEN 输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run server/test/inbound-requests.test.ts server/test/realtime.test.ts

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 ✓ server/test/realtime.test.ts (2 tests) 514ms
 ✓ server/test/inbound-requests.test.ts (2 tests) 849ms

 Test Files  2 passed (2)
      Tests  4 passed (4)
   Duration  1.57s (transform 108ms, setup 0ms, collect 527ms, tests 1.36s, environment 0ms, prepare 121ms)
```

### Slice 4 — reject 与 requester withdraw

RED 命令：

```text
npm test -- --run server/test/inbound-requests.test.ts
```

RED 输出（退出码 1）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run server/test/inbound-requests.test.ts

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 ❯ server/test/inbound-requests.test.ts (4 tests | 2 failed) 1474ms
   × proxy inbound rejection and withdrawal > lets only the target reject a pending request without creating stock, then notifies and audits 336ms
     → expected 400 to be 200 // Object.is equality
   × proxy inbound rejection and withdrawal > lets only the requester withdraw a pending request without creating stock, then notifies and audits 311ms
     → expected 404 to be 403 // Object.is equality

 FAIL  server/test/inbound-requests.test.ts > proxy inbound rejection and withdrawal > lets only the target reject a pending request without creating stock, then notifies and audits
AssertionError: expected 400 to be 200 // Object.is equality

- Expected
+ Received

- 200
+ 400

 ❯ server/test/inbound-requests.test.ts:81:37

 Test Files  1 failed (1)
      Tests  2 failed | 2 passed (4)
   Duration  2.20s (transform 91ms, setup 0ms, collect 265ms, tests 1.47s, environment 0ms, prepare 54ms)
```

GREEN 命令：

```text
npm test -- --run server/test/inbound-requests.test.ts
```

GREEN 输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run server/test/inbound-requests.test.ts

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 ✓ server/test/inbound-requests.test.ts (4 tests) 1580ms

 Test Files  1 passed (1)
      Tests  4 passed (4)
   Duration  2.30s (transform 89ms, setup 0ms, collect 265ms, tests 1.58s, environment 0ms, prepare 52ms)
```

### Slice 5 — 消息 / 库存前端代入库与 proxy_inbound

RED 命令：

```text
npm test -- --run client/src/inbound-requests-ui.test.tsx client/src/realtime-events.test.ts client/src/notification-filter.test.tsx
```

RED 输出（退出码 1）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run client/src/inbound-requests-ui.test.tsx client/src/realtime-events.test.ts client/src/notification-filter.test.tsx

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 FAIL  client/src/inbound-requests-ui.test.tsx [ client/src/inbound-requests-ui.test.tsx ]
Error: Cannot find module './inbound-requests-ui.js' imported from 'D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement/client/src/inbound-requests-ui.test.tsx'
 ❯ client/src/inbound-requests-ui.test.tsx:3:1

 ❯ client/src/notification-filter.test.tsx (2 tests | 1 failed) 8ms
   × notification filters > provides all nine Chinese category labels and all read-state choices 6ms
     → expected proxy_inbound label "代入库", received undefined

 Test Files  2 failed (2)
      Tests  1 failed | 1 passed (2)
   Duration  537ms (transform 58ms, setup 0ms, collect 42ms, tests 8ms, environment 0ms, prepare 112ms)
```

注：初始 RED 命令中的 `client/src/realtime-events.test.ts` 不匹配仓库仅包含 `client/src/**/*.test.tsx` 的 Vitest 配置；随后将测试文件后缀更正为 `.tsx`，未改变测试内容。

GREEN / Phase A focused 命令：

```text
npm test -- --run client/src/inventory-forms.test.tsx client/src/inbound-requests-ui.test.tsx client/src/realtime-events.test.tsx client/src/notification-filter.test.tsx server/test/inventory.test.ts server/test/inbound-requests.test.ts server/test/realtime.test.ts
```

GREEN 输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run client/src/inventory-forms.test.tsx client/src/inbound-requests-ui.test.tsx client/src/realtime-events.test.tsx client/src/notification-filter.test.tsx server/test/inventory.test.ts server/test/inbound-requests.test.ts server/test/realtime.test.ts

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-2-proxy-procurement

 ✓ client/src/realtime-events.test.tsx (1 test) 2ms
 ✓ client/src/notification-filter.test.tsx (2 tests) 2ms
 ✓ client/src/inventory-forms.test.tsx (3 tests) 8ms
 ✓ client/src/inbound-requests-ui.test.tsx (2 tests) 10ms
 ✓ server/test/realtime.test.ts (3 tests) 895ms
 ✓ server/test/inventory.test.ts (3 tests) 1066ms
 ✓ server/test/inbound-requests.test.ts (5 tests) 1976ms

 Test Files  7 passed (7)
      Tests  19 passed (19)
   Duration  2.92s (transform 319ms, setup 0ms, collect 1.67s, tests 3.96s, environment 1ms, prepare 538ms)
```

### Phase A 全量验收

```text
$ npm test
Test Files  13 passed (13)
     Tests  32 passed (32)
  Duration  2.97s (transform 709ms, setup 0ms, collect 3.70s, tests 6.54s, environment 2ms, prepare 1.31s)

$ npm run lint
> tsc -p server/tsconfig.json --noEmit && tsc -p client/tsconfig.json --noEmit
退出码 0

$ npm run build
> npm run build:server && npm run build:client
✓ 68 modules transformed.
dist/index.html                   0.44 kB │ gzip:  0.34 kB
dist/assets/index-CjrCWBWc.css   10.10 kB │ gzip:  3.02 kB
dist/assets/index-CFqTV0HN.js   265.65 kB │ gzip: 82.33 kB
✓ built in 587ms
退出码 0

$ npm run acceptance
PASS health: empty in-memory SQLite database returns 200
PASS roles: five demo logins and server-side 403/200 authorization
PASS inventory/realtime: inbound, cross-owner move, invalid shelf, discard, two Socket.IO clients
PASS proxy inbound: pending scopes, authorization/version conflicts, atomic approval, reject/withdraw, realtime
PASS purchase state machine: normal/urgent/hazardous, approve/defer/revise/reject/withdraw, forbidden urgent approval
PASS dangerous-goods routing: normal/urgent catalogs and hazardous buyer queue
PASS preferences/audit: future category blocked while inventory and immutable public audit remain
ACCEPTANCE OK (23 audit entries verified)
退出码 0

$ git diff --check
退出码 0；无空白错误，仅输出工作区 LF→CRLF 提示。

$ rg -o "待我确认的代入库|我发起的代入库|提交代入库申请|代入库申请已同意|代入库" client/dist/assets/index-*.js | Sort-Object -Unique
代入库
待我确认的代入库
提交代入库申请
我发起的代入库
退出码 0
```

### 全量验收

命令：`npm test`

输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-ui-fix-v2

 ✓ client/src/purchase-status.test.tsx (2 tests) 2ms
 ✓ client/src/purchase-view.test.tsx (3 tests) 4ms
 ✓ client/src/notification-filter.test.tsx (2 tests) 4ms
 ✓ client/src/App.test.tsx (2 tests) 13ms
(node:31064) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:39352) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:22116) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:32512) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:36356) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
 ✓ server/test/realtime.test.ts (2 tests) 554ms
   ✓ authenticated Socket.IO realtime > delivers one committed change to two authenticated clients without refresh  353ms
 ✓ server/test/auth.test.ts (2 tests) 610ms
   ✓ authentication and server-side roles > logs in with an HttpOnly cookie and rejects invalid credentials  321ms
 ✓ server/test/inventory.test.ts (2 tests) 690ms
   ✓ inventory vertical slice > persists inbound stock in its shelf with atomic audit and routed messages  314ms
   ✓ inventory vertical slice > moves another member’s chemical, discards without deleting, and rejects invalid shelf data  375ms
 ✓ server/test/routing.test.ts (2 tests) 832ms
   ✓ catalog and notification routing > routes approved normal, urgent, and hazardous requests to the correct catalogs  550ms
 ✓ server/test/purchases.test.ts (2 tests) 866ms
   ✓ purchase request state machine > lets normal admins decide normal requests while enforcing comments and optimistic versions  392ms
   ✓ purchase request state machine > restricts urgent approval to super admins and owner-only editing/withdrawal  473ms

 Test Files  9 passed (9)
      Tests  19 passed (19)
   Duration  1.59s (transform 274ms, setup 0ms, collect 1.97s, tests 3.57s, environment 2ms, prepare 779ms)
```

命令：`npm run lint`

输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 lint
> tsc -p server/tsconfig.json --noEmit && tsc -p client/tsconfig.json --noEmit
```

命令：`npm run build`

输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 build
> npm run build:server && npm run build:client

> lab-chemical-manager-v1@1.0.0 build:server
> tsc -p server/tsconfig.json

> lab-chemical-manager-v1@1.0.0 build:client
> vite build --config client/vite.config.ts

vite v7.3.6 building client environment for production...
transforming...
✓ 65 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.44 kB │ gzip:  0.34 kB
dist/assets/index-J2T_iyel.css    9.21 kB │ gzip:  2.85 kB
dist/assets/index-BdOKLEf6.js   259.77 kB │ gzip: 80.87 kB
✓ built in 578ms
```

命令：`npm run acceptance`

输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 acceptance
> npm run build:server && node server/dist/server/scripts/acceptance.js

> lab-chemical-manager-v1@1.0.0 build:server
> tsc -p server/tsconfig.json

(node:10176) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
PASS health: empty in-memory SQLite database returns 200
PASS roles: five demo logins and server-side 403/200 authorization
PASS inventory/realtime: inbound, cross-owner move, invalid shelf, discard, two Socket.IO clients
PASS purchase state machine: normal/urgent/hazardous, approve/defer/revise/reject/withdraw, forbidden urgent approval
PASS dangerous-goods routing: normal/urgent catalogs and hazardous buyer queue
PASS preferences/audit: future category blocked while inventory and immutable public audit remain
ACCEPTANCE OK (16 audit entries verified)
```

命令：`git diff --check`

输出（退出码 0；无空白错误，只有 Git 换行符提示）：

```text
warning: in the working copy of 'client/src/views.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/TDD_EVIDENCE.md', LF will be replaced by CRLF the next time Git touches it
```

### Slice 3 — 六种采购状态中文标签

RED 命令：

```text
npm test -- --run client/src/purchase-status.test.tsx
```

RED 输出（退出码 1）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run client/src/purchase-status.test.tsx

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-ui-fix-v2

 FAIL  client/src/purchase-status.test.tsx [ client/src/purchase-status.test.tsx ]
Error: Cannot find module './purchase-status.js' imported from 'D:/hermes/worktrees/lab-chemical-manager-ui-fix-v2/client/src/purchase-status.test.tsx'
 ❯ client/src/purchase-status.test.tsx:2:1
      1| import { describe, expect, it } from 'vitest';
      2| import { purchaseStatusLabel, purchaseStatusOptions } from './purchase…
       | ^
      3|
      4| describe('purchase status labels', () => {

Caused by: Error: Failed to load url ./purchase-status.js (resolved id: ./purchase-status.js) in D:/hermes/worktrees/lab-chemical-manager-ui-fix-v2/client/src/purchase-status.test.tsx. Does the file exist?

 Test Files  1 failed (1)
      Tests  no tests
```

GREEN 命令：

```text
npm test -- --run client/src/purchase-status.test.tsx
```

GREEN 输出（退出码 0）：

```text
> lab-chemical-manager-v1@1.0.0 test
> vitest run --run client/src/purchase-status.test.tsx

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-ui-fix-v2

 ✓ client/src/purchase-status.test.tsx (2 tests) 2ms

 Test Files  1 passed (1)
      Tests  2 passed (2)
```

## V1.3.0 evidence — appended final verification

```text
npm test: exit 0; Test Files 19 passed (19); Tests 60 passed (60)
npm run lint: exit 0
npm run build: exit 0; client bundle index-BzSNXQ80.js
npm run acceptance: exit 0; ACCEPTANCE OK (30 audit entries verified)
git diff --check: exit 0; no whitespace errors (LF→CRLF notices only)
bundle required: 注册 / 审批与普通采购人 / 提交日期 / 采购类型 — PRESENT
bundle forbidden: 首测演示凭据 / 统一密码 / Demo1234! / 结构化详情 / 普通管理员 — ABSENT
```

## 2026-08-30 — V1.4.0 普通采购周归档

工作目录：`D:\hermes\worktrees\lab-chemical-manager-v1-4-weekly-archives`

### Slice 1 — Asia/Shanghai 周边界与严格日期函数

RED 命令：`npm test -- --run server/test/purchase-weeks.test.ts`

```text
FAIL  server/test/purchase-weeks.test.ts [ server/test/purchase-weeks.test.ts ]
Error: Cannot find module '../src/purchase-weeks.js'
Test Files  1 failed (1)
     Tests  no tests
退出码 1
```

GREEN 命令：`npm test -- --run server/test/purchase-weeks.test.ts`

```text
✓ server/test/purchase-weeks.test.ts (4 tests) 4ms
Test Files  1 passed (1)
     Tests  4 passed (4)
退出码 0
```

### Slice 2 — additive table 与 V1.3 幂等回填

RED 命令：`npm test -- --run server/test/database-weekly-archives.test.ts`

```text
❯ server/test/database-weekly-archives.test.ts (1 test | 1 failed) 378ms
  × weekly purchase archive migration > adds only the archive table and idempotently backfills eligible V1.3 rows without changing legacy data 378ms
    → Cannot read properties of undefined (reading 'sql')
Test Files  1 failed (1)
     Tests  1 failed (1)
退出码 1
```

GREEN 命令：`npm test -- --run server/test/database-weekly-archives.test.ts`

```text
✓ server/test/database-weekly-archives.test.ts (1 test) 429ms
  ✓ weekly purchase archive migration > adds only the archive table and idempotently backfills eligible V1.3 rows without changing legacy data 428ms
Test Files  1 passed (1)
     Tests  1 passed (1)
退出码 0
```

### Slice 3 — 审批事务内原子归档

RED 命令：`npm test -- --run server/test/purchase-archive-membership.test.ts`

```text
❯ server/test/purchase-archive-membership.test.ts (2 tests | 2 failed) 716ms
  × approval-time weekly archive membership > archives only approved normal nonhazardous requests using their successful decision time 424ms
    → expected [] to deeply equal [ { purchase_id: 1, …(2) } ]
  × approval-time weekly archive membership > rolls back approval, audit, and notifications when archive insertion fails 291ms
    → expected 200 to be 500 // Object.is equality
Test Files  1 failed (1)
     Tests  2 failed (2)
退出码 1
```

GREEN 命令：`npm test -- --run server/test/purchase-archive-membership.test.ts`

```text
✓ server/test/purchase-archive-membership.test.ts (2 tests) 794ms
  ✓ approval-time weekly archive membership > archives only approved normal nonhazardous requests using their successful decision time 491ms
  ✓ approval-time weekly archive membership > rolls back approval, audit, and notifications when archive insertion fails 302ms
Test Files  1 passed (1)
     Tests  2 passed (2)
退出码 0
```

### Slice 4–5 — weeks API 与 current/specified normal catalog

RED 命令：`npm test -- --run server/test/purchase-weekly-api.test.ts`

```text
❯ server/test/purchase-weekly-api.test.ts (4 tests | 4 failed) 1161ms
  × weekly normal purchase catalog APIs > always returns an empty current week and permits only normal/super admins 397ms
    → expected 404 to be 403 // Object.is equality
  × weekly normal purchase catalog APIs > returns descending archived weeks with approved and purchased statistics 237ms
    → Unexpected token '<', "<!DOCTYPE "... is not valid JSON
  × weekly normal purchase catalog APIs > serves current or specified archived membership, retaining purchased and excluding urgent/hazardous rows 298ms
    → expected undefined to deeply equal { weekStart: '2026-08-24', …(2) }
  × weekly normal purchase catalog APIs > rejects non-Mondays, impossible/loose dates, and repeated week queries with a Chinese 400 229ms
    → expected 200 to be 400 // Object.is equality
Test Files  1 failed (1)
     Tests  4 failed (4)
退出码 1
```

GREEN 命令：`npm test -- --run server/test/purchase-weekly-api.test.ts`

```text
✓ server/test/purchase-weekly-api.test.ts (4 tests) 1293ms
Test Files  1 passed (1)
     Tests  4 passed (4)
退出码 0
```

### Slice 6 — 前端周选择器、统计与 tab 可见性

RED 命令：`npm test -- --run client/src/purchase-weekly-ui.test.tsx`

```text
FAIL  client/src/purchase-weekly-ui.test.tsx [ client/src/purchase-weekly-ui.test.tsx ]
Error: Cannot find module './purchase-weekly-ui.js'
Test Files  1 failed (1)
     Tests  no tests
退出码 1
```

GREEN 命令：`npm test -- --run client/src/purchase-weekly-ui.test.tsx client/src/purchase-view.test.tsx client/src/purchase-tasks-ui.test.tsx`

```text
✓ client/src/purchase-view.test.tsx (5 tests) 4ms
✓ client/src/purchase-weekly-ui.test.tsx (4 tests) 8ms
✓ client/src/purchase-tasks-ui.test.tsx (6 tests) 29ms
Test Files  3 passed (3)
     Tests  15 passed (15)
退出码 0
```

### Slice 7 — acceptance 跨周与 purchased retention

RED 命令：`npm run acceptance`

```text
PASS dangerous-goods routing: normal/urgent catalogs and hazardous buyer queue
AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:

true !== false

actual: true
expected: false
退出码 1
```

额外 purchased-retention RED 命令：`npm test -- --run server/test/purchased.test.ts`

```text
❯ server/test/purchased.test.ts (2 tests | 1 failed) 1089ms
  × approved to purchased transition > routes approval tasks, broadcasts completion, notifies the applicant, audits it, and removes it only from active queues 430ms
    → expected [ 1 ] to not include 1
Test Files  1 failed (1)
     Tests  1 failed | 1 passed (2)
退出码 1
```

GREEN 命令：`npm run acceptance`

```text
PASS health: empty in-memory SQLite database returns 200
PASS roles: five demo logins and server-side 403/200 authorization
PASS registration: strict member-only hashed account, transactional session/audit/notification, cookie auto-login
PASS inventory/realtime: inbound, cross-owner move, invalid shelf, discard, two Socket.IO clients
PASS proxy inbound: pending scopes, authorization/version conflicts, atomic approval, reject/withdraw, realtime
PASS purchase state machine: normal/urgent/hazardous, approve/defer/revise/reject/withdraw, forbidden urgent approval
PASS purchase tasks: server summaries, role-specific approval/procurement queues, hazardous/nonhazardous routing
PASS dangerous-goods routing: normal/urgent catalogs and hazardous buyer queue
PASS weekly archive rollover: approval membership, current empty week, descending historical statistics
PASS purchased lifecycle: active-queue removal plus cross-week archive and purchased retention
PASS preferences/audit: future category blocked while inventory and immutable public audit remain
ACCEPTANCE OK (30 audit entries verified)
退出码 0
```

### V1.3 正式数据库副本升级

命令：

```text
npm run build:server
node server/dist/server/scripts/verify-weekly-upgrade.js D:\hermes\worktrees\lab-chemical-manager-v1\data\lab-chemical-manager.sqlite
```

输出（源文件只读复制到系统临时目录，升级与二次启动仅作用于副本）：

```text
PASS V1.3 production database copy: 9 legacy tables unchanged; 2 eligible rows backfilled; second open idempotent
退出码 0
```

### V1.4.0 最终验收

```text
npm test: 退出码 0；Test Files 24 passed (24)；Tests 75 passed (75)
npm run lint: 退出码 0
npm run build: 退出码 0；71 modules transformed；client bundle index-CQ0RDwaG.js / index-YyCuLsdp.css
npm run acceptance: 退出码 0；ACCEPTANCE OK (30 audit entries verified)
git diff --check: 退出码 0；无空白错误（仅 LF→CRLF 提示）
package.json / package-lock.json diff: 无输出
bundle required: 采购周次 / 本周 / 历史 — PRESENT
```

## 2026-08-30 — V1.5.0 单层酸柜 C

工作目录：`D:\hermes\worktrees\lab-chemical-manager-v1-5-acid-cabinet`

### Slice 1 — shared cabinet metadata/rules

RED：`npm test -- --run server/test/cabinets.test.ts`

```text
FAIL server/test/cabinets.test.ts
Error: Cannot find module '../../shared/cabinets.js'
Test Files 1 failed (1); Tests no tests; 退出码 1
```

GREEN：`npm test -- --run server/test/cabinets.test.ts`

```text
✓ server/test/cabinets.test.ts (2 tests)
Test Files 1 passed (1); Tests 2 passed (2); 退出码 0
```

### Slice 2 — strict Zod direct/move/proxy/query validation

RED：`npm test -- --run server/test/cabinet-validation.test.ts`

```text
❯ server/test/cabinet-validation.test.ts (2 tests | 2 failed)
expected false to be true
Cannot read properties of undefined (reading 'parse')
Test Files 1 failed (1); Tests 2 failed (2); 退出码 1
```

GREEN：`npm test -- --run server/test/cabinet-validation.test.ts server/test/cabinets.test.ts`

```text
✓ server/test/cabinets.test.ts (2 tests)
✓ server/test/cabinet-validation.test.ts (2 tests)
Test Files 2 passed (2); Tests 4 passed (4); 退出码 0
```

### Slice 3 — V1.4 file SQLite rebuild/rollback/idempotence

RED：`npm test -- --run server/test/database-acid-cabinet.test.ts`

```text
FAIL server/test/database-acid-cabinet.test.ts
Error: Cannot find module '../src/cabinet-migration.js'
Test Files 1 failed (1); Tests no tests; 退出码 1
```

GREEN：`npm test -- --run server/test/database-acid-cabinet.test.ts`

```text
✓ server/test/database-acid-cabinet.test.ts (2 tests)
Test Files 1 passed (1); Tests 2 passed (2); 退出码 0
```

覆盖：10 张业务表逐表 row-count/JSON-SHA；approved `chemical_id` FK；旧 id/version/timestamp；必需索引与额外自定义索引；C1/C2 CHECK；二次打开 schema/行幂等；故障 FK 的 ROLLBACK、foreign_keys 恢复和临时表清理。

### Slice 4 — API C direct/move/proxy

RED：`npm test -- --run server/test/inventory.test.ts server/test/inbound-requests.test.ts`

```text
❯ server/test/inventory.test.ts (4 tests | 1 failed)
  expected 400 to be 200
❯ server/test/inbound-requests.test.ts (6 tests | 1 failed)
  expected false to be true
Test Files 2 failed (2); Tests 2 failed | 8 passed (10); 退出码 1
```

GREEN：`npm test -- --run server/test/inventory.test.ts server/test/inbound-requests.test.ts server/test/cabinet-validation.test.ts`

```text
✓ server/test/cabinet-validation.test.ts (2 tests)
✓ server/test/inventory.test.ts (4 tests)
✓ server/test/inbound-requests.test.ts (6 tests)
Test Files 3 passed (3); Tests 12 passed (12); 退出码 0
```

### Slice 5–6 — three-cabinet UI/forms

RED：`npm test -- --run client/src/App.test.tsx client/src/inventory-forms.test.tsx client/src/inbound-requests-ui.test.tsx`

```text
❯ client/src/inventory-forms.test.tsx (4 tests | 4 failed)
❯ client/src/inbound-requests-ui.test.tsx (5 tests | 1 failed)
❯ client/src/App.test.tsx (8 tests | 1 failed)
Test Files 3 failed (3); Tests 6 failed | 11 passed (17); 退出码 1
```

GREEN：同命令。

```text
✓ client/src/inventory-forms.test.tsx (4 tests)
✓ client/src/inbound-requests-ui.test.tsx (5 tests)
✓ client/src/App.test.tsx (8 tests)
Test Files 3 passed (3); Tests 17 passed (17); 退出码 0
```

Bundle phrase RED（初次审计）：`C · 酸柜` 缺失为连续 token；`单层`、`仅酸性物质` 存在。将完整 label 集中进 cabinet metadata 后 GREEN：

```text
client/dist/assets\index-C8dVfrO-.js:C · 酸柜
client/dist/assets\index-C8dVfrO-.js:单层
client/dist/assets\index-C8dVfrO-.js:仅酸性物质
```

### Slice 7 / final acceptance

Acceptance 扩展在前六个 RED→GREEN 切片之后加入，首次执行即 GREEN（底层行为已由前述切片驱动完成）：

```text
PASS acid cabinet: C1 direct inbound/query, C2 rejection, and bidirectional movement
PASS proxy inbound: C1 approval, C2 rejection, pending scopes, authorization/version conflicts, reject/withdraw, realtime
ACCEPTANCE OK (33 audit entries verified)
```

正式 V1.4 数据库只读源的一致副本验证：

```text
PASS V1.4 production database copy: 10 legacy tables unchanged; FK/index checks passed; C1 chemical/request writes passed; C2 constraints passed; second open idempotent
```

### Final verification

```text
npm test: 退出码 0；Test Files 27 passed (27)；Tests 84 passed (84)
npm run lint: 退出码 0
npm run build: 退出码 0；72 modules transformed；index-C8dVfrO-.js / index-W21ZEktu.css
npm run acceptance: 退出码 0；ACCEPTANCE OK (33 audit entries verified)
verify-acid-cabinet-upgrade: 退出码 0；10 legacy tables unchanged；FK/index/C1/C2/idempotence passed
git diff --check: 退出码 0；无空白错误（仅 LF→CRLF 提示）
package.json / package-lock.json diff: 无输出
未启动或修改端口 3000；未 commit
```

## V1.6 — 邀请码注册（2026-08-30）

按纵向切片逐项先 RED 后 GREEN：

1. 加密/持久化 RED：`registration-invites-storage.test.ts` 因 `registration-invites.js` 不存在而失败；GREEN：2/2（192-bit 格式、SHA-256-only、hint、7 天、V1.5 additive/idempotent/FK/旧表 JSON-SHA）。
2. 生成/列表/撤销 RED：4/4 因 API 404 失败；GREEN：4/4（完整角色矩阵、normal own-only、super all、strict body、审计无明文、权限/状态/version）。
3. 注册消费 RED：7 项中 6 项失败（带邀请码仍 400、并发双方均 400）；GREEN：7/7（missing/invalid/expired/revoked/used、注入、重复用户名、强制中途失败回滚、并发单消费）。
4. 前端 RED：管理模块不存在，注册字段/导航/安全回退失败；GREEN：12/12（必填邀请码、角色 DOM、一次显示/复制、中文状态、列表/撤销 payload、realtime event）。
5. 消费 realtime RED：等待 `registration-invite:changed` 超时；GREEN：注册 COMMIT 后广播安全 used view，不含 code/hash。

最终验证：

```text
npm test: Test Files 30 passed (30); Tests 98 passed (98)
npm run lint: 退出码 0
npm run build: 退出码 0；73 modules transformed；index-CweS2WaA.js / index-DQXGKifk.css
npm run acceptance: 退出码 0；ACCEPTANCE OK (39 audit entries verified)
V1.5 additive fixture: 所有旧表 row-count/JSON-SHA 不变；新表 0 行；二次打开幂等；FK check 空
bundle: 含“邀请码管理 / 邀请码 / 一次性 / 7 天”；无 LSF-<32 chars> 候选码
git diff --check: 退出码 0（仅 LF→CRLF 提示）
package.json / package-lock.json: diff 为空
未启动或修改端口 3000；未访问远程网络；未 commit
```

## 2026-08-30 — V1.7 Phase A 账号不可逆匿名删除

工作目录：`D:\hermes\worktrees\lab-chemical-manager-v1-7-account-modals`

基线/当前 HEAD：`9e343511b9ac2c2940b45f285b541d26aca5cb55`

范围严格限定为 Phase A：`users.deleted_at` additive migration、deleted 排除、超级管理员删除 API、后端测试/acceptance/升级验证；未修改 `client/src` 交互代码。

### Slice 1 — users.deleted_at additive/idempotent

RED：`npm test -- --run server/test/database-account-deletion.test.ts`

```text
server/test/database-account-deletion.test.ts (2 tests | 2 failed)
no such column: deleted_at
expected undefined to match object { name: 'deleted_at', ... }
Test Files 1 failed (1); Tests 2 failed (2)
```

GREEN：同命令。

```text
server/test/database-account-deletion.test.ts (2 tests)
Test Files 1 passed (1); Tests 2 passed (2)
```

覆盖：V1.6 旧 `users` 行原列逐值不变、只追加一个 nullable `deleted_at TEXT`、旧行默认 NULL、新库带列、二次打开幂等。

### Slice 2 — deleted availability exclusions

RED：`npm test -- --run server/test/deleted-user-exclusion.test.ts`

```text
expected 200 to be 401
Test Files 1 failed (1); Tests 1 failed (1)
```

GREEN：`npm test -- --run server/test/deleted-user-exclusion.test.ts server/test/auth.test.ts server/test/inbound-requests.test.ts`

```text
Test Files 3 passed (3); Tests 9 passed (9)
```

覆盖 active=1 但 deleted_at 非 NULL 的防绕过场景：session/me、login、users、members、PATCH、代入库目标、通知收件人全部排除 deleted；历史 JOIN 不排除，以保留匿名历史。

### Slice 3 — DELETE /api/users/:id transaction and guards

RED：`npm test -- --run server/test/account-deletion.test.ts`

```text
server/test/account-deletion.test.ts (4 tests | 4 failed)
expected 404 to be 403
expected 404 to be 200
expected [404, 404] to deeply equal [200, 404]
```

GREEN（加入 stale/concurrent last-super HTTP 覆盖后）：同命令。

```text
server/test/account-deletion.test.ts (5 tests)
Test Files 1 passed (1); Tests 5 passed (5)
```

覆盖：仅 super_admin、self 400、not-found/already-deleted 404、并发陈旧认证下 last-active-super 409、demo/非 demo 成功删除、`BEGIN IMMEDIATE` 串行 double delete、随机唯一墓碑 username、随机 scrypt 密码、active/demo/version/timestamp、session/notification/preference 原子清理、安全 `{id,mode}` realtime、目标 room disconnect、旧 cookie/login/PATCH 失效、管理员创建和邀请码注册复用原 username、删除审计无旧 username/displayName/password/hash。

### Slice 4 — FK/history retention and migration regression

账号删除测试建立 chemical/movement/purchase/inbound/invite/audit 历史后删除引用账号；所有业务行保留，`PRAGMA foreign_key_check` 为空，API 显示 `已删除用户 #<id>` 和随机墓碑 username。

旧 V1.4 migration fixture 首次回归运行按预期 RED：只有 `users` hash 因允许追加的 NULL 列变化；fixture 改为继续 hash 所有旧 users 列，未放宽其他表。

```text
RED: database-acid-cabinet users sha256 mismatch only
GREEN: database account/acid/weekly/invite migration suites — Test Files 4 passed; Tests 7 passed
```

### Acceptance extension

`npm run acceptance` 使用 `listen(0)` 的候选 HTTP，新增账号删除矩阵：guards、清理、随机墓碑、socket event/disconnect、原 username 邀请码重注册、历史/FK、demo/非 demo、并发 double delete。

```text
PASS account deletion: guards, cleanup, random tombstone, safe realtime/disconnect, username reuse, history/FK retention, demo/non-demo, concurrent idempotence
ACCEPTANCE OK (49 audit entries verified)
```

### V1.6 正式数据库只读源副本升级

命令：

```text
node server/dist/server/scripts/verify-account-deletion-upgrade.js D:\hermes\worktrees\lab-chemical-manager-v1\data\lab-chemical-manager.sqlite
```

验证脚本只 `copyFileSync` 到系统临时目录并仅升级副本。首次运行因 Node SQLite PRAGMA 行是 null-prototype、expected 是普通对象而在 harness deepEqual 失败；规范化该 metadata 行后 GREEN：

```text
PASS V1.6 production database copy: 11 tables and 5 users unchanged; nullable deleted_at added once; FK clean; second open idempotent
```

### Final verification

```text
npm test: 退出码 0；Test Files 33 passed (33)；Tests 106 passed (106)，原 98 tests 全保留
npm run lint: 退出码 0
npm run build: 退出码 0；73 modules transformed；index-CweS2WaA.js / index-DQXGKifk.css
npm run acceptance: 退出码 0；ACCEPTANCE OK (49 audit entries verified)
V1.6 production-copy verifier: 退出码 0；11 tables / 5 users unchanged；deleted_at once；FK clean；second open idempotent
git diff --check: 退出码 0（仅工作树 LF→CRLF 提示）
git diff --exit-code -- package.json package-lock.json: 退出码 0；无输出
git diff --exit-code -- client/src: 退出码 0；无输出
HEAD: 9e343511b9ac2c2940b45f285b541d26aca5cb55；未 commit
```

未启动、停止或修改活动端口 3000；所有新增 HTTP 测试/acceptance 使用系统分配临时端口；未操作远程服务。

## 2026-08-30 — V1.7 Phase B 统一应用内操作框

范围严格限定为 Phase B：保留上述 Phase A 服务端匿名删除语义与测试，替换生产 client 的全部原生交互框，补齐账号删除 UI。未修改依赖、lock 或远程服务，未 commit，未访问/停止/修改活动端口 3000。

基线先验：Phase A `npm test` 为 33 files / 106 tests 全绿；初始生产源码审计发现 10 个命中行、14 个原生 `prompt`/`confirm` 调用表达式。

### Slice 1 — ActionDialog / Modal 基础

RED：`npm test -- --run client/src/action-dialog.test.tsx`

```text
Cannot find module './action-dialog.js'
Test Files 1 failed (1)
```

GREEN：共享 `ActionDialog` 使用现有 `Modal`，提供唯一 ARIA title/description、真实 form submit、busy/error/danger/disabled、Enter 提交、Shift+Enter 换行、IME composing 防误提交。`Modal` 增加初始焦点、Tab/Shift+Tab containment、Escape、focus restore 和 busy-safe close。

```text
client/src/action-dialog.test.tsx (3 tests)
Test Files 1 passed (1); Tests 3 passed (3)
```

### Slice 2 — 药品废弃与代入库

RED：`npm test -- --run client/src/inventory-action-dialogs.test.tsx`

```text
Cannot find module './inventory-action-dialogs.js'
Test Files 1 failed (1)
```

GREEN：`ChemicalDiscardDialog` 显示药品/位置、可选 500 字原因、危险确认；`InboundRequestActionDialog` 在 InventoryView 与 NotificationsView 共用，显示申请/发起人/药品/位置并覆盖同意、拒绝、撤销。API route、comment normalization、version payload 保持不变。

```text
npm test -- --run client/src/inventory-action-dialogs.test.tsx client/src/inbound-requests-ui.test.tsx client/src/inventory-forms.test.tsx
Test Files 3 passed (3); Tests 13 passed (13)
```

初次 GREEN 运行只暴露测试 harness 问题：React SSR 输出 `maxLength` 大小写，以及同一个 mock Response body 不能重复消费；修正 harness 后产品断言全绿。

### Slice 3 — 采购六种操作

RED：`npm test -- --run client/src/purchase-action-dialog.test.tsx`

```text
Cannot find module './purchase-action-dialog.js'
Test Files 1 failed (1)
```

GREEN：我的申请和审批/采购任务页共用 `PurchaseActionDialog`；修改用途必填、撤销确认、通过意见可选、推迟/驳回说明必填且 whitespace 前端阻止、已采购显示药品与危险品属性。六条 API route、decision、comment、version 均由测试锁定。

```text
npm test -- --run client/src/purchase-action-dialog.test.tsx client/src/purchase-tasks-ui.test.tsx client/src/purchase-view.test.tsx
Test Files 3 passed (3); Tests 15 passed (15)
```

### Slice 4 — 账号编辑/启停/删除

RED：`npm test -- --run client/src/account-action-dialog.test.tsx`

```text
Cannot find module './account-action-dialog.js'
Test Files 1 failed (1)
```

GREEN：编辑框包含姓名、四个既有中文角色 label、可选新密码与确认；空密码不发送，非空密码至少 10 字且两次一致。启用/停用均确认；删除框说明不可逆匿名化与历史保留，username 大小写/空格完全一致才启用危险提交。DELETE 无 body，成功文案为“账号已删除”，当前登录账号行无删除 DOM。

```text
npm test -- --run client/src/account-action-dialog.test.tsx client/src/role-labels.test.tsx client/src/App.test.tsx
Test Files 3 passed (3); Tests 15 passed (15)
```

### Slice 5 — 邀请码撤销

RED：既有 invite suite 新增渲染断言后，`InviteRevokeDialog` 为 undefined，4 项中 1 项失败。

GREEN：active invite 的撤销按钮只打开危险 `ActionDialog`，继续复用既有 versioned revoke helper。

```text
npm test -- --run client/src/invite-management.test.tsx
Test Files 1 passed (1); Tests 4 passed (4)
```

### Native-dialog guard 与生产 bundle

新增 `native-dialog-guard.test.tsx` 递归扫描所有非测试生产 client TS/TSX。最终双重审计：

```text
production source native dialog calls: 0
production bundle index-CqEUvjk4.js native dialog calls: 0
bundle required modal phrases: 11/11
```

Bundle 命中文案包括：废弃原因、同意/拒绝说明、审批意见、推迟/驳回说明、新密码、确认新密码、确认删除、账号已删除、撤销邀请码。

### 隔离候选 UI 验收

构建后使用系统选择的 `60411` 端口和全新临时 SQLite；未连接端口 3000。通过浏览器实际检查：

- 废弃、代入库同意/拒绝/撤销（库存与消息复用）、采购六操作、账号编辑/启停/删除、邀请码撤销均为 `role=dialog`，每一步 `getJsDialog()` 均为空。
- 四个账号角色 label 精确；两次新密码不一致显示 inline alert；用途/推迟 whitespace 通过 Enter 提交时被前端阻止。
- 删除确认初始/错误大小写 disabled，精确 `member-a` enabled；当前 `@teacher` 行删除按钮 count=0；未在浏览器点击最终删除。
- 初验发现字段型 dialog 初始焦点落在关闭按钮；共享 Modal fallback selector 修复后初始焦点为首个 textarea/input。
- 无字段 dialog 的 Shift+Tab 从关闭按钮 wrap 到确认按钮，Tab wrap 回关闭按钮；Escape 后 dialog count=0；console warn/error=[]。

实际删除/账号安全语义由候选 HTTP acceptance 覆盖，浏览器验收不执行破坏性最终确认。

### Final verification

```text
npm test: 退出码 0；Test Files 38 passed (38)；Tests 124 passed (124)，原 Phase A 106 tests 全保留
npm run lint: 退出码 0
npm run build: 退出码 0；77 modules transformed；index-CqEUvjk4.js / index-DQ3Tsmpa.css
npm run acceptance: 退出码 0；ACCEPTANCE OK (49 audit entries verified)
V1.6 production-copy verifier: 退出码 0；11 tables / 5 users unchanged；deleted_at once；FK clean；second open idempotent
```

清理 blocker：候选进程已停止且 60411 无 listener；浏览器 tab 已关闭。命令安全策略拒绝删除 workspace 外已核验的临时目录，故以下 disposable fixture 仍留在系统 temp（仅 `candidate.sqlite`，114688 bytes，可安全手工删除）：

```text
C:\Users\22808\AppData\Local\Temp\lab-chemical-manager-phase-b-e88b144268ab4b2789ee70b2496567cd
```

## 2026-08-31 — V1.8 Phase A 密码修改与恢复后端

范围严格限定为 Phase A：新增 additive/idempotent `password_reset_requests`、公开密码查询/原密码修改/申请/申诉/批准后重置 API、normal/super 管理员专用队列和审批、消息/公开审计/实时失效信号。未实现登录七阶段 wizard、消息审批 Modal、危险品角色/矩阵或任何性能项；未修改依赖/lock，未 commit，未访问或操作活动端口 3000/远程服务。

安全边界：姓名只定位 active 且未删除的候选账号；申请生成 32-byte 随机 token，SQLite 只存 SHA-256，浏览器 Cookie 为 `HttpOnly; SameSite=Lax; Path=/; Expires=7天` 并按 `cookieSecure` 加 `Secure`。无原密码重置同时绑定 token hash、user、approved、version 和未过期条件。公开申请/申诉审计明确记录 `identityVerified=false`；`password-reset-request:changed` 只广播 `id/status/version/updatedAt`，不广播身份、申诉、审批内容或 token/hash。

### Slice 1 — additive/idempotent schema 与 unresolved 唯一性

RED：`npm test -- --run server/test/database-password-recovery.test.ts`

```text
server/test/database-password-recovery.test.ts (2 tests | 2 failed)
expected [] to deeply equal password_reset_requests columns
expected [] to have a length of 6
```

GREEN：同命令。

```text
Test Files 1 passed (1); Tests 2 passed (2)
```

覆盖 13 列、user/reviewer FK、token hash UNIQUE/CHECK、status CHECK、三个查询索引和 unresolved partial unique index；resolved 后允许新申请。合成 V1.7 文件库原 `users`/marker schema 与行逐值不变，首次新增为空，二次打开 schema/rows 完全一致，FK clean。

### Slice 2 — lookup 与 change-with-current

RED：`npm test -- --run server/test/password-recovery-public.test.ts`

```text
server/test/password-recovery-public.test.ts (5 tests | 5 failed)
all public routes returned pre-existing authenticated 401
```

GREEN（含 schema 回归）：

```text
Test Files 2 passed (2); Tests 7 passed (7)
```

覆盖 `verify_current/pending/approved/rejected/appealed`、consumed/expired 回落、无/错 Cookie 隔离其他浏览器申请、active/deleted/0/同名；新密码 >=10/确认一致；不存在姓名与错误原密码相同 generic 401。成功改密原子更新 hash/version、删除全部 sessions、过期所有 unresolved authority、写无密码审计并断开 user room。强制 audit trigger 失败时密码/session/audit 全回滚。

### Slice 3 — request、Cookie、通知与重复/并发

RED：`npm test -- --run server/test/password-recovery-request.test.ts`

```text
server/test/password-recovery-request.test.ts (5 tests | 5 failed)
request route returned pre-existing authenticated 401
```

GREEN：request/public/category focused suites。

```text
Test Files 3 passed (3); Tests 12 passed (12)
```

覆盖 43-char base64url/解码 32 bytes、7天 Expires、HttpOnly/Lax/Path、配置化 Secure（发放与清除）、DB 仅 SHA-256；normal_admin+super_admin `password_reset` 消息、公开审计、私有 notification realtime 和最小 request realtime。0/同名、重复 409、两并发仅 `[201,409]`，每用户仅一 unresolved；创建前旧过期请求变 expired/version+1。通知 trigger 失败时 request/audit/messages 全回滚且无 Set-Cookie。

### Slice 4 — 管理员专用队列与 decision

RED：`npm test -- --run server/test/password-reset-admin.test.ts`

```text
server/test/password-reset-admin.test.ts (5 tests | 5 failed)
missing admin routes returned 404
```

GREEN（与前三个后端 slice 合跑）：

```text
Test Files 3 passed (3); Tests 15 passed (15)
```

覆盖 unauthenticated 401、member/hazard 403、normal/super 200；队列只含未过期 pending/appealed，通知偏好关闭仍不隐藏，返回必要 user/appeal/reviewer 信息且无 token/hash/password。拒绝说明必填，审批写 reviewer/comment/reviewedAt/version、subject notification/audit/realtime；wrong version/state 同一 generic 409，两管理员并发仅一个成功。过期先持久化 expired；通知 trigger 失败时 decision/reviewer/version/audit 全回滚。

### Slice 5 — appeal 与 reset-approved 完整事务

RED：`npm test -- --run server/test/password-recovery-appeal-reset.test.ts`

```text
server/test/password-recovery-appeal-reset.test.ts (7 tests | 7 failed)
appeal/reset routes returned pre-existing authenticated 401
```

GREEN（全部 recovery 后端 slice）：

```text
Test Files 4 passed (4); Tests 22 passed (22)
```

覆盖申诉理由必填/<=1000、仅 matching Cookie + rejected、appealed/version+1、admin notifications/audit/realtime 且采购 task count 不变；无/错 Cookie 相同 generic 401，错状态/过期/重复为 generic 409，并发申诉单赢家。批准后重置验证 matching hash/user/status/version/expiry，原子更新密码、清 sessions、request consumed/consumedAt/version、审计、Cookie 清除和 socket disconnect；无/错 Cookie、非 approved、过期、重用和双并发覆盖。强制 appeal notification/reset audit 失败均验证整体回滚。

### Realtime/identity hardening RED→GREEN

在首次 GREEN 后把 realtime 断言收紧为精确四字段，并要求 public audit 明示未核验身份；运行 request+appeal/reset suites 得到 2 failures（原 payload 仍含 user/reason/review），实现最小事件和 `identityVerified=false` 后：

```text
Test Files 3 passed (3); Tests 17 passed (17)
```

### Acceptance extension

`server/scripts/acceptance.ts` 继续使用 `listen(0)`，新增独立账号覆盖：原密码自由改密；32-byte/hash-only request；同/错浏览器 Cookie；管理员 role/专用队列/decision；拒绝→申诉→批准；批准后仅原 Cookie 重置；旧 sessions/旧密码失效；消息/audit/持久化零明文泄漏；密码请求不进入采购任务。

```text
PASS password recovery: current-password change, HttpOnly hash-only request, cookie isolation, admin queue/decision, appeal, approved reset, session revocation, zero plaintext leakage
ACCEPTANCE OK (61 audit entries verified)
```

### V1.7 正式数据库 staged-copy 升级

源 `D:\hermes\worktrees\lab-chemical-manager-v1\data\lab-chemical-manager.sqlite` 始终只读；显式候选副本先用 V1.7 baseline build 升级，再由新增 verifier 内部复制到系统 temp 并执行 V1.8 upgrade。候选文件验证后已 `git clean -f --` 精确清除，无残留。

```text
PASS V1.7 database copy: 11 legacy tables / 12 rows unchanged; password_reset_requests added empty with 5 indexes; FK clean; second open idempotent
```

### Final verification

```text
focused: 退出码 0；Test Files 7 passed (7)；Tests 28 passed (28)
npm test: 退出码 0；Test Files 43 passed (43)；Tests 148 passed (148)，原 V1.7 124 tests 全保留
npm run lint: 退出码 0
npm run build: 退出码 0；77 modules transformed；index-AAC_056U.js / index-DQ3Tsmpa.css
npm run acceptance: 退出码 0；ACCEPTANCE OK (61 audit entries verified)
V1.7 staged production-copy verifier: 退出码 0；11 tables / 12 rows unchanged；empty table + 5 indexes；FK clean；second open idempotent
git diff --check: 退出码 0（仅工作树 LF→CRLF 提示）
git diff --exit-code -- package.json package-lock.json: 退出码 0；无输出
wizard/hazard/performance scoped-file diff: 退出码 0；无输出
HEAD: 2534d3fcc4037039e64fd8e09270beeab5f0a7a5；未 commit
```

首次 full regression 按预期只暴露 V1.4 migration fixture 把新空表计入“旧业务表”snapshot（42 files/147 tests 已通过、1 fixture failed）；fixture 继续逐表 hash 所有 V1.4 表，仅排除允许的 additive recovery table。修正后五个 migration suites 为 5 files/9 tests 全绿，最终 full 全绿。无 blocker，无候选数据库/进程残留。

## 2026-08-31 — V1.8 Phase B 七阶段 UI、消息审批与危险品两阶段模型

范围严格限定为 Phase B：在 Phase A 后端与安全边界之上实现登录页七阶段修改/恢复/申诉 UI、消息中心专用密码申请队列和应用内通过/拒绝框；修正采购四分类审批矩阵，增加 `pending_hazardous` / `deferred_hazardous`、危险采购人审批导航、角色可见名、阶段通知和编辑后阶段保持。未实现或改动 Phase C 的 realtime 合并、请求拆分/debounce、SQLite WAL/索引、静态缓存、有界查询或性能脚本；未修改依赖/lock，未 commit，未访问或操作活动端口 3000/远程服务。

Phase A 基线先验：

```text
npm test -- --reporter=dot
Test Files 43 passed (43); Tests 148 passed (148)
```

### Slice 1 — 四分类与两阶段服务端矩阵

RED：先新增角色 × 四类申请、初始状态/通知、队列、加急危险两阶段、危险推迟/编辑和旧 normal 危险 deferred 兼容测试；旧实现 5 项全部失败。

```text
npm test -- --run server/test/purchase-approval-matrix-v18.test.ts --reporter=verbose
Test Files 1 failed (1); Tests 5 failed (5)
wrong pending_normal for normal hazardous
normal_admin could approve normal hazardous
normal_admin queue included hazardous work
urgent hazardous became approved directly
hazardous_buyer could not process the hazardous stage
```

在生产实现前继续把修改通知 audience 加入同一 RED suite。首轮 GREEN 后套件共 6 项：

```text
Test Files 1 passed (1); Tests 6 passed (6)
```

覆盖：

- normal 非危险 → `pending_normal`，normal/super；normal 危险 → `pending_hazardous`，hazard/super；所有 urgent → `pending_super`，第一阶段仅 super。
- 16 个“角色 × 申请类别”首个决定组合逐项验证 200/403、状态和 version；尤其 hazard 对尚在 `pending_super` 的加急危险品为 403。
- 加急危险品老师通过只进入 `pending_hazardous`，写 `purchase_hazardous_review_requested`，通知 hazard+super，且无 `待采购任务`；危险复核通过后才 approved/通知申请人/创建危险采购任务。
- 危险复核推迟 → `deferred_hazardous`；编辑 → `pending_hazardous`，不重走老师阶段；普通/加急非危险编辑分别回原 normal/super 阶段；兼容旧 normal 危险 `deferred`。
- normal/hazard/super 审批队列与 summary 精确；创建和修改的四类 notification audience/category 精确；采购完成权限未变。

最终 diff 审核又识别出一个 mutation 绕过候选：普通危险品在 `pending_hazardous` 时若把 requestType 改成 urgent，不能沿用尚未经过老师的危险复核阶段。先补 focused RED：

```text
npm test -- --run server/test/purchase-approval-matrix-v18.test.ts -t "cannot gain urgent" --reporter=verbose
expected pending_super; received pending_hazardous
Tests 1 failed | 6 skipped
```

GREEN：只有“原请求已经是 urgent 且已经到达危险复核”的编辑才保持第二阶段；normal → urgent 必须回 `pending_super`，hazard 为 403，老师通过后才再进 `pending_hazardous`。

```text
Test Files 1 passed (1); Tests 7 passed (7)
```

### Slice 2 — 登录页七阶段 UI

RED：

```text
npm test -- --run client/src/password-recovery-ui.test.tsx --reporter=verbose
Cannot find module './password-recovery-ui.js'
Test Files 1 failed (1)
```

GREEN：`PasswordRecoveryFlow` 复用 Phase A 五条公开 API，并将 lookup 的 `verify_current / pending / appealed / approved / rejected` 映射到浏览器当前 Cookie 对应界面。七阶段渲染测试逐屏锁定允许字段、按钮、required/minLength/maxLength 和等待/拒绝文案；API 测试锁定 exact path/body，并证明 approved reset 与 appeal body 不携带姓名。

```text
client/src/password-recovery-ui.test.tsx (4 tests)
```

登录默认页只有“修改密码”入口，不预渲染申请/申诉控件；自由修改成功与批准后重置成功均回登录并显示成功提示。申请页明确人工核验和同浏览器限制；pending/appealed 共用只读等待页；rejected 才能进入 1000 字申诉页。

### Slice 3 — 消息中心专用密码审批队列/Modal

RED：

```text
npm test -- --run client/src/password-reset-admin-ui.test.tsx --reporter=verbose
Cannot find module './password-reset-admin-ui.js'
Test Files 1 failed (1)
```

GREEN：

```text
Test Files 1 passed (1); Tests 5 passed (5)
```

覆盖 normal/super 可见、member/hazard 不加载；pending 显示“密码修改申请”、appealed 显示“密码修改申诉”和理由；队列为空仍独立显示，因而不受个人通知类别/阅读筛选或 preference 影响。通过说明可选、拒绝说明必填并阻止 whitespace；应用内 `ActionDialog` 展示人工身份核验警告、user/version，提交 exact decision/comment/version，DOM/payload 无 token/hash。`password-reset-request:changed` 已加入 client revision invalidation；主导航无密码任务项。

### Slice 4 — 危险审批前端状态/导航/角色名

RED：

```text
npm test -- --run client/src/purchase-approval-ui-v18.test.tsx --reporter=verbose
Test Files 1 failed (1); Tests 5 failed (5)
```

失败点分别为缺少 client 角色/阶段矩阵、缺少“危险品复核”阶段标签、缺少两个新状态、hazard 无待审批导航/旧角色名、缺少 password-reset realtime invalidation。GREEN 后 5/5；连同既有 UI 回归：

```text
Test Files 8 passed (8); Tests 33 passed (33)
```

审批页按钮按 persisted stage + role 再过滤（服务端仍是安全边界）；`pending_hazardous` / `deferred_hazardous` 行明确标成“危险品复核”，不会显示为老师加急审批。`hazardous_buyer` 内部枚举保持不变，可见名改为“审批与危险采购人”，左侧同时显示待审批/待采购，但仍无邀请码或密码重置栏目。

### Acceptance / production bundle

`server/scripts/acceptance.ts` 保持 in-memory SQLite + `listen(0)`，新增/修正：四类初始状态和通知 audience、normal/hazard/super 队列、hazard 对 urgent first-stage 403、老师通过后无采购任务、hazard+super 危险复核通知、`deferred_hazardous` 编辑回第二阶段、危险复核最终通过才创建采购任务、两阶段 audit 保留。

```text
PASS purchase state machine: four-class matrix, super-only urgent first stage, hazardous second-stage defer/edit/approve, reject/withdraw
ACCEPTANCE OK (64 audit entries verified)
```

production build 为 79 modules；bundle 同时包含七个阶段标题、“提交申诉并申请”、“密码修改审批/申诉”、“危险品复核”和“审批与危险采购人”。生产 client 原生 prompt/confirm/alert 调用为 0。

### Final verification

```text
npm test: 退出码 0；Test Files 47 passed (47)；Tests 169 passed (169)，Phase A 基线 148 tests 全保留
npm run lint: 退出码 0
npm run build: 退出码 0；79 modules transformed；index-BpoPTBGQ.js / index-BR7tbcGd.css
npm run acceptance: 退出码 0；ACCEPTANCE OK (64 audit entries verified)
V1.7 staged production-copy verifier: 退出码 0；11 legacy tables / 12 rows unchanged；empty recovery table + 5 indexes；FK clean；second open idempotent
production bundle: 12/12 required Phase B phrases；production native dialog calls 0
git diff --check: 退出码 0（仅工作树 LF→CRLF 提示）
git diff --exit-code -- package.json package-lock.json: 退出码 0；无依赖/lock 改动
Phase C implementation marker scan: none
HEAD: 2534d3fcc4037039e64fd8e09270beeab5f0a7a5；未 commit
```

所有 HTTP test/acceptance 继续使用系统分配端口，未访问、停止或修改活动端口 3000；未启动候选常驻进程，无临时数据库/进程需要清理。无 blocker。

## 2026-08-31 — V1.8 Phase C 2C/4T/6GB 性能优化

范围严格限定为 SPEC C1–C6；Phase A+B 基线先完整复跑：47 files / 169 tests 全通过。没有新增依赖、没有 lockfile/commit/远程/活动 3000 操作，所有 HTTP 与 benchmark 均监听系统分配端口。

### C1 — realtime burst coalescing / authoritative unread

RED 先锁定 50–100 ms 窗口、20 次调度只刷新一次和 cleanup 取消 timer；旧模块缺少 scheduler：

```text
client/src/realtime-events.test.tsx
2 failed | 1 passed
TypeError: createRevisionScheduler is not a function
```

GREEN 使用 75 ms single-pending-timer scheduler。所有 entity/audit/notification/read/preference Socket 事件只调用 scheduler；cleanup 同时 cancel timer 和关闭 Socket。未读数不再 `+1`，而在合并后的 revision 上重新请求服务端计数。

```text
Test Files 2 passed (2); Tests 11 passed (11)
20-event transaction burst -> one refresh; cleanup -> zero refresh
```

### C2 — inventory request plan / debounce / stale response

RED：

```text
Cannot find module './inventory-requests.js'
Test Files 1 failed (1)
```

GREEN：搜索输入固定 250 ms debounce；search plan 只有编码后的 `/chemicals?search=`，revision plan 才含 members/incoming/mine。chemical 与 supporting 两组各自取消旧 `AbortController`，并以 current gate 阻止忽略 abort 的旧响应写回；effect cleanup 同样取消请求/定时器。

```text
client/src/inventory-requests.test.tsx: 3 passed
request-planning/inventory focused regression: 3 files / 12 tests passed
```

### C3 — file SQLite configuration / additive index

真实临时 legacy 文件库 RED：journal mode 为 `delete`，且 memory/file 均缺少 `idx_audit_logs_created`（2 failed）。GREEN 后文件连接依次安装 5000 ms busy timeout、WAL、NORMAL；memory 仍为 `journal_mode=memory`。原 users/audit 行逐值不变，foreign_keys=1、`foreign_key_check=[]`，新索引存在。

```text
performance-database + password-recovery migration + acid-cabinet migration
Test Files 3 passed (3); Tests 6 passed (6)
file: journal_mode=wal, synchronous=1, busy_timeout=5000
legacy rows unchanged; FK clean; memory compatible
```

Phase B 已完成并保留 V1.7 staged production-copy 结果（11 legacy tables / 12 rows unchanged；empty recovery table + 5 indexes；FK clean；second open idempotent）。Phase C 没有重新打开活动源库；无参数调用 verifier 被其 usage assertion 在任何 DB I/O 前拒绝，不计作验证，也未触碰活动库。C3 的独立临时 legacy 文件测试覆盖本阶段 PRAGMA/index/行保持变化。

### C4 — static/API/Socket cache headers

临时 client build 的 HTTP RED 首先证明旧系统忽略 test dist 且无所需 header。首次实现又由测试识别出 Engine.IO 自带 `no-store` 与大小写不同的附加 header 合并为 `no-store, no-store`；统一覆盖小写 header 后 GREEN：

```text
/assets/app-a1b2c3.js -> public,max-age=31536000,immutable
/, /index.html, /inventory/deep-link -> no-cache
/api/health, Socket.IO polling -> no-store
Test Files 1 passed (1); Tests 1 passed (1)
```

### C5 — bounded lists / complete task semantics

RED 高容量测试：audit 原本已正确 500/id DESC；purchases all 返回 520 而不是 500；notifications 列表的 unreadCount 误取展示窗口 500 而不是真实 510。

```text
Test Files 1 failed (1); Tests 2 failed | 1 passed (3)
```

GREEN 后 audit 与 purchases all/mine 都最多 500 且 ID 倒序；notifications 展示仍为 500，但 list 和专用 endpoint 共用独立 SQL COUNT。审批任务 520 条、加急目录 505 条均完整返回，明确不截断任务/目录业务语义。

```text
bounded lists + purchase tasks + routing
Test Files 3 passed (3); Tests 7 passed (7)
```

### C6 — dependency-free benchmark / thresholds

RED 从不存在的 benchmark module 开始。GREEN contract 锁定至少 1000 audits / 500 purchases、100 health runs、20 并发、nearest-rank p50/p95、严格 p95<200 ms 与 RSS<250 MB；等于阈值即失败，任一并发错误即失败。脚本不引入 package，在临时 WAL 文件库填充 1200/600 行，异常/成功均关闭 server/DB 并删除 temp 目录。

最终 production build 后当前机器实测（只作回归线，不声称等同目标服务器）：

```text
endpoint    runs  p50 ms  p95 ms  response bytes  rows
health       100    15.24    16.28              15     1
audit         30    15.17    16.07          121113   500
purchases     30    14.64    17.15          192015   500
20 concurrent health: 0 errors, 16.22 ms elapsed
RSS: 93.14 MB
thresholds: PASS (p95 < 200 ms; RSS < 250 MB)
```

### Phase C final verification

```text
npm test: exit 0; Test Files 52 passed (52); Tests 183 passed (183)
npm run lint: exit 0
npm run build: exit 0; 80 modules transformed; index-L4P3XQ5z.js / index-BR7tbcGd.css
npm run acceptance: exit 0; ACCEPTANCE OK (64 audit entries verified)
node server/dist/server/scripts/performance-benchmark.js: exit 0; thresholds passed
git diff --check: exit 0（仅工作树 LF→CRLF 提示）
git diff --exit-code -- package.json package-lock.json: exit 0；无 dependency/lock 改动
Phase C files trailing-whitespace scan: 0 matches
temp benchmark/test directories: 0；本 worktree Node processes: 0
HEAD: 2534d3fcc4037039e64fd8e09270beeab5f0a7a5；未 commit
```

无已知功能 blocker。V1.7 active source 未在 Phase C 重跑是明确的安全边界，不影响独立 legacy migration regression 和已保留的 Phase B staged-copy 证据。

## 2026-09-05 — V1.9.1 全员更正权限与 `qs` 安全升级

基线为 `62bf2e35232271d10394b950334ec2d33cb685d6`。所有 HTTP 测试只使用内存 SQLite 和系统分配临时端口；没有启动或访问端口 3000，也没有访问持久数据库。

### Focused RED — 非归属成员更正 active A1

先只修改 UI/API 测试，生产代码保持不变：

```text
npm test -- client/src/chemical-correction-dialog.test.tsx server/test/inventory-correction.test.ts --reporter=verbose
exit 1
Test Files 2 failed (2)
Tests 4 failed | 9 passed (13)

UI permission matrix:
expected [true, true, true, true, true]
received [true, false, false, false, true]

UI rendered affordance:
non-owner member A1 detail did not contain “更正信息”

API:
Bob PATCH of Alice-owned active A1 expected 200, received 403
all-role A1 matrix first non-owner request expected 200, received 403
```

该 RED 同时证明旧客户端隐藏非归属 member / normal_admin / hazardous_buyer 的按钮，旧服务端拒绝 Bob 对 Alice 所有的 active A1 药品执行更正。其余 focused 回归在 RED 中仍有 9 项通过。

### Pre-update production audit

`npm audit --omit=dev --json` 退出码 1，报告 indirect `qs` 一个 moderate vulnerability（同时命中 GHSA-x5fp-wj9c-mxmx 与 GHSA-4mjr-xmp4-gh2g）；high/critical/low 均为 0。完整原始 JSON 保存在 `docs/npm-audit-v1.9.1-before.json`。

### Minimal GREEN

生产权限变更只有两个逻辑点：服务端删除 owner/super 403 分支；客户端 `canCorrectChemical()` 改为“启用用户且药品 active”。严格 schema、版本检查、no-op 检查、事务内 update + audit、实际 `req.user.id` actor 和 commit 后 emit 均未改动。

```text
npm test -- client/src/chemical-correction-dialog.test.tsx server/test/inventory-correction.test.ts --reporter=verbose
exit 0; Test Files 2 passed (2); Tests 13 passed (13)

npm test -- client/src/chemical-correction-dialog.test.tsx server/test/inventory-correction.test.ts client/src/native-dialog-guard.test.tsx --reporter=verbose
exit 0; Test Files 3 passed (3); Tests 14 passed (14)
```

GREEN 覆盖 Bob 更正 Alice 的 active A1 且审计 actor=`member-b`，member / normal_admin / hazardous_buyer / super_admin 完整角色矩阵，以及未登录 401、discarded 409、严格字段 400、CAS 清空、no-op 400、stale/concurrent 409、审计失败事务回滚和 commit 后 realtime。

### `qs` lockfile-only update

父依赖范围为 Express 5.2.1 的 `qs ^6.14.0` 和 Body Parser 2.3.0 的 `qs ^6.15.2`，均原生接受修复版。执行非 force 的 `npm update qs --package-lock-only --ignore-scripts` 后：

```text
package.json: unchanged
package-lock.json: 1 file changed, 3 insertions(+), 3 deletions(-)
only node_modules/qs version/resolved/integrity changed
6.15.3 -> 6.16.0

npm ci: exit 0; added 229 packages; found 0 vulnerabilities
npm ls express qs --all: exit 0
express@5.2.1 -> qs@6.16.0
express@5.2.1 -> body-parser@2.3.0 -> qs@6.16.0 deduped

npm audit --omit=dev --json: exit 0
info=0, low=0, moderate=0, high=0, critical=0, total=0
```

完整升级后 JSON 保存在 `docs/npm-audit-v1.9.1-after.json`。

### Final verification

```text
npm test: exit 0; Test Files 58 passed (58); Tests 210 passed (210)
npm run lint: exit 0
npm run build: exit 0; 82 modules transformed; index-DL3vd5AJ.js / index-D-tHaa86.css
npm run acceptance: exit 0; ACCEPTANCE OK (72 audit entries verified)
node server/dist/server/scripts/performance-benchmark.js: exit 0
  health p50/p95 15.29/15.94 ms
  audit p50/p95 14.74/16.14 ms; 500 rows
  purchases p50/p95 14.64/16.47 ms; 500 rows
  20 concurrent health: 0 errors; RSS 109.08 MB; thresholds PASS
source native-dialog guard: 0 prompt/confirm calls
production bundle: contains “更正信息”; native prompt/confirm matches 0
git diff --check: exit 0; all 11 changed/untracked files trailing-whitespace matches 0
package.json diff: none; package-lock.json: 3 insertions / 3 deletions, only qs metadata
HEAD: 62bf2e35232271d10394b950334ec2d33cb685d6
```

所有验收与 benchmark 只使用内存或临时数据库和系统分配端口，退出时关闭服务并清理临时数据；未启动、占用或访问端口 3000，未访问任何持久数据库。未 commit，未 push。

### Section 4 RED — 删除登录身份后保留历史姓名

在修改删除实现和 UI 文案前，只更新账号删除与删除 Modal 测试：

```text
npm test -- client/src/account-action-dialog.test.tsx server/test/account-deletion.test.ts --reporter=verbose
exit 1
Test Files 2 failed (2)
Tests 3 failed | 7 passed (10)

users.display_name:
expected “成员甲” / “普通管理员”
received “已删除用户 #4” / “已删除用户 #2”

historical joins (soft assertions):
chemical owner + inbound operator, 2 inventory movement operators,
purchase applicant, inbound requester + target, invite creator, audit actor
all received “已删除用户 #2” instead of “普通管理员”

UI:
delete Modal lacked the new login-removal/name-retention warning and still contained “匿名化”
```

该 RED 直接证明旧删除语义覆盖 `users.display_name`，而所有历史 API 又正确地通过外键 JOIN 同一用户行，因此药品/库存及其他 actor 视图同步退化为“已删除用户 #ID”。

### Section 4 minimal GREEN

生产删除事务仅从 `UPDATE users` 中移除 `display_name` 赋值；随机唯一墓碑 username、不可知随机 scrypt 密码哈希、`active=0`、`demo=0`、`deleted_at/version/updated_at`、会话/个人通知/通知偏好清理均保持。API、实时事件和删除审计 mode 改为 `login_identity_removed_display_name_retained`，删除审计摘要和客户端文案同步表达“登录身份删除、历史姓名保留”。未增加列或迁移。

```text
npm test -- client/src/account-action-dialog.test.tsx server/test/account-deletion.test.ts --reporter=verbose
exit 0
Test Files 2 passed (2)
Tests 10 passed (10)
```

GREEN 覆盖：用户行姓名保留；药品归属人/入库操作人、入库与调动 operator、采购申请人、代入库 requester/target、邀请码创建人、公开审计 actor 均显示原姓名；原 username/密码/cookie 登录失效，私有状态清空，原 username 可由新账号复用；删除审计不包含原 username、姓名、密码哈希或明文密码；self、last-active-super、not-found/already-deleted、并发 double delete、demo/non-demo、FK 等原保护继续通过。

旧版本已覆盖为“已删除用户 #ID”的 `display_name` 没有可靠恢复来源。本次没有恢复逻辑或数据迁移，不猜测、不自动伪造，既有占位值保持现状。

### Section 4 final verification

下列结果取代上方 Section 1–3 完成时的 final verification 快照：

```text
focused regression (deletion/UI/correction/auth/inbound/native-dialog):
  exit 0; Test Files 9 passed (9); Tests 35 passed (35)
npm ci: exit 0; added 229 packages; found 0 vulnerabilities
npm ls express qs --all: exit 0
  express@5.2.1 -> qs@6.16.0
  express@5.2.1 -> body-parser@2.3.0 -> qs@6.16.0 deduped
npm audit --omit=dev --json: exit 0
  info=0, low=0, moderate=0, high=0, critical=0, total=0
npm test: exit 0; Test Files 58 passed (58); Tests 210 passed (210)
npm run lint: exit 0
npm run build: exit 0; 82 modules transformed; index-BTamVex7.js / index-D-tHaa86.css
npm run acceptance: exit 0; ACCEPTANCE OK (74 audit entries verified)
node server/dist/server/scripts/performance-benchmark.js: exit 0
  health p50/p95 15.49/16.21 ms
  audit p50/p95 15.00/16.80 ms; 500 rows
  purchases p50/p95 14.73/16.91 ms; 500 rows
  20 concurrent health: 0 errors; RSS 93.27 MB; thresholds PASS
production bundle:
  “更正信息”=1, login-removal warning=1, retained-name success=1
  “匿名化”=0, native prompt/confirm calls=0
git diff --check: exit 0
package.json diff: none; package-lock.json: 3 insertions / 3 deletions, only qs metadata
HEAD: 62bf2e35232271d10394b950334ec2d33cb685d6
```

测试、acceptance 和 benchmark 仅使用内存或系统临时目录数据库以及系统分配端口，均在退出时关闭并清理；没有启动、占用或访问端口 3000，没有访问或修改持久/远程数据库。全程单 writer；未 commit，未 push。

### V1.10 RED

Command (TEMP/TMP=.tmp; NO_COLOR=1):

```text
npx vitest run server/test/purchase-approved-withdraw.test.ts server/test/purchases.test.ts server/test/purchased.test.ts server/test/purchase-tasks.test.ts server/test/purchase-weekly-api.test.ts server/test/purchase-archive-membership.test.ts client/src/purchase-approved-withdraw-ui.test.tsx client/src/purchase-tasks-ui.test.tsx client/src/purchase-action-dialog.test.tsx
```

Raw stdout followed by raw stderr:

```text

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-10-approved-withdraw

 ✓ client/src/purchase-action-dialog.test.tsx (4 tests) 27ms
 ❯ client/src/purchase-approved-withdraw-ui.test.tsx (19 tests | 19 failed) 44ms
   × approved withdrawal UI spec 2 > member:false:false exact helper and rendering capabilities 7ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > member:false:true exact helper and rendering capabilities 1ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > member:true:false exact helper and rendering capabilities 0ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > member:true:true exact helper and rendering capabilities 0ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > normal_admin:false:false exact helper and rendering capabilities 0ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > normal_admin:false:true exact helper and rendering capabilities 0ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > normal_admin:true:false exact helper and rendering capabilities 0ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > normal_admin:true:true exact helper and rendering capabilities 0ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > hazardous_buyer:false:false exact helper and rendering capabilities 0ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > hazardous_buyer:false:true exact helper and rendering capabilities 0ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > hazardous_buyer:true:false exact helper and rendering capabilities 0ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > hazardous_buyer:true:true exact helper and rendering capabilities 0ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > super_admin:false:false exact helper and rendering capabilities 0ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > super_admin:false:true exact helper and rendering capabilities 0ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > super_admin:true:false exact helper and rendering capabilities 1ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > super_admin:true:true exact helper and rendering capabilities 1ms
     → (0 , canWithdrawApprovedPurchase) is not a function
   × approved withdrawal UI spec 2 > only approved state gains withdrawal; legacy own actions remain edit/withdraw 9ms
     → expected [ 'purchased' ] to deeply equal [ 'purchased', 'withdraw' ]
   × approved withdrawal UI spec 2 > requires the exact reason field and description only for approved withdrawal 11ms
     → (0 , withdrawReasonRequired) is not a function
   × approved withdrawal UI spec 2 > validates before sending and trims reason; pending/purchased retain version-only bodies 9ms
     → promise resolved "undefined" instead of rejecting
 ❯ client/src/purchase-tasks-ui.test.tsx (6 tests | 2 failed) 62ms
   ✓ purchase task UI > renders explicit server-derived approval and procurement reminders 8ms
   ✓ purchase task UI > matches purchased affordances to hazardous and nonhazardous role permissions 1ms
   × purchase task UI > maps each view to an exact operation capability set 11ms
     → expected [ 'purchased' ] to deeply equal [ 'purchased', 'withdraw' ]
   × purchase task UI > omits the operation column for all/catalog and renders only mode-specific actions elsewhere 32ms
     → expected '<div class="table-wrap"><table><thead…' to contain '撤销'
   ✓ purchase task UI > shows a Chinese submission date after applicant in every table mode and safely handles invalid values 8ms
   ✓ purchase task UI > renders the purchase-type filter only for procurement tasks 1ms
 ✓ server/test/purchases.test.ts (2 tests) 961ms
   ✓ purchase request state machine > lets normal admins decide normal requests while enforcing comments and optimistic versions  438ms
   ✓ purchase request state machine > restricts urgent approval to super admins and owner-only editing/withdrawal  522ms
 ✓ server/test/purchase-archive-membership.test.ts (2 tests) 1029ms
   ✓ approval-time weekly archive membership > archives only approved normal nonhazardous requests using their successful decision time  684ms
   ✓ approval-time weekly archive membership > rolls back approval, audit, and notifications when archive insertion fails  343ms
 ✓ server/test/purchased.test.ts (2 tests) 1274ms
   ✓ approved to purchased transition > enforces hazardous/nonhazardous roles, approved state, and optimistic versions  759ms
   ✓ approved to purchased transition > routes approval tasks, broadcasts completion, notifies the applicant, audits it, and removes it only from active queues  514ms
 ✓ server/test/purchase-weekly-api.test.ts (4 tests) 1454ms
   ✓ weekly normal purchase catalog APIs > always returns an empty current week and permits only normal/super admins  504ms
   ✓ weekly normal purchase catalog APIs > serves current or specified archived membership, retaining purchased and excluding urgent/hazardous rows  367ms
   ✓ weekly normal purchase catalog APIs > rejects non-Mondays, impossible/loose dates, and repeated week queries with a Chinese 400  306ms
 ✓ server/test/purchase-tasks.test.ts (2 tests) 1499ms
   ✓ role-specific purchase task queues > derives approval and procurement summaries from server-side role queries  852ms
   ✓ role-specific purchase task queues > filters procurement tasks by a strictly validated bound request type  646ms
 ❯ server/test/purchase-approved-withdraw.test.ts (28 tests | 23 failed) 13198ms
   × approved withdrawal specification 1 and 3.1 > applicant can withdraw own approved purchase, hazardous=false 608ms
     → expected 400 to be 200 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > applicant can withdraw own approved purchase, hazardous=true 488ms
     → expected 400 to be 200 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {} 452ms
     → expected 409 to be 400 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {"comment":""} 461ms
     → expected '{"error":{"code":"VALIDATION_ERROR","…' to contain '撤销已通过的申请必须填写原因'
   × approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {"comment":" \n "} 466ms
     → expected '{"error":{"code":"VALIDATION_ERROR","…' to contain '撤销已通过的申请必须填写原因'
   × approved withdrawal specification 1 and 3.1 > validates trimmed maximum length and strict schema 518ms
     → expected 400 to be 200 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > member-b hazardous=false => 403 453ms
     → expected 400 to be 403 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > member-b hazardous=true => 403 455ms
     → expected 400 to be 403 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > admin hazardous=false => 200 454ms
     → expected 400 to be 200 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > admin hazardous=true => 403 438ms
     → expected 400 to be 403 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > hazard hazardous=false => 403 450ms
     → expected 400 to be 403 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > hazard hazardous=true => 200 439ms
     → expected 400 to be 200 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > teacher hazardous=false => 200 452ms
     → expected 400 to be 200 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > teacher hazardous=true => 200 452ms
     → expected 400 to be 200 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > terminal purchased returns conflict for owner and other actors 454ms
     → expected 400 to be 409 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > terminal rejected returns conflict for owner and other actors 437ms
     → expected 400 to be 409 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > terminal withdrawn returns conflict for owner and other actors 441ms
     → expected 400 to be 409 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > rejects stale version without audit or notifications 464ms
     → expected 400 to be 409 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > excludes disabled preferences, inactive recipients and self even when owner is a buyer: false 466ms
     → expected 400 to be 200 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > excludes disabled preferences, inactive recipients and self even when owner is a buyer: true 454ms
     → expected 400 to be 200 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: false normal 485ms
     → expected 400 to be 200 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: false urgent 472ms
     → expected 400 to be 200 // Object.is equality
   × approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: true normal 463ms
     → expected 400 to be 200 // Object.is equality
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_normal permission, no reason, audit and notifications  498ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_super permission, no reason, audit and notifications  493ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_hazardous permission, no reason, audit and notifications  483ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy deferred permission, no reason, audit and notifications  504ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy deferred_hazardous permission, no reason, audit and notifications  496ms

 Test Files  3 failed | 6 passed (9)
      Tests  44 failed | 25 passed (69)
   Start at  11:36:18
   Duration  14.37s (transform 633ms, setup 0ms, collect 3.81s, tests 19.55s, environment 1ms, prepare 875ms)

(node:27808) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:35528) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:18028) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:25864) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:28716) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:33412) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | server/test/purchase-archive-membership.test.ts > approval-time weekly archive membership > rolls back approval, audit, and notifications when archive insertion fails
Error: archive failed
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\purchases.ts:251:118
    at transaction (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\database.ts:177:19)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\purchases.ts:244:23
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\http.ts:18:79
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at next (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:157:13)
    at Route.dispatch (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:117:3)
    at handle (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:435:11)
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:295:15 {
  code: 'ERR_SQLITE_ERROR',
  errcode: 1811,
  errstr: 'constraint failed'
}


⎯⎯⎯⎯⎯⎯ Failed Tests 44 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > member:false:false exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > member:false:true exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > member:true:false exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > member:true:true exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > normal_admin:false:false exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > normal_admin:false:true exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > normal_admin:true:false exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > normal_admin:true:true exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > hazardous_buyer:false:false exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > hazardous_buyer:false:true exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > hazardous_buyer:true:false exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > hazardous_buyer:true:true exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > super_admin:false:false exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > super_admin:false:true exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > super_admin:true:false exact helper and rendering capabilities
 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > super_admin:true:true exact helper and rendering capabilities
TypeError: (0 , canWithdrawApprovedPurchase) is not a function
 ❯ client/src/purchase-approved-withdraw-ui.test.tsx:18:14
     16|       const item = { ...purchase, hazardous }; const userId = own ? 4 …
     17|       const allowed = own || buyers[hazardous ? 'hazardous' : 'normal'…
     18|       expect(canWithdrawApprovedPurchase(role, item, userId)).toBe(all…
       |              ^
     19|       expect(actions(render('mine', role, userId, item))).toEqual(own …
     20|       expect(actions(render('procurement', role, userId, item))).toEqu…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/44]⎯

 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > only approved state gains withdrawal; legacy own actions remain edit/withdraw
AssertionError: expected [ 'purchased' ] to deeply equal [ 'purchased', 'withdraw' ]

- Expected
+ Received

  [
    "purchased",
-   "withdraw",
  ]

 ❯ client/src/purchase-approved-withdraw-ui.test.tsx:27:54
     25|   }
     26|   it('only approved state gains withdrawal; legacy own actions remain …
     27|     expect(purchaseTableCapabilities('procurement')).toEqual(['purchas…
       |                                                      ^
     28|     for (const status of ['pending_normal', 'pending_super', 'pending_…
     29|       const item = { ...purchase, status };

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/44]⎯

 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > requires the exact reason field and description only for approved withdrawal
TypeError: (0 , withdrawReasonRequired) is not a function
 ❯ client/src/purchase-approved-withdraw-ui.test.tsx:39:12
     37|   it('requires the exact reason field and description only for approve…
     38|     const html = renderToStaticMarkup(<PurchaseActionDialog purchase={…
     39|     expect(withdrawReasonRequired(purchase)).toBe(true);
       |            ^
     40|     for (const value of ['', '  ']) expect(purchaseActionValueError('w…
     41|     expect(purchaseActionValueError('withdraw', '理由', purchase)).toBe(…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/44]⎯

 FAIL  client/src/purchase-approved-withdraw-ui.test.tsx > approved withdrawal UI spec 2 > validates before sending and trims reason; pending/purchased retain version-only bodies
AssertionError: promise resolved "undefined" instead of rejecting

- Expected:
Error {
  "message": "rejected promise",
}

+ Received:
undefined

 ❯ client/src/purchase-approved-withdraw-ui.test.tsx:52:65
     50|   it('validates before sending and trims reason; pending/purchased ret…
     51|     const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation…
     52|     await expect(submitPurchaseAction(purchase, 'withdraw', ' ')).reje…
       |                                                                 ^
     53|     await submitPurchaseAction(purchase, 'withdraw', '  不再需要  ');
     54|     await submitPurchaseAction({ ...purchase, status: 'pending_normal'…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[4/44]⎯

 FAIL  client/src/purchase-tasks-ui.test.tsx > purchase task UI > maps each view to an exact operation capability set
AssertionError: expected [ 'purchased' ] to deeply equal [ 'purchased', 'withdraw' ]

- Expected
+ Received

  [
    "purchased",
-   "withdraw",
  ]

 ❯ client/src/purchase-tasks-ui.test.tsx:36:54
     34|     expect(purchaseTableCapabilities('mine')).toEqual(['edit', 'withdr…
     35|     expect(purchaseTableCapabilities('approvals')).toEqual(['approved'…
     36|     expect(purchaseTableCapabilities('procurement')).toEqual(['purchas…
       |                                                      ^
     37|   });
     38|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[5/44]⎯

 FAIL  client/src/purchase-tasks-ui.test.tsx > purchase task UI > omits the operation column for all/catalog and renders only mode-specific actions elsewhere
AssertionError: expected '<div class="table-wrap"><table><thead…' to contain '撤销'

Expected: "撤销"
Received: "<div class="table-wrap"><table><thead><tr><th>药品</th><th>申请人</th><th>提交日期</th><th>类型</th><th>状态</th><th>用途 / 意见</th><th>操作</th></tr></thead><tbody><tr><td><strong>乙腈</strong><small>HPLC 4L</small></td><td>成员甲</td><td>2026/8/30 16:00</td><td>普通</td><td><span class="badge status-approved">已通过</span></td><td>流动相</td><td><div class="row-actions"><button type="button" class="approve">已采购</button></div></td></tr></tbody></table></div>"

 ❯ client/src/purchase-tasks-ui.test.tsx:59:128
     57|     const procurement = render('procurement', approvedPurchase);
     58|     expect(procurement).toContain('已采购');
     59|     expect(procurement).not.toMatch(/<button[^>]*>通过<\/button>/); expe…
       |                                                                                                                                ^
     60|     const memberProcurement = renderToStaticMarkup(<PurchaseTable purc…
     61|     expect(memberProcurement).not.toContain('撤销');

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[6/44]⎯

 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > applicant can withdraw own approved purchase, hazardous=false
 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > applicant can withdraw own approved purchase, hazardous=true
AssertionError: expected 400 to be 200 // Object.is equality

- Expected
+ Received

- 200
+ 400

 ❯ server/test/purchase-approved-withdraw.test.ts:33:29
     31|   it.each([false, true])('applicant can withdraw own approved purchase…
     32|     const p = await approved(hazardous); const response = await withdr…
     33|     expect(response.status).toBe(200); const result = (await response.…
       |                             ^
     34|     expect(result).toMatchObject({ status: 'withdrawn', version: p.ver…
     35|     expect(result.withdrawnAt).toEqual(expect.any(String)); expect(Num…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[7/44]⎯

 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {}
AssertionError: expected 409 to be 400 // Object.is equality

- Expected
+ Received

- 400
+ 409

 ❯ server/test/purchase-approved-withdraw.test.ts:47:29
     45|   it.each([{}, { comment: '' }, { comment: ' \n ' }])('rejects missing…
     46|     const p = await approved(); const response = await post('member-a'…
     47|     expect(response.status).toBe(400); expect(await response.text()).t…
       |                             ^
     48|     expect((await get('')).purchases.find((item: { id: number }) => it…
     49|     expect(audits(p.id)).toEqual([]); expect(notifications(p.id)).toEq…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[8/44]⎯

 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {"comment":""}
 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {"comment":" \n "}
AssertionError: expected '{"error":{"code":"VALIDATION_ERROR","…' to contain '撤销已通过的申请必须填写原因'

Expected: "撤销已通过的申请必须填写原因"
Received: "{"error":{"code":"VALIDATION_ERROR","message":"Unrecognized key: \"comment\""}}"

 ❯ server/test/purchase-approved-withdraw.test.ts:47:70
     45|   it.each([{}, { comment: '' }, { comment: ' \n ' }])('rejects missing…
     46|     const p = await approved(); const response = await post('member-a'…
     47|     expect(response.status).toBe(400); expect(await response.text()).t…
       |                                                                      ^
     48|     expect((await get('')).purchases.find((item: { id: number }) => it…
     49|     expect(audits(p.id)).toEqual([]); expect(notifications(p.id)).toEq…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[9/44]⎯

 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > validates trimmed maximum length and strict schema
AssertionError: expected 400 to be 200 // Object.is equality

- Expected
+ Received

- 200
+ 400

 ❯ server/test/purchase-approved-withdraw.test.ts:57:76
     55|       expect((await post('member-a', `/${p.id}/withdraw`, { version: p…
     56|     }
     57|     expect((await withdraw('member-a', p, ` ${'字'.repeat(500)} `)).sta…
       |                                                                            ^
     58|   });
     59|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[10/44]⎯

 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > member-b hazardous=false => 403
 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > member-b hazardous=true => 403
 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > admin hazardous=true => 403
 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > hazard hazardous=false => 403
AssertionError: expected 400 to be 403 // Object.is equality

- Expected
+ Received

- 403
+ 400

 ❯ server/test/purchase-approved-withdraw.test.ts:62:109


⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[11/44]⎯

 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > admin hazardous=false => 200
 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > hazard hazardous=true => 200
 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > teacher hazardous=false => 200
 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > teacher hazardous=true => 200
AssertionError: expected 400 to be 200 // Object.is equality

- Expected
+ Received

- 200
+ 400

 ❯ server/test/purchase-approved-withdraw.test.ts:62:109


⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[12/44]⎯

 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > terminal purchased returns conflict for owner and other actors
 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > terminal rejected returns conflict for owner and other actors
 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > terminal withdrawn returns conflict for owner and other actors
AssertionError: expected 400 to be 409 // Object.is equality

- Expected
+ Received

- 409
+ 400

 ❯ server/test/purchase-approved-withdraw.test.ts:73:131
     71|   it.each(['purchased', 'rejected', 'withdrawn'] as const)('terminal %…
     72|     const p = await approved(); ctx.system.db.prepare('UPDATE purchase…
     73|     for (const actor of ['member-a', 'member-b', 'teacher']) { const r…
       |                                                                                                                                   ^
     74|     expect(audits(p.id)).toEqual([]); expect(notifications(p.id)).toEq…
     75|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[13/44]⎯

 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > rejects stale version without audit or notifications
AssertionError: expected 400 to be 409 // Object.is equality

- Expected
+ Received

- 409
+ 400

 ❯ server/test/purchase-approved-withdraw.test.ts:78:29
     76|   it('rejects stale version without audit or notifications', async () …
     77|     const p = await approved(); const response = await withdraw('membe…
     78|     expect(response.status).toBe(409); expect(await response.text()).t…
       |                             ^
     79|     expect(audits(p.id)).toEqual([]); expect(notifications(p.id)).toEq…
     80|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[14/44]⎯

 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > excludes disabled preferences, inactive recipients and self even when owner is a buyer: false
 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > excludes disabled preferences, inactive recipients and self even when owner is a buyer: true
AssertionError: expected 400 to be 200 // Object.is equality

- Expected
+ Received

- 200
+ 400

 ❯ server/test/purchase-approved-withdraw.test.ts:83:47
     81|   it.each([false, true])('excludes disabled preferences, inactive reci…
     82|     const owner = hazardous ? 'hazard' : 'admin'; const p = await appr…
     83|     expect((await withdraw(owner, p)).status).toBe(200);
       |                                               ^
     84|     expect(notifications(p.id).map(row => row.username)).toEqual(['tea…
     85|     for (const mode of ['preference', 'inactive']) {

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[15/44]⎯

 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: false normal
 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: false urgent
 FAIL  server/test/purchase-approved-withdraw.test.ts > approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: true normal
AssertionError: expected 400 to be 200 // Object.is equality

- Expected
+ Received

- 200
+ 400

 ❯ server/test/purchase-approved-withdraw.test.ts:96:52
     94|     const p = await approved(hazardous, requestType); const actor = ha…
     95|     const before = await get('/tasks/summary', actor); const weeksBefo…
     96|     expect((await withdraw('member-a', p)).status).toBe(200);
       |                                                    ^
     97|     expect((await get('/tasks/summary', actor)).procurementCount).toBe…
     98|     for (const path of ['/tasks/procurement', '/catalog/urgent', '/cat…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[16/44]⎯


```

Exit code: 1

### V1.10 GREEN

Command (TEMP/TMP=.tmp; NO_COLOR=1):

```text
npx vitest run server/test/purchase-approved-withdraw.test.ts server/test/purchases.test.ts server/test/purchased.test.ts server/test/purchase-tasks.test.ts server/test/purchase-weekly-api.test.ts server/test/purchase-archive-membership.test.ts client/src/purchase-approved-withdraw-ui.test.tsx client/src/purchase-tasks-ui.test.tsx client/src/purchase-action-dialog.test.tsx
```

Raw stdout followed by raw stderr:

```text

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-10-approved-withdraw

 ✓ client/src/purchase-action-dialog.test.tsx (4 tests) 17ms
 ✓ client/src/purchase-tasks-ui.test.tsx (6 tests) 36ms
 ✓ client/src/purchase-approved-withdraw-ui.test.tsx (19 tests) 104ms
 ✓ server/test/purchases.test.ts (2 tests) 904ms
   ✓ purchase request state machine > lets normal admins decide normal requests while enforcing comments and optimistic versions  418ms
   ✓ purchase request state machine > restricts urgent approval to super admins and owner-only editing/withdrawal  485ms
 ✓ server/test/purchase-archive-membership.test.ts (2 tests) 907ms
   ✓ approval-time weekly archive membership > archives only approved normal nonhazardous requests using their successful decision time  591ms
   ✓ approval-time weekly archive membership > rolls back approval, audit, and notifications when archive insertion fails  315ms
 ✓ server/test/purchased.test.ts (2 tests) 1250ms
   ✓ approved to purchased transition > enforces hazardous/nonhazardous roles, approved state, and optimistic versions  716ms
   ✓ approved to purchased transition > routes approval tasks, broadcasts completion, notifies the applicant, audits it, and removes it only from active queues  533ms
 ✓ server/test/purchase-weekly-api.test.ts (4 tests) 1405ms
   ✓ weekly normal purchase catalog APIs > always returns an empty current week and permits only normal/super admins  513ms
   ✓ weekly normal purchase catalog APIs > serves current or specified archived membership, retaining purchased and excluding urgent/hazardous rows  344ms
 ✓ server/test/purchase-tasks.test.ts (2 tests) 1469ms
   ✓ role-specific purchase task queues > derives approval and procurement summaries from server-side role queries  840ms
   ✓ role-specific purchase task queues > filters procurement tasks by a strictly validated bound request type  628ms
 ✓ server/test/purchase-approved-withdraw.test.ts (28 tests) 13836ms
   ✓ approved withdrawal specification 1 and 3.1 > applicant can withdraw own approved purchase, hazardous=false  532ms
   ✓ approved withdrawal specification 1 and 3.1 > applicant can withdraw own approved purchase, hazardous=true  480ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {}  487ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {"comment":""}  469ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {"comment":" \n "}  455ms
   ✓ approved withdrawal specification 1 and 3.1 > validates trimmed maximum length and strict schema  518ms
   ✓ approved withdrawal specification 1 and 3.1 > member-b hazardous=false => 403  457ms
   ✓ approved withdrawal specification 1 and 3.1 > member-b hazardous=true => 403  470ms
   ✓ approved withdrawal specification 1 and 3.1 > admin hazardous=false => 200  489ms
   ✓ approved withdrawal specification 1 and 3.1 > admin hazardous=true => 403  501ms
   ✓ approved withdrawal specification 1 and 3.1 > hazard hazardous=false => 403  454ms
   ✓ approved withdrawal specification 1 and 3.1 > hazard hazardous=true => 200  442ms
   ✓ approved withdrawal specification 1 and 3.1 > teacher hazardous=false => 200  471ms
   ✓ approved withdrawal specification 1 and 3.1 > teacher hazardous=true => 200  451ms
   ✓ approved withdrawal specification 1 and 3.1 > terminal purchased returns conflict for owner and other actors  470ms
   ✓ approved withdrawal specification 1 and 3.1 > terminal rejected returns conflict for owner and other actors  467ms
   ✓ approved withdrawal specification 1 and 3.1 > terminal withdrawn returns conflict for owner and other actors  495ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects stale version without audit or notifications  481ms
   ✓ approved withdrawal specification 1 and 3.1 > excludes disabled preferences, inactive recipients and self even when owner is a buyer: false  557ms
   ✓ approved withdrawal specification 1 and 3.1 > excludes disabled preferences, inactive recipients and self even when owner is a buyer: true  588ms
   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: false normal  561ms
   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: false urgent  517ms
   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: true normal  526ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_normal permission, no reason, audit and notifications  486ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_super permission, no reason, audit and notifications  486ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_hazardous permission, no reason, audit and notifications  518ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy deferred permission, no reason, audit and notifications  490ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy deferred_hazardous permission, no reason, audit and notifications  516ms

 Test Files  9 passed (9)
      Tests  69 passed (69)
   Start at  11:37:31
   Duration  14.80s (transform 467ms, setup 0ms, collect 3.18s, tests 19.93s, environment 1ms, prepare 800ms)

(node:11180) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:20096) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:24868) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:20464) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:23132) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27264) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | server/test/purchase-archive-membership.test.ts > approval-time weekly archive membership > rolls back approval, audit, and notifications when archive insertion fails
Error: archive failed
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\purchases.ts:279:118
    at transaction (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\database.ts:177:19)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\purchases.ts:272:23
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\http.ts:18:79
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at next (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:157:13)
    at Route.dispatch (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:117:3)
    at handle (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:435:11)
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:295:15 {
  code: 'ERR_SQLITE_ERROR',
  errcode: 1811,
  errstr: 'constraint failed'
}


```

Exit code: 0

### V1.10 lint

Command (TEMP/TMP=.tmp; NO_COLOR=1):

```text
npm run lint
```

Raw stdout followed by raw stderr:

```text

> lab-chemical-manager-v1@1.0.0 lint
> tsc -p server/tsconfig.json --noEmit && tsc -p client/tsconfig.json --noEmit


```

Exit code: 0

### V1.10 full-tests

Command (TEMP/TMP=.tmp; NO_COLOR=1):

```text
npm test
```

Raw stdout followed by raw stderr:

```text

> lab-chemical-manager-v1@1.0.0 test
> vitest run


 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-10-approved-withdraw

 ✓ client/src/chemical-correction-dialog.test.tsx (7 tests) 35ms
 ✓ server/test/database-acid-cabinet.test.ts (2 tests) 837ms
   ✓ V1.4 A/B-only direct V1.9 migration > preserves every legacy business value/FK/index and is idempotent while adding null CAS and all new locations  450ms
   ✓ V1.4 A/B-only direct V1.9 migration > rolls back fully, restores foreign keys, and leaves no temporary tables on a failed check  385ms
 ✓ server/test/database-v19-upgrade.test.ts (3 tests) 1165ms
   ✓ V1.9 storage/CAS schema and populated V1.8 upgrade > preserves every populated V1.8 business row except C→C1 and new null CAS, including history and custom indexes  635ms
   ✓ V1.9 storage/CAS schema and populated V1.8 upgrade > rolls back C/CAS table work and movement rewrites while restoring foreign keys on failure  521ms
 ✓ client/src/App.test.tsx (8 tests) 31ms
 ✓ client/src/password-recovery-ui.test.tsx (4 tests) 18ms
 ✓ server/test/database-password-recovery.test.ts (2 tests) 82ms
 ✓ server/test/purchased.test.ts (2 tests) 1708ms
   ✓ approved to purchased transition > enforces hazardous/nonhazardous roles, approved state, and optimistic versions  1062ms
   ✓ approved to purchased transition > routes approval tasks, broadcasts completion, notifies the applicant, audits it, and removes it only from active queues  645ms
 ✓ client/src/password-reset-admin-ui.test.tsx (5 tests) 50ms
 ✓ server/test/password-recovery-request.test.ts (5 tests) 2097ms
   ✓ public password recovery request > issues a seven-day 32-byte HttpOnly cookie and commits only a digest plus safe admin actions  487ms
   ✓ public password recovery request > adds Secure to both issue and clear cookies only when configured  725ms
   ✓ public password recovery request > rolls back request, audit, and notifications and emits no cookie when a notification insert fails  305ms
 ✓ server/test/password-reset-admin.test.ts (5 tests) 2522ms
   ✓ authenticated password reset request queue > is limited to normal/super admins, independent of preferences, and returns only safe pending/appealed identity data  770ms
   ✓ authenticated password reset request queue > commits approvals/rejections with reviewer, audit, subject notification, realtime, and matching-cookie states  510ms
   ✓ authenticated password reset request queue > requires a rejection explanation and allows exactly one version/state-protected concurrent decision  452ms
   ✓ authenticated password reset request queue > expires an overdue request before rejecting the decision with a generic conflict  415ms
   ✓ authenticated password reset request queue > rolls back the decision and audit when subject notification persistence fails  364ms
 ✓ client/src/purchase-approved-withdraw-ui.test.tsx (19 tests) 93ms
 ✓ server/test/password-recovery-public.test.ts (5 tests) 2661ms
   ✓ public password recovery lookup > returns only the matching browser state and never reveals another browser request  485ms
   ✓ public password recovery lookup > uses only one active non-deleted name match and handles expiry without exposing details  351ms
   ✓ public password change with current password > atomically changes the password, revokes sessions and recovery authority, and writes a secret-free audit  723ms
   ✓ public password change with current password > validates the new password and gives the same generic error for a missing name or wrong current password  464ms
   ✓ public password change with current password > rolls back password and session changes when the audit insert fails  638ms
 ✓ server/test/realtime.test.ts (6 tests) 2861ms
   ✓ authenticated Socket.IO realtime > delivers one committed change to two authenticated clients without refresh  618ms
   ✓ authenticated Socket.IO realtime > broadcasts a committed detail correction to every online user with a summary-only audit event  541ms
   ✓ authenticated Socket.IO realtime > broadcasts inbound request creation and atomic approval changes  441ms
   ✓ authenticated Socket.IO realtime > broadcasts safe invite creation and revocation changes without plaintext  477ms
   ✓ authenticated Socket.IO realtime > broadcasts safe invite consumption after registration commits  520ms
 ✓ client/src/purchase-tasks-ui.test.tsx (6 tests) 40ms
 ✓ server/test/inventory.test.ts (4 tests) 2064ms
   ✓ inventory vertical slice > supports C1 direct inbound, strict C queries, and bidirectional A/B to C moves  583ms
   ✓ inventory vertical slice > persists inbound stock in its shelf with atomic audit and routed messages  416ms
   ✓ inventory vertical slice > locks direct inbound ownership to the authenticated user and rejects legacy owner overrides  482ms
   ✓ inventory vertical slice > moves another member’s chemical, discards without deleting, and rejects invalid shelf data  583ms
 ✓ server/test/inventory-correction.test.ts (6 tests) 3093ms
   ✓ stored chemical detail correction > lets non-owner member Bob correct Alice's active A1 chemical and records Bob as the audit actor  602ms
   ✓ stored chemical detail correction > lets the owner change only detail fields and keeps structured before/after server-side behind a public summary  427ms
   ✓ stored chemical detail correction > allows every authenticated role on active A1 while preserving auth, strict-field, CAS-clearing, and discarded guards  806ms
   ✓ stored chemical detail correction > returns 400 for a normalized no-op and 409 for stale or concurrent versions without extra audits  411ms
   ✓ stored chemical detail correction > commits before broadcasting the existing inventory revision event and exposes no structured audit in realtime  435ms
   ✓ stored chemical detail correction > rolls back the chemical and emits nothing when structured audit persistence fails  410ms
 ✓ server/test/registration.test.ts (7 tests) 3104ms
   ✓ self-service member registration > atomically creates a hashed member, session, public audit, notification, and compatible cookie  535ms
   ✓ self-service member registration > honors super-admin account notification preferences  486ms
   ✓ self-service member registration > rejects confirmation mismatch, role injection, short passwords, and invalid usernames without side effects  349ms
   ✓ self-service member registration > returns a Chinese 409 conflict for a duplicate username  476ms
   ✓ self-service member registration > uses one generic Chinese error for nonexistent, malformed, expired, revoked, and used invitations, while missing/empty codes are 400  470ms
   ✓ self-service member registration > rolls back user, invite, session, audit, and notification when invite consumption fails after user insertion  406ms
   ✓ self-service member registration > allows exactly one of two concurrent registrations to consume a single invitation  381ms
 ✓ client/src/inbound-requests-ui.test.tsx (5 tests) 26ms
 ✓ client/src/account-action-dialog.test.tsx (5 tests) 16ms
 ✓ server/test/password-recovery-appeal-reset.test.ts (7 tests) 3358ms
   ✓ public password recovery appeal > reopens the matching rejected request with safe audit, admin notification, realtime, and no purchase task  550ms
   ✓ public password recovery appeal > validates reason, denies missing/wrong cookies generically, and permits only one appeal transition  406ms
   ✓ public password recovery appeal > expires rejected authority and rolls back a failed notification transaction  307ms
   ✓ public approved password reset > atomically consumes matching approved authority, changes password, revokes sessions, clears cookie, audits, and emits safely  671ms
   ✓ public approved password reset > validates passwords, denies missing/wrong cookies generically, and rejects wrong state or expiry without changing password  455ms
   ✓ public approved password reset > allows one concurrent consumption and rejects token reuse  399ms
   ✓ public approved password reset > rolls back password, sessions, request consumption, and audit together  567ms
 ✓ client/src/purchase-action-dialog.test.tsx (4 tests) 21ms
 ✓ server/test/inbound-requests.test.ts (6 tests) 3468ms
   ✓ proxy inbound create and approval > approves a C1 proxy inbound request and rejects C2 before creating a request  656ms
   ✓ proxy inbound create and approval > creates only a pending request scoped to requester/target, then atomically approves it into stock  666ms
   ✓ proxy inbound create and approval > rejects self-targeting and disabled targets  467ms
   ✓ proxy inbound create and approval > keeps the incoming queue visible when proxy inbound messages are disabled  567ms
   ✓ proxy inbound rejection and withdrawal > lets only the target reject a pending request without creating stock, then notifies and audits  593ms
   ✓ proxy inbound rejection and withdrawal > lets only the requester withdraw a pending request without creating stock, then notifies and audits  516ms
 ✓ client/src/inventory-action-dialogs.test.tsx (4 tests) 27ms
 ✓ client/src/purchase-approval-ui-v18.test.tsx (5 tests) 33ms
 ✓ client/src/inventory-forms.test.tsx (5 tests) 23ms
 ✓ server/test/database-weekly-archives.test.ts (1 test) 457ms
   ✓ weekly purchase archive migration > adds only the archive table and idempotently backfills eligible V1.3 rows without changing legacy data  456ms
 ✓ client/src/invite-management.test.tsx (4 tests) 32ms
 ✓ server/test/registration-invites-api.test.ts (4 tests) 2635ms
   ✓ registration invite generation and scoped listing > enforces the complete role matrix and a strict empty creation body  720ms
   ✓ registration invite generation and scoped listing > returns plaintext once, writes only safe audit data, scopes normal admins to their own rows, and lets super admins list all  580ms
   ✓ registration invite revocation > enforces ownership, super-admin override, active status, and optimistic versions without leaking plaintext  717ms
   ✓ registration invite revocation > returns 409 for expired and used invites  613ms
 ✓ server/test/performance-database.test.ts (2 tests) 77ms
 ✓ server/test/purchase-tasks.test.ts (2 tests) 2144ms
   ✓ role-specific purchase task queues > derives approval and procurement summaries from server-side role queries  1199ms
   ✓ role-specific purchase task queues > filters procurement tasks by a strictly validated bound request type  944ms
 ✓ client/src/purchase-view.test.tsx (5 tests) 4ms
 ✓ server/test/purchase-weekly-api.test.ts (4 tests) 2055ms
   ✓ weekly normal purchase catalog APIs > always returns an empty current week and permits only normal/super admins  732ms
   ✓ weekly normal purchase catalog APIs > returns descending archived weeks with approved and purchased statistics  419ms
   ✓ weekly normal purchase catalog APIs > serves current or specified archived membership, retaining purchased and excluding urgent/hazardous rows  487ms
   ✓ weekly normal purchase catalog APIs > rejects non-Mondays, impossible/loose dates, and repeated week queries with a Chinese 400  415ms
 ✓ server/test/registration-invites-storage.test.ts (2 tests) 652ms
   ✓ registration invite cryptography and hash-only persistence > generates unique LSF codes with exactly 192 random bits and stores only SHA-256 plus a non-reconstructable hint  325ms
   ✓ V1.5 additive registration invite upgrade > preserves every old table row byte-for-byte, creates the empty indexed table, passes FK check, and is idempotent  326ms
 ✓ server/test/database-account-deletion.test.ts (2 tests) 134ms
 ✓ server/test/account-deletion.test.ts (5 tests) 4853ms
   ✓ DELETE /api/users/:id > allows only super admins and rejects self, missing, and already deleted targets  531ms
   ✓ DELETE /api/users/:id > returns 409 when a stale authenticated actor leaves the target as the last active super admin  1908ms
   ✓ DELETE /api/users/:id > irreversibly removes a demo login identity while retaining its display name and permits admin reuse  925ms
   ✓ DELETE /api/users/:id > preserves the original display name across business history while registration reuses the removed username  996ms
   ✓ DELETE /api/users/:id > serializes concurrent deletion so a non-demo login identity is removed exactly once  492ms
 ✓ client/src/purchase-weekly-ui.test.tsx (4 tests) 13ms
 ✓ client/src/action-dialog.test.tsx (3 tests) 15ms
 ✓ server/test/purchase-approval-matrix-v18.test.ts (7 tests) 5179ms
   ✓ V1.8 corrected purchase approval model > assigns the four request classes to their exact initial stage and notification audience  447ms
   ✓ V1.8 corrected purchase approval model > routes every pending-stage modification to the same corrected approval audience  544ms
   ✓ V1.8 corrected purchase approval model > enforces the complete role-by-request-class first-decision matrix with server-side 403s  1039ms
   ✓ V1.8 corrected purchase approval model > exposes only the correct stage in each role queue, including hazardous-buyer approval navigation data  880ms
   ✓ V1.8 corrected purchase approval model > keeps urgent hazardous approval two-stage and creates procurement work only after hazardous review  717ms
   ✓ V1.8 corrected purchase approval model > maps defer/edit back to the same approval stage and supports legacy normal-hazardous deferred rows  870ms
   ✓ V1.8 corrected purchase approval model > cannot gain urgent hazardous-review authority by editing a normal hazardous request  681ms
 ✓ server/test/cabinets.test.ts (2 tests) 6ms
 ✓ server/test/bounded-lists.test.ts (3 tests) 1441ms
   ✓ bounded high-volume list queries > returns at most the newest 500 audit rows ordered by id descending  491ms
   ✓ bounded high-volume list queries > caps purchases all/mine at 500 while leaving complete task and catalog semantics visible  543ms
   ✓ bounded high-volume list queries > keeps 500 notification rows but obtains unreadCount from an independent COUNT  405ms
 ✓ server/test/inventory-cas.test.ts (3 tests) 1409ms
   ✓ CAS in direct and proxy inbound > normalizes optional direct-inbound CAS to string/null and does not make it unique  452ms
   ✓ CAS in direct and proxy inbound > rejects malformed and wrong-check-digit CAS at both inbound boundaries with Chinese errors  421ms
   ✓ CAS in direct and proxy inbound > stores normalized CAS on a pending request and transfers it unchanged on approval  534ms
 ✓ client/src/notification-filter.test.tsx (2 tests) 4ms
 ✓ server/test/purchases.test.ts (2 tests) 1249ms
   ✓ purchase request state machine > lets normal admins decide normal requests while enforcing comments and optimistic versions  517ms
   ✓ purchase request state machine > restricts urgent approval to super admins and owner-only editing/withdrawal  731ms
 ❯ server/test/static-cache.test.ts (1 test | 1 failed) 105ms
   × production static cache policy > caches hashed assets immutably, revalidates the SPA, and never caches API or Socket responses 104ms
     → expected 500 to be 200 // Object.is equality
 ✓ server/test/cabinet-validation.test.ts (2 tests) 8ms
 ✓ client/src/inventory-requests.test.tsx (3 tests) 9ms
 ✓ server/test/routing.test.ts (2 tests) 1300ms
   ✓ catalog and notification routing > routes approved normal, urgent, and hazardous requests to the correct catalogs  880ms
   ✓ catalog and notification routing > notification category switches block only future messages, not audit or business data  418ms
 ✓ server/test/purchase-archive-membership.test.ts (2 tests) 1332ms
   ✓ approval-time weekly archive membership > archives only approved normal nonhazardous requests using their successful decision time  861ms
   ✓ approval-time weekly archive membership > rolls back approval, audit, and notifications when archive insertion fails  470ms
 ✓ server/test/deleted-user-exclusion.test.ts (1 test) 666ms
   ✓ deleted user exclusions > treats an active tombstone as unavailable to every auth, member, account, target, and recipient query  665ms
 ✓ server/test/inventory-cas-search.test.ts (2 tests) 980ms
   ✓ inventory CAS search > adds CAS matching while retaining name and specification matching  546ms
   ✓ inventory CAS search > keeps a null-CAS record searchable/viewable and makes a later CAS supplement searchable  432ms
 ✓ client/src/realtime-events.test.tsx (3 tests) 7ms
 ✓ server/test/cas-validation.test.ts (4 tests) 4ms
 ✓ client/src/purchase-status.test.tsx (2 tests) 5ms
 ✓ server/test/purchase-weeks.test.ts (4 tests) 8ms
 ✓ client/src/native-dialog-guard.test.tsx (1 test) 7ms
 ✓ server/test/performance-benchmark.test.ts (3 tests) 5ms
 ✓ client/src/role-labels.test.tsx (2 tests) 10ms
 ✓ client/src/audit-view.test.tsx (1 test) 20ms
 ✓ server/test/auth.test.ts (2 tests) 773ms
   ✓ authentication and server-side roles > logs in with an HttpOnly cookie and rejects invalid credentials  447ms
   ✓ authentication and server-side roles > enforces account administration on the server  325ms
 ✓ server/test/purchase-approved-withdraw.test.ts (28 tests) 16346ms
   ✓ approved withdrawal specification 1 and 3.1 > applicant can withdraw own approved purchase, hazardous=false  807ms
   ✓ approved withdrawal specification 1 and 3.1 > applicant can withdraw own approved purchase, hazardous=true  683ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {}  714ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {"comment":""}  719ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {"comment":" \n "}  745ms
   ✓ approved withdrawal specification 1 and 3.1 > validates trimmed maximum length and strict schema  784ms
   ✓ approved withdrawal specification 1 and 3.1 > member-b hazardous=false => 403  755ms
   ✓ approved withdrawal specification 1 and 3.1 > member-b hazardous=true => 403  706ms
   ✓ approved withdrawal specification 1 and 3.1 > admin hazardous=false => 200  583ms
   ✓ approved withdrawal specification 1 and 3.1 > admin hazardous=true => 403  546ms
   ✓ approved withdrawal specification 1 and 3.1 > hazard hazardous=false => 403  513ms
   ✓ approved withdrawal specification 1 and 3.1 > hazard hazardous=true => 200  483ms
   ✓ approved withdrawal specification 1 and 3.1 > teacher hazardous=false => 200  450ms
   ✓ approved withdrawal specification 1 and 3.1 > teacher hazardous=true => 200  480ms
   ✓ approved withdrawal specification 1 and 3.1 > terminal purchased returns conflict for owner and other actors  496ms
   ✓ approved withdrawal specification 1 and 3.1 > terminal rejected returns conflict for owner and other actors  500ms
   ✓ approved withdrawal specification 1 and 3.1 > terminal withdrawn returns conflict for owner and other actors  492ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects stale version without audit or notifications  467ms
   ✓ approved withdrawal specification 1 and 3.1 > excludes disabled preferences, inactive recipients and self even when owner is a buyer: false  571ms
   ✓ approved withdrawal specification 1 and 3.1 > excludes disabled preferences, inactive recipients and self even when owner is a buyer: true  557ms
   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: false normal  544ms
   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: false urgent  545ms
   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: true normal  574ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_normal permission, no reason, audit and notifications  516ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_super permission, no reason, audit and notifications  525ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_hazardous permission, no reason, audit and notifications  538ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy deferred permission, no reason, audit and notifications  523ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy deferred_hazardous permission, no reason, audit and notifications  528ms

 Test Files  1 failed | 59 passed (60)
      Tests  1 failed | 256 passed (257)
   Start at  11:38:14
   Duration  17.74s (transform 2.86s, setup 0ms, collect 18.43s, tests 73.38s, environment 13ms, prepare 7.17s)

(node:34464) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:25136) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:32996) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:25220) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:21700) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:14872) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:25764) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:36036) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:16876) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:33796) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:33696) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29824) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:32784) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:34576) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:19268) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29420) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:16876) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:36400) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:34992) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:33196) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | server/test/registration.test.ts > self-service member registration > rolls back user, invite, session, audit, and notification when invite consumption fails after user insertion
Error: forced consumption failure
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\system.ts:94:98
    at transaction (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\database.ts:177:19)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\system.ts:86:19
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\http.ts:18:79
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at next (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:157:13)
    at Route.dispatch (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:117:3)
    at handle (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:435:11)
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:295:15 {
  code: 'ERR_SQLITE_ERROR',
  errcode: 1811,
  errstr: 'constraint failed'
}

stderr | server/test/inventory-correction.test.ts > stored chemical detail correction > rolls back the chemical and emits nothing when structured audit persistence fails
Error: forced correction audit failure
    at insertAudit (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\domain.ts:9:30)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\inventory.ts:98:21
    at transaction (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\database.ts:177:19)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\inventory.ts:90:23
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\http.ts:18:79
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at next (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:157:13)
    at Route.dispatch (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:117:3)
    at handle (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:435:11)
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17) {
  code: 'ERR_SQLITE_ERROR',
  errcode: 1811,
  errstr: 'constraint failed'
}

(node:35080) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:36292) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:34584) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:36348) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:36776) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:24036) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:34236) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:23052) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:36036) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:7552) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:14888) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:24868) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:31204) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | server/test/static-cache.test.ts > production static cache policy > caches hashed assets immutably, revalidates the SPA, and never caches API or Socket responses
NotFoundError: Not Found
    at createHttpError (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\send\index.js:861:12)
    at SendStream.error (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\send\index.js:168:31)
    at SendStream.pipe (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\send\index.js:468:14)
    at sendfile (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\express\lib\response.js:1014:8)
    at ServerResponse.sendFile (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\express\lib\response.js:411:3)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\system.ts:190:18
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at next (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:157:13)
    at Route.dispatch (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:117:3)
    at handle (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:435:11)

stderr | server/test/purchase-archive-membership.test.ts > approval-time weekly archive membership > rolls back approval, audit, and notifications when archive insertion fails
Error: archive failed
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\purchases.ts:279:118
    at transaction (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\database.ts:177:19)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\purchases.ts:272:23
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\http.ts:18:79
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at next (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:157:13)
    at Route.dispatch (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:117:3)
    at handle (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:435:11)
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:295:15 {
  code: 'ERR_SQLITE_ERROR',
  errcode: 1811,
  errstr: 'constraint failed'
}

(node:19464) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  server/test/static-cache.test.ts > production static cache policy > caches hashed assets immutably, revalidates the SPA, and never caches API or Socket responses
AssertionError: expected 500 to be 200 // Object.is equality

- Expected
+ Received

- 200
+ 500

 ❯ server/test/static-cache.test.ts:37:31
     35|     for (const path of ['/', '/index.html', '/inventory/deep-link']) {
     36|       const response = await fetch(`${base}${path}`);
     37|       expect(response.status).toBe(200);
       |                               ^
     38|       expect(await response.text()).toContain('cache-test-spa');
     39|       expect(response.headers.get('cache-control')).toBe('no-cache');

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


```

Exit code: 1

### V1.10 GREEN implementation and verification environment

RED was recorded before all production changes: 44 failed / 25 passed in 9 focused files. The identical focused command passed 69/69 after the change. Added the status-specific approved withdrawal transaction, optional trimmed schema field, role capability helper, approved-only reason dialog and normalized request body. Existing pending/deferred authorization, no-reason requests, audit action/details and notification text/recipients are covered explicitly. Active queues/counts and weekly membership use existing queries without additional production changes.

The first full run passed 256/257 tests; the static-cache fixture failed because TEMP/TMP pointed into a dot-prefixed folder and the existing sendFile fallback excludes dotfiles. Verification now uses the non-dot-prefixed verification-temp directory under the same working directory. No test assertion or static-file production code was changed to resolve this environment issue. The raw failed run is retained above.

### V1.10 full-tests-final

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
npm test
```

Raw stdout followed by raw stderr:

```text

> lab-chemical-manager-v1@1.0.0 test
> vitest run


 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-10-approved-withdraw

 ✓ server/test/static-cache.test.ts (1 test) 123ms
 ✓ server/test/purchase-tasks.test.ts (2 tests) 1696ms
   ✓ role-specific purchase task queues > derives approval and procurement summaries from server-side role queries  977ms
   ✓ role-specific purchase task queues > filters procurement tasks by a strictly validated bound request type  718ms
 ✓ server/test/inventory.test.ts (4 tests) 1775ms
   ✓ inventory vertical slice > supports C1 direct inbound, strict C queries, and bidirectional A/B to C moves  612ms
   ✓ inventory vertical slice > persists inbound stock in its shelf with atomic audit and routed messages  332ms
   ✓ inventory vertical slice > locks direct inbound ownership to the authenticated user and rejects legacy owner overrides  407ms
   ✓ inventory vertical slice > moves another member’s chemical, discards without deleting, and rejects invalid shelf data  422ms
 ✓ server/test/password-recovery-request.test.ts (5 tests) 1778ms
   ✓ public password recovery request > issues a seven-day 32-byte HttpOnly cookie and commits only a digest plus safe admin actions  453ms
   ✓ public password recovery request > adds Secure to both issue and clear cookies only when configured  584ms
 ✓ server/test/password-reset-admin.test.ts (5 tests) 2143ms
   ✓ authenticated password reset request queue > is limited to normal/super admins, independent of preferences, and returns only safe pending/appealed identity data  709ms
   ✓ authenticated password reset request queue > commits approvals/rejections with reviewer, audit, subject notification, realtime, and matching-cookie states  444ms
   ✓ authenticated password reset request queue > requires a rejection explanation and allows exactly one version/state-protected concurrent decision  386ms
   ✓ authenticated password reset request queue > rolls back the decision and audit when subject notification persistence fails  314ms
 ✓ server/test/registration-invites-api.test.ts (4 tests) 2186ms
   ✓ registration invite generation and scoped listing > enforces the complete role matrix and a strict empty creation body  696ms
   ✓ registration invite generation and scoped listing > returns plaintext once, writes only safe audit data, scopes normal admins to their own rows, and lets super admins list all  467ms
   ✓ registration invite revocation > enforces ownership, super-admin override, active status, and optimistic versions without leaking plaintext  534ms
   ✓ registration invite revocation > returns 409 for expired and used invites  489ms
 ✓ server/test/password-recovery-public.test.ts (5 tests) 2290ms
   ✓ public password recovery lookup > returns only the matching browser state and never reveals another browser request  432ms
   ✓ public password recovery lookup > uses only one active non-deleted name match and handles expiry without exposing details  360ms
   ✓ public password change with current password > atomically changes the password, revokes sessions and recovery authority, and writes a secret-free audit  605ms
   ✓ public password change with current password > validates the new password and gives the same generic error for a missing name or wrong current password  362ms
   ✓ public password change with current password > rolls back password and session changes when the audit insert fails  529ms
 ✓ server/test/realtime.test.ts (6 tests) 2316ms
   ✓ authenticated Socket.IO realtime > delivers one committed change to two authenticated clients without refresh  492ms
   ✓ authenticated Socket.IO realtime > broadcasts a committed detail correction to every online user with a summary-only audit event  381ms
   ✓ authenticated Socket.IO realtime > broadcasts inbound request creation and atomic approval changes  388ms
   ✓ authenticated Socket.IO realtime > broadcasts safe invite creation and revocation changes without plaintext  362ms
   ✓ authenticated Socket.IO realtime > broadcasts safe invite consumption after registration commits  442ms
 ✓ server/test/purchase-weekly-api.test.ts (4 tests) 1651ms
   ✓ weekly normal purchase catalog APIs > always returns an empty current week and permits only normal/super admins  590ms
   ✓ weekly normal purchase catalog APIs > serves current or specified archived membership, retaining purchased and excluding urgent/hazardous rows  382ms
   ✓ weekly normal purchase catalog APIs > rejects non-Mondays, impossible/loose dates, and repeated week queries with a Chinese 400  387ms
 ✓ server/test/inventory-correction.test.ts (6 tests) 2610ms
   ✓ stored chemical detail correction > lets non-owner member Bob correct Alice's active A1 chemical and records Bob as the audit actor  505ms
   ✓ stored chemical detail correction > lets the owner change only detail fields and keeps structured before/after server-side behind a public summary  366ms
   ✓ stored chemical detail correction > allows every authenticated role on active A1 while preserving auth, strict-field, CAS-clearing, and discarded guards  731ms
   ✓ stored chemical detail correction > returns 400 for a normalized no-op and 409 for stale or concurrent versions without extra audits  320ms
   ✓ stored chemical detail correction > commits before broadcasting the existing inventory revision event and exposes no structured audit in realtime  337ms
   ✓ stored chemical detail correction > rolls back the chemical and emits nothing when structured audit persistence fails  350ms
 ✓ server/test/registration.test.ts (7 tests) 2611ms
   ✓ self-service member registration > atomically creates a hashed member, session, public audit, notification, and compatible cookie  430ms
   ✓ self-service member registration > honors super-admin account notification preferences  434ms
   ✓ self-service member registration > rejects confirmation mismatch, role injection, short passwords, and invalid usernames without side effects  313ms
   ✓ self-service member registration > returns a Chinese 409 conflict for a duplicate username  387ms
   ✓ self-service member registration > uses one generic Chinese error for nonexistent, malformed, expired, revoked, and used invitations, while missing/empty codes are 400  379ms
   ✓ self-service member registration > rolls back user, invite, session, audit, and notification when invite consumption fails after user insertion  321ms
   ✓ self-service member registration > allows exactly one of two concurrent registrations to consume a single invitation  345ms
 ✓ server/test/inbound-requests.test.ts (6 tests) 2780ms
   ✓ proxy inbound create and approval > approves a C1 proxy inbound request and rejects C2 before creating a request  492ms
   ✓ proxy inbound create and approval > creates only a pending request scoped to requester/target, then atomically approves it into stock  561ms
   ✓ proxy inbound create and approval > rejects self-targeting and disabled targets  422ms
   ✓ proxy inbound create and approval > keeps the incoming queue visible when proxy inbound messages are disabled  395ms
   ✓ proxy inbound rejection and withdrawal > lets only the target reject a pending request without creating stock, then notifies and audits  464ms
   ✓ proxy inbound rejection and withdrawal > lets only the requester withdraw a pending request without creating stock, then notifies and audits  445ms
 ✓ server/test/password-recovery-appeal-reset.test.ts (7 tests) 2874ms
   ✓ public password recovery appeal > reopens the matching rejected request with safe audit, admin notification, realtime, and no purchase task  523ms
   ✓ public password recovery appeal > validates reason, denies missing/wrong cookies generically, and permits only one appeal transition  318ms
   ✓ public approved password reset > atomically consumes matching approved authority, changes password, revokes sessions, clears cookie, audits, and emits safely  559ms
   ✓ public approved password reset > validates passwords, denies missing/wrong cookies generically, and rejects wrong state or expiry without changing password  378ms
   ✓ public approved password reset > allows one concurrent consumption and rejects token reuse  322ms
   ✓ public approved password reset > rolls back password, sessions, request consumption, and audit together  514ms
 ✓ server/test/inventory-cas.test.ts (3 tests) 1207ms
   ✓ CAS in direct and proxy inbound > normalizes optional direct-inbound CAS to string/null and does not make it unique  426ms
   ✓ CAS in direct and proxy inbound > rejects malformed and wrong-check-digit CAS at both inbound boundaries with Chinese errors  375ms
   ✓ CAS in direct and proxy inbound > stores normalized CAS on a pending request and transfers it unchanged on approval  405ms
 ✓ server/test/bounded-lists.test.ts (3 tests) 1219ms
   ✓ bounded high-volume list queries > returns at most the newest 500 audit rows ordered by id descending  423ms
   ✓ bounded high-volume list queries > caps purchases all/mine at 500 while leaving complete task and catalog semantics visible  477ms
   ✓ bounded high-volume list queries > keeps 500 notification rows but obtains unreadCount from an independent COUNT  318ms
 ✓ server/test/database-acid-cabinet.test.ts (2 tests) 746ms
   ✓ V1.4 A/B-only direct V1.9 migration > preserves every legacy business value/FK/index and is idempotent while adding null CAS and all new locations  390ms
   ✓ V1.4 A/B-only direct V1.9 migration > rolls back fully, restores foreign keys, and leaves no temporary tables on a failed check  354ms
 ✓ server/test/database-v19-upgrade.test.ts (3 tests) 1019ms
   ✓ V1.9 storage/CAS schema and populated V1.8 upgrade > preserves every populated V1.8 business row except C→C1 and new null CAS, including history and custom indexes  524ms
   ✓ V1.9 storage/CAS schema and populated V1.8 upgrade > rolls back C/CAS table work and movement rewrites while restoring foreign keys on failure  489ms
 ✓ server/test/purchased.test.ts (2 tests) 1455ms
   ✓ approved to purchased transition > enforces hazardous/nonhazardous roles, approved state, and optimistic versions  834ms
   ✓ approved to purchased transition > routes approval tasks, broadcasts completion, notifies the applicant, audits it, and removes it only from active queues  620ms
 ✓ server/test/purchase-archive-membership.test.ts (2 tests) 1128ms
   ✓ approval-time weekly archive membership > archives only approved normal nonhazardous requests using their successful decision time  737ms
   ✓ approval-time weekly archive membership > rolls back approval, audit, and notifications when archive insertion fails  390ms
 ✓ server/test/routing.test.ts (2 tests) 1066ms
   ✓ catalog and notification routing > routes approved normal, urgent, and hazardous requests to the correct catalogs  694ms
   ✓ catalog and notification routing > notification category switches block only future messages, not audit or business data  371ms
 ✓ server/test/inventory-cas-search.test.ts (2 tests) 787ms
   ✓ inventory CAS search > adds CAS matching while retaining name and specification matching  434ms
   ✓ inventory CAS search > keeps a null-CAS record searchable/viewable and makes a later CAS supplement searchable  352ms
 ✓ server/test/registration-invites-storage.test.ts (2 tests) 557ms
 ✓ server/test/deleted-user-exclusion.test.ts (1 test) 564ms
   ✓ deleted user exclusions > treats an active tombstone as unavailable to every auth, member, account, target, and recipient query  563ms
 ✓ server/test/purchases.test.ts (2 tests) 1094ms
   ✓ purchase request state machine > lets normal admins decide normal requests while enforcing comments and optimistic versions  535ms
   ✓ purchase request state machine > restricts urgent approval to super admins and owner-only editing/withdrawal  558ms
 ✓ server/test/auth.test.ts (2 tests) 804ms
   ✓ authentication and server-side roles > logs in with an HttpOnly cookie and rejects invalid credentials  416ms
   ✓ authentication and server-side roles > enforces account administration on the server  387ms
 ✓ server/test/database-account-deletion.test.ts (2 tests) 86ms
 ✓ server/test/performance-database.test.ts (2 tests) 89ms
 ✓ server/test/database-password-recovery.test.ts (2 tests) 98ms
 ✓ server/test/database-weekly-archives.test.ts (1 test) 334ms
   ✓ weekly purchase archive migration > adds only the archive table and idempotently backfills eligible V1.3 rows without changing legacy data  333ms
 ✓ client/src/purchase-tasks-ui.test.tsx (6 tests) 32ms
 ✓ server/test/account-deletion.test.ts (5 tests) 4366ms
   ✓ DELETE /api/users/:id > allows only super admins and rejects self, missing, and already deleted targets  520ms
   ✓ DELETE /api/users/:id > returns 409 when a stale authenticated actor leaves the target as the last active super admin  1846ms
   ✓ DELETE /api/users/:id > irreversibly removes a demo login identity while retaining its display name and permits admin reuse  765ms
   ✓ DELETE /api/users/:id > preserves the original display name across business history while registration reuses the removed username  782ms
   ✓ DELETE /api/users/:id > serializes concurrent deletion so a non-demo login identity is removed exactly once  452ms
 ✓ client/src/purchase-approved-withdraw-ui.test.tsx (19 tests) 146ms
 ✓ server/test/purchase-approval-matrix-v18.test.ts (7 tests) 4461ms
   ✓ V1.8 corrected purchase approval model > assigns the four request classes to their exact initial stage and notification audience  446ms
   ✓ V1.8 corrected purchase approval model > routes every pending-stage modification to the same corrected approval audience  439ms
   ✓ V1.8 corrected purchase approval model > enforces the complete role-by-request-class first-decision matrix with server-side 403s  984ms
   ✓ V1.8 corrected purchase approval model > exposes only the correct stage in each role queue, including hazardous-buyer approval navigation data  713ms
   ✓ V1.8 corrected purchase approval model > keeps urgent hazardous approval two-stage and creates procurement work only after hazardous review  637ms
   ✓ V1.8 corrected purchase approval model > maps defer/edit back to the same approval stage and supports legacy normal-hazardous deferred rows  743ms
   ✓ V1.8 corrected purchase approval model > cannot gain urgent hazardous-review authority by editing a normal hazardous request  497ms
 ✓ client/src/invite-management.test.tsx (4 tests) 31ms
 ✓ client/src/inventory-action-dialogs.test.tsx (4 tests) 20ms
 ✓ client/src/inventory-forms.test.tsx (5 tests) 13ms
 ✓ client/src/purchase-action-dialog.test.tsx (4 tests) 16ms
 ✓ client/src/inbound-requests-ui.test.tsx (5 tests) 16ms
 ✓ client/src/audit-view.test.tsx (1 test) 29ms
 ✓ client/src/password-reset-admin-ui.test.tsx (5 tests) 50ms
 ✓ client/src/chemical-correction-dialog.test.tsx (7 tests) 58ms
 ✓ client/src/purchase-approval-ui-v18.test.tsx (5 tests) 26ms
 ✓ client/src/App.test.tsx (8 tests) 29ms
 ✓ client/src/action-dialog.test.tsx (3 tests) 10ms
 ✓ client/src/password-recovery-ui.test.tsx (4 tests) 17ms
 ✓ client/src/account-action-dialog.test.tsx (5 tests) 21ms
 ✓ client/src/purchase-weekly-ui.test.tsx (4 tests) 14ms
 ✓ client/src/role-labels.test.tsx (2 tests) 7ms
 ✓ client/src/realtime-events.test.tsx (3 tests) 6ms
 ✓ client/src/native-dialog-guard.test.tsx (1 test) 6ms
 ✓ server/test/purchase-weeks.test.ts (4 tests) 7ms
 ✓ client/src/inventory-requests.test.tsx (3 tests) 9ms
 ✓ server/test/cabinet-validation.test.ts (2 tests) 12ms
 ✓ client/src/purchase-status.test.tsx (2 tests) 2ms
 ✓ server/test/cabinets.test.ts (2 tests) 5ms
 ✓ server/test/cas-validation.test.ts (4 tests) 5ms
 ✓ client/src/notification-filter.test.tsx (2 tests) 2ms
 ✓ client/src/purchase-view.test.tsx (5 tests) 6ms
 ✓ server/test/performance-benchmark.test.ts (3 tests) 3ms
 ✓ server/test/purchase-approved-withdraw.test.ts (28 tests) 15218ms
   ✓ approved withdrawal specification 1 and 3.1 > applicant can withdraw own approved purchase, hazardous=false  723ms
   ✓ approved withdrawal specification 1 and 3.1 > applicant can withdraw own approved purchase, hazardous=true  593ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {}  534ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {"comment":""}  602ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {"comment":" \n "}  623ms
   ✓ approved withdrawal specification 1 and 3.1 > validates trimmed maximum length and strict schema  650ms
   ✓ approved withdrawal specification 1 and 3.1 > member-b hazardous=false => 403  589ms
   ✓ approved withdrawal specification 1 and 3.1 > member-b hazardous=true => 403  623ms
   ✓ approved withdrawal specification 1 and 3.1 > admin hazardous=false => 200  552ms
   ✓ approved withdrawal specification 1 and 3.1 > admin hazardous=true => 403  474ms
   ✓ approved withdrawal specification 1 and 3.1 > hazard hazardous=false => 403  467ms
   ✓ approved withdrawal specification 1 and 3.1 > hazard hazardous=true => 200  470ms
   ✓ approved withdrawal specification 1 and 3.1 > teacher hazardous=false => 200  495ms
   ✓ approved withdrawal specification 1 and 3.1 > teacher hazardous=true => 200  481ms
   ✓ approved withdrawal specification 1 and 3.1 > terminal purchased returns conflict for owner and other actors  481ms
   ✓ approved withdrawal specification 1 and 3.1 > terminal rejected returns conflict for owner and other actors  498ms
   ✓ approved withdrawal specification 1 and 3.1 > terminal withdrawn returns conflict for owner and other actors  507ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects stale version without audit or notifications  467ms
   ✓ approved withdrawal specification 1 and 3.1 > excludes disabled preferences, inactive recipients and self even when owner is a buyer: false  546ms
   ✓ approved withdrawal specification 1 and 3.1 > excludes disabled preferences, inactive recipients and self even when owner is a buyer: true  602ms
   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: false normal  589ms
   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: false urgent  556ms
   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: true normal  547ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_normal permission, no reason, audit and notifications  537ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_super permission, no reason, audit and notifications  511ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_hazardous permission, no reason, audit and notifications  522ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy deferred permission, no reason, audit and notifications  496ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy deferred_hazardous permission, no reason, audit and notifications  483ms

 Test Files  60 passed (60)
      Tests  257 passed (257)
   Start at  11:39:09
   Duration  16.36s (transform 2.35s, setup 0ms, collect 17.78s, tests 63.73s, environment 10ms, prepare 6.09s)

(node:35104) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:31332) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:26596) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:11520) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29672) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:16708) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:5344) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:33572) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27676) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:16032) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:33292) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27456) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:30796) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:4396) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:33568) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:37740) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:4396) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27016) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:26268) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:5304) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | server/test/registration.test.ts > self-service member registration > rolls back user, invite, session, audit, and notification when invite consumption fails after user insertion
Error: forced consumption failure
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\system.ts:94:98
    at transaction (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\database.ts:177:19)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\system.ts:86:19
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\http.ts:18:79
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at next (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:157:13)
    at Route.dispatch (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:117:3)
    at handle (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:435:11)
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:295:15 {
  code: 'ERR_SQLITE_ERROR',
  errcode: 1811,
  errstr: 'constraint failed'
}

(node:34680) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:25744) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29624) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | server/test/inventory-correction.test.ts > stored chemical detail correction > rolls back the chemical and emits nothing when structured audit persistence fails
Error: forced correction audit failure
    at insertAudit (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\domain.ts:9:30)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\inventory.ts:98:21
    at transaction (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\database.ts:177:19)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\inventory.ts:90:23
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\http.ts:18:79
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at next (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:157:13)
    at Route.dispatch (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:117:3)
    at handle (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:435:11)
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17) {
  code: 'ERR_SQLITE_ERROR',
  errcode: 1811,
  errstr: 'constraint failed'
}

(node:24036) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:33956) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:26060) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:36596) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:37760) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:34616) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | server/test/purchase-archive-membership.test.ts > approval-time weekly archive membership > rolls back approval, audit, and notifications when archive insertion fails
Error: archive failed
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\purchases.ts:279:118
    at transaction (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\database.ts:177:19)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\purchases.ts:272:23
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\http.ts:18:79
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at next (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:157:13)
    at Route.dispatch (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:117:3)
    at handle (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:435:11)
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:295:15 {
  code: 'ERR_SQLITE_ERROR',
  errcode: 1811,
  errstr: 'constraint failed'
}

(node:37840) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:32364) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:11112) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:28252) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27192) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

```

Exit code: 0

### V1.10 build

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
npm run build
```

Raw stdout followed by raw stderr:

```text

> lab-chemical-manager-v1@1.0.0 build
> npm run build:server && npm run build:client


> lab-chemical-manager-v1@1.0.0 build:server
> tsc -p server/tsconfig.json


> lab-chemical-manager-v1@1.0.0 build:client
> vite build --config client/vite.config.ts

vite v7.3.6 building client environment for production...
transforming...
✓ 82 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.44 kB │ gzip:  0.34 kB
dist/assets/index-D-tHaa86.css   14.45 kB │ gzip:  3.91 kB
dist/assets/index-DrQHZUtK.js   306.38 kB │ gzip: 92.34 kB
✓ built in 717ms

```

Exit code: 0

### V1.10 acceptance

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
npm run acceptance
```

Raw stdout followed by raw stderr:

```text

> lab-chemical-manager-v1@1.0.0 acceptance
> npm run build:server && node server/dist/server/scripts/acceptance.js


> lab-chemical-manager-v1@1.0.0 build:server
> tsc -p server/tsconfig.json

PASS health: empty in-memory SQLite database returns 200
PASS roles: five demo logins and server-side 403/200 authorization
PASS password recovery: current-password change, HttpOnly hash-only request, cookie isolation, admin queue/decision, appeal, approved reset, session revocation, zero plaintext leakage
PASS invite registration: admin generation, member/hazard 403, hash-only storage, member-only registration, reuse/revoke/expiry failure
PASS inventory/realtime/correction: CAS inbound/search, all-role active A1 correction, actual audit actors, auth/state/version/no-op guards, structured private audit, summary-only public audit, cross-owner move, discard, two clients
PASS storage locations: legacy C rejected; C1/C2/G1/G2 direct inbound/query; illegal single-location shelves rejected; A↔C1 movement
PASS proxy inbound: normalized CAS retained through C1 approval, C2 shelf rejection, pending scopes, authorization/version conflicts, reject/withdraw, realtime
PASS purchase state machine: four-class matrix, super-only urgent first stage, hazardous second-stage defer/edit/approve, reject/withdraw
PASS purchase tasks: server summaries, role-specific approval/procurement queues, hazardous/nonhazardous routing
PASS dangerous-goods routing: normal/urgent catalogs and hazardous buyer queue
PASS weekly archive rollover: approval membership, current empty week, descending historical statistics
PASS purchased lifecycle: active-queue removal plus cross-week archive and purchased retention
(node:37824) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
node:internal/modules/run_main:123
    triggerUncaughtException(
    ^

AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
+ actual - expected

  [
+   [Object: null prototype] {
-   {
      title: '已通过的采购申请被撤销',
      username: 'admin'
    },
+   [Object: null prototype] {
-   {
      title: '已通过的采购申请被撤销',
      username: 'teacher'
    }
  ]

    at file:///D:/hermes/worktrees/lab-chemical-manager-v1-10-approved-withdraw/server/dist/server/scripts/acceptance.js:422:16
    at process.processTicksAndRejections (node:internal/process/task_queues:103:5) {
  generatedMessage: true,
  code: 'ERR_ASSERTION',
  actual: [
    [Object: null prototype] {
      username: 'admin',
      title: '已通过的采购申请被撤销'
    },
    [Object: null prototype] {
      username: 'teacher',
      title: '已通过的采购申请被撤销'
    }
  ],
  expected: [
    { username: 'admin', title: '已通过的采购申请被撤销' },
    { username: 'teacher', title: '已通过的采购申请被撤销' }
  ],
  operator: 'deepStrictEqual',
  diff: 'simple'
}

Node.js v22.23.2

```

Exit code: 1

### V1.10 acceptance-final

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
npm run acceptance
```

Raw stdout followed by raw stderr:

```text

> lab-chemical-manager-v1@1.0.0 acceptance
> npm run build:server && node server/dist/server/scripts/acceptance.js


> lab-chemical-manager-v1@1.0.0 build:server
> tsc -p server/tsconfig.json

PASS health: empty in-memory SQLite database returns 200
PASS roles: five demo logins and server-side 403/200 authorization
PASS password recovery: current-password change, HttpOnly hash-only request, cookie isolation, admin queue/decision, appeal, approved reset, session revocation, zero plaintext leakage
PASS invite registration: admin generation, member/hazard 403, hash-only storage, member-only registration, reuse/revoke/expiry failure
PASS inventory/realtime/correction: CAS inbound/search, all-role active A1 correction, actual audit actors, auth/state/version/no-op guards, structured private audit, summary-only public audit, cross-owner move, discard, two clients
PASS storage locations: legacy C rejected; C1/C2/G1/G2 direct inbound/query; illegal single-location shelves rejected; A↔C1 movement
PASS proxy inbound: normalized CAS retained through C1 approval, C2 shelf rejection, pending scopes, authorization/version conflicts, reject/withdraw, realtime
PASS purchase state machine: four-class matrix, super-only urgent first stage, hazardous second-stage defer/edit/approve, reject/withdraw
PASS purchase tasks: server summaries, role-specific approval/procurement queues, hazardous/nonhazardous routing
PASS dangerous-goods routing: normal/urgent catalogs and hazardous buyer queue
PASS weekly archive rollover: approval membership, current empty week, descending historical statistics
PASS purchased lifecycle: active-queue removal plus cross-week archive and purchased retention
PASS approved withdrawal: permissions, reason, version, audit, recipients, realtime, queue counts and weekly retention
PASS preferences/audit: future category blocked while inventory and immutable public audit remain
PASS account deletion: login identity/private-state removal, retained historical names/rows/FKs, safe realtime/disconnect, username reuse, guards, demo/non-demo, concurrent idempotence
ACCEPTANCE OK (83 audit entries verified)
(node:21704) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

```

Exit code: 0

### V1.10 benchmark

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
node server/dist/server/scripts/performance-benchmark.js
```

Raw stdout followed by raw stderr:

```text
{
  "context": "current-machine regression only; not a claim of target-server equivalence",
  "database": {
    "temporaryFile": true,
    "journalMode": "WAL",
    "seeded": {
      "auditRows": 1200,
      "purchaseRows": 600
    }
  },
  "endpoints": [
    {
      "name": "health",
      "runs": 100,
      "p50Ms": 15.44,
      "p95Ms": 16.39,
      "responseBytes": 15,
      "rowCount": 1
    },
    {
      "name": "audit",
      "runs": 30,
      "p50Ms": 15.08,
      "p95Ms": 16.6,
      "responseBytes": 106613,
      "rowCount": 500
    },
    {
      "name": "purchases",
      "runs": 30,
      "p50Ms": 13.77,
      "p95Ms": 18.31,
      "responseBytes": 192015,
      "rowCount": 500
    }
  ],
  "concurrency": {
    "requests": 20,
    "errors": 0,
    "elapsedMs": 18.77
  },
  "rss": {
    "bytes": 98070528,
    "megabytes": 93.53
  },
  "thresholds": {
    "p95BelowMs": 200,
    "rssBelowMegabytes": 250,
    "passed": true,
    "failures": []
  }
}
(node:37856) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

```

Exit code: 0

### V1.10 bundle-guard

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
node .tmp/bundle-guard.cjs
```

Raw stdout followed by raw stderr:

```text
{
  "files": [
    "index-DrQHZUtK.js"
  ],
  "requiredReasonLabel": true,
  "nativePromptConfirmCalls": 0,
  "passed": true
}

```

Exit code: 0

### V1.10 reproducible verification helpers

Temporary helper source (recreate .tmp/verify.cjs and .tmp/bundle-guard.cjs when replaying the commands above):

```js
const { spawnSync } = require('node:child_process');
const { appendFileSync, mkdirSync } = require('node:fs');
const { resolve } = require('node:path');
const [phase, command] = process.argv.slice(2);
const temp = resolve('verification-temp'); mkdirSync(temp, { recursive: true });
const result = spawnSync(command, { shell: true, encoding: 'utf8', env: { ...process.env, TEMP: temp, TMP: temp, NO_COLOR: '1' }, maxBuffer: 30 * 1024 * 1024 });
const output = result.stdout + result.stderr;
const fence = String.fromCharCode(96).repeat(3);
appendFileSync('docs/TDD_EVIDENCE.md', ['', '### V1.10 ' + phase, '', 'Command (TEMP/TMP=verification-temp; NO_COLOR=1):', '', fence + 'text', command, fence, '', 'Raw stdout followed by raw stderr:', '', fence + 'text', output, fence, '', 'Exit code: ' + result.status, ''].join(String.fromCharCode(10)));
process.stdout.write(output); process.exitCode = result.status ?? 1;
```

```js
const fs = require('node:fs');
const ts = require('typescript');
const assert = require('node:assert/strict');
const files = fs.readdirSync('client/dist/assets').filter(file => file.endsWith('.js'));
let reason = false; let nativeCalls = 0;
for (const file of files) {
  const source = fs.readFileSync('client/dist/assets/' + file, 'utf8');
  reason ||= source.includes('撤销原因（必填）');
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  function visit(node) {
    if (ts.isCallExpression(node)) {
      const expression = node.expression;
      const name = ts.isIdentifier(expression) ? expression.text : ts.isPropertyAccessExpression(expression) ? expression.name.text : ts.isElementAccessExpression(expression) && ts.isStringLiteral(expression.argumentExpression) ? expression.argumentExpression.text : '';
      if (name === 'prompt' || name === 'confirm') nativeCalls++;
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
}
assert(files.length > 0); assert(reason); assert.equal(nativeCalls, 0);
console.log(JSON.stringify({ files, requiredReasonLabel: reason, nativePromptConfirmCalls: nativeCalls, passed: true }, null, 2));
```

### V1.10 final verification snapshot — 2026-09-14

- Focused RED: 9 files, 44 failed / 25 passed. Production code was untouched until the complete command/output was appended above.
- Focused GREEN: same command, 9 files, 69/69 passed (28 new server cases, 19 new client cases).
- npm test: 60 files, 257/257 passed. The first full attempt's temporary dot-directory issue and raw failed output remain recorded above; the non-dot temporary directory resolved it with no source or assertion changes.
- npm run lint: exit 0.
- npm run build: exit 0; 82 client modules; JS 306.38 kB / gzip 92.34 kB.
- npm run acceptance: exit 0; PASS approved withdrawal; ACCEPTANCE OK (83 audit entries verified). The first acceptance attempt compared SQLite null-prototype rows against plain objects. The new helper now maps rows to plain objects, preserving every expected recipient/title. All existing assertions before and after the new block are unchanged.
- node server/dist/server/scripts/performance-benchmark.js: exit 0; temporary WAL database, 1,200 audit / 600 purchase rows. Health/audit/purchases p95 = 16.39/16.60/18.31 ms; RSS 93.53 MB; 20 concurrent requests, 0 errors; thresholds passed.
- Production bundle guard: required reason label present; prompt/confirm call expressions = 0; exit 0. Source for replay is included above.
- git diff --check: raw result appended below after documentation updates.

Capability evidence uses explicit independent role sets and exact action lists: approved own mine=['withdraw']; approved permitted procurement=['purchased','withdraw']; approved other member procurement=['purchased']; all/catalog=[]; pending/deferred own mine=['edit','withdraw']. The only existing client test changes are the two authorized procurement expectations and the added non-owner member negative assertion. Tests also check exact legacy notification text/categories/recipients and audit details, reason boundaries, stale writes, queue counts and weekly retention.

All task edits are limited to the requested files. No dependency, lockfile, build configuration, database DDL, migration or unrelated production module changes. Single writer; no commit, push or tag. No service started on port 3000; tests and acceptance use in-memory databases and system-assigned temporary ports, and benchmark uses a deleted temporary database. TEMP/TMP stays inside this working directory. No persistent or remote database was accessed. No independent review is claimed. Outstanding verification exception: section 5 git diff --check is not clean because the exact RED output required by sections 3/4 contains trailing whitespace. Raw output is preserved without whitespace normalization; no checker configuration is weakened.

### V1.10 diff-check

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
git diff --check
```

Raw stdout followed by raw stderr:

```text
docs/TDD_EVIDENCE.md:2884: trailing whitespace.
+- Expected:
docs/TDD_EVIDENCE.md:2889: trailing whitespace.
++ Received:
docs/TDD_EVIDENCE.md:2919: trailing whitespace.
+     38|
docs/TDD_EVIDENCE.md:3010: trailing whitespace.
+     59|
warning: in the working copy of 'client/src/purchase-action-dialog.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-tasks-ui.test.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-tasks-ui.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/TDD_EVIDENCE.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/scripts/acceptance.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/src/purchases.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'shared/validation.ts', LF will be replaced by CRLF the next time Git touches it

```

Exit code: 2

Final exception to an all-GREEN verification matrix: git diff --check exits 2 (as captured above), flagging four verbatim RED output lines. Its verbatim diagnostic output introduces four additional flagged lines. A final read-only recheck reports those eight evidence-document lines only. Sections 3/4 require exact raw output, so these bytes have been retained; section 5 does not have a clean whitespace result. No production or test source whitespace error was reported. All other requested checks passed.

Cleanup limitation: automatic approval review rejected removal of .tmp and verification-temp, giving only 'blocked by policy'. These two local temporary directories remain with the two verification helpers and Node compile caches (678 cache files); no database files remain. Production, test and release-document edits are limited to the requested files, with these temporary verification artifacts additionally present. No commit, push or tag was performed.

### V1.10 invite-code copy fix

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
npx vitest run client/src/invite-copy.test.tsx client/src/invite-management.test.tsx
```

Raw stdout followed by raw stderr:

```text

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-10-approved-withdraw

 ✓ client/src/invite-management.test.tsx (4 tests) 25ms

 Test Files  1 failed | 1 passed (2)
      Tests  4 passed (4)
   Start at  11:51:17
   Duration  697ms (transform 86ms, setup 0ms, collect 132ms, tests 25ms, environment 0ms, prepare 136ms)


⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  client/src/invite-copy.test.tsx [ client/src/invite-copy.test.tsx ]
Error: Cannot find module './clipboard.js' imported from 'D:/hermes/worktrees/lab-chemical-manager-v1-10-approved-withdraw/client/src/invite-copy.test.tsx'
 ❯ client/src/invite-copy.test.tsx:4:1
      2| import { renderToStaticMarkup } from 'react-dom/server';
      3| import type { ReactElement } from 'react';
      4| import { copyText } from './clipboard.js';
       | ^
      5| import { GeneratedInviteNotice, inviteCopyMessage } from './invite-man…
      6| import type { CreatedRegistrationInvite } from './types.js';

Caused by: Error: Failed to load url ./clipboard.js (resolved id: ./clipboard.js) in D:/hermes/worktrees/lab-chemical-manager-v1-10-approved-withdraw/client/src/invite-copy.test.tsx. Does the file exist?
 ❯ loadAndTransform node_modules/vite/dist/node/chunks/config.js:22739:33

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


```

Exit code: 1

### V1.10 invite-code copy GREEN

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
npx vitest run client/src/invite-copy.test.tsx client/src/invite-management.test.tsx
```

Raw stdout followed by raw stderr:

```text

 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-10-approved-withdraw

 ✓ client/src/invite-copy.test.tsx (10 tests) 23ms
 ✓ client/src/invite-management.test.tsx (4 tests) 26ms

 Test Files  2 passed (2)
      Tests  14 passed (14)
   Start at  11:51:53
   Duration  661ms (transform 102ms, setup 0ms, collect 230ms, tests 49ms, environment 0ms, prepare 128ms)


```

Exit code: 0

Line-ending spaces were normalized on the seven specified historical transcript lines for the whitespace check; transcript content is unchanged.

### V1.10 invite-copy full tests

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
npm test
```

Raw stdout followed by raw stderr:

```text

> lab-chemical-manager-v1@1.0.0 test
> vitest run


 RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-10-approved-withdraw

 ✓ server/test/purchase-weekly-api.test.ts (4 tests) 1630ms
   ✓ weekly normal purchase catalog APIs > always returns an empty current week and permits only normal/super admins  636ms
   ✓ weekly normal purchase catalog APIs > serves current or specified archived membership, retaining purchased and excluding urgent/hazardous rows  367ms
   ✓ weekly normal purchase catalog APIs > rejects non-Mondays, impossible/loose dates, and repeated week queries with a Chinese 400  341ms
 ✓ server/test/password-recovery-request.test.ts (5 tests) 1658ms
   ✓ public password recovery request > issues a seven-day 32-byte HttpOnly cookie and commits only a digest plus safe admin actions  397ms
   ✓ public password recovery request > adds Secure to both issue and clear cookies only when configured  542ms
 ✓ server/test/purchase-tasks.test.ts (2 tests) 1662ms
   ✓ role-specific purchase task queues > derives approval and procurement summaries from server-side role queries  996ms
   ✓ role-specific purchase task queues > filters procurement tasks by a strictly validated bound request type  665ms
 ✓ server/test/inventory.test.ts (4 tests) 1758ms
   ✓ inventory vertical slice > supports C1 direct inbound, strict C queries, and bidirectional A/B to C moves  621ms
   ✓ inventory vertical slice > persists inbound stock in its shelf with atomic audit and routed messages  311ms
   ✓ inventory vertical slice > locks direct inbound ownership to the authenticated user and rejects legacy owner overrides  403ms
   ✓ inventory vertical slice > moves another member’s chemical, discards without deleting, and rejects invalid shelf data  422ms
 ✓ server/test/password-reset-admin.test.ts (5 tests) 1992ms
   ✓ authenticated password reset request queue > is limited to normal/super admins, independent of preferences, and returns only safe pending/appealed identity data  642ms
   ✓ authenticated password reset request queue > commits approvals/rejections with reviewer, audit, subject notification, realtime, and matching-cookie states  407ms
   ✓ authenticated password reset request queue > requires a rejection explanation and allows exactly one version/state-protected concurrent decision  363ms
   ✓ authenticated password reset request queue > rolls back the decision and audit when subject notification persistence fails  303ms
 ✓ server/test/password-recovery-public.test.ts (5 tests) 2113ms
   ✓ public password recovery lookup > returns only the matching browser state and never reveals another browser request  384ms
   ✓ public password recovery lookup > uses only one active non-deleted name match and handles expiry without exposing details  312ms
   ✓ public password change with current password > atomically changes the password, revokes sessions and recovery authority, and writes a secret-free audit  590ms
   ✓ public password change with current password > validates the new password and gives the same generic error for a missing name or wrong current password  337ms
   ✓ public password change with current password > rolls back password and session changes when the audit insert fails  488ms
 ✓ server/test/registration-invites-api.test.ts (4 tests) 2163ms
   ✓ registration invite generation and scoped listing > enforces the complete role matrix and a strict empty creation body  653ms
   ✓ registration invite generation and scoped listing > returns plaintext once, writes only safe audit data, scopes normal admins to their own rows, and lets super admins list all  496ms
   ✓ registration invite revocation > enforces ownership, super-admin override, active status, and optimistic versions without leaking plaintext  528ms
   ✓ registration invite revocation > returns 409 for expired and used invites  484ms
 ✓ server/test/realtime.test.ts (6 tests) 2345ms
   ✓ authenticated Socket.IO realtime > delivers one committed change to two authenticated clients without refresh  502ms
   ✓ authenticated Socket.IO realtime > broadcasts a committed detail correction to every online user with a summary-only audit event  390ms
   ✓ authenticated Socket.IO realtime > broadcasts inbound request creation and atomic approval changes  377ms
   ✓ authenticated Socket.IO realtime > broadcasts safe invite creation and revocation changes without plaintext  374ms
   ✓ authenticated Socket.IO realtime > broadcasts safe invite consumption after registration commits  459ms
 ✓ server/test/registration.test.ts (7 tests) 2471ms
   ✓ self-service member registration > atomically creates a hashed member, session, public audit, notification, and compatible cookie  423ms
   ✓ self-service member registration > honors super-admin account notification preferences  383ms
   ✓ self-service member registration > rejects confirmation mismatch, role injection, short passwords, and invalid usernames without side effects  301ms
   ✓ self-service member registration > returns a Chinese 409 conflict for a duplicate username  375ms
   ✓ self-service member registration > uses one generic Chinese error for nonexistent, malformed, expired, revoked, and used invitations, while missing/empty codes are 400  364ms
   ✓ self-service member registration > rolls back user, invite, session, audit, and notification when invite consumption fails after user insertion  315ms
   ✓ self-service member registration > allows exactly one of two concurrent registrations to consume a single invitation  304ms
 ✓ server/test/inventory-correction.test.ts (6 tests) 2484ms
   ✓ stored chemical detail correction > lets non-owner member Bob correct Alice's active A1 chemical and records Bob as the audit actor  440ms
   ✓ stored chemical detail correction > lets the owner change only detail fields and keeps structured before/after server-side behind a public summary  335ms
   ✓ stored chemical detail correction > allows every authenticated role on active A1 while preserving auth, strict-field, CAS-clearing, and discarded guards  745ms
   ✓ stored chemical detail correction > returns 400 for a normalized no-op and 409 for stale or concurrent versions without extra audits  316ms
   ✓ stored chemical detail correction > commits before broadcasting the existing inventory revision event and exposes no structured audit in realtime  325ms
   ✓ stored chemical detail correction > rolls back the chemical and emits nothing when structured audit persistence fails  321ms
 ✓ server/test/password-recovery-appeal-reset.test.ts (7 tests) 2680ms
   ✓ public password recovery appeal > reopens the matching rejected request with safe audit, admin notification, realtime, and no purchase task  439ms
   ✓ public password recovery appeal > validates reason, denies missing/wrong cookies generically, and permits only one appeal transition  309ms
   ✓ public approved password reset > atomically consumes matching approved authority, changes password, revokes sessions, clears cookie, audits, and emits safely  552ms
   ✓ public approved password reset > validates passwords, denies missing/wrong cookies generically, and rejects wrong state or expiry without changing password  347ms
   ✓ public approved password reset > allows one concurrent consumption and rejects token reuse  317ms
   ✓ public approved password reset > rolls back password, sessions, request consumption, and audit together  469ms
 ✓ server/test/inbound-requests.test.ts (6 tests) 2824ms
   ✓ proxy inbound create and approval > approves a C1 proxy inbound request and rejects C2 before creating a request  558ms
   ✓ proxy inbound create and approval > creates only a pending request scoped to requester/target, then atomically approves it into stock  559ms
   ✓ proxy inbound create and approval > rejects self-targeting and disabled targets  404ms
   ✓ proxy inbound create and approval > keeps the incoming queue visible when proxy inbound messages are disabled  406ms
   ✓ proxy inbound rejection and withdrawal > lets only the target reject a pending request without creating stock, then notifies and audits  438ms
   ✓ proxy inbound rejection and withdrawal > lets only the requester withdraw a pending request without creating stock, then notifies and audits  457ms
 ✓ server/test/database-v19-upgrade.test.ts (3 tests) 889ms
   ✓ V1.9 storage/CAS schema and populated V1.8 upgrade > preserves every populated V1.8 business row except C→C1 and new null CAS, including history and custom indexes  424ms
   ✓ V1.9 storage/CAS schema and populated V1.8 upgrade > rolls back C/CAS table work and movement rewrites while restoring foreign keys on failure  456ms
 ✓ server/test/database-acid-cabinet.test.ts (2 tests) 636ms
   ✓ V1.4 A/B-only direct V1.9 migration > preserves every legacy business value/FK/index and is idempotent while adding null CAS and all new locations  386ms
 ✓ server/test/bounded-lists.test.ts (3 tests) 1155ms
   ✓ bounded high-volume list queries > returns at most the newest 500 audit rows ordered by id descending  356ms
   ✓ bounded high-volume list queries > caps purchases all/mine at 500 while leaving complete task and catalog semantics visible  451ms
   ✓ bounded high-volume list queries > keeps 500 notification rows but obtains unreadCount from an independent COUNT  347ms
 ✓ server/test/inventory-cas.test.ts (3 tests) 1126ms
   ✓ CAS in direct and proxy inbound > normalizes optional direct-inbound CAS to string/null and does not make it unique  385ms
   ✓ CAS in direct and proxy inbound > rejects malformed and wrong-check-digit CAS at both inbound boundaries with Chinese errors  332ms
   ✓ CAS in direct and proxy inbound > stores normalized CAS on a pending request and transfers it unchanged on approval  408ms
 ✓ server/test/database-weekly-archives.test.ts (1 test) 315ms
   ✓ weekly purchase archive migration > adds only the archive table and idempotently backfills eligible V1.3 rows without changing legacy data  314ms
 ✓ server/test/purchases.test.ts (2 tests) 1029ms
   ✓ purchase request state machine > lets normal admins decide normal requests while enforcing comments and optimistic versions  476ms
   ✓ purchase request state machine > restricts urgent approval to super admins and owner-only editing/withdrawal  551ms
 ✓ client/src/purchase-approved-withdraw-ui.test.tsx (19 tests) 110ms
 ✓ server/test/database-password-recovery.test.ts (2 tests) 82ms
 ✓ server/test/purchase-archive-membership.test.ts (2 tests) 1099ms
   ✓ approval-time weekly archive membership > archives only approved normal nonhazardous requests using their successful decision time  703ms
   ✓ approval-time weekly archive membership > rolls back approval, audit, and notifications when archive insertion fails  395ms
 ✓ server/test/purchased.test.ts (2 tests) 1465ms
   ✓ approved to purchased transition > enforces hazardous/nonhazardous roles, approved state, and optimistic versions  819ms
   ✓ approved to purchased transition > routes approval tasks, broadcasts completion, notifies the applicant, audits it, and removes it only from active queues  645ms
 ✓ server/test/registration-invites-storage.test.ts (2 tests) 558ms
 ✓ server/test/performance-database.test.ts (2 tests) 78ms
 ✓ server/test/inventory-cas-search.test.ts (2 tests) 775ms
   ✓ inventory CAS search > adds CAS matching while retaining name and specification matching  415ms
   ✓ inventory CAS search > keeps a null-CAS record searchable/viewable and makes a later CAS supplement searchable  359ms
 ✓ server/test/deleted-user-exclusion.test.ts (1 test) 537ms
   ✓ deleted user exclusions > treats an active tombstone as unavailable to every auth, member, account, target, and recipient query  537ms
 ✓ server/test/auth.test.ts (2 tests) 821ms
   ✓ authentication and server-side roles > logs in with an HttpOnly cookie and rejects invalid credentials  426ms
   ✓ authentication and server-side roles > enforces account administration on the server  393ms
 ✓ server/test/routing.test.ts (2 tests) 1052ms
   ✓ catalog and notification routing > routes approved normal, urgent, and hazardous requests to the correct catalogs  708ms
   ✓ catalog and notification routing > notification category switches block only future messages, not audit or business data  343ms
 ✓ server/test/account-deletion.test.ts (5 tests) 4124ms
   ✓ DELETE /api/users/:id > allows only super admins and rejects self, missing, and already deleted targets  490ms
   ✓ DELETE /api/users/:id > returns 409 when a stale authenticated actor leaves the target as the last active super admin  1743ms
   ✓ DELETE /api/users/:id > irreversibly removes a demo login identity while retaining its display name and permits admin reuse  718ms
   ✓ DELETE /api/users/:id > preserves the original display name across business history while registration reuses the removed username  747ms
   ✓ DELETE /api/users/:id > serializes concurrent deletion so a non-demo login identity is removed exactly once  424ms
 ✓ server/test/database-account-deletion.test.ts (2 tests) 56ms
 ✓ server/test/purchase-approval-matrix-v18.test.ts (7 tests) 4329ms
   ✓ V1.8 corrected purchase approval model > assigns the four request classes to their exact initial stage and notification audience  440ms
   ✓ V1.8 corrected purchase approval model > routes every pending-stage modification to the same corrected approval audience  398ms
   ✓ V1.8 corrected purchase approval model > enforces the complete role-by-request-class first-decision matrix with server-side 403s  964ms
   ✓ V1.8 corrected purchase approval model > exposes only the correct stage in each role queue, including hazardous-buyer approval navigation data  690ms
   ✓ V1.8 corrected purchase approval model > keeps urgent hazardous approval two-stage and creates procurement work only after hazardous review  582ms
   ✓ V1.8 corrected purchase approval model > maps defer/edit back to the same approval stage and supports legacy normal-hazardous deferred rows  752ms
   ✓ V1.8 corrected purchase approval model > cannot gain urgent hazardous-review authority by editing a normal hazardous request  502ms
 ✓ client/src/purchase-tasks-ui.test.tsx (6 tests) 45ms
 ✓ client/src/purchase-action-dialog.test.tsx (4 tests) 17ms
 ✓ client/src/invite-management.test.tsx (4 tests) 26ms
 ✓ client/src/invite-copy.test.tsx (10 tests) 28ms
 ✓ client/src/inventory-action-dialogs.test.tsx (4 tests) 14ms
 ✓ client/src/inventory-forms.test.tsx (5 tests) 15ms
 ✓ server/test/static-cache.test.ts (1 test) 125ms
 ✓ client/src/audit-view.test.tsx (1 test) 18ms
 ✓ client/src/password-reset-admin-ui.test.tsx (5 tests) 32ms
 ✓ client/src/chemical-correction-dialog.test.tsx (7 tests) 48ms
 ✓ client/src/purchase-approval-ui-v18.test.tsx (5 tests) 22ms
 ✓ client/src/App.test.tsx (8 tests) 26ms
 ✓ client/src/purchase-weekly-ui.test.tsx (4 tests) 9ms
 ✓ client/src/action-dialog.test.tsx (3 tests) 10ms
 ✓ client/src/password-recovery-ui.test.tsx (4 tests) 19ms
 ✓ client/src/account-action-dialog.test.tsx (5 tests) 24ms
 ✓ client/src/inbound-requests-ui.test.tsx (5 tests) 24ms
 ✓ server/test/cabinet-validation.test.ts (2 tests) 13ms
 ✓ client/src/role-labels.test.tsx (2 tests) 7ms
 ✓ client/src/native-dialog-guard.test.tsx (1 test) 5ms
 ✓ client/src/inventory-requests.test.tsx (3 tests) 9ms
 ✓ client/src/purchase-view.test.tsx (5 tests) 4ms
 ✓ server/test/purchase-weeks.test.ts (4 tests) 6ms
 ✓ client/src/realtime-events.test.tsx (3 tests) 5ms
 ✓ client/src/notification-filter.test.tsx (2 tests) 2ms
 ✓ server/test/cabinets.test.ts (2 tests) 4ms
 ✓ server/test/cas-validation.test.ts (4 tests) 4ms
 ✓ client/src/purchase-status.test.tsx (2 tests) 3ms
 ✓ server/test/performance-benchmark.test.ts (3 tests) 3ms
 ✓ server/test/purchase-approved-withdraw.test.ts (28 tests) 14861ms
   ✓ approved withdrawal specification 1 and 3.1 > applicant can withdraw own approved purchase, hazardous=false  655ms
   ✓ approved withdrawal specification 1 and 3.1 > applicant can withdraw own approved purchase, hazardous=true  575ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {}  552ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {"comment":""}  583ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {"comment":" \n "}  584ms
   ✓ approved withdrawal specification 1 and 3.1 > validates trimmed maximum length and strict schema  625ms
   ✓ approved withdrawal specification 1 and 3.1 > member-b hazardous=false => 403  595ms
   ✓ approved withdrawal specification 1 and 3.1 > member-b hazardous=true => 403  589ms
   ✓ approved withdrawal specification 1 and 3.1 > admin hazardous=false => 200  572ms
   ✓ approved withdrawal specification 1 and 3.1 > admin hazardous=true => 403  490ms
   ✓ approved withdrawal specification 1 and 3.1 > hazard hazardous=false => 403  469ms
   ✓ approved withdrawal specification 1 and 3.1 > hazard hazardous=true => 200  472ms
   ✓ approved withdrawal specification 1 and 3.1 > teacher hazardous=false => 200  455ms
   ✓ approved withdrawal specification 1 and 3.1 > teacher hazardous=true => 200  470ms
   ✓ approved withdrawal specification 1 and 3.1 > terminal purchased returns conflict for owner and other actors  501ms
   ✓ approved withdrawal specification 1 and 3.1 > terminal rejected returns conflict for owner and other actors  482ms
   ✓ approved withdrawal specification 1 and 3.1 > terminal withdrawn returns conflict for owner and other actors  469ms
   ✓ approved withdrawal specification 1 and 3.1 > rejects stale version without audit or notifications  467ms
   ✓ approved withdrawal specification 1 and 3.1 > excludes disabled preferences, inactive recipients and self even when owner is a buyer: false  565ms
   ✓ approved withdrawal specification 1 and 3.1 > excludes disabled preferences, inactive recipients and self even when owner is a buyer: true  530ms
   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: false normal  577ms
   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: false urgent  550ms
   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: true normal  531ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_normal permission, no reason, audit and notifications  495ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_super permission, no reason, audit and notifications  503ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_hazardous permission, no reason, audit and notifications  533ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy deferred permission, no reason, audit and notifications  514ms
   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy deferred_hazardous permission, no reason, audit and notifications  455ms

 Test Files  61 passed (61)
      Tests  267 passed (267)
   Start at  11:52:18
   Duration  15.94s (transform 2.10s, setup 0ms, collect 18.77s, tests 61.45s, environment 11ms, prepare 6.21s)

(node:31872) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:34784) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:10832) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:35500) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:22356) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:24420) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:16548) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:26596) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:37212) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:35704) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:35052) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27704) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:3932) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:37544) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:36808) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:37544) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:7756) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27500) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:33740) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | server/test/registration.test.ts > self-service member registration > rolls back user, invite, session, audit, and notification when invite consumption fails after user insertion
Error: forced consumption failure
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\system.ts:94:98
    at transaction (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\database.ts:177:19)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\system.ts:86:19
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\http.ts:18:79
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at next (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:157:13)
    at Route.dispatch (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:117:3)
    at handle (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:435:11)
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:295:15 {
  code: 'ERR_SQLITE_ERROR',
  errcode: 1811,
  errstr: 'constraint failed'
}

(node:34296) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:11204) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:33388) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | server/test/inventory-correction.test.ts > stored chemical detail correction > rolls back the chemical and emits nothing when structured audit persistence fails
Error: forced correction audit failure
    at insertAudit (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\domain.ts:9:30)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\inventory.ts:98:21
    at transaction (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\database.ts:177:19)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\inventory.ts:90:23
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\http.ts:18:79
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at next (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:157:13)
    at Route.dispatch (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:117:3)
    at handle (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:435:11)
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17) {
  code: 'ERR_SQLITE_ERROR',
  errcode: 1811,
  errstr: 'constraint failed'
}

(node:15804) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:9040) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:22952) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:17500) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:35824) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:10956) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:37204) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:30920) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:36560) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | server/test/purchase-archive-membership.test.ts > approval-time weekly archive membership > rolls back approval, audit, and notifications when archive insertion fails
Error: archive failed
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\purchases.ts:279:118
    at transaction (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\database.ts:177:19)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\purchases.ts:272:23
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\server\src\http.ts:18:79
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at next (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:157:13)
    at Route.dispatch (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\route.js:117:3)
    at handle (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:435:11)
    at Layer.handleRequest (D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\lib\layer.js:152:17)
    at D:\hermes\worktrees\lab-chemical-manager-v1-10-approved-withdraw\node_modules\router\index.js:295:15 {
  code: 'ERR_SQLITE_ERROR',
  errcode: 1811,
  errstr: 'constraint failed'
}

(node:33860) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:15852) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:32196) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

```

Exit code: 0

### V1.10 invite-copy lint

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
npm run lint
```

Raw stdout followed by raw stderr:

```text

> lab-chemical-manager-v1@1.0.0 lint
> tsc -p server/tsconfig.json --noEmit && tsc -p client/tsconfig.json --noEmit


```

Exit code: 0

### V1.10 invite-copy build

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
npm run build
```

Raw stdout followed by raw stderr:

```text

> lab-chemical-manager-v1@1.0.0 build
> npm run build:server && npm run build:client


> lab-chemical-manager-v1@1.0.0 build:server
> tsc -p server/tsconfig.json


> lab-chemical-manager-v1@1.0.0 build:client
> vite build --config client/vite.config.ts

vite v7.3.6 building client environment for production...
transforming...
✓ 83 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.44 kB │ gzip:  0.34 kB
dist/assets/index-D-tHaa86.css   14.45 kB │ gzip:  3.91 kB
dist/assets/index-BjsRJ0g2.js   307.32 kB │ gzip: 92.79 kB
✓ built in 659ms

```

Exit code: 0

### V1.10 invite-copy acceptance

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
npm run acceptance
```

Raw stdout followed by raw stderr:

```text

> lab-chemical-manager-v1@1.0.0 acceptance
> npm run build:server && node server/dist/server/scripts/acceptance.js


> lab-chemical-manager-v1@1.0.0 build:server
> tsc -p server/tsconfig.json

PASS health: empty in-memory SQLite database returns 200
PASS roles: five demo logins and server-side 403/200 authorization
PASS password recovery: current-password change, HttpOnly hash-only request, cookie isolation, admin queue/decision, appeal, approved reset, session revocation, zero plaintext leakage
PASS invite registration: admin generation, member/hazard 403, hash-only storage, member-only registration, reuse/revoke/expiry failure
PASS inventory/realtime/correction: CAS inbound/search, all-role active A1 correction, actual audit actors, auth/state/version/no-op guards, structured private audit, summary-only public audit, cross-owner move, discard, two clients
PASS storage locations: legacy C rejected; C1/C2/G1/G2 direct inbound/query; illegal single-location shelves rejected; A↔C1 movement
PASS proxy inbound: normalized CAS retained through C1 approval, C2 shelf rejection, pending scopes, authorization/version conflicts, reject/withdraw, realtime
PASS purchase state machine: four-class matrix, super-only urgent first stage, hazardous second-stage defer/edit/approve, reject/withdraw
PASS purchase tasks: server summaries, role-specific approval/procurement queues, hazardous/nonhazardous routing
PASS dangerous-goods routing: normal/urgent catalogs and hazardous buyer queue
PASS weekly archive rollover: approval membership, current empty week, descending historical statistics
PASS purchased lifecycle: active-queue removal plus cross-week archive and purchased retention
PASS approved withdrawal: permissions, reason, version, audit, recipients, realtime, queue counts and weekly retention
PASS preferences/audit: future category blocked while inventory and immutable public audit remain
PASS account deletion: login identity/private-state removal, retained historical names/rows/FKs, safe realtime/disconnect, username reuse, guards, demo/non-demo, concurrent idempotence
ACCEPTANCE OK (83 audit entries verified)
(node:27488) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

```

Exit code: 0

### V1.10 invite-copy performance

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
node server/dist/server/scripts/performance-benchmark.js
```

Raw stdout followed by raw stderr:

```text
{
  "context": "current-machine regression only; not a claim of target-server equivalence",
  "database": {
    "temporaryFile": true,
    "journalMode": "WAL",
    "seeded": {
      "auditRows": 1200,
      "purchaseRows": 600
    }
  },
  "endpoints": [
    {
      "name": "health",
      "runs": 100,
      "p50Ms": 15.44,
      "p95Ms": 16.48,
      "responseBytes": 15,
      "rowCount": 1
    },
    {
      "name": "audit",
      "runs": 30,
      "p50Ms": 15.17,
      "p95Ms": 17.62,
      "responseBytes": 106613,
      "rowCount": 500
    },
    {
      "name": "purchases",
      "runs": 30,
      "p50Ms": 14.75,
      "p95Ms": 16.13,
      "responseBytes": 192015,
      "rowCount": 500
    }
  ],
  "concurrency": {
    "requests": 20,
    "errors": 0,
    "elapsedMs": 12.94
  },
  "rss": {
    "bytes": 119648256,
    "megabytes": 114.11
  },
  "thresholds": {
    "p95BelowMs": 200,
    "rssBelowMegabytes": 250,
    "passed": true,
    "failures": []
  }
}
(node:32164) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

```

Exit code: 0

### V1.10 invite-copy bundle and byte guard

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
node .tmp/invite-round2-check.cjs
```

Raw stdout followed by raw stderr:

```text
{
  "files": [
    "index-BjsRJ0g2.js"
  ],
  "fallback": true,
  "affordance": true,
  "requiredReasonLabel": true,
  "nativePromptConfirmCalls": 0,
  "byteIdenticalBaselineFiles": 129,
  "passed": true
}

```

Exit code: 0

### V1.10 invite-copy diff-check

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
git diff --check
```

Raw stdout followed by raw stderr:

```text
docs/TDD_EVIDENCE.md:4285: trailing whitespace.
++     59|
warning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/invite-management.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-action-dialog.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-tasks-ui.test.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-tasks-ui.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/TDD_EVIDENCE.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/scripts/acceptance.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/src/purchases.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'shared/validation.ts', LF will be replaced by CRLF the next time Git touches it

```

Exit code: 2

The follow-up whitespace check found an additional historical line at 4285 and its new diagnostic echo; their line-ending spaces were also normalized without changing transcript content.

### V1.10 invite-copy diff-check GREEN

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
git diff --check
```

Raw stdout followed by raw stderr:

```text
warning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/invite-management.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-action-dialog.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-tasks-ui.test.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-tasks-ui.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/TDD_EVIDENCE.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/scripts/acceptance.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/src/purchases.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'shared/validation.ts', LF will be replaced by CRLF the next time Git touches it

```

Exit code: 0

### V1.10 invite-code copy final verification snapshot — 2026-09-14

- Authoritative addendum read completely as UTF-8 before edits. New invite-copy tests were written before production changes; RED command and raw stdout/stderr are under V1.10 invite-code copy fix above (exit 1: missing clipboard module; existing 4 invite tests passed).
- Focused GREEN: npx vitest run client/src/invite-copy.test.tsx client/src/invite-management.test.tsx — 2 files, 14/14 tests, exit 0. Ten new tests cover full-code API writes, absent/rejected API fallback, selectable hidden textarea, cleanup/restored selection, missing APIs, false/throw failure, exact messages and shared click handlers.
- npm test: 61 files, 267/267 tests passed, exit 0; includes unchanged round-1 withdrawal tests and invite-management assertions.
- npm run lint: exit 0. npm run build: exit 0; 83 client modules; production JS 307.32 kB / gzip 92.79 kB.
- npm run acceptance: exit 0; ACCEPTANCE OK (83 audit entries verified), including approved withdrawal.
- node server/dist/server/scripts/performance-benchmark.js: exit 0; health/audit/purchases p95 16.48/17.62/16.13 ms, RSS 114.11 MB, 20 concurrent requests, 0 errors; all thresholds passed. Temporary database removed by benchmark finally; current-machine result only.
- Production bundle guard: fallback execCommand/textarea implementation and 点击复制邀请码 affordance present; prior required withdrawal-reason label present; native prompt/confirm call expressions 0; exit 0.
- SHA-256 baseline guard: 129 existing files outside authorized editable files remain byte-identical, including all protected round-1 implementation/tests, existing invite-management tests, package manifest and lockfile.
- git diff --check: exit 0 after normalizing the seven requested historical lines plus additional historical line 4285 and its diagnostic echo at 4909. Historical transcript text is preserved; earlier whitespace-failure snapshots are superseded by this round.
- README and release notes include the invite-copy fix and updated verification status. No new dependencies, lockfile edits, DDL/migration changes, commit, push or tag; single writer. Verification used in-memory/deleted temporary databases and ephemeral ports, never port 3000; no persistent or remote database was accessed.
- Real plain-HTTP LAN clipboard/paste end-to-end validation was deliberately not performed: assigned to the coordinator. localhost is a secure context and cannot establish that result. Coordinator must generate an invite over a non-localhost HTTP address, exercise code/button copying, and paste the full code; no real-LAN success is claimed here.
- Existing temporary verification directories were retained; this round adds local evidence/baseline/guard helpers there. No candidate service remains running from this round.

Reproducible production-bundle and protected-byte guard (.tmp/invite-round2-check.cjs; baseline hashes captured before this round’s edits):

```js
const fs = require('node:fs');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const ts = require('typescript');
const baseline = JSON.parse(fs.readFileSync('.tmp/invite-round2-before.json', 'utf8').replace(/^﻿/, ''));
const allowed = ['client/src/invite-management.tsx', 'docs/TDD_EVIDENCE.md', 'docs/RELEASE_NOTES_V1_10.md', 'README.md'];
let unchanged = 0;
for (const [path, hash] of Object.entries(baseline)) {
  if (allowed.includes(path.split(String.fromCharCode(92)).join('/'))) continue;
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex').toUpperCase(), hash, path + ' changed');
  unchanged++;
}
const files = fs.readdirSync('client/dist/assets').filter(file => file.endsWith('.js'));
let fallback = false; let affordance = false; let reason = false; let nativeCalls = 0;
for (const file of files) {
  const source = fs.readFileSync('client/dist/assets/' + file, 'utf8');
  fallback ||= source.includes('execCommand') && source.includes('textarea');
  affordance ||= source.includes('点击复制邀请码');
  reason ||= source.includes('撤销原因（必填）');
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  function visit(node) {
    if (ts.isCallExpression(node)) {
      const expression = node.expression;
      const name = ts.isIdentifier(expression) ? expression.text : ts.isPropertyAccessExpression(expression) ? expression.name.text : ts.isElementAccessExpression(expression) && ts.isStringLiteral(expression.argumentExpression) ? expression.argumentExpression.text : '';
      if (name === 'prompt' || name === 'confirm') nativeCalls++;
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
}
assert(files.length > 0); assert(fallback); assert(affordance); assert(reason); assert.equal(nativeCalls, 0);
console.log(JSON.stringify({ files, fallback, affordance, requiredReasonLabel: reason, nativePromptConfirmCalls: nativeCalls, byteIdenticalBaselineFiles: unchanged, passed: true }, null, 2));

```

### V1.10 invite-copy final diff-check

Command (TEMP/TMP=verification-temp; NO_COLOR=1):

```text
git diff --check
```

Raw stdout followed by raw stderr:

```text
warning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/invite-management.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-action-dialog.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-tasks-ui.test.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'client/src/purchase-tasks-ui.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/TDD_EVIDENCE.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/scripts/acceptance.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'server/src/purchases.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'shared/validation.ts', LF will be replaced by CRLF the next time Git touches it

```

Exit code: 0

## V1.10.2 version consistency

2026-09-14. Amendment 1 governs RED: assertions 2, 3, 4 and 5 fail; assertion 1 passes. Before RED, the only change was server/test/version-consistency.test.ts. Metadata remained at baseline. Commands run with NO_COLOR=1. Raw stdout/stderr are captured losslessly as JSON strings, preserving line endings and trailing whitespace without Markdown whitespace errors.

### RED

~~~text
npx vitest run server/test/version-consistency.test.ts
~~~

~~~json
{
  "exitCode": 1,
  "stdout": "\n RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-10-2-version\n\n ❯ server/test/version-consistency.test.ts (5 tests | 4 failed) 10ms\n   ✓ version consistency > 1: package.json version has three numeric components 1ms\n   × version consistency > 2: README.md has one release version line matching package.json 6ms\n     → README.md release versions: 1.10.0; package.json version: 1.0.0: expected [ 1, 10, +0 ] to deeply equal [ 1, +0, +0 ]\n   × version consistency > 3: README.md has exactly one Windows deployment zip matching package.json 1ms\n     → README.md deployment filenames: lab-chemical-manager-v1.9.0-windows-deploy.zip; package.json version: 1.0.0: expected [ 1, 9, +0 ] to deeply equal [ 1, +0, +0 ]\n   × version consistency > 4: release notes exist for the package.json version 1ms\n     → docs/RELEASE_NOTES_V1_0.md is missing for package.json version 1.0.0: expected false to be true // Object.is equality\n   × version consistency > 5: README.md contains no stale Windows deployment zip examples 1ms\n     → README.md deployment filenames: lab-chemical-manager-v1.9.0-windows-deploy.zip; package.json version: 1.0.0: expected [ Array(1) ] to deeply equal []\n\n Test Files  1 failed (1)\n      Tests  4 failed | 1 passed (5)\n   Start at  13:08:26\n   Duration  534ms (transform 27ms, setup 0ms, collect 24ms, tests 10ms, environment 0ms, prepare 64ms)\n\n",
  "stderr": "\n⎯⎯⎯⎯⎯⎯⎯ Failed Tests 4 ⎯⎯⎯⎯⎯⎯⎯\n\n FAIL  server/test/version-consistency.test.ts > version consistency > 2: README.md has one release version line matching package.json\nAssertionError: README.md release versions: 1.10.0; package.json version: 1.0.0: expected [ 1, 10, +0 ] to deeply equal [ 1, +0, +0 ]\n\n- Expected\n+ Received\n\n  [\n    1,\n-   0,\n+   10,\n    0,\n  ]\n\n ❯ server/test/version-consistency.test.ts:21:53\n     19|     const diagnostic = 'README.md release versions: ' + (lines.map((ma…\n     20|     expect(lines, diagnostic).toHaveLength(1);\n     21|     expect(numericVersion(lines[0][1]), diagnostic).toEqual(numericVer…\n       |                                                     ^\n     22|   });\n     23| \n\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/4]⎯\n\n FAIL  server/test/version-consistency.test.ts > version consistency > 3: README.md has exactly one Windows deployment zip matching package.json\nAssertionError: README.md deployment filenames: lab-chemical-manager-v1.9.0-windows-deploy.zip; package.json version: 1.0.0: expected [ 1, 9, +0 ] to deeply equal [ 1, +0, +0 ]\n\n- Expected\n+ Received\n\n  [\n    1,\n-   0,\n+   9,\n    0,\n  ]\n\n ❯ server/test/version-consistency.test.ts:26:61\n     24|   it('3: README.md has exactly one Windows deployment zip matching pac…\n     25|     expect(zipMatches, zipDiagnostic).toHaveLength(1);\n     26|     expect(numericVersion(zipMatches[0][1]), zipDiagnostic).toEqual(nu…\n       |                                                             ^\n     27|   });\n     28| \n\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/4]⎯\n\n FAIL  server/test/version-consistency.test.ts > version consistency > 4: release notes exist for the package.json version\nAssertionError: docs/RELEASE_NOTES_V1_0.md is missing for package.json version 1.0.0: expected false to be true // Object.is equality\n\n- Expected\n+ Received\n\n- true\n+ false\n\n ❯ server/test/version-consistency.test.ts:32:118\n     30|     const [major, minor, patch] = numericVersion(version);\n     31|     const path = 'docs/RELEASE_NOTES_V' + major + '_' + minor + (patch…\n     32|     expect(existsSync(fileURLToPath(new URL(path, root))), path + ' is…\n       |                                                                                                                      ^\n     33|   });\n     34| \n\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/4]⎯\n\n FAIL  server/test/version-consistency.test.ts > version consistency > 5: README.md contains no stale Windows deployment zip examples\nAssertionError: README.md deployment filenames: lab-chemical-manager-v1.9.0-windows-deploy.zip; package.json version: 1.0.0: expected [ Array(1) ] to deeply equal []\n\n- Expected\n+ Received\n\n- []\n+ [\n+   \"lab-chemical-manager-v1.9.0-windows-deploy.zip\",\n+ ]\n\n ❯ server/test/version-consistency.test.ts:37:56\n     35|   it('5: README.md contains no stale Windows deployment zip examples',…\n     36|     const stale = zipMatches.filter((match) => numericVersion(match[1]…\n     37|     expect(stale.map(([name]) => name), zipDiagnostic).toEqual([]);\n       |                                                        ^\n     38|   });\n     39| });\n\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[4/4]⎯\n\n"
}
~~~

### GREEN

~~~text
npx vitest run server/test/version-consistency.test.ts
~~~

~~~json
{
  "exitCode": 0,
  "stdout": "\n RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-10-2-version\n\n ✓ server/test/version-consistency.test.ts (5 tests) 4ms\n\n Test Files  1 passed (1)\n      Tests  5 passed (5)\n   Start at  13:09:09\n   Duration  539ms (transform 25ms, setup 0ms, collect 26ms, tests 4ms, environment 0ms, prepare 69ms)\n\n",
  "stderr": ""
}
~~~

### Full tests

~~~text
npm test
~~~

~~~json
{
  "exitCode": 0,
  "stdout": "\n> lab-chemical-manager-v1@1.10.2 test\n> vitest run\n\n\n RUN  v3.2.7 D:/hermes/worktrees/lab-chemical-manager-v1-10-2-version\n\n ✓ client/src/chemical-correction-dialog.test.tsx (7 tests) 58ms\n ✓ server/test/database-acid-cabinet.test.ts (2 tests) 987ms\n   ✓ V1.4 A/B-only direct V1.9 migration > preserves every legacy business value/FK/index and is idempotent while adding null CAS and all new locations  511ms\n   ✓ V1.4 A/B-only direct V1.9 migration > rolls back fully, restores foreign keys, and leaves no temporary tables on a failed check  474ms\n ✓ client/src/App.test.tsx (8 tests) 28ms\n ✓ server/test/database-v19-upgrade.test.ts (3 tests) 1270ms\n   ✓ V1.9 storage/CAS schema and populated V1.8 upgrade > preserves every populated V1.8 business row except C→C1 and new null CAS, including history and custom indexes  658ms\n   ✓ V1.9 storage/CAS schema and populated V1.8 upgrade > rolls back C/CAS table work and movement rewrites while restoring foreign keys on failure  603ms\n ✓ client/src/password-recovery-ui.test.tsx (4 tests) 24ms\n ✓ server/test/database-password-recovery.test.ts (2 tests) 78ms\n ✓ server/test/purchased.test.ts (2 tests) 1504ms\n   ✓ approved to purchased transition > enforces hazardous/nonhazardous roles, approved state, and optimistic versions  861ms\n   ✓ approved to purchased transition > routes approval tasks, broadcasts completion, notifies the applicant, audits it, and removes it only from active queues  642ms\n ✓ client/src/password-reset-admin-ui.test.tsx (5 tests) 40ms\n ✓ server/test/password-recovery-request.test.ts (5 tests) 1821ms\n   ✓ public password recovery request > issues a seven-day 32-byte HttpOnly cookie and commits only a digest plus safe admin actions  405ms\n   ✓ public password recovery request > adds Secure to both issue and clear cookies only when configured  620ms\n ✓ client/src/purchase-approved-withdraw-ui.test.tsx (19 tests) 104ms\n ✓ client/src/purchase-tasks-ui.test.tsx (6 tests) 44ms\n ✓ server/test/password-reset-admin.test.ts (5 tests) 2120ms\n   ✓ authenticated password reset request queue > is limited to normal/super admins, independent of preferences, and returns only safe pending/appealed identity data  620ms\n   ✓ authenticated password reset request queue > commits approvals/rejections with reviewer, audit, subject notification, realtime, and matching-cookie states  489ms\n   ✓ authenticated password reset request queue > requires a rejection explanation and allows exactly one version/state-protected concurrent decision  395ms\n   ✓ authenticated password reset request queue > expires an overdue request before rejecting the decision with a generic conflict  305ms\n   ✓ authenticated password reset request queue > rolls back the decision and audit when subject notification persistence fails  310ms\n ✓ client/src/invite-copy.test.tsx (10 tests) 29ms\n ✓ server/test/password-recovery-public.test.ts (5 tests) 2321ms\n   ✓ public password recovery lookup > returns only the matching browser state and never reveals another browser request  403ms\n   ✓ public password recovery lookup > uses only one active non-deleted name match and handles expiry without exposing details  338ms\n   ✓ public password change with current password > atomically changes the password, revokes sessions and recovery authority, and writes a secret-free audit  639ms\n   ✓ public password change with current password > validates the new password and gives the same generic error for a missing name or wrong current password  395ms\n   ✓ public password change with current password > rolls back password and session changes when the audit insert fails  545ms\n ✓ client/src/inbound-requests-ui.test.tsx (5 tests) 16ms\n ✓ server/test/realtime.test.ts (6 tests) 2471ms\n   ✓ authenticated Socket.IO realtime > delivers one committed change to two authenticated clients without refresh  488ms\n   ✓ authenticated Socket.IO realtime > broadcasts a committed detail correction to every online user with a summary-only audit event  446ms\n   ✓ authenticated Socket.IO realtime > broadcasts inbound request creation and atomic approval changes  404ms\n   ✓ authenticated Socket.IO realtime > broadcasts safe invite creation and revocation changes without plaintext  408ms\n   ✓ authenticated Socket.IO realtime > broadcasts safe invite consumption after registration commits  442ms\n ✓ client/src/account-action-dialog.test.tsx (5 tests) 25ms\n ✓ server/test/inventory-correction.test.ts (6 tests) 2664ms\n   ✓ stored chemical detail correction > lets non-owner member Bob correct Alice's active A1 chemical and records Bob as the audit actor  470ms\n   ✓ stored chemical detail correction > lets the owner change only detail fields and keeps structured before/after server-side behind a public summary  380ms\n   ✓ stored chemical detail correction > allows every authenticated role on active A1 while preserving auth, strict-field, CAS-clearing, and discarded guards  783ms\n   ✓ stored chemical detail correction > returns 400 for a normalized no-op and 409 for stale or concurrent versions without extra audits  329ms\n   ✓ stored chemical detail correction > commits before broadcasting the existing inventory revision event and exposes no structured audit in realtime  358ms\n   ✓ stored chemical detail correction > rolls back the chemical and emits nothing when structured audit persistence fails  342ms\n ✓ server/test/registration.test.ts (7 tests) 2728ms\n   ✓ self-service member registration > atomically creates a hashed member, session, public audit, notification, and compatible cookie  473ms\n   ✓ self-service member registration > honors super-admin account notification preferences  427ms\n   ✓ self-service member registration > rejects confirmation mismatch, role injection, short passwords, and invalid usernames without side effects  348ms\n   ✓ self-service member registration > returns a Chinese 409 conflict for a duplicate username  409ms\n   ✓ self-service member registration > uses one generic Chinese error for nonexistent, malformed, expired, revoked, and used invitations, while missing/empty codes are 400  407ms\n   ✓ self-service member registration > rolls back user, invite, session, audit, and notification when invite consumption fails after user insertion  326ms\n   ✓ self-service member registration > allows exactly one of two concurrent registrations to consume a single invitation  337ms\n ✓ client/src/purchase-approval-ui-v18.test.tsx (5 tests) 26ms\n ✓ client/src/purchase-action-dialog.test.tsx (4 tests) 17ms\n ✓ server/test/inbound-requests.test.ts (6 tests) 2945ms\n   ✓ proxy inbound create and approval > approves a C1 proxy inbound request and rejects C2 before creating a request  490ms\n   ✓ proxy inbound create and approval > creates only a pending request scoped to requester/target, then atomically approves it into stock  621ms\n   ✓ proxy inbound create and approval > rejects self-targeting and disabled targets  457ms\n   ✓ proxy inbound create and approval > keeps the incoming queue visible when proxy inbound messages are disabled  394ms\n   ✓ proxy inbound rejection and withdrawal > lets only the target reject a pending request without creating stock, then notifies and audits  467ms\n   ✓ proxy inbound rejection and withdrawal > lets only the requester withdraw a pending request without creating stock, then notifies and audits  514ms\n ✓ server/test/inventory.test.ts (4 tests) 1817ms\n   ✓ inventory vertical slice > supports C1 direct inbound, strict C queries, and bidirectional A/B to C moves  565ms\n   ✓ inventory vertical slice > persists inbound stock in its shelf with atomic audit and routed messages  332ms\n   ✓ inventory vertical slice > locks direct inbound ownership to the authenticated user and rejects legacy owner overrides  448ms\n   ✓ inventory vertical slice > moves another member’s chemical, discards without deleting, and rejects invalid shelf data  471ms\n ✓ client/src/inventory-action-dialogs.test.tsx (4 tests) 26ms\n ✓ server/test/password-recovery-appeal-reset.test.ts (7 tests) 2987ms\n   ✓ public password recovery appeal > reopens the matching rejected request with safe audit, admin notification, realtime, and no purchase task  483ms\n   ✓ public password recovery appeal > expires rejected authority and rolls back a failed notification transaction  323ms\n   ✓ public approved password reset > atomically consumes matching approved authority, changes password, revokes sessions, clears cookie, audits, and emits safely  621ms\n   ✓ public approved password reset > validates passwords, denies missing/wrong cookies generically, and rejects wrong state or expiry without changing password  377ms\n   ✓ public approved password reset > allows one concurrent consumption and rejects token reuse  330ms\n   ✓ public approved password reset > rolls back password, sessions, request consumption, and audit together  555ms\n ✓ client/src/inventory-forms.test.tsx (5 tests) 22ms\n ✓ client/src/invite-management.test.tsx (4 tests) 27ms\n ✓ server/test/database-weekly-archives.test.ts (1 test) 393ms\n   ✓ weekly purchase archive migration > adds only the archive table and idempotently backfills eligible V1.3 rows without changing legacy data  393ms\n ✓ client/src/purchase-view.test.tsx (5 tests) 4ms\n ✓ server/test/performance-database.test.ts (2 tests) 107ms\n ✓ server/test/database-account-deletion.test.ts (2 tests) 74ms\n ✓ server/test/purchase-tasks.test.ts (2 tests) 1745ms\n   ✓ role-specific purchase task queues > derives approval and procurement summaries from server-side role queries  909ms\n   ✓ role-specific purchase task queues > filters procurement tasks by a strictly validated bound request type  835ms\n ✓ server/test/registration-invites-storage.test.ts (2 tests) 673ms\n   ✓ registration invite cryptography and hash-only persistence > generates unique LSF codes with exactly 192 random bits and stores only SHA-256 plus a non-reconstructable hint  316ms\n   ✓ V1.5 additive registration invite upgrade > preserves every old table row byte-for-byte, creates the empty indexed table, passes FK check, and is idempotent  356ms\n ✓ server/test/registration-invites-api.test.ts (4 tests) 2502ms\n   ✓ registration invite generation and scoped listing > enforces the complete role matrix and a strict empty creation body  671ms\n   ✓ registration invite generation and scoped listing > returns plaintext once, writes only safe audit data, scopes normal admins to their own rows, and lets super admins list all  575ms\n   ✓ registration invite revocation > enforces ownership, super-admin override, active status, and optimistic versions without leaking plaintext  686ms\n   ✓ registration invite revocation > returns 409 for expired and used invites  570ms\n ✓ client/src/purchase-weekly-ui.test.tsx (4 tests) 13ms\n ✓ server/test/account-deletion.test.ts (5 tests) 4530ms\n   ✓ DELETE /api/users/:id > allows only super admins and rejects self, missing, and already deleted targets  503ms\n   ✓ DELETE /api/users/:id > returns 409 when a stale authenticated actor leaves the target as the last active super admin  1832ms\n   ✓ DELETE /api/users/:id > irreversibly removes a demo login identity while retaining its display name and permits admin reuse  807ms\n   ✓ DELETE /api/users/:id > preserves the original display name across business history while registration reuses the removed username  894ms\n   ✓ DELETE /api/users/:id > serializes concurrent deletion so a non-demo login identity is removed exactly once  492ms\n ✓ server/test/bounded-lists.test.ts (3 tests) 1291ms\n   ✓ bounded high-volume list queries > returns at most the newest 500 audit rows ordered by id descending  452ms\n   ✓ bounded high-volume list queries > caps purchases all/mine at 500 while leaving complete task and catalog semantics visible  454ms\n   ✓ bounded high-volume list queries > keeps 500 notification rows but obtains unreadCount from an independent COUNT  384ms\n ✓ client/src/action-dialog.test.tsx (3 tests) 10ms\n ✓ server/test/purchase-approval-matrix-v18.test.ts (7 tests) 4685ms\n   ✓ V1.8 corrected purchase approval model > assigns the four request classes to their exact initial stage and notification audience  409ms\n   ✓ V1.8 corrected purchase approval model > routes every pending-stage modification to the same corrected approval audience  499ms\n   ✓ V1.8 corrected purchase approval model > enforces the complete role-by-request-class first-decision matrix with server-side 403s  989ms\n   ✓ V1.8 corrected purchase approval model > exposes only the correct stage in each role queue, including hazardous-buyer approval navigation data  729ms\n   ✓ V1.8 corrected purchase approval model > keeps urgent hazardous approval two-stage and creates procurement work only after hazardous review  661ms\n   ✓ V1.8 corrected purchase approval model > maps defer/edit back to the same approval stage and supports legacy normal-hazardous deferred rows  820ms\n   ✓ V1.8 corrected purchase approval model > cannot gain urgent hazardous-review authority by editing a normal hazardous request  576ms\n ✓ server/test/version-consistency.test.ts (5 tests) 5ms\n ✓ server/test/purchases.test.ts (2 tests) 1109ms\n   ✓ purchase request state machine > lets normal admins decide normal requests while enforcing comments and optimistic versions  483ms\n   ✓ purchase request state machine > restricts urgent approval to super admins and owner-only editing/withdrawal  625ms\n ✓ server/test/cabinets.test.ts (2 tests) 3ms\n ✓ server/test/inventory-cas.test.ts (3 tests) 1345ms\n   ✓ CAS in direct and proxy inbound > normalizes optional direct-inbound CAS to string/null and does not make it unique  445ms\n   ✓ CAS in direct and proxy inbound > rejects malformed and wrong-check-digit CAS at both inbound boundaries with Chinese errors  429ms\n   ✓ CAS in direct and proxy inbound > stores normalized CAS on a pending request and transfers it unchanged on approval  467ms\n ✓ server/test/routing.test.ts (2 tests) 1155ms\n   ✓ catalog and notification routing > routes approved normal, urgent, and hazardous requests to the correct catalogs  761ms\n   ✓ catalog and notification routing > notification category switches block only future messages, not audit or business data  392ms\n ✓ server/test/purchase-archive-membership.test.ts (2 tests) 1246ms\n   ✓ approval-time weekly archive membership > archives only approved normal nonhazardous requests using their successful decision time  801ms\n   ✓ approval-time weekly archive membership > rolls back approval, audit, and notifications when archive insertion fails  443ms\n ✓ server/test/static-cache.test.ts (1 test) 137ms\n ✓ client/src/notification-filter.test.tsx (2 tests) 4ms\n ✓ server/test/cabinet-validation.test.ts (2 tests) 8ms\n ✓ server/test/inventory-cas-search.test.ts (2 tests) 861ms\n   ✓ inventory CAS search > adds CAS matching while retaining name and specification matching  441ms\n   ✓ inventory CAS search > keeps a null-CAS record searchable/viewable and makes a later CAS supplement searchable  419ms\n ✓ server/test/purchase-weekly-api.test.ts (4 tests) 1959ms\n   ✓ weekly normal purchase catalog APIs > always returns an empty current week and permits only normal/super admins  689ms\n   ✓ weekly normal purchase catalog APIs > returns descending archived weeks with approved and purchased statistics  368ms\n   ✓ weekly normal purchase catalog APIs > serves current or specified archived membership, retaining purchased and excluding urgent/hazardous rows  483ms\n   ✓ weekly normal purchase catalog APIs > rejects non-Mondays, impossible/loose dates, and repeated week queries with a Chinese 400  418ms\n ✓ client/src/inventory-requests.test.tsx (3 tests) 9ms\n ✓ client/src/realtime-events.test.tsx (3 tests) 5ms\n ✓ server/test/purchase-weeks.test.ts (4 tests) 5ms\n ✓ server/test/cas-validation.test.ts (4 tests) 7ms\n ✓ client/src/purchase-status.test.tsx (2 tests) 4ms\n ✓ server/test/auth.test.ts (2 tests) 854ms\n   ✓ authentication and server-side roles > logs in with an HttpOnly cookie and rejects invalid credentials  445ms\n   ✓ authentication and server-side roles > enforces account administration on the server  408ms\n ✓ server/test/deleted-user-exclusion.test.ts (1 test) 601ms\n   ✓ deleted user exclusions > treats an active tombstone as unavailable to every auth, member, account, target, and recipient query  600ms\n ✓ client/src/native-dialog-guard.test.tsx (1 test) 8ms\n ✓ server/test/performance-benchmark.test.ts (3 tests) 3ms\n ✓ client/src/role-labels.test.tsx (2 tests) 8ms\n ✓ client/src/audit-view.test.tsx (1 test) 18ms\n ✓ server/test/purchase-approved-withdraw.test.ts (28 tests) 16470ms\n   ✓ approved withdrawal specification 1 and 3.1 > applicant can withdraw own approved purchase, hazardous=false  706ms\n   ✓ approved withdrawal specification 1 and 3.1 > applicant can withdraw own approved purchase, hazardous=true  656ms\n   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {}  612ms\n   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {\"comment\":\"\"}  608ms\n   ✓ approved withdrawal specification 1 and 3.1 > rejects missing/blank reason without writes: {\"comment\":\" \\n \"}  704ms\n   ✓ approved withdrawal specification 1 and 3.1 > validates trimmed maximum length and strict schema  761ms\n   ✓ approved withdrawal specification 1 and 3.1 > member-b hazardous=false => 403  702ms\n   ✓ approved withdrawal specification 1 and 3.1 > member-b hazardous=true => 403  684ms\n   ✓ approved withdrawal specification 1 and 3.1 > admin hazardous=false => 200  584ms\n   ✓ approved withdrawal specification 1 and 3.1 > admin hazardous=true => 403  538ms\n   ✓ approved withdrawal specification 1 and 3.1 > hazard hazardous=false => 403  558ms\n   ✓ approved withdrawal specification 1 and 3.1 > hazard hazardous=true => 200  531ms\n   ✓ approved withdrawal specification 1 and 3.1 > teacher hazardous=false => 200  553ms\n   ✓ approved withdrawal specification 1 and 3.1 > teacher hazardous=true => 200  513ms\n   ✓ approved withdrawal specification 1 and 3.1 > terminal purchased returns conflict for owner and other actors  579ms\n   ✓ approved withdrawal specification 1 and 3.1 > terminal rejected returns conflict for owner and other actors  547ms\n   ✓ approved withdrawal specification 1 and 3.1 > terminal withdrawn returns conflict for owner and other actors  574ms\n   ✓ approved withdrawal specification 1 and 3.1 > rejects stale version without audit or notifications  466ms\n   ✓ approved withdrawal specification 1 and 3.1 > excludes disabled preferences, inactive recipients and self even when owner is a buyer: false  576ms\n   ✓ approved withdrawal specification 1 and 3.1 > excludes disabled preferences, inactive recipients and self even when owner is a buyer: true  596ms\n   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: false normal  593ms\n   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: false urgent  511ms\n   ✓ approved withdrawal specification 1 and 3.1 > removes active queues and counts but retains weekly membership: true normal  557ms\n   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_normal permission, no reason, audit and notifications  519ms\n   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_super permission, no reason, audit and notifications  593ms\n   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy pending_hazardous permission, no reason, audit and notifications  516ms\n   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy deferred permission, no reason, audit and notifications  557ms\n   ✓ approved withdrawal specification 1 and 3.1 > preserves legacy deferred_hazardous permission, no reason, audit and notifications  576ms\n\n Test Files  62 passed (62)\n      Tests  272 passed (272)\n   Start at  13:09:10\n   Duration  17.66s (transform 2.23s, setup 0ms, collect 17.21s, tests 68.05s, environment 11ms, prepare 6.33s)\n\n",
  "stderr": "(node:22668) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:13632) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:28704) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:5336) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:5320) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:31952) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:35248) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:27264) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:27232) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:9040) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:1424) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:10964) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:16548) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:32572) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:26572) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:26996) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:5336) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:24780) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:20648) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\nstderr | server/test/registration.test.ts > self-service member registration > rolls back user, invite, session, audit, and notification when invite consumption fails after user insertion\nError: forced consumption failure\n    at D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\server\\src\\system.ts:94:98\n    at transaction (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\server\\src\\database.ts:177:19)\n    at D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\server\\src\\system.ts:86:19\n    at D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\server\\src\\http.ts:18:79\n    at Layer.handleRequest (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\lib\\layer.js:152:17)\n    at next (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\lib\\route.js:157:13)\n    at Route.dispatch (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\lib\\route.js:117:3)\n    at handle (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\index.js:435:11)\n    at Layer.handleRequest (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\lib\\layer.js:152:17)\n    at D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\index.js:295:15 {\n  code: 'ERR_SQLITE_ERROR',\n  errcode: 1811,\n  errstr: 'constraint failed'\n}\n\nstderr | server/test/inventory-correction.test.ts > stored chemical detail correction > rolls back the chemical and emits nothing when structured audit persistence fails\nError: forced correction audit failure\n    at insertAudit (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\server\\src\\domain.ts:9:30)\n    at D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\server\\src\\inventory.ts:98:21\n    at transaction (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\server\\src\\database.ts:177:19)\n    at D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\server\\src\\inventory.ts:90:23\n    at D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\server\\src\\http.ts:18:79\n    at Layer.handleRequest (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\lib\\layer.js:152:17)\n    at next (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\lib\\route.js:157:13)\n    at Route.dispatch (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\lib\\route.js:117:3)\n    at handle (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\index.js:435:11)\n    at Layer.handleRequest (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\lib\\layer.js:152:17) {\n  code: 'ERR_SQLITE_ERROR',\n  errcode: 1811,\n  errstr: 'constraint failed'\n}\n\n(node:27568) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:37796) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:34876) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:32580) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:16460) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:36680) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:35620) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:6232) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:37736) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:36048) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:32500) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:37824) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:24684) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n(node:36988) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\nstderr | server/test/purchase-archive-membership.test.ts > approval-time weekly archive membership > rolls back approval, audit, and notifications when archive insertion fails\nError: archive failed\n    at D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\server\\src\\purchases.ts:279:118\n    at transaction (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\server\\src\\database.ts:177:19)\n    at D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\server\\src\\purchases.ts:272:23\n    at D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\server\\src\\http.ts:18:79\n    at Layer.handleRequest (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\lib\\layer.js:152:17)\n    at next (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\lib\\route.js:157:13)\n    at Route.dispatch (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\lib\\route.js:117:3)\n    at handle (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\index.js:435:11)\n    at Layer.handleRequest (D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\lib\\layer.js:152:17)\n    at D:\\hermes\\worktrees\\lab-chemical-manager-v1-10-2-version\\node_modules\\router\\index.js:295:15 {\n  code: 'ERR_SQLITE_ERROR',\n  errcode: 1811,\n  errstr: 'constraint failed'\n}\n\n(node:15768) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n"
}
~~~

### Lint

~~~text
npm run lint
~~~

~~~json
{
  "exitCode": 0,
  "stdout": "\n> lab-chemical-manager-v1@1.10.2 lint\n> tsc -p server/tsconfig.json --noEmit && tsc -p client/tsconfig.json --noEmit\n\n",
  "stderr": ""
}
~~~

### Build

~~~text
npm run build
~~~

~~~json
{
  "exitCode": 0,
  "stdout": "\n> lab-chemical-manager-v1@1.10.2 build\n> npm run build:server && npm run build:client\n\n\n> lab-chemical-manager-v1@1.10.2 build:server\n> tsc -p server/tsconfig.json\n\n\n> lab-chemical-manager-v1@1.10.2 build:client\n> vite build --config client/vite.config.ts\n\nvite v7.3.6 building client environment for production...\ntransforming...\n✓ 83 modules transformed.\nrendering chunks...\ncomputing gzip size...\ndist/index.html                   0.44 kB │ gzip:  0.34 kB\ndist/assets/index-D-tHaa86.css   14.45 kB │ gzip:  3.91 kB\ndist/assets/index-BjsRJ0g2.js   307.32 kB │ gzip: 92.79 kB\n✓ built in 708ms\n",
  "stderr": ""
}
~~~

### Acceptance

~~~text
npm run acceptance
~~~

~~~json
{
  "exitCode": 0,
  "stdout": "\n> lab-chemical-manager-v1@1.10.2 acceptance\n> npm run build:server && node server/dist/server/scripts/acceptance.js\n\n\n> lab-chemical-manager-v1@1.10.2 build:server\n> tsc -p server/tsconfig.json\n\nPASS health: empty in-memory SQLite database returns 200\nPASS roles: five demo logins and server-side 403/200 authorization\nPASS password recovery: current-password change, HttpOnly hash-only request, cookie isolation, admin queue/decision, appeal, approved reset, session revocation, zero plaintext leakage\nPASS invite registration: admin generation, member/hazard 403, hash-only storage, member-only registration, reuse/revoke/expiry failure\nPASS inventory/realtime/correction: CAS inbound/search, all-role active A1 correction, actual audit actors, auth/state/version/no-op guards, structured private audit, summary-only public audit, cross-owner move, discard, two clients\nPASS storage locations: legacy C rejected; C1/C2/G1/G2 direct inbound/query; illegal single-location shelves rejected; A↔C1 movement\nPASS proxy inbound: normalized CAS retained through C1 approval, C2 shelf rejection, pending scopes, authorization/version conflicts, reject/withdraw, realtime\nPASS purchase state machine: four-class matrix, super-only urgent first stage, hazardous second-stage defer/edit/approve, reject/withdraw\nPASS purchase tasks: server summaries, role-specific approval/procurement queues, hazardous/nonhazardous routing\nPASS dangerous-goods routing: normal/urgent catalogs and hazardous buyer queue\nPASS weekly archive rollover: approval membership, current empty week, descending historical statistics\nPASS purchased lifecycle: active-queue removal plus cross-week archive and purchased retention\nPASS approved withdrawal: permissions, reason, version, audit, recipients, realtime, queue counts and weekly retention\nPASS preferences/audit: future category blocked while inventory and immutable public audit remain\nPASS account deletion: login identity/private-state removal, retained historical names/rows/FKs, safe realtime/disconnect, username reuse, guards, demo/non-demo, concurrent idempotence\nACCEPTANCE OK (83 audit entries verified)\n",
  "stderr": "(node:35292) ExperimentalWarning: SQLite is an experimental feature and might change at any time\n(Use `node --trace-warnings ...` to show where the warning was created)\n"
}
~~~

### Whitespace check

~~~text
git diff --check
~~~

~~~json
{
  "exitCode": 0,
  "stdout": "",
  "stderr": "warning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it\nwarning: in the working copy of 'docs/REMOTE_TO_LOCAL_MIGRATION.md', LF will be replaced by CRLF the next time Git touches it\nwarning: in the working copy of 'docs/TDD_EVIDENCE.md', LF will be replaced by CRLF the next time Git touches it\nwarning: in the working copy of 'package.json', LF will be replaced by CRLF the next time Git touches it\n"
}
~~~

### Independent version cross-check

~~~powershell
node -e "const fs=require('node:fs'); const version=JSON.parse(fs.readFileSync('package.json','utf8')).version; const readme=fs.readFileSync('README.md','utf8'); console.log(JSON.stringify({packageVersion:version,readmeVersions:[...readme.matchAll(/[*][*][Vv]([0-9]+[.][0-9]+[.][0-9]+)[*][*]/g)].map(m=>m[1]),deploymentVersions:[...readme.matchAll(/lab-chemical-manager-v([0-9]+[.][0-9]+[.][0-9]+)-windows-deploy[.]zip/g)].map(m=>m[1])},null,2));"
~~~

~~~json
{
  "exitCode": 0,
  "stdout": "{\n  \"packageVersion\": \"1.10.2\",\n  \"readmeVersions\": [\n    \"1.10.2\"\n  ],\n  \"deploymentVersions\": [\n    \"1.10.2\"\n  ]\n}\n",
  "stderr": ""
}
~~~

### Final scope review

Final scope review: only the six specified files changed. package.json differs only in version; dependencies and lockfile unchanged. Prior TDD evidence remains an unchanged prefix; historical migration content is identical after removing the new pointer and separator. UPGRADE.md and frozen V1.10/V1.10.1 notes are unchanged. No production source edits, DDL/migration changes, commit, push or tag. Tests and acceptance use existing isolated database fixtures and ephemeral ports. All five guard tests and all 272 tests across 62 files pass; lint/build/acceptance (83 audit entries) pass. Independent node -e output reports 1.10.2 for metadata, release line and deployment filename. No implementation clause remains unfulfilled; section 6 coordinator verification, merge, tagging, packaging, publication and remote readback remain assigned to the coordinator after this handoff.

### Final whitespace check

~~~text
git diff --check
~~~

~~~json
{
  "exitCode": 0,
  "stdout": "",
  "stderr": "warning: in the working copy of 'README.md', LF will be replaced by CRLF the next time Git touches it\nwarning: in the working copy of 'docs/TDD_EVIDENCE.md', LF will be replaced by CRLF the next time Git touches it\nwarning: in the working copy of 'package.json', LF will be replaced by CRLF the next time Git touches it\n"
}
~~~
