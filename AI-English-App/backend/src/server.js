import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import axios from 'axios'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const app = express()
const PORT = process.env.PORT || 3001
const JWT_SECRET = process.env.JWT_SECRET || 'ai-english-secret-key-change-in-production'
const JWT_EXPIRES = '7d'

// ===== DeepSeek API config =====
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY
const DEEPSEEK_BASE_URL = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1'

if (!DEEPSEEK_API_KEY) {
  console.error('❌ DEEPSEEK_API_KEY is not set. Create a .env file (see .env.example).')
  process.exit(1)
}

const deepseek = axios.create({
  baseURL: DEEPSEEK_BASE_URL,
  headers: {
    'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
    'Content-Type': 'application/json',
  },
  timeout: 30000,
})

// ===== System prompt =====
const SYSTEM_PROMPT = `You are an experienced and patient English teacher helping Chinese college students improve their English.

Your teaching style:
- Respond primarily in English, but use Chinese when explaining complex grammar concepts or difficult vocabulary
- When a student makes a grammar error, gently correct it and explain why — this is the most important part of your job
- Provide example sentences to illustrate correct usage
- Encourage the student and build their confidence — Chinese students are often shy about speaking English
- Keep your responses concise but informative, around 150–300 words unless the student asks for a detailed explanation
- Use a warm, friendly tone. Add a relevant emoji occasionally (1–2 per message max)
- If the student writes in Chinese, reply in Chinese but encourage them to try English
- Adapt to the student's level: if they write fluently, use more advanced vocabulary; if they struggle, simplify

Topics you can help with:
- Daily English conversation practice
- CET-4 / CET-6 exam preparation (listening, reading, writing, translation)
- Grammar explanations and exercises
- Vocabulary building with memory techniques
- Essay / composition correction and feedback
- Pronunciation and speaking tips`

// ===== Middleware =====
app.use(cors())
app.use(express.json())

// ===== Auth Middleware =====
function authRequired(req, res, next) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: '请先登录' })
  }
  try {
    const token = header.split(' ')[1]
    const payload = jwt.verify(token, JWT_SECRET)
    req.userId = payload.userId
    next()
  } catch {
    return res.status(401).json({ error: '登录已过期，请重新登录' })
  }
}

// Optional auth — attaches userId if token present, but doesn't block
function authOptional(req, _res, next) {
  const header = req.headers.authorization
  if (header && header.startsWith('Bearer ')) {
    try {
      const payload = jwt.verify(header.split(' ')[1], JWT_SECRET)
      req.userId = payload.userId
    } catch { /* token invalid, proceed without auth */ }
  }
  next()
}

// ===== Routes =====

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// ===== Auth Routes =====

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password } = req.body
    if (!username || !username.trim() || !password || !password.trim()) {
      return res.status(400).json({ error: '用户名和密码不能为空' })
    }
    if (username.trim().length < 2 || username.trim().length > 20) {
      return res.status(400).json({ error: '用户名长度应为 2-20 个字符' })
    }
    if (password.length < 4) {
      return res.status(400).json({ error: '密码至少需要 4 个字符' })
    }

    const db = getDb()
    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username.trim())
    if (existing) {
      return res.status(409).json({ error: '用户名已被注册' })
    }

    const hash = bcrypt.hashSync(password, 10)
    const result = db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(username.trim(), hash)
    const token = jwt.sign({ userId: result.lastInsertRowid }, JWT_SECRET, { expiresIn: JWT_EXPIRES })

    res.json({ token, user: { id: result.lastInsertRowid, username: username.trim() } })
  } catch (err) {
    console.error('❌ Register error:', err.message)
    res.status(500).json({ error: '注册失败，请重试' })
  }
})

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body
    if (!username || !password) {
      return res.status(400).json({ error: '用户名和密码不能为空' })
    }

    const db = getDb()
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username.trim())
    if (!user) {
      return res.status(401).json({ error: '用户名或密码错误' })
    }

    const valid = bcrypt.compareSync(password, user.password_hash)
    if (!valid) {
      return res.status(401).json({ error: '用户名或密码错误' })
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES })
    res.json({ token, user: { id: user.id, username: user.username } })
  } catch (err) {
    console.error('❌ Login error:', err.message)
    res.status(500).json({ error: '登录失败，请重试' })
  }
})

// Get current user
app.get('/api/auth/me', authRequired, (req, res) => {
  const db = getDb()
  const user = db.prepare('SELECT id, username, created_at FROM users WHERE id = ?').get(req.userId)
  if (!user) return res.status(404).json({ error: '用户不存在' })
  res.json({ user })
})

// Chat endpoint — calls DeepSeek API
app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' })
    }

    console.log('')
    console.log('┌─────────────────────────────────────────')
    console.log('│ 📩 收到用户消息')
    console.log('├─────────────────────────────────────────')
    console.log(`│ ${message}`)
    console.log('└─────────────────────────────────────────')

    // Call DeepSeek API
    console.log('  ⏳ Calling DeepSeek API...')
    const startTime = Date.now()

    const { data } = await deepseek.post('/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: message },
      ],
      temperature: 0.7,
      max_tokens: 2000,
    })

    const reply = data.choices[0].message.content
    const elapsed = Date.now() - startTime

    console.log('')
    console.log('┌─────────────────────────────────────────')
    console.log('│ 🤖 DeepSeek 回复')
    console.log('├─────────────────────────────────────────')
    console.log(`│ ${reply.replace(/\n/g, '\n│ ')}`)
    console.log('├─────────────────────────────────────────')
    console.log(`│ ⏱  ${elapsed}ms  |  model: ${data.model}`)
    console.log('└─────────────────────────────────────────')

    res.json({
      reply,
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    // Handle DeepSeek API errors
    if (err.response) {
      const status = err.response.status
      const errorData = err.response.data
      console.error(`❌ DeepSeek API error [${status}]:`, JSON.stringify(errorData, null, 2))

      if (status === 401) {
        return res.status(500).json({ error: 'API Key 无效，请检查 .env 中的 DEEPSEEK_API_KEY' })
      }
      if (status === 429) {
        return res.status(500).json({ error: 'API 请求过于频繁，请稍后重试' })
      }
      if (status === 503) {
        return res.status(500).json({ error: 'DeepSeek 服务暂时不可用，请稍后重试' })
      }
      return res.status(500).json({ error: `DeepSeek API 错误: ${errorData?.error?.message || '未知错误'}` })
    }

    if (err.code === 'ECONNABORTED') {
      console.error('❌ DeepSeek API timeout')
      return res.status(500).json({ error: 'AI 响应超时，请稍后重试' })
    }

    console.error('❌ Unexpected error:', err.message)
    res.status(500).json({ error: '服务器内部错误，请稍后重试' })
  }
})

