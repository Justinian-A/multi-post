# MultiPost - 多平台内容发布助手

<div align="center">

![Electron](https://img.shields.io/badge/Electron-31-blue.svg)
![React](https://img.shields.io/badge/React-18-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue.svg)
![License](https://img.shields.io/badge/License-MIT-green.svg)

**一站式内容创作与发布工具，让你的内容触达全平台**

[功能特性](#功能特性) • [快速开始](#快速开始) • [架构设计](#架构设计) • [开发日志](#开发日志)

</div>

---

## 📖 项目简介

MultiPost 是一款专为内容创作者设计的桌面应用，帮助你在多个平台（知乎、微信公众号、B站、小红书等）同步发布内容，无需重复编辑和格式调整。

### 🎯 解决的痛点

- **格式适配麻烦**：不同平台对标题长度、图片数量、标签格式要求不同
- **重复编辑低效**：同一内容需要在多个平台重复编辑发布
- **发布状态难追踪**：无法统一查看各平台发布记录和统计

### 💡 核心价值

- **一次编辑，多端发布**：自动适配各平台格式要求
- **智能内容适配**：标题截断、图片压缩、标签转换
- **发布全链路管理**：草稿 → 模拟发布 → 正式发布 → 历史记录

---

## ✨ 功能特性

### 📝 内容编辑
- 富文本编辑器（粗体、斜体、下划线、列表、链接、图片、代码块）
- 实时预览功能
- 标签管理
- 多平台选择

### 🔄 内容适配
- 自动适配各平台格式要求
- 标题长度自动截断
- 图片格式/尺寸校验
- 标签格式转换

### 🤖 浏览器自动化
- Playwright 驱动
- 支持知乎、微信公众号、B站、小红书
- 登录状态管理
- 自动发布

### 📋 草稿管理
- 草稿保存/更新/删除
- 关键词搜索
- 草稿列表展示

### 📊 发布历史
- 发布记录查看
- 按平台筛选
- 发布统计（总数、成功率）

### ⏰ 定时发布
- 创建定时任务
- 自动执行发布
- 任务状态管理

### 📦 发布队列
- 批量发布管理
- 并发控制
- 任务状态追踪

---

## 🚀 快速开始

### 环境要求

- Node.js >= 18
- npm >= 9
- Windows 10/11 (推荐)

### 安装

```bash
# 克隆项目
git clone https://github.com/YOUR_USERNAME/multi-post.git
cd multi-post

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

### 打包

```bash
# 构建项目
npm run build

# 打包 Windows 安装包
npm run dist:win

# 打包 macOS 安装包
npm run dist:mac

# 打包 Linux 安装包
npm run dist:linux
```

---

## 🏗️ 架构设计

### 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 桌面框架 | Electron | 跨平台桌面应用 |
| 前端框架 | React + TypeScript | UI 开发 |
| 组件库 | Ant Design | 企业级 UI 组件 |
| 浏览器自动化 | Playwright | 模拟用户操作 |
| 数据存储 | SQLite (better-sqlite3) | 本地数据持久化 |
| 构建工具 | Vite + electron-vite | 快速构建 |

### 项目结构

```
MultiPost/
├── src/
│   ├── main/                    # Electron 主进程
│   │   ├── index.ts             # 入口文件
│   │   └── services/            # 核心服务
│   │       ├── playwright.ts    # Playwright 管理器
│   │       ├── database.ts      # 数据库服务
│   │       ├── publish-queue.ts # 发布队列
│   │       ├── scheduled-publish.ts # 定时发布
│   │       ├── zhihu-automation.ts  # 知乎自动化
│   │       ├── wechat-automation.ts # 微信自动化
│   │       ├── bilibili-automation.ts # B站自动化
│   │       └── xiaohongshu-automation.ts # 小红书自动化
│   ├── preload/                 # 预加载脚本
│   │   └── index.ts
│   └── renderer/                # React 渲染进程
│       └── src/
│           ├── components/      # 组件
│           │   ├── Sidebar.tsx  # 侧边栏
│           │   └── editor/      # 编辑器组件
│           ├── pages/           # 页面
│           │   ├── EditorPage.tsx    # 编辑器页面
│           │   ├── DraftsPage.tsx    # 草稿列表
│           │   ├── HistoryPage.tsx   # 发布历史
│           │   ├── ScheduledPage.tsx # 定时发布
│           │   ├── PlatformsPage.tsx # 平台管理
│           │   └── SettingsPage.tsx  # 设置页面
│           └── services/        # 前端服务
│               └── adapters/    # 内容适配引擎
├── dev-logs/                    # 开发日志
├── package.json
└── electron.vite.config.ts
```

### 扩展新平台

只需实现 `PlatformDriver` 接口即可扩展新平台：

```typescript
interface PlatformDriver {
  readonly config: PlatformConfig
  initialize(): Promise<void>
  getLoginStatus(): Promise<LoginStatus>
  openLoginPage(): Promise<void>
  adaptContent(content: Content): Promise<AdaptedContent>
  publish(content: AdaptedContent): Promise<PublishResult>
  preview(content: AdaptedContent): Promise<PreviewResult>
  cleanup(): Promise<void>
}
```

---

## 📐 各平台适配规则

| 平台 | 标题限制 | 图片限制 | 标签格式 | 特殊要求 |
|------|----------|----------|----------|----------|
| 知乎 | 100字 | 20张 | 无前缀 | 支持专栏 |
| 微信公众号 | 64字 | 20张 | 无标签 | 需要摘要 |
| B站 | 80字 | 9张 | 无前缀 | 动态/专栏 |
| 小红书 | 20字 | 9张 | #前缀 | 3:4比例图片 |

---

## 📅 开发日志

详见 [dev-logs/](./dev-logs/) 目录

### 开发周期

| 阶段 | 内容 | 状态 |
|------|------|------|
| 第一阶段 | 项目初始化、基础框架 | ✅ |
| 第二阶段 | 平台驱动架构 | ✅ |
| 第三阶段 | 内容适配引擎 | ✅ |
| 第四阶段 | 浏览器自动化 | ✅ |
| 第五阶段 | 数据存储 | ✅ |
| 第六阶段 | 草稿管理 | ✅ |
| 第七阶段 | 发布历史 | ✅ |
| 第八阶段 | 定时发布 | ✅ |
| 第九阶段 | 多平台自动化 | ✅ |
| 第十阶段 | 测试与修复 | ✅ |
| 第十一阶段 | UI 优化 | ✅ |
| 第十二阶段 | 打包发布 | ✅ |
| 第十三阶段 | 发布队列 | ✅ |

---

## 🤝 贡献指南

### PR 规范

1. **基于功能分支**：每个 PR 只做一件事
2. **标题清晰**：一句话说明本 PR 新增/修改了什么
3. **描述完整**：
   - 功能描述：说明该功能的作用与使用方式
   - 实现思路：简要说明技术选型或核心实现逻辑
   - 测试方式：如何验证该功能正常运行
4. **保持可运行**：PR 合并后，主分支代码需保持可运行状态

### Commit 规范

```
<type>(<scope>): <subject>

<body>

<footer>
```

类型：
- `feat`: 新功能
- `fix`: 修复 bug
- `docs`: 文档更新
- `style`: 代码格式（不影响功能）
- `refactor`: 重构
- `test`: 测试相关
- `chore`: 构建/工具相关

---

## 📄 License

MIT License

---

## 🙏 致谢

- [Electron](https://www.electronjs.org/)
- [React](https://react.dev/)
- [Ant Design](https://ant.design/)
- [Playwright](https://playwright.dev/)
- [Vite](https://vitejs.dev/)

---

<div align="center">

**如果这个项目对你有帮助，请给一个 ⭐ Star 支持一下！**

</div>
