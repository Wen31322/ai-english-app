# AI English App — 完整功能说明文档

## 项目概览

AI English App 是一个面向中国大学生的智能英语学习平台，提供 AI 驱动的英语对话、作文批改、单词学习和四项技能训练功能。

| 项目 | 详情 |
|------|------|
| **前端** | React 19 + React Router 7 + Vite 8 + Tailwind CSS 4 |
| **后端** | Node.js + Express 5 |
| **AI 引擎** | DeepSeek Chat API (`deepseek-chat` 模型) |
| **数据库** | SQLite (better-sqlite3) |
| **UI 风格** | 深色科技风格 (ChatGPT 风格深色主题) |
| **前端端口** | 5173 (Vite, 含 `/api` 代理转发到后端) |
| **后端端口** | 3001 |

---

## 目录结构

```
AI-English-App/
├── frontend/                         # React 前端
│   ├── src/
│   │   ├── main.jsx                  # 入口 + BrowserRouter
│   │   ├── App.jsx                   # 路由配置
│   │   ├── index.css                 # 全局样式 + Tailwind + 自定义组件样式
│   │   ├── components/
│   │   │   └── Layout.jsx            # 通用页面外壳 (导航栏 + 标题 + 快捷入口)
│   │   └── pages/
│   │       ├── Home.jsx              # 首页/落地页
│   │       ├── Chat.jsx              # AI 英语聊天
│   │       ├── Essay.jsx             # 作文批改
│   │       ├── Vocabulary.jsx        # 单词学习
│   │       └── Training.jsx          # AI 英语训练 (阅读/翻译/写作/完形)
│   ├── package.json
│   └── vite.config.js                # Vite 配置 (含 proxy -> 3001)
│
├── backend/                          # Express 后端
│   ├── src/
│   │   ├── server.js                 # Express 服务 + 全部 API 路由
│   │   └── database.js               # SQLite 数据库初始化/迁移/种子数据
│   ├── english_learning.db           # SQLite 数据库文件 (自动生成)
│   ├── package.json
│   └── .env                          # API Key 环境变量 (需手动配置)
│
└── vocabulary/                       # 外部词汇原始 JSON 文件
    ├── 1-初中-顺序.json
    ├── 2-高中-顺序.json
    ├── 3-CET4-顺序.json
    ├── 4-CET6-顺序.json
    ├── 5-考研-顺序.json
    ├── cleaned_vocabulary.json       # 清洗合并后的统一格式
    └── import_vocabulary.sql         # 分批 SQL 导入脚本
```

---

## 路由表

| 路径 | 页面 | 说明 |
|------|------|------|
| `/` | Home | 首页，含 Hero 区和四大功能卡片 |
| `/chat` | Chat | AI 沉浸式英语对话 |
| `/essay` | Essay | 作文输入 + AI 批改 + 多维度反馈 |
| `/vocabulary` | Vocabulary | 等级卡片选词库 + 单词列表 + AI 查词 + 收藏 |
| `/training` | Training | 三大步AI训练：选择类型 → 选等级 → 做题/批改 |

---

## 页面功能详解

### 1. 首页 (`/`)

- **顶部导航栏**: 毛玻璃效果，Logo + 五大页面链接 + "开始使用" CTA
- **Hero 区域**: 渐变标题"用 AI 重新定义英语学习方式"，副标题描述，两个 CTA 按钮（免费开始/了解更多），底部三个统计数据（50万+活跃学习者/98%满意度/多模型驱动）
- **功能卡片区**: AI 英语聊天、作文批改、单词学习、AI 英语训练四张卡片，各有独特颜色主题（cyan/blue/violet/emerald），hover 时边框变色 + 箭头滑入
- **页脚**: Logo + 版权信息 + 隐私政策/服务条款/联系我们链接

### 2. AI 英语聊天 (`/chat`)

- **左侧栏**: Logo + "New Chat" 按钮 + 对话列表（标题/预览/日期）+ 删除按钮（hover 显示）+ 用户信息展示
- **聊天主区域**: 空状态欢迎页（AI 图标 + 推荐话题快速入口4个）/ 消息列表
- **消息气泡**: 用户消息靠右（青蓝渐变背景 + "U" 头像），AI 消息靠左（灰色背景 + "AI" 头像），带时间戳
- **打字指示器**: AI 回复时显示三弹跳圆点动画
- **输入区**: textarea（Enter 发送/Shift+Enter 换行）+ 发送按钮
- **移动端**: 侧边栏变为滑出覆盖层，汉堡菜单切换
- **数据**: 3 条预设模拟对话（日常对话/语法讲解/旅行词汇），支持新建/切换/删除对话
- **API**: `POST /api/chat` → DeepSeek 英语教师角色回复