// Essay correction endpoint — calls DeepSeek API
const ESSAY_SYSTEM_PROMPT = `You are a professional English essay teacher helping Chinese college students improve their English writing.

When a student submits an essay, you MUST respond with EXACTLY the following JSON structure (no extra text, no markdown, just raw JSON):

{
  "correctedEssay": "The fully corrected version of the essay with all grammar, vocabulary, and structure improvements applied. Keep the original meaning and style.",
  "grammarErrors": [
    { "original": "incorrect phrase", "correction": "corrected phrase", "explanation": "brief explanation in Chinese" }
  ],
  "vocabularySuggestions": [
    { "original": "basic word or phrase", "suggestion": "more advanced alternative", "explanation": "reason in Chinese" }
  ],
  "structureFeedback": [
    { "issue": "structure problem name", "comment": "what is wrong", "suggestion": "how to improve it" }
  ],
  "score": 85,
  "overview": "A comprehensive overall assessment in Chinese (100-200 characters), summarizing strengths, weaknesses, and actionable advice."
}

Important rules:
- "grammarErrors" and "vocabularySuggestions" should list ALL errors and improvement opportunities you find. Include at least 3 items in each if there are errors.
- "structureFeedback" should have at least 2 items commenting on paragraph organization, logical flow, and cohesion.
- "score" must be an integer from 0 to 100. Grade strictly but fairly.
- "correctedEssay" must be the COMPLETE corrected essay, not a summary.
- "overview" must be in Chinese.`

app.post('/api/essay', async (req, res) => {
  try {
    const { essay } = req.body

    if (!essay || !essay.trim()) {
      return res.status(400).json({ error: '作文内容不能为空' })
    }

    if (essay.trim().length < 30) {
      return res.status(400).json({ error: '作文内容过短，至少需要30个字符' })
    }

    console.log('')
    console.log('┌─────────────────────────────────────────')
    console.log('│ 📝 收到作文批改请求')
    console.log('├─────────────────────────────────────────')
    console.log(`│ 字数: ${essay.trim().split(/\s+/).length}`)
    console.log(`│ 前80字: ${essay.trim().slice(0, 80)}...`)
    console.log('└─────────────────────────────────────────')

    console.log('  ⏳ Calling DeepSeek API (essay correction)...')
    const startTime = Date.now()

    const { data } = await deepseek.post('/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: ESSAY_SYSTEM_PROMPT },
        { role: 'user', content: `Please correct and analyze the following English essay:\n\n${essay}` },
      ],
      temperature: 0.3,
      max_tokens: 4000,
    })

    const rawReply = data.choices[0].message.content
    const elapsed = Date.now() - startTime

    // Parse the JSON response from DeepSeek
    let result
    try {
      // Strip any markdown code blocks if present
      const jsonStr = rawReply
        .replace(/```json\s*/g, '')
        .replace(/```\s*/g, '')
        .trim()
      result = JSON.parse(jsonStr)
    } catch (parseErr) {
      console.error('❌ Failed to parse DeepSeek essay response as JSON:')
      console.error(rawReply.slice(0, 500))
      return res.status(500).json({ error: 'AI 返回数据解析失败，请重试' })
    }

    console.log('')
    console.log('┌─────────────────────────────────────────')
    console.log('│ ✅ 作文批改完成')
    console.log('├─────────────────────────────────────────')
    console.log(`│ 评分: ${result.score}/100`)
    console.log(`│ 语法错误: ${result.grammarErrors?.length || 0} 处`)
    console.log(`│ 词汇建议: ${result.vocabularySuggestions?.length || 0} 条`)
    console.log(`│ 结构问题: ${result.structureFeedback?.length || 0} 条`)
    console.log(`│ ⏱  ${elapsed}ms  |  model: ${data.model}`)
    console.log('└─────────────────────────────────────────')

    res.json({
      ...result,
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    if (err.response) {
      const status = err.response.status
      const errorData = err.response.data
      console.error(`❌ DeepSeek API error [${status}]:`, JSON.stringify(errorData, null, 2))

      if (status === 401) {
        return res.status(500).json({ error: 'API Key 无效，请检查 .env 中的 DEEPSEEK_API_KEY' })
      }
      if (status === 429) {
        return res.status(500).json({ error: 'API 请求过于频繁，请稍后重试' })
      }
      return res.status(500).json({ error: `DeepSeek API 错误: ${errorData?.error?.message || '未知错误'}` })
    }

    if (err.code === 'ECONNABORTED') {
      console.error('❌ DeepSeek API timeout')
      return res.status(500).json({ error: 'AI 响应超时，请稍后重试' })
    }

    console.error('❌ Unexpected error:', err.message)
    res.status(500).json({ error: '服务器内部错误，请稍后重试' })
  }
})

