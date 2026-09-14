# 第三方组件与许可

本软件以 **MIT** 许可发布，见 [`LICENSE`](LICENSE)。分发包（Release 中的 `windows-deploy` 部署包，以及其中的 `client/dist` 构建产物）包含或依赖以下第三方组件，它们同样使用 MIT 许可。本文件汇总其版权与许可，供分发时随附。

## 一、已打包进浏览器产物（`client/dist`）

| 组件 | 版本 | 许可 | 版权 |
|---|---|---|---|
| react | 19.2.8 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| react-dom | 19.2.8 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| socket.io-client | 4.8.3 | MIT | Copyright (c) 2014-present Guillermo Rauch and Socket.IO contributors |

## 二、部署时由 `npm ci --omit=dev` 安装（服务端运行时依赖，不打包进构建产物）

| 组件 | 版本 | 许可 | 版权 |
|---|---|---|---|
| express | 5.2.1 | MIT | Copyright (c) 2009-2014 TJ Holowaychuk; 2013-2014 Roman Shtylman; 2014-2015 Douglas Christopher Wilson |
| socket.io | 4.8.3 | MIT | Copyright (c) 2014-present Guillermo Rauch and Socket.IO contributors |
| zod | 4.5.2 | MIT | Copyright (c) 2025 Colin McDonnell |

## 三、开发与构建工具（不随分发包发布）

| 组件 | 版本 | 许可 |
|---|---|---|
| typescript | 5.9.3 | Apache-2.0 |
| vite | 7.3.6 | MIT |
| vitest | 3.2.7 | MIT |
| tsx | 4.23.12 | MIT |
| concurrently | 9.2.4 | MIT |
| @vitejs/plugin-react | 5.2.0 | MIT |

## 四、MIT 许可正文（适用于第一、二、三节中标注 MIT 的组件）

```text
MIT License

Copyright (c) <各组件版权人，见上表>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

每个组件在其 npm 包内自带完整 `LICENSE` 文件；本表仅作分发随附的汇总说明。升级依赖版本后应同步更新本文件的版本号。