### 3. 作文批改 (`/essay`)

- **左栏**: 作文输入 textarea（实时字数统计 + 建议词数 120-180），"载入范文"和"重新批改"按钮，提交时 loading 动画
- **右栏**: 批改结果面板
  - 评分头部：综合评分（100分制）+ 语法/词汇/结构问题数量统计
  - 五个标签页：
    1. **语法纠错**: 原文错误 → 修正 → 中文解释
    2. **词汇建议**: 原文词汇 → 高级替代 → 替换理由
    3. **结构优化**: 问题名称 → 评论 → 改进建议
    4. **AI 总评**: 详细中文综合评价
    5. **修改后作文**: 完整修正后的版本
- **API**: `POST /api/essay` → DeepSeek 返回结构化 JSON 批改报告（至少30字符验证）

### 4. 单词学习 (`/vocabulary`)

- **AI 查词区**: 搜索框 → `POST /api/vocabulary` → DeepSeek 返回音标/释义/例句/记忆方法/同义词辨析
- **等级选择卡片**: 6 张卡片（中考/高考/四级/六级/考研/雅思）+ 1 张收藏卡片，各有独特 emoji 和颜色主题
- **单词列表页** (选择等级后):
  - 返回按钮 + 等级标题 + 收藏模式指示
  - 分类标签栏 (6 个等级 + "全部") + "只看收藏" 切换按钮
  - 单词卡片网格 (3 列)：单词 + 音标 + 释义 + 收藏星标 + 点击展开例句
  - 收藏的单词带琥珀色边框
  - 分页导航 (50 条/页): 页码 + 上一页/下一页 + 智能省略号（>7 页时）
- **API**: `GET /api/words`, `GET /api/words/favorites`, `POST /api/words/:id/favorite`

### 5. AI 英语训练 (`/training`)

**三步交互流程**:

**Step 1 — 选择训练类型**: 阅读/翻译/写作/完形填空四张卡片

**Step 2 — 选择配置**:
- 英语水平: 初级/中级/四级/六级-考研
- 翻译训练额外：翻译方向选择 (中译英/英译中)
- 写作训练额外：作文类型选择 (议论文/图表作文/应用文/校园话题) + 自定义主题输入框

**Step 3 — 做题与批改**:
- **阅读训练**: 文章 + 4 道选择题（ABCD 选项） + 提交答案/重新作答 + 显示解析 + 重点词汇列表
- **翻译训练**: 原文 + 用户翻译输入框 + AI批改按钮 + 批改结果面板(评分/语法错误/用词建议/更自然表达/翻译问题解析/AI优化译文) + 参考译文(可折叠) + 翻译要点 + 难点解析
- **写作训练**: 题目 + 写作思路(4步) + 用户作文输入框 + AI批改按钮 + 批改结果面板(评分/语法错误/拼写错误/高级表达建议/结构优化/Markdown渲染的修改后作文) + 参考范文(可折叠/Markdown) + 重点词汇 + 结构建议
- **完形填空**: 文章（含10空）+ 每题4选项（2×2格）+ 提交答案 + 自动评分 x/10 + 每道题显示正确/错误状态 + 解析

**API**: `POST /api/training` (生成题目), `POST /api/writing-correction` (作文批改), `POST /api/translation-correction` (翻译批改)

---

## 后端 API 完整清单

| 方法 | 路由 | 说明 | 请求体/参数 |
|------|------|------|------------|
| `GET` | `/api/health` | 健康检查 | - |
| `POST` | `/api/chat` | AI 英语对话 | `{ message }` |
| `POST` | `/api/essay` | AI 作文批改 | `{ essay }` (≥30字符) |
| `POST` | `/api/vocabulary` | AI 单词查询 | `{ word }` |
| `POST` | `/api/training` | 生成训练题目 | `{ type, level, direction?, essayType?, customTopic? }` |
| `POST` | `/api/writing-correction` | 写作AI批改 | `{ essay, prompt?, essayType?, level? }` |
| `POST` | `/api/translation-correction` | 翻译AI批改 | `{ translation, sourceText, direction?, level? }` |
| `GET` | `/api/words` | 单词列表(分页) | `?level=&page=&limit=50` |
| `GET` | `/api/words/search` | 单词搜索 | `?q=&limit=` |
| `GET` | `/api/words/favorites` | 收藏单词列表 | - |
| `POST` | `/api/words/:id/favorite` | 切换收藏 | URL 参数 `id` |