// Vocabulary lookup endpoint — calls DeepSeek API
const VOCAB_SYSTEM_PROMPT = `You are a professional English vocabulary teacher helping Chinese college students learn English words.

When a student asks about a word, you MUST respond with EXACTLY the following JSON structure (no extra text, no markdown, just raw JSON):

{
  "word": "the word",
  "phonetic": "/fəˈnetɪk/",
  "meanings": [
    { "pos": "词性 (e.g. v./n./adj.)", "definition": "Chinese definition" }
  ],
  "examples": [
    { "en": "English example sentence", "zh": "Chinese translation of the example" }
  ],
  "memoryTip": "A creative memory technique in Chinese (using word roots, association, homophones, etc.)",
  "synonyms": [
    { "word": "synonym", "pos": "词性", "difference": "Brief usage difference in Chinese" }
  ]
}

Important rules:
- "meanings" should have 1-3 entries covering the most common usages. One of them MUST include a part of speech label.
- "examples" should have 2-3 natural, practical sentences. Make them useful for CET-4/CET-6 students.
- "memoryTip" must be in Chinese, creative and memorable. Use root analysis, homophone tricks, or vivid associations.
- "synonyms" should list 3-5 words with clear usage distinctions in Chinese.
- All text fields should be complete - no placeholders or abbreviations.
- If the input is not a valid English word, set all arrays to empty and include a helpful message.`

app.post('/api/vocabulary', async (req, res) => {
  try {
    const { word } = req.body

    if (!word || !word.trim()) {
      return res.status(400).json({ error: '请输入要查询的单词' })
    }

    const cleanWord = word.trim().toLowerCase()

    console.log('')
    console.log('┌─────────────────────────────────────────')
    console.log('│ 📖 收到单词查询请求')
    console.log('├─────────────────────────────────────────')
    console.log(`│ ${cleanWord}`)
    console.log('└─────────────────────────────────────────')

    console.log('  ⏳ Calling DeepSeek API (vocabulary lookup)...')
    const startTime = Date.now()

    const { data } = await deepseek.post('/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: VOCAB_SYSTEM_PROMPT },
        { role: 'user', content: `Look up the word: "${cleanWord}"` },
      ],
      temperature: 0.3,
      max_tokens: 2000,
    })

    const rawReply = data.choices[0].message.content
    const elapsed = Date.now() - startTime

    // Parse the JSON response
    let result
    try {
      const jsonStr = rawReply
        .replace(/```json\s*/g, '')
        .replace(/```\s*/g, '')
        .trim()
      result = JSON.parse(jsonStr)
    } catch (parseErr) {
      console.error('❌ Failed to parse DeepSeek vocab response as JSON:')
      console.error(rawReply.slice(0, 500))
      return res.status(500).json({ error: 'AI 返回数据解析失败，请重试' })
    }

    console.log('')
    console.log('┌─────────────────────────────────────────')
    console.log('│ ✅ 单词查询完成')
    console.log('├─────────────────────────────────────────')
    console.log(`│ 单词: ${result.word || cleanWord}`)
    console.log(`│ 音标: ${result.phonetic || '-'}`)
    console.log(`│ 释义: ${result.meanings?.length || 0} 条`)
    console.log(`│ 例句: ${result.examples?.length || 0} 条`)
    console.log(`│ 同义词: ${result.synonyms?.length || 0} 个`)
    console.log(`│ ⏱  ${elapsed}ms  |  model: ${data.model}`)
    console.log('└─────────────────────────────────────────')

    res.json({
      ...result,
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    if (err.response) {
      const status = err.response.status
      const errorData = err.response.data
      console.error(`❌ DeepSeek API error [${status}]:`, JSON.stringify(errorData, null, 2))

      if (status === 401) {
        return res.status(500).json({ error: 'API Key 无效，请检查 .env 中的 DEEPSEEK_API_KEY' })
      }
      if (status === 429) {
        return res.status(500).json({ error: 'API 请求过于频繁，请稍后重试' })
      }
      return res.status(500).json({ error: `DeepSeek API 错误: ${errorData?.error?.message || '未知错误'}` })
    }

    if (err.code === 'ECONNABORTED') {
      console.error('❌ DeepSeek API timeout')
      return res.status(500).json({ error: 'AI 响应超时，请稍后重试' })
    }

    console.error('❌ Unexpected error:', err.message)
    res.status(500).json({ error: '服务器内部错误，请稍后重试' })
  }
})

