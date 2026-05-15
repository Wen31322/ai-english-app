# AI English App

智能英语学习平台 — React + Express + TailwindCSS + DeepSeek AI

## 项目结构

```
├── frontend/          # React 19 + Vite 8 + TailwindCSS 4
│   └── src/
│       ├── pages/     # 5 个页面
│       ├── components/ # Layout 组件
│       └── context/   # AuthContext
├── backend/           # Express 5 + SQLite + DeepSeek API
│   └── src/
│       ├── server.js  # 全部 API 路由
│       └── database.js # 数据库初始化
└── vocabulary/        # 外部词汇数据
```

## 快速开始

### 1. 配置环境变量

```bash
cd backend
cp .env.example .env
# 编辑 .env，填入 DeepSeek API Key
```

### 2. 安装依赖

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. 启动开发服务器

```bash
# 终端 1: 后端 (端口 3001)
cd backend && npm run dev

# 终端 2: 前端 (端口 5173, 自动代理 /api → 3001)
cd frontend && npm run dev
```

浏览器打开 `http://localhost:5173`

## 生产部署

```bash
# 构建前端
cd frontend && npm run build   # 输出到 dist/

# 启动后端 (生产模式)
cd backend && NODE_ENV=production node src/server.js
```

### 环境变量

| 变量 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| `DEEPSEEK_API_KEY` | 是 | - | DeepSeek API Key |
| `PORT` | 否 | 3001 | 后端端口 |
| `JWT_SECRET` | 建议 | 内置默认值 | JWT 签名密钥 |
| `DB_PATH` | 否 | backend/english_learning.db | SQLite 数据库路径 |

## 技术栈

- **前端**: React 19 · Vite 8 · TailwindCSS 4 · React Router 7 · react-markdown
- **后端**: Express 5 · better-sqlite3 · bcryptjs · jsonwebtoken · axios
- **AI**: DeepSeek Chat API (deepseek-chat)
- **数据库**: SQLite (WAL 模式)