---

## 数据库

### 表: `vocabulary_words`

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | INTEGER PK | 单词 ID |
| `word` | TEXT NOT NULL | 英文单词 |
| `meaning` | TEXT NOT NULL | 中文释义 |
| `phonetic` | TEXT | 音标 |
| `level` | TEXT NOT NULL | 等级 (middle_school/gaokao/cet4/cet6/postgrad/ielts) |
| `example` | TEXT | 英文例句 |
| `example_cn` | TEXT | 例句中文翻译 |
| `favorite` | INTEGER | 收藏标记 (0/1) |
| `created_at` | TEXT | 创建时间 |

### 等级词汇分布

| 等级 | 代码 | 种子数据量 |
|------|------|-----------|
| 中考词汇 | `middle_school` | 外部 JSON 导入 |
| 高考词汇 | `gaokao` | 50 + 外部 JSON 导入 |
| 四级词汇 | `cet4` | 55 + 外部 JSON 导入 |
| 六级词汇 | `cet6` | 50 + 外部 JSON 导入 |
| 考研词汇 | `postgrad` | 50 + 外部 JSON 导入 |
| 雅思词汇 | `ielts` | 保留等级（可扩展） |

---

## AI 系统提示词角色设定

1. **AI 聊天** (`SYSTEM_PROMPT`): 经验丰富、耐心的英语教师，主要英语回复，复杂语法用中文解释，温和纠正错误，鼓励学生，150-300词回复，温暖语气
2. **作文批改** (`ESSAY_SYSTEM_PROMPT`): 专业英语作文教师，返回严格 JSON 含修正版/语法错误/词汇建议/结构反馈/评分
3. **单词查询** (`VOCAB_SYSTEM_PROMPT`): 专业英语词汇教师，返回音标/释义/例句/记忆方法/同义词辨析
4. **训练出题** (`TRAINING_SYSTEM_PROMPT`): 英语学习教练，根据训练类型和等级动态生成对应格式的题目
5. **写作批改** (`CORRECTION_SYSTEM_PROMPT`): 专业英语作文教师，返回评分/语法/拼写/高级建议/结构反馈/修改后作文(Markdown)
6. **翻译批改** (`TRANSLATION_CORRECTION_PROMPT`): 专业英语翻译教师，返回评分/语法/用词/自然表达/翻译问题/优化译文

---

## 全局样式系统

### 深色主题
- 主背景: `#09090b` (bg-neutral-950)
- 卡片背景: `#171717` (bg-neutral-900)
- 输入框背景: `#262626` (bg-neutral-800)
- 文字主色: `#fafafa` (white)
- 次要文字: `#a1a1aa` (text-neutral-400)
- 边框: `#27272a` (border-neutral-800)

### 渐变色
- 主渐变 (text-gradient): cyan-400 → blue-500 → violet-500
- 按钮渐变: cyan-500 → blue-600
- 翡翠按钮: emerald-500 → teal-600

### 自定义动画
- `animate-pulse-glow`: 呼吸式发光
- `animate-fade-up`: 上滑淡入 (4 个延迟变体)
- `card-lift`: 卡片 hover 上浮 4px

### Markdown 深色渲染 (`.prose-custom`)
- h1/h2/h3: 白色
- p: neutral-200 色，行高 1.85
- strong: 青色高亮
- em: 紫色
- code: 粉色 on 深灰背景
- blockquote: 青色左边框 + 灰色斜体

---

## 全局组件

### `Layout.jsx`
- 通用页面外壳，给 Essay/Vocabulary/Training 使用
- 顶部 sticky 毛玻璃导航栏：返回首页 ← + 当前页标题 + 四个页面快捷入口（当前页高亮）
- 内容区 max-w-7xl 居中 + padding

### 通用交互规则
- 所有页面都有：**加载态**（spinner + 文字）/ **空态**（引导提示）/ **错误态**（红色卡片 + 重试按钮）
- 所有 AI 调用都有打字/处理动画
- 移动端响应式：卡片从 1 列逐级增至 3-4 列，导航可折叠
- 深色科技风格贯穿全部页面：gradient 文字、glass morphism 导航、hover 边框变色、glow 阴影

---

## 如何启动

```bash
# 1. 配置后端 API Key
cd backend
cp .env.example .env
# 编辑 .env，填入 DeepSeek API Key

# 2. 启动后端 (端口 3001)
npm run dev

# 3. 启动前端 (端口 5173, 自动代理 /api → 3001)
cd ../frontend
npm run dev
```

浏览器打开 `http://localhost:5173`。