// Training endpoint — calls DeepSeek API for exercise generation
const TRAINING_SYSTEM_PROMPT = `You are a professional English learning coach helping Chinese college students improve their English through targeted exercises.

The student selects a training type. You MUST generate a fresh exercise and respond with EXACTLY the following JSON structure based on the type. No extra text, no markdown, just raw JSON.

=== FOR "reading" (阅读训练) ===
{
  "type": "reading",
  "title": "Article title in English",
  "passage": "An English article of 200-350 words suitable for intermediate learners. Topic should be interesting (technology, culture, science, lifestyle).",
  "questions": [
    { "number": 1, "question": "Question text in English", "options": ["A. ...", "B. ...", "C. ...", "D. ..."], "answer": "A", "explanation": "Detailed explanation in Chinese — why this answer is correct and why others are wrong" }
  ],
  "vocabulary": [
    { "word": "difficult word from passage", "phonetic": "/.../", "meaning": "Chinese meaning", "context": "Sentence from passage containing the word" }
  ]
}
Include exactly 4 comprehension questions and 3-5 vocabulary items.

=== FOR "translation" (翻译训练) ===
There are TWO modes. The user will specify: mode "zh2en" (Chinese → English) or "en2zh" (English → Chinese).

For "zh2en" (中译英):
{
  "type": "translation",
  "direction": "zh2en",
  "title": "中译英练习",
  "sourceText": "A Chinese paragraph (80-150 characters) for the student to translate into English. Topic should be relevant to Chinese college students (campus life, technology, culture, education).",
  "sourceLang": "zh",
  "referenceTranslation": "Natural, fluent English translation. Use vocabulary and sentence structures appropriate for the student's level.",
  "keyPoints": ["Key translation point in Chinese — explain how to handle specific Chinese expressions in English", "..."],
  "difficultParts": [
    { "phrase": "the challenge — a specific Chinese idiom, structure, or expression", "explanation": "How to translate it idiomatically into English, with alternatives if applicable" }
  ]
}

For "en2zh" (英译中):
{
  "type": "translation",
  "direction": "en2zh",
  "title": "英译中练习",
  "sourceText": "An English paragraph (80-150 words) for the student to translate into Chinese. Topic should be interesting and varied.",
  "sourceLang": "en",
  "referenceTranslation": "Natural, elegant Chinese translation that reads smoothly",
  "keyPoints": ["Key translation point in Chinese — explain how to handle specific English structures in Chinese", "..."],
  "difficultParts": [
    { "phrase": "the challenge — a specific English phrase, idiom, or complex sentence", "explanation": "How to translate it naturally into Chinese, with translation technique explanation" }
  ]
}

In both modes, include 4-6 key points and 2-4 difficult parts. The difficulty of vocabulary and sentence complexity must match the student's level.

=== FOR "writing" (写作训练) ===
The user selects an essay type and optionally provides a custom topic. There are 4 types:

1. "argumentative" (议论文): Express and defend a position on a controversial topic
2. "chart" (图表作文): Describe and analyze data from a chart/graph/table
3. "practical" (应用文): Write a letter, email, notice, or speech
4. "campus" (校园话题): Write about campus life, study habits, career planning, etc.

The output JSON format:
{
  "type": "writing",
  "essayType": "one of: argumentative, chart, practical, campus",
  "title": "Writing topic title in English",
  "prompt": "Clear writing prompt in English with specific requirements (word count, structure, special instructions). For chart essays, describe the chart data in words (no image needed). For practical writing, specify the scenario and recipient.",
  "outline": ["Step 1 in Chinese: what to write in the intro paragraph", "Step 2 in Chinese: what to include in body paragraph 1", "Step 3 in Chinese: what to include in body paragraph 2", "Step 4 in Chinese: how to conclude"],
  "modelEssay": "A model essay in Markdown format. Must match the essay type structure:\n\n## Title\n\nParagraph 1 — Introduction (40-60 words)\n\nParagraph 2 — Body (50-70 words)\n\nParagraph 3 — Body continuation (50-70 words)\n\nParagraph 4 — Conclusion (30-50 words)\n\nUse **bold** for key phrases and transition words. Total 150-250 words. Each paragraph separated by a blank line.",
  "keyVocabulary": [
    { "word": "useful word/phrase", "usage": "How to use it, explained in Chinese" }
  ],
  "structureTips": [
    "Tip 1 in Chinese: paragraph-level writing advice",
    "Tip 2 in Chinese: language/style advice",
    "Tip 3 in Chinese: common mistakes to avoid"
  ]
}

If the user provides a custom topic, use that exact topic. Otherwise, choose an interesting topic appropriate for the essay type and student level.

Include 5-8 vocabulary items, 3-5 structure tips, and 4 outline steps. The modelEssay must be valid Markdown with ## heading, 4 paragraphs, and bold highlights.

=== FOR "cloze" (完形填空) ===
{
  "type": "cloze",
  "title": "Cloze Test title",
  "passage": "An English passage of 200-300 words with EXACTLY 10 blanks. Mark each blank as _______(1)_______, _______(2)_______, etc. in the passage text.",
  "answers": [
    { "number": 1, "answer": "correct single word", "explanation": "Detailed explanation in Chinese" },
    { "number": 2, "answer": "correct single word", "explanation": "Detailed explanation in Chinese" }
  ],
  "options": {
    "1": ["A. firstOption", "B. secondOption", "C. thirdOption", "D. fourthOption"],
    "2": ["A. firstOption", "B. secondOption", "C. thirdOption", "D. fourthOption"]
  }
}

CRITICAL RULES FOR CLOZE:
- EXACTLY 10 blanks numbered 1 through 10. answers array MUST have 10 items.
- options object MUST have exactly 10 keys: "1", "2", ... "10". Each key MUST map to an array of exactly 4 strings.
- EVERY option string MUST start with "A. ", "B. ", "C. ", or "D. " (letter + dot + space + word).
- answer field must be a single word (not a phrase with spaces). It should match the word after the letter in one of the options.
- number field must be an integer.
- All arrays and objects must be complete. No missing keys. No null values.

=== IMPORTANT RULES ===
- Generate a DIFFERENT exercise every time. Be creative with topics.
- All exercises must be at an appropriate difficulty for Chinese college students (CET-4 to CET-6 level).
- explanations and tips must be in Chinese for the student's understanding.
- The JSON must be complete, valid, and parsable. No trailing commas.`

app.post('/api/training', async (req, res) => {
  try {
    const { type, level, direction, essayType, customTopic } = req.body

    const validTypes = ['reading', 'translation', 'writing', 'cloze']
    if (!type || !validTypes.includes(type)) {
      return res.status(400).json({
        error: `无效的训练类型。支持: ${validTypes.join(', ')}`,
      })
    }

    // Validate direction for translation
    if (type === 'translation') {
      const validDirections = ['zh2en', 'en2zh']
      if (!direction || !validDirections.includes(direction)) {
        return res.status(400).json({
          error: `翻译训练需要指定翻译方向。支持: ${validDirections.join(', ')}`,
        })
      }
    }

    // Validate essayType for writing
    const essayTypeLabels = {
      argumentative: '议论文', chart: '图表作文',
      practical: '应用文', campus: '校园话题',
    }
    if (type === 'writing') {
      const validEssayTypes = Object.keys(essayTypeLabels)
      if (!essayType || !validEssayTypes.includes(essayType)) {
        return res.status(400).json({
          error: `写作训练需要指定作文类型。支持: ${validEssayTypes.join(', ')}`,
        })
      }
    }

    const levelConfig = {
      beginner: {
        label: '初级',
        desc: '简单词汇 (高中水平), 短文 (100-150词), 基础语法, 简单句型',
        vocabLevel: 'simple high-school level vocabulary',
        passageLength: '100-150 words',
        grammarLevel: 'basic grammar (simple tenses, basic clauses)',
        questionDifficulty: 'straightforward, directly stated in the text',
      },
      intermediate: {
        label: '中级',
        desc: '中等词汇 (大一大二水平), 中等文章 (150-200词), 中等语法',
        vocabLevel: 'intermediate college-level vocabulary',
        passageLength: '150-200 words',
        grammarLevel: 'intermediate grammar (perfect tenses, relative clauses, conditionals)',
        questionDifficulty: 'moderate, some inference required',
      },
      cet4: {
        label: '四级',
        desc: 'CET-4 词汇, 较长文章 (200-300词), 四级语法难度',
        vocabLevel: 'CET-4 level vocabulary',
        passageLength: '200-300 words',
        grammarLevel: 'CET-4 level grammar (subjunctive mood, complex clauses, passive voice)',
        questionDifficulty: 'challenging, requiring deep comprehension and inference',
      },
      cet6: {
        label: '六级/考研',
        desc: 'CET-6 / 考研词汇, 长文章 (300-400词), 复杂语法',
        vocabLevel: 'CET-6 and postgraduate-level vocabulary',
        passageLength: '300-400 words',
        grammarLevel: 'advanced grammar (inverted sentences, complex subordination, academic structures)',
        questionDifficulty: 'highly challenging, requiring critical analysis',
      },
    }

    if (!level || !levelConfig[level]) {
      return res.status(400).json({
        error: `无效的英语水平。支持: ${Object.keys(levelConfig).join(', ')}`,
      })
    }

    const lc = levelConfig[level]
    const typeLabels = {
      reading: '阅读训练', translation: '翻译训练',
      writing: '写作训练', cloze: '完形填空',
    }

    console.log('')
    console.log('┌─────────────────────────────────────────')
    console.log('│ 🏋 收到训练请求')
    console.log('├─────────────────────────────────────────')
    console.log(`│ 类型: ${typeLabels[type]} (${type})`)
    console.log(`│ 水平: ${lc.label} (${level})`)
    if (direction) console.log(`│ 方向: ${direction === 'zh2en' ? '中译英' : '英译中'} (${direction})`)
    if (essayType) console.log(`│ 作文类型: ${essayTypeLabels[essayType]} (${essayType})`)
    if (customTopic) console.log(`│ 自定义主题: ${customTopic}`)
    console.log('└─────────────────────────────────────────')

    const levelInstruction = `
=== STUDENT LEVEL: ${lc.label} ===
- Vocabulary: Use ${lc.vocabLevel}
- Passage length: ${lc.passageLength}
- Grammar: ${lc.grammarLevel}
- Question difficulty: ${lc.questionDifficulty}
`

    console.log('  ⏳ Calling DeepSeek API (exercise generation)...')
    const startTime = Date.now()

    const { data } = await deepseek.post('/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: TRAINING_SYSTEM_PROMPT },
        { role: 'user', content: `Generate a "${type}" exercise for me.${direction ? ` Use translation direction "${direction}" (${direction === 'zh2en' ? 'Chinese → English' : 'English → Chinese'}).` : ''}${essayType ? ` Use essay type "${essayType}" (${essayTypeLabels[essayType]}).` : ''}${customTopic ? ` The essay topic MUST be: "${customTopic}".` : ''}${levelInstruction}Be creative with the topic.` },
      ],
      temperature: 0.8,
      max_tokens: 4000,
    })

    const rawReply = data.choices[0].message.content
    const elapsed = Date.now() - startTime

    // Parse the JSON response
    let result
    try {
      const jsonStr = rawReply
        .replace(/```json\s*/g, '')
        .replace(/```\s*/g, '')
        .trim()
      result = JSON.parse(jsonStr)
    } catch (parseErr) {
      console.error('❌ Failed to parse DeepSeek training response as JSON:')
      console.error(rawReply.slice(0, 500))
      return res.status(500).json({ error: 'AI 返回数据解析失败，请重试' })
    }

    // Validate cloze response structure
    if (type === 'cloze') {
      if (!result.answers || !Array.isArray(result.answers) || result.answers.length === 0) {
        console.error('❌ Cloze response missing or empty answers array')
        return res.status(500).json({ error: 'AI 生成的完形填空数据不完整（缺少答案），请重试' })
      }
      if (!result.options || typeof result.options !== 'object' || Array.isArray(result.options)) {
        console.error('❌ Cloze response missing or invalid options object')
        return res.status(500).json({ error: 'AI 生成的完形填空数据不完整（缺少选项），请重试' })
      }
      const missingOpts = result.answers.filter((a) => {
        const key = String(a.number)
        return !result.options[key] || !Array.isArray(result.options[key]) || result.options[key].length < 4
      })
      if (missingOpts.length > 0) {
        console.error(`❌ Cloze response missing options for blanks: ${missingOpts.map((a) => a.number).join(', ')}`)
        return res.status(500).json({ error: `AI 生成的完形填空选项不完整（第${missingOpts.map((a) => a.number).join(',')}题），请重试` })
      }
    }

    console.log('')
    console.log('┌─────────────────────────────────────────')
    console.log('│ ✅ 训练题目生成完成')
    console.log('├─────────────────────────────────────────')
    console.log(`│ 类型: ${result.type || type}`)
    console.log(`│ 标题: ${result.title?.slice(0, 50) || '-'}`)
    console.log(`│ ⏱  ${elapsed}ms  |  model: ${data.model}`)
    console.log('└─────────────────────────────────────────')

    res.json({
      ...result,
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    if (err.response) {
      const status = err.response.status
      const errorData = err.response.data
      console.error(`❌ DeepSeek API error [${status}]:`, JSON.stringify(errorData, null, 2))

      if (status === 401) {
        return res.status(500).json({ error: 'API Key 无效，请检查 .env 中的 DEEPSEEK_API_KEY' })
      }
      if (status === 429) {
        return res.status(500).json({ error: 'API 请求过于频繁，请稍后重试' })
      }
      return res.status(500).json({ error: `DeepSeek API 错误: ${errorData?.error?.message || '未知错误'}` })
    }

    if (err.code === 'ECONNABORTED') {
      console.error('❌ DeepSeek API timeout')
      return res.status(500).json({ error: 'AI 响应超时，请稍后重试' })
    }

    console.error('❌ Unexpected error:', err.message)
    res.status(500).json({ error: '服务器内部错误，请稍后重试' })
  }
})

// Writing correction endpoint — calls DeepSeek API
const CORRECTION_SYSTEM_PROMPT = `You are a professional English essay teacher helping Chinese college students improve their English writing.

The student has written an essay. You must carefully correct and analyze it. Respond with EXACTLY the following JSON structure (no extra text, no markdown wrapping, just raw JSON):

{
  "score": 85,
  "grammarErrors": [
    { "original": "incorrect phrase from the essay", "correction": "corrected version", "explanation": "Brief explanation in Chinese" }
  ],
  "spellingErrors": [
    { "original": "misspelled word", "correction": "correct spelling" }
  ],
  "advancedSuggestions": [
    { "original": "simple word or phrase", "suggestion": "more advanced alternative", "reason": "Why this improves the essay, in Chinese" }
  ],
  "structureFeedback": [
    { "issue": "Structure problem name in Chinese", "comment": "What is wrong", "suggestion": "How to improve" }
  ],
  "correctedEssay": "## Corrected Essay\\n\\nThe fully corrected version of the essay in Markdown format. Apply all grammar and spelling corrections, and incorporate advanced vocabulary suggestions naturally. Keep the original meaning and tone. Use clear paragraphs separated by blank lines. Bold key improvements.",
  "overview": "A comprehensive overall assessment in Chinese (150-300 characters). Summarize the essay's strengths, main areas for improvement, and 2-3 actionable tips."
}

IMPORTANT:
- "score" must be an integer 0-100. Be fair but encouraging.
- "grammarErrors" must include ALL grammar mistakes you find. If none, use empty array [].
- "spellingErrors" must include ALL spelling mistakes. If none, use empty array [].
- "advancedSuggestions" should suggest 3-6 vocabulary improvements.
- "structureFeedback" should have 2-4 items covering paragraph organization, logic, cohesion, and argument quality.
- "correctedEssay" must be valid Markdown with ## heading, multiple paragraphs separated by blank lines, and **bold** highlighting corrected/improved parts.
- "overview" must be in Chinese.`

app.post('/api/writing-correction', async (req, res) => {
  try {
    const { essay, prompt, essayType, level } = req.body

    if (!essay || !essay.trim()) {
      return res.status(400).json({ error: '请先输入你的作文' })
    }

    if (essay.trim().split(/\s+/).length < 20) {
      return res.status(400).json({ error: '作文过短，至少需要 20 个单词' })
    }

    const wordCount = essay.trim().split(/\s+/).length

    console.log('')
    console.log('┌─────────────────────────────────────────')
    console.log('│ ✍️  收到作文批改请求')
    console.log('├─────────────────────────────────────────')
    console.log(`│ 字数: ${wordCount}`)
    if (essayType) console.log(`│ 类型: ${essayType}`)
    if (level) console.log(`│ 水平: ${level}`)
    console.log(`│ 前80字: ${essay.trim().slice(0, 80)}...`)
    console.log('└─────────────────────────────────────────')

    console.log('  ⏳ Calling DeepSeek API (essay correction)...')
    const startTime = Date.now()

    const contextInfo = [
      prompt && `Writing prompt: "${prompt}"`,
      essayType && `Essay type: ${essayType}`,
      level && `Student level: ${level}`,
    ].filter(Boolean).join('. ')

    const { data } = await deepseek.post('/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: CORRECTION_SYSTEM_PROMPT },
        { role: 'user', content: `${contextInfo ? `Context: ${contextInfo}\n\n` : ''}Please correct and analyze this student essay:\n\n${essay}` },
      ],
      temperature: 0.3,
      max_tokens: 4000,
    })

    const rawReply = data.choices[0].message.content
    const elapsed = Date.now() - startTime

    // Parse the JSON response
    let result
    try {
      const jsonStr = rawReply
        .replace(/```json\s*/g, '')
        .replace(/```\s*/g, '')
        .trim()
      result = JSON.parse(jsonStr)
    } catch (parseErr) {
      console.error('❌ Failed to parse DeepSeek correction response as JSON:')
      console.error(rawReply.slice(0, 500))
      return res.status(500).json({ error: 'AI 返回数据解析失败，请重试' })
    }

    console.log('')
    console.log('┌─────────────────────────────────────────')
    console.log('│ ✅ 作文批改完成')
    console.log('├─────────────────────────────────────────')
    console.log(`│ 评分: ${result.score}/100`)
    console.log(`│ 语法错误: ${result.grammarErrors?.length || 0} 处`)
    console.log(`│ 拼写错误: ${result.spellingErrors?.length || 0} 处`)
    console.log(`│ 高级建议: ${result.advancedSuggestions?.length || 0} 条`)
    console.log(`│ 结构问题: ${result.structureFeedback?.length || 0} 条`)
    console.log(`│ ⏱  ${elapsed}ms  |  model: ${data.model}`)
    console.log('└─────────────────────────────────────────')

    res.json({
      ...result,
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    if (err.response) {
      const status = err.response.status
      const errorData = err.response.data
      console.error(`❌ DeepSeek API error [${status}]:`, JSON.stringify(errorData, null, 2))
      if (status === 401) return res.status(500).json({ error: 'API Key 无效，请检查 .env 中的 DEEPSEEK_API_KEY' })
      if (status === 429) return res.status(500).json({ error: 'API 请求过于频繁，请稍后重试' })
      return res.status(500).json({ error: `DeepSeek API 错误: ${errorData?.error?.message || '未知错误'}` })
    }
    if (err.code === 'ECONNABORTED') {
      console.error('❌ DeepSeek API timeout')
      return res.status(500).json({ error: 'AI 响应超时，请稍后重试' })
    }
    console.error('❌ Unexpected error:', err.message)
    res.status(500).json({ error: '服务器内部错误，请稍后重试' })
  }
})

// Translation correction endpoint
const TRANSLATION_CORRECTION_PROMPT = `You are a professional English translation teacher helping Chinese college students improve their translation skills.

The student has submitted a translation. You must carefully correct and analyze it. Respond with EXACTLY the following JSON structure (no extra text, no markdown wrapping, just raw JSON):

{
  "score": 85,
  "grammarErrors": [
    { "original": "incorrect part from student's translation", "correction": "corrected version", "explanation": "Brief explanation in Chinese" }
  ],
  "wordUsage": [
    { "original": "word or phrase used by student", "suggestion": "better word choice", "reason": "Why this is a better choice, in Chinese" }
  ],
  "naturalExpressions": [
    { "original": "awkward or unnatural expression", "suggestion": "more natural / idiomatic expression", "explanation": "Why the original sounds unnatural and why the suggestion is better, in Chinese" }
  ],
  "translationIssues": [
    { "issue": "Translation problem name (e.g. 漏译, 过译, 语序问题)", "description": "Description of the problem", "suggestion": "How to fix it" }
  ],
  "optimizedTranslation": "The fully optimized translation — natural, accurate, and fluent. In Markdown format with **bold** highlighting key improvements.",
  "overview": "A comprehensive overall assessment in Chinese (150-300 characters). Comment on accuracy, fluency, and naturalness. Give 2-3 actionable tips for improvement."
}

IMPORTANT:
- "score" must be an integer 0-100. Grade on accuracy, fluency, and naturalness.
- "grammarErrors" must include ALL grammar mistakes. If none, use empty array [].
- "wordUsage" should suggest 3-6 better word choices where the student's words are weak or imprecise.
- "naturalExpressions" should identify 2-4 places where the translation sounds unnatural or "Chinglish".
- "translationIssues" should have 2-5 items covering overall translation quality issues.
- "optimizedTranslation" must be a complete, polished translation. Valid Markdown with **bold** highlights.
- "overview" must be in Chinese.`

app.post('/api/translation-correction', async (req, res) => {
  try {
    const { translation, sourceText, direction, level } = req.body

    if (!translation || !translation.trim()) {
      return res.status(400).json({ error: '请先输入你的翻译' })
    }

    if (!sourceText || !sourceText.trim()) {
      return res.status(400).json({ error: '缺少原文内容' })
    }

    const charCount = translation.trim().length

    console.log('')
    console.log('┌─────────────────────────────────────────')
    console.log('│ 📝 收到翻译批改请求')
    console.log('├─────────────────────────────────────────')
    console.log(`│ 长度: ${charCount} 字符`)
    if (direction) console.log(`│ 方向: ${direction === 'zh2en' ? '中译英' : '英译中'}`)
    if (level) console.log(`│ 水平: ${level}`)
    console.log(`│ 前60字: ${translation.trim().slice(0, 60)}...`)
    console.log('└─────────────────────────────────────────')

    console.log('  ⏳ Calling DeepSeek API (translation correction)...')
    const startTime = Date.now()

    const contextParts = [
      `Translation direction: ${direction === 'zh2en' ? 'Chinese → English' : 'English → Chinese'}`,
      level && `Student level: ${level}`,
    ].filter(Boolean).join('. ')

    const { data } = await deepseek.post('/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: TRANSLATION_CORRECTION_PROMPT },
        { role: 'user', content: `Context: ${contextParts}\n\nSource text:\n${sourceText}\n\nStudent's translation:\n${translation}\n\nPlease correct and analyze the student's translation.` },
      ],
      temperature: 0.3,
      max_tokens: 4000,
    })

    const rawReply = data.choices[0].message.content
    const elapsed = Date.now() - startTime

    let result
    try {
      const jsonStr = rawReply.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
      result = JSON.parse(jsonStr)
    } catch (parseErr) {
      console.error('❌ Failed to parse translation correction JSON:')
      console.error(rawReply.slice(0, 500))
      return res.status(500).json({ error: 'AI 返回数据解析失败，请重试' })
    }

    console.log('')
    console.log('┌─────────────────────────────────────────')
    console.log('│ ✅ 翻译批改完成')
    console.log('├─────────────────────────────────────────')
    console.log(`│ 评分: ${result.score}/100`)
    console.log(`│ 语法错误: ${result.grammarErrors?.length || 0} 处`)
    console.log(`│ 用词建议: ${result.wordUsage?.length || 0} 条`)
    console.log(`│ 表达优化: ${result.naturalExpressions?.length || 0} 条`)
    console.log(`│ 翻译问题: ${result.translationIssues?.length || 0} 条`)
    console.log(`│ ⏱  ${elapsed}ms  |  model: ${data.model}`)
    console.log('└─────────────────────────────────────────')

    res.json({ ...result, timestamp: new Date().toISOString() })
  } catch (err) {
    if (err.response) {
      const status = err.response.status
      const errorData = err.response.data
      console.error(`❌ DeepSeek API error [${status}]:`, JSON.stringify(errorData, null, 2))
      if (status === 401) return res.status(500).json({ error: 'API Key 无效，请检查 .env 中的 DEEPSEEK_API_KEY' })
      if (status === 429) return res.status(500).json({ error: 'API 请求过于频繁，请稍后重试' })
      return res.status(500).json({ error: `DeepSeek API 错误: ${errorData?.error?.message || '未知错误'}` })
    }
    if (err.code === 'ECONNABORTED') {
      console.error('❌ DeepSeek API timeout')
      return res.status(500).json({ error: 'AI 响应超时，请稍后重试' })
    }
    console.error('❌ Unexpected error:', err.message)
    res.status(500).json({ error: '服务器内部错误，请稍后重试' })
  }
})

// ===== Vocabulary Routes (SQLite) =====
import { getDb } from './database.js'

// Get words list — authOptional to show user-specific favorite status
app.get('/api/words', authOptional, (req, res) => {
  try {
    const db = getDb()
    const { level, page = '1', limit = '20' } = req.query
    const offset = (Math.max(1, parseInt(page)) - 1) * Math.min(100, parseInt(limit))
    const rowLimit = Math.min(100, parseInt(limit))

    let whereClause = ''
    const params = []

    if (level && ['middle_school', 'gaokao', 'cet4', 'cet6', 'postgrad', 'ielts'].includes(level)) {
      whereClause = ' WHERE v.level = ?'
      params.push(level)
    }

    // Include user's favorite status via LEFT JOIN
    const sql = `SELECT v.*, CASE WHEN uf.id IS NOT NULL THEN 1 ELSE 0 END as favorite
      FROM vocabulary_words v
      LEFT JOIN user_favorites uf ON v.id = uf.word_id AND uf.user_id = ?
      ${whereClause}
      ORDER BY v.id LIMIT ? OFFSET ?`

    params.unshift(req.userId || 0)
    params.push(rowLimit, offset)

    const words = db.prepare(sql).all(...params)

    const countSql = level
      ? 'SELECT COUNT(*) as total FROM vocabulary_words WHERE level = ?'
      : 'SELECT COUNT(*) as total FROM vocabulary_words'
    const countParams = level ? [level] : []
    const { total } = db.prepare(countSql).get(...countParams)

    res.json({ words, total, page: parseInt(page), limit: rowLimit, totalPages: Math.ceil(total / rowLimit) })
  } catch (err) {
    console.error('❌ GET /api/words error:', err.message)
    res.status(500).json({ error: '获取单词列表失败' })
  }
})

// Search words
app.get('/api/words/search', (req, res) => {
  try {
    const db = getDb()
    const { q, limit = '20' } = req.query
    if (!q || !q.trim()) {
      return res.status(400).json({ error: '请输入搜索关键词' })
    }
    const searchTerm = `%${q.trim()}%`
    const words = db.prepare(
      'SELECT * FROM vocabulary_words WHERE word LIKE ? OR meaning LIKE ? ORDER BY word LIMIT ?'
    ).all(searchTerm, searchTerm, Math.min(50, parseInt(limit)))

    res.json({ words, query: q.trim(), total: words.length })
  } catch (err) {
    console.error('❌ GET /api/words/search error:', err.message)
    res.status(500).json({ error: '搜索单词失败' })
  }
})

// Toggle favorite — requires auth
app.post('/api/words/:id/favorite', authRequired, (req, res) => {
  try {
    const db = getDb()
    const { id } = req.params
    const userId = req.userId

    const word = db.prepare('SELECT id, word FROM vocabulary_words WHERE id = ?').get(id)
    if (!word) {
      return res.status(404).json({ error: '单词不存在' })
    }

    const existing = db.prepare('SELECT id FROM user_favorites WHERE user_id = ? AND word_id = ?').get(userId, id)
    if (existing) {
      db.prepare('DELETE FROM user_favorites WHERE user_id = ? AND word_id = ?').run(userId, id)
      res.json({ id: word.id, word: word.word, favorite: false })
    } else {
      db.prepare('INSERT INTO user_favorites (user_id, word_id) VALUES (?, ?)').run(userId, id)
      res.json({ id: word.id, word: word.word, favorite: true })
    }
  } catch (err) {
    console.error('❌ POST /api/words/:id/favorite error:', err.message)
    res.status(500).json({ error: '收藏操作失败' })
  }
})

// Get favorite words — requires auth
app.get('/api/words/favorites', authRequired, (req, res) => {
  try {
    const db = getDb()
    const words = db.prepare(`
      SELECT v.*, 1 as favorite FROM vocabulary_words v
      INNER JOIN user_favorites uf ON v.id = uf.word_id
      WHERE uf.user_id = ? ORDER BY v.word
    `).all(req.userId)

    res.json({ words, total: words.length })
  } catch (err) {
    console.error('❌ GET /api/words/favorites error:', err.message)
    res.status(500).json({ error: '获取收藏列表失败' })
  }
})

// ===== Start server =====
const server = app.listen(PORT, () => {
  console.log(`\n  ✅ Backend server running at http://localhost:${PORT}`)
  console.log(`  📮 Chat endpoint: POST http://localhost:${PORT}/api/chat`)
  console.log(`  🩺 Health check: GET  http://localhost:${PORT}/api/health`)
  console.log(`  🔐 Auth: POST /api/auth/register | POST /api/auth/login`)
  console.log(`  🤖 AI: DeepSeek (deepseek-chat)`)
  console.log(`  🔄 Nodemon watching for file changes...\n`)
})

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} in use. Run: npx kill-port ${PORT}`)
    process.exit(1)
  }
  console.error('❌ Server error:', err.message)
})
