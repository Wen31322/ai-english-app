import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import Layout from '../components/Layout'

const modules = [
  {
    key: 'reading', title: '阅读训练',
    desc: 'AI 生成英文文章与阅读理解题，精准解析每道题目的答题逻辑',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M8 7h8M8 11h6"/>
      </svg>
    ),
    accent: 'cyan', iconBg: 'bg-cyan-500/10', iconColor: 'text-cyan-400', borderHover: 'hover:border-cyan-500/30',
  },
  {
    key: 'translation', title: '翻译训练',
    desc: 'AI 生成翻译题目 + 参考译文 + 逐句解析，攻克中英互译难点',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
        <path d="M5 8l4 4-4 4M19 8l-4 4 4 4M12 4l-4 16"/>
      </svg>
    ),
    accent: 'blue', iconBg: 'bg-blue-500/10', iconColor: 'text-blue-400', borderHover: 'hover:border-blue-500/30',
  },
  {
    key: 'writing', title: '写作训练',
    desc: 'AI 智能出题 + 范文参考 + 词汇与结构指导，系统提升写作水平',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
        <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
      </svg>
    ),
    accent: 'violet', iconBg: 'bg-violet-500/10', iconColor: 'text-violet-400', borderHover: 'hover:border-violet-500/30',
  },
  {
    key: 'cloze', title: '完形填空',
    desc: 'AI 生成完形填空 + 选项 + 逐题解析，针对性攻克语法与词汇',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
        <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8h.01M8 12h.01M8 16h.01M12 8h.01M12 12h.01M12 16h5"/>
      </svg>
    ),
    accent: 'emerald', iconBg: 'bg-emerald-500/10', iconColor: 'text-emerald-400', borderHover: 'hover:border-emerald-500/30',
  },
]

const levels = [
  {
    key: 'beginner', label: '初级', emoji: '🌱',
    desc: '高中英语水平，夯实基础',
    detail: '简单词汇 · 短文 · 基础语法',
    color: 'emerald', borderHover: 'hover:border-emerald-500/30',
    iconBg: 'bg-emerald-500/10', iconColor: 'text-emerald-400',
  },
  {
    key: 'intermediate', label: '中级', emoji: '📚',
    desc: '大一大二水平，稳步提升',
    detail: '中等词汇 · 中篇文章 · 中等语法',
    color: 'blue', borderHover: 'hover:border-blue-500/30',
    iconBg: 'bg-blue-500/10', iconColor: 'text-blue-400',
  },
  {
    key: 'cet4', label: '四级', emoji: '🎯',
    desc: 'CET-4 备考，针对性训练',
    detail: '四级词汇 · 长文章 · 四级语法',
    color: 'cyan', borderHover: 'hover:border-cyan-500/30',
    iconBg: 'bg-cyan-500/10', iconColor: 'text-cyan-400',
  },
  {
    key: 'cet6', label: '六级 / 考研', emoji: '🚀',
    desc: 'CET-6 及考研水平，深度训练',
    detail: '六级词汇 · 长难文章 · 复杂语法',
    color: 'violet', borderHover: 'hover:border-violet-500/30',
    iconBg: 'bg-violet-500/10', iconColor: 'text-violet-400',
  },
]

const typeLabels = { reading: '阅读训练', translation: '翻译训练', writing: '写作训练', cloze: '完形填空' }

async function fetchTraining(type, level, direction, essayType, customTopic) {
  const body = { type, level }
  if (direction) body.direction = direction
  if (essayType) body.essayType = essayType
  if (customTopic) body.customTopic = customTopic
  const res = await fetch('/api/training', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || `请求失败 (${res.status})`)
  }
  return res.json()
}

async function fetchCorrection(essay, prompt, essayType, level) {
  const res = await fetch('/api/writing-correction', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ essay, prompt, essayType, level }),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || `请求失败 (${res.status})`)
  }
  return res.json()
}

async function fetchTransCorrection(translation, sourceText, direction, level) {
  const res = await fetch('/api/translation-correction', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ translation, sourceText, direction, level }),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || `请求失败 (${res.status})`)
  }
  return res.json()
}

export default function Training() {
  // Step: null = type select, 'level' = level select, 'training' = showing exercise
  const [step, setStep] = useState(null)
  const [selectedType, setSelectedType] = useState(null)
  const [selectedLevel, setSelectedLevel] = useState(null)
  const [selectedDirection, setSelectedDirection] = useState('zh2en')
  const [selectedEssayType, setSelectedEssayType] = useState('argumentative')
  const [customTopic, setCustomTopic] = useState('')
  const [data, setData] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showAnswer, setShowAnswer] = useState(false)
  const [selectedAnswers, setSelectedAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)

  // Writing correction state
  const [userEssay, setUserEssay] = useState('')
  const [correctionResult, setCorrectionResult] = useState(null)
  const [isCorrecting, setIsCorrecting] = useState(false)
  const [correctionError, setCorrectionError] = useState(null)

  // Translation correction state
  const [userTranslation, setUserTranslation] = useState('')
  const [transCorrectionResult, setTransCorrectionResult] = useState(null)
  const [isTransCorrecting, setIsTransCorrecting] = useState(false)
  const [transCorrectionError, setTransCorrectionError] = useState(null)

  function handleSelectType(type) {
    setSelectedType(type)
    setSelectedDirection('zh2en')
    setSelectedEssayType('argumentative')
    setCustomTopic('')
    setStep('level')
  }

  function handleBackToTypes() {
    setStep(null)
    setSelectedType(null)
    setSelectedLevel(null)
    setError(null)
  }

  function handleBackToLevels() {
    setStep('level')
    setSelectedLevel(null)
    setError(null)
  }

  async function handleSelectLevel(level) {
    setSelectedLevel(level)
    setStep('training')
    setIsLoading(true)
    setError(null)
    setData(null)
    setShowAnswer(false)
    setSelectedAnswers({})
    setSubmitted(false)
    setUserEssay('')
    setCorrectionResult(null)
    setCorrectionError(null)
    setUserTranslation('')
    setTransCorrectionResult(null)
    setTransCorrectionError(null)

    try {
      const result = await fetchTraining(
        selectedType,
        level,
        selectedType === 'translation' ? selectedDirection : null,
        selectedType === 'writing' ? selectedEssayType : null,
        selectedType === 'writing' ? customTopic.trim() : null,
      )
      setData(result)
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  function handleBack() {
    handleBackToLevels()
  }

  async function handleCorrectEssay() {
    if (!userEssay.trim()) return
    setIsCorrecting(true)
    setCorrectionError(null)
    setCorrectionResult(null)

    try {
      const result = await fetchCorrection(
        userEssay.trim(),
        data?.prompt || '',
        selectedEssayType,
        selectedLevel,
      )
      setCorrectionResult(result)
    } catch (err) {
      setCorrectionError(err.message)
    } finally {
      setIsCorrecting(false)
    }
  }

  async function handleCorrectTranslation() {
    if (!userTranslation.trim()) return
    setIsTransCorrecting(true)
    setTransCorrectionError(null)
    setTransCorrectionResult(null)

    try {
      const result = await fetchTransCorrection(
        userTranslation.trim(),
        data?.sourceText || '',
        selectedDirection,
        selectedLevel,
      )
      setTransCorrectionResult(result)
    } catch (err) {
      setTransCorrectionError(err.message)
    } finally {
      setIsTransCorrecting(false)
    }
  }

  const module = modules.find((m) => m.key === selectedType)
  const levelInfo = levels.find((l) => l.key === selectedLevel)

  return (
    <Layout>
      {/* ===== Step 1: Select Training Type ===== */}
      {!step && (
        <>
          <div className="mb-6">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-400 mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              AI 驱动的综合英语训练
            </div>
            <h2 className="text-xl font-semibold mb-1">选择训练类型</h2>
            <p className="text-sm text-neutral-400">AI 将根据你的选择动态生成专属训练题目</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {modules.map((mod) => (
              <button
                key={mod.key}
                onClick={() => handleSelectType(mod.key)}
                className={`bg-neutral-900 border border-neutral-800 rounded-2xl p-5 text-left card-lift cursor-pointer ${mod.borderHover} transition-colors duration-300 group`}
              >
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl ${mod.iconBg} ${mod.iconColor} flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300`}>
                    {mod.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold mb-1">{mod.title}</h3>
                    <p className="text-xs text-neutral-500 leading-relaxed">{mod.desc}</p>
                  </div>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4 text-neutral-700 group-hover:text-neutral-400 transition-colors flex-shrink-0 mt-1">
                    <path d="m9 18 6-6-6-6"/>
                  </svg>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {/* ===== Step 2: Select Level ===== */}
      {step === 'level' && module && (
        <>
          <div className="flex items-center gap-3 mb-6">
            <button onClick={handleBackToTypes} className="p-1.5 text-neutral-400 hover:text-white transition-colors">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                <path d="m12 19-7-7 7-7M19 12H5"/>
              </svg>
            </button>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <div className={`w-5 h-5 rounded ${module.iconBg} ${module.iconColor} flex items-center justify-center`}>
                  <span className="text-[10px]">{module.icon.type.name || '?'}</span>
                </div>
                <span className="text-sm font-medium text-neutral-400">{module.title}</span>
              </div>
              <p className="text-lg font-semibold">选择你的英语水平</p>
            </div>
          </div>

          {/* Direction selector — only for translation */}
          {selectedType === 'translation' && (
            <div className="mb-5 p-4 bg-neutral-900 border border-neutral-800 rounded-2xl">
              <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-3">翻译方向</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'zh2en', label: '中译英', desc: '将中文翻译为英文', emoji: '🇨🇳 → 🇬🇧' },
                  { key: 'en2zh', label: '英译中', desc: '将英文翻译为中文', emoji: '🇬🇧 → 🇨🇳' },
                ].map((d) => (
                  <button
                    key={d.key}
                    onClick={() => setSelectedDirection(d.key)}
                    className={`p-3 rounded-xl text-left transition-all duration-200 ${
                      selectedDirection === d.key
                        ? 'bg-cyan-500/10 border border-cyan-500/30'
                        : 'bg-neutral-800 border border-neutral-700 hover:border-neutral-600'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg">{d.emoji}</span>
                      <span className={`text-sm font-medium ${selectedDirection === d.key ? 'text-cyan-400' : 'text-neutral-300'}`}>
                        {d.label}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500">{d.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Essay type selector + custom topic — only for writing */}
          {selectedType === 'writing' && (
            <div className="mb-5 p-4 bg-neutral-900 border border-neutral-800 rounded-2xl">
              <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-3">作文类型</p>
              <div className="grid grid-cols-2 gap-2.5 mb-4">
                {[
                  { key: 'argumentative', label: '议论文', desc: '表达立场，论证观点', emoji: '⚖️' },
                  { key: 'chart', label: '图表作文', desc: '描述数据，分析趋势', emoji: '📊' },
                  { key: 'practical', label: '应用文', desc: '书信/通知/演讲', emoji: '📨' },
                  { key: 'campus', label: '校园话题', desc: '校园生活与学习', emoji: '🎓' },
                ].map((et) => (
                  <button
                    key={et.key}
                    onClick={() => setSelectedEssayType(et.key)}
                    className={`p-3 rounded-xl text-left transition-all duration-200 ${
                      selectedEssayType === et.key
                        ? 'bg-violet-500/10 border border-violet-500/30'
                        : 'bg-neutral-800 border border-neutral-700 hover:border-neutral-600'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg">{et.emoji}</span>
                      <span className={`text-sm font-medium ${selectedEssayType === et.key ? 'text-violet-400' : 'text-neutral-300'}`}>
                        {et.label}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500">{et.desc}</p>
                  </button>
                ))}
              </div>

              <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-2">自定义主题（可选）</p>
              <input
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                placeholder="如：AI 对大学生就业的影响... 留空则由 AI 随机出题"
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-violet-500/50 transition-colors"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {levels.map((lv) => (
              <button
                key={lv.key}
                onClick={() => handleSelectLevel(lv.key)}
                className={`bg-neutral-900 border border-neutral-800 rounded-2xl p-5 text-left card-lift cursor-pointer ${lv.borderHover} transition-colors duration-300 group`}
              >
                <div className="flex items-start gap-4">
                  <div className={`w-14 h-14 rounded-2xl ${lv.iconBg} ${lv.iconColor} flex items-center justify-center text-2xl flex-shrink-0 group-hover:scale-110 transition-transform duration-300`}>
                    {lv.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold mb-1">{lv.label}</h3>
                    <p className="text-sm text-neutral-300 mb-1">{lv.desc}</p>
                    <p className="text-xs text-neutral-500">{lv.detail}</p>
                  </div>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4 text-neutral-700 group-hover:text-neutral-400 transition-colors flex-shrink-0 mt-1">
                    <path d="m9 18 6-6-6-6"/>
                  </svg>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {/* ===== Step 3: Training Content ===== */}
      {(step === 'training') && (
        <>
          {/* Header with breadcrumb */}
          <div className="flex items-center gap-3 mb-6">
            <button onClick={handleBack} className="p-1.5 text-neutral-400 hover:text-white transition-colors">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                <path d="m12 19-7-7 7-7M19 12H5"/>
              </svg>
            </button>
            <div>
              <div className="flex items-center gap-2 text-xs text-neutral-500 mb-0.5">
                <span>{module?.title}</span>
                {selectedType === 'translation' && (
                  <>
                    <span>·</span>
                    <span>{selectedDirection === 'zh2en' ? '中译英' : '英译中'}</span>
                  </>
                )}
                {selectedType === 'writing' && (
                  <>
                    <span>·</span>
                    <span>{{ argumentative: '议论文', chart: '图表作文', practical: '应用文', campus: '校园话题' }[selectedEssayType]}</span>
                    {customTopic && (
                      <>
                        <span>·</span>
                        <span className="text-cyan-400">{customTopic.slice(0, 15)}{customTopic.length > 15 ? '...' : ''}</span>
                      </>
                    )}
                  </>
                )}
                <span>·</span>
                <span>{levelInfo?.emoji} {levelInfo?.label}</span>
              </div>
              <h2 className="text-lg font-semibold">{typeLabels[selectedType]}</h2>
            </div>
            <button onClick={() => handleSelectLevel(selectedLevel)} className="ml-auto text-xs text-neutral-500 hover:text-cyan-400 transition-colors">
              换一题
            </button>
          </div>

          {/* Loading */}
          {isLoading && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-12 text-center">
              <svg className="animate-spin w-10 h-10 mx-auto mb-4 text-cyan-400" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-20" />
                <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <p className="text-sm text-neutral-400">AI 正在生成{typeLabels[selectedType]}题目...</p>
              <p className="text-xs text-neutral-600 mt-1">根据{levelInfo?.label}水平调整难度，通常需要 5-15 秒</p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-5 text-center">
              <p className="text-sm text-red-400 mb-3">{error}</p>
              <button onClick={() => handleSelectLevel(selectedLevel)} className="text-xs px-4 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors">
                重新生成
              </button>
            </div>
          )}

          {/* ===== Reading ===== */}
          {data && data.type === 'reading' && (
            <div className="space-y-5">
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-6">
                <h3 className="text-lg font-semibold mb-1">{data.title}</h3>
                <div className="bg-neutral-800 rounded-xl p-4 border border-neutral-700 mt-4">
                  <p className="text-sm text-neutral-200 leading-relaxed whitespace-pre-wrap">{data.passage}</p>
                </div>
              </div>

              {data.questions?.map((q) => {
                const sel = selectedAnswers[q.number]
                return (
                  <div key={q.number} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                    <p className="text-sm font-medium mb-3">
                      <span className="text-cyan-400 mr-2">Q{q.number}.</span>{q.question}
                    </p>
                    <div className="space-y-1.5 mb-3">
                      {q.options?.map((opt) => {
                        const letter = String(opt).slice(0, 1)
                        return (
                          <button
                            key={letter}
                            disabled={submitted}
                            onClick={() => setSelectedAnswers((p) => ({ ...p, [q.number]: letter }))}
                            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all duration-200 ${
                              submitted
                                ? letter === q.answer
                                  ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                                  : sel === letter
                                    ? 'bg-red-500/10 border border-red-500/30 text-red-300'
                                    : 'bg-neutral-800 text-neutral-500'
                                : sel === letter
                                  ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-300'
                                  : 'bg-neutral-800 border border-transparent text-neutral-300 hover:bg-neutral-700 hover:border-neutral-600'
                            }`}
                          >
                            {opt}
                          </button>
                        )
                      })}
                    </div>
                    {submitted && (
                      <div className="mt-3 p-3 bg-cyan-500/5 border border-cyan-500/15 rounded-xl">
                        <p className="text-xs text-cyan-400 font-medium mb-1">解析</p>
                        <p className="text-xs text-neutral-300">{q.explanation}</p>
                      </div>
                    )}
                  </div>
                )
              })}

              {data.vocabulary?.length > 0 && (
                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                  <h4 className="text-sm font-semibold mb-3">📖 重点词汇</h4>
                  <div className="space-y-2">
                    {data.vocabulary.map((v, i) => (
                      <div key={i} className="bg-neutral-800 rounded-xl p-3">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-semibold text-white">{v.word}</span>
                          {v.phonetic && <span className="text-xs text-neutral-500">{v.phonetic}</span>}
                        </div>
                        <p className="text-xs text-neutral-400">{v.meaning}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                {!submitted ? (
                  <button onClick={() => setSubmitted(true)} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-medium hover:from-cyan-400 hover:to-blue-500 transition-all">
                    提交答案
                  </button>
                ) : (
                  <button onClick={() => { setSubmitted(false); setSelectedAnswers({}) }} className="px-5 py-2.5 rounded-xl border border-neutral-700 text-neutral-300 text-sm font-medium hover:bg-neutral-800 transition-all">
                    重新作答
                  </button>
                )}
                <button onClick={() => handleSelectLevel(selectedLevel)} className="text-xs text-neutral-500 hover:text-cyan-400 transition-colors">
                  换一题
                </button>
              </div>
            </div>
          )}

          {/* ===== Translation ===== */}
          {data && data.type === 'translation' && (
            <div className="space-y-5">
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-6">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-lg font-semibold">{data.title}</h3>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                    data.direction === 'zh2en' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                  }`}>
                    {data.direction === 'zh2en' ? '中译英' : '英译中'}
                  </span>
                </div>
                <div className="bg-neutral-800 rounded-xl p-4 border border-neutral-700 mt-4">
                  <p className="text-sm text-neutral-200 leading-relaxed whitespace-pre-wrap">{data.sourceText}</p>
                </div>
                <p className="text-xs text-neutral-600 mt-2">
                  {data.sourceLang === 'en' ? '请将以上英文翻译为中文' : '请将以上中文翻译为英文'}
                </p>
              </div>

              {/* User translation input + correction */}
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                <h4 className="text-sm font-semibold mb-3">✍️ 你的翻译</h4>
                <textarea
                  value={userTranslation}
                  onChange={(e) => {
                    setUserTranslation(e.target.value)
                    if (transCorrectionResult || transCorrectionError) {
                      setTransCorrectionResult(null)
                      setTransCorrectionError(null)
                    }
                  }}
                  placeholder={data.sourceLang === 'en' ? '在此输入你的中文翻译...' : '在此输入你的英文翻译...'}
                  rows={6}
                  disabled={isTransCorrecting}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white placeholder-neutral-500 resize-none focus:outline-none focus:border-cyan-500/50 transition-colors disabled:opacity-60"
                />
                <div className="flex items-center justify-between mt-3">
                  <span className="text-xs text-neutral-600">已输入 {userTranslation.trim().length} 字符</span>
                  <button
                    onClick={handleCorrectTranslation}
                    disabled={!userTranslation.trim() || isTransCorrecting}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-medium disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    {isTransCorrecting ? (
                      <>
                        <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-20" />
                          <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                        </svg>
                        AI 正在批改...
                      </>
                    ) : (
                      <>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                          <path d="m9 11 3 3L22 4"/>
                        </svg>
                        AI 批改翻译
                      </>
                    )}
                  </button>
                </div>

                {/* Translation correction error */}
                {transCorrectionError && (
                  <div className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400">
                    {transCorrectionError}
                  </div>
                )}
              </div>

              {/* Translation correction results */}
              {transCorrectionResult && (
                <div className="bg-neutral-900 border border-cyan-500/20 rounded-2xl overflow-hidden">
                  {/* Score header */}
                  <div className="p-5 border-b border-neutral-800 text-center bg-cyan-500/5">
                    <div className="text-5xl font-bold text-gradient mb-1">{transCorrectionResult.score}</div>
                    <p className="text-xs text-neutral-500">翻译评分 / 100</p>
                    <div className="flex justify-center gap-4 mt-3">
                      {[
                        ['语法', transCorrectionResult.grammarErrors?.length || 0, 'text-cyan-400'],
                        ['用词', transCorrectionResult.wordUsage?.length || 0, 'text-blue-400'],
                        ['表达', transCorrectionResult.naturalExpressions?.length || 0, 'text-violet-400'],
                        ['问题', transCorrectionResult.translationIssues?.length || 0, 'text-amber-400'],
                      ].map(([label, count, color]) => (
                        <div key={label} className="text-center">
                          <div className={`text-lg font-semibold ${color}`}>{count}</div>
                          <div className="text-[10px] text-neutral-500">{label}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Overview */}
                  {transCorrectionResult.overview && (
                    <div className="p-4 border-b border-neutral-800">
                      <h4 className="text-xs font-semibold text-neutral-400 mb-2 flex items-center gap-1.5">
                        <span>📝</span> AI 总评
                      </h4>
                      <p className="text-sm text-neutral-300 leading-relaxed">{transCorrectionResult.overview}</p>
                    </div>
                  )}

                  {/* Grammar errors */}
                  {transCorrectionResult.grammarErrors?.length > 0 && (
                    <div className="p-4 border-b border-neutral-800">
                      <h4 className="text-xs font-semibold text-cyan-400 mb-2 flex items-center gap-1.5">
                        <span>🔧</span> 语法错误 ({transCorrectionResult.grammarErrors.length})
                      </h4>
                      <div className="space-y-2">
                        {transCorrectionResult.grammarErrors.map((e, i) => (
                          <div key={i} className="bg-neutral-800 rounded-lg p-2.5">
                            <div className="flex items-center gap-1.5 text-xs mb-1">
                              <span className="text-red-400 line-through">{e.original}</span>
                              <span className="text-neutral-600">→</span>
                              <span className="text-emerald-400">{e.correction}</span>
                            </div>
                            <p className="text-[11px] text-neutral-500">{e.explanation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Word usage */}
                  {transCorrectionResult.wordUsage?.length > 0 && (
                    <div className="p-4 border-b border-neutral-800">
                      <h4 className="text-xs font-semibold text-blue-400 mb-2 flex items-center gap-1.5">
                        <span>💬</span> 单词使用建议 ({transCorrectionResult.wordUsage.length})
                      </h4>
                      <div className="space-y-2">
                        {transCorrectionResult.wordUsage.map((w, i) => (
                          <div key={i} className="bg-neutral-800 rounded-lg p-2.5">
                            <div className="flex items-center gap-1.5 text-xs mb-1">
                              <span className="text-neutral-400">{w.original}</span>
                              <span className="text-neutral-600">→</span>
                              <span className="text-blue-400 font-medium">{w.suggestion}</span>
                            </div>
                            <p className="text-[11px] text-neutral-500">{w.reason}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Natural expressions */}
                  {transCorrectionResult.naturalExpressions?.length > 0 && (
                    <div className="p-4 border-b border-neutral-800">
                      <h4 className="text-xs font-semibold text-violet-400 mb-2 flex items-center gap-1.5">
                        <span>✨</span> 更自然的表达 ({transCorrectionResult.naturalExpressions.length})
                      </h4>
                      <div className="space-y-2">
                        {transCorrectionResult.naturalExpressions.map((n, i) => (
                          <div key={i} className="bg-neutral-800 rounded-lg p-2.5">
                            <div className="flex items-center gap-1.5 text-xs mb-1">
                              <span className="text-neutral-400">{n.original}</span>
                              <span className="text-neutral-600">→</span>
                              <span className="text-violet-400 font-medium">{n.suggestion}</span>
                            </div>
                            <p className="text-[11px] text-neutral-500">{n.explanation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Translation issues */}
                  {transCorrectionResult.translationIssues?.length > 0 && (
                    <div className="p-4 border-b border-neutral-800">
                      <h4 className="text-xs font-semibold text-amber-400 mb-2 flex items-center gap-1.5">
                        <span>🔍</span> 翻译问题解析 ({transCorrectionResult.translationIssues.length})
                      </h4>
                      <div className="space-y-2">
                        {transCorrectionResult.translationIssues.map((t, i) => (
                          <div key={i} className="bg-neutral-800 rounded-lg p-2.5">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                              <span className="text-xs font-medium text-amber-400">{t.issue}</span>
                            </div>
                            <p className="text-xs text-neutral-300 mb-1">{t.description}</p>
                            <p className="text-[11px] text-neutral-500 italic">{t.suggestion}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Optimized translation */}
                  {transCorrectionResult.optimizedTranslation && (
                    <div className="p-4">
                      <h4 className="text-xs font-semibold text-emerald-400 mb-2 flex items-center gap-1.5">
                        <span>✅</span> AI 优化后的标准答案
                      </h4>
                      <div className="bg-neutral-800 rounded-xl p-4 border border-neutral-700 prose-custom">
                        <ReactMarkdown>{transCorrectionResult.optimizedTranslation}</ReactMarkdown>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                <button onClick={() => setShowAnswer(!showAnswer)} className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${showAnswer ? 'bg-emerald-500/5 border border-emerald-500/20' : 'bg-neutral-800 hover:bg-neutral-700'}`}>
                  <span className="text-sm font-medium">📝 参考译文</span>
                  <span className="text-xs text-neutral-500">{showAnswer ? '点击收起' : '点击查看'}</span>
                </button>
                {showAnswer && (
                  <div className="mt-3 p-4 bg-neutral-800 rounded-xl border border-neutral-700">
                    <p className="text-sm text-neutral-200 leading-relaxed whitespace-pre-wrap">{data.referenceTranslation}</p>
                  </div>
                )}
              </div>

              {data.keyPoints?.length > 0 && (
                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                  <h4 className="text-sm font-semibold mb-3">💡 翻译要点</h4>
                  <ul className="space-y-2">
                    {data.keyPoints.map((p, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-neutral-300">
                        <span className="text-blue-400 mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0" />{p}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {data.difficultParts?.length > 0 && (
                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                  <h4 className="text-sm font-semibold mb-3">🔍 难点解析</h4>
                  <div className="space-y-3">
                    {data.difficultParts.map((d, i) => (
                      <div key={i} className="bg-neutral-800 rounded-xl p-3">
                        <p className="text-sm font-medium text-blue-400 mb-1">{d.phrase}</p>
                        <p className="text-xs text-neutral-400">{d.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button onClick={() => handleSelectLevel(selectedLevel)} className="text-xs text-neutral-500 hover:text-blue-400 transition-colors">
                换一题 →
              </button>
            </div>
          )}

          {/* ===== Writing ===== */}
          {data && data.type === 'writing' && (
            <div className="space-y-5">
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-6">
                <h3 className="text-lg font-semibold mb-1">{data.title}</h3>
                <div className="bg-neutral-800 rounded-xl p-4 border border-neutral-700 mt-4">
                  <p className="text-sm text-neutral-200 leading-relaxed whitespace-pre-wrap">{data.prompt}</p>
                </div>
              </div>

              {/* User essay input + correction */}
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                <h4 className="text-sm font-semibold mb-3">✍️ 你的作文</h4>
                <textarea
                  value={userEssay}
                  onChange={(e) => {
                    setUserEssay(e.target.value)
                    if (correctionResult || correctionError) {
                      setCorrectionResult(null)
                      setCorrectionError(null)
                    }
                  }}
                  placeholder={`根据上方题目要求，在此输入你的英文作文...\n\n建议按照写作思路的 4 个步骤来组织段落。\n写完后点击下方按钮，AI 会为你详细批改。`}
                  rows={10}
                  disabled={isCorrecting}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white placeholder-neutral-500 resize-none focus:outline-none focus:border-violet-500/50 transition-colors disabled:opacity-60"
                />
                <div className="flex items-center justify-between mt-3">
                  <span className="text-xs text-neutral-600">
                    已输入 {userEssay.trim() ? userEssay.trim().split(/\s+/).length : 0} 词
                  </span>
                  <button
                    onClick={handleCorrectEssay}
                    disabled={!userEssay.trim() || isCorrecting}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-400 hover:to-purple-500 text-white text-sm font-medium disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    {isCorrecting ? (
                      <>
                        <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-20" />
                          <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                        </svg>
                        AI 正在批改...
                      </>
                    ) : (
                      <>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                          <path d="m9 11 3 3L22 4"/>
                        </svg>
                        AI 批改作文
                      </>
                    )}
                  </button>
                </div>

                {/* Correction error */}
                {correctionError && (
                  <div className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400">
                    {correctionError}
                  </div>
                )}
              </div>

              {/* Correction results */}
              {correctionResult && (
                <div className="bg-neutral-900 border border-violet-500/20 rounded-2xl overflow-hidden">
                  {/* Score header */}
                  <div className="p-5 border-b border-neutral-800 text-center bg-violet-500/5">
                    <div className="text-5xl font-bold text-gradient mb-1">{correctionResult.score}</div>
                    <p className="text-xs text-neutral-500">综合评分 / 100</p>
                    <div className="flex justify-center gap-4 mt-3">
                      {[
                        ['语法', correctionResult.grammarErrors?.length || 0, 'text-cyan-400'],
                        ['拼写', correctionResult.spellingErrors?.length || 0, 'text-amber-400'],
                        ['词汇', correctionResult.advancedSuggestions?.length || 0, 'text-blue-400'],
                        ['结构', correctionResult.structureFeedback?.length || 0, 'text-violet-400'],
                      ].map(([label, count, color]) => (
                        <div key={label} className="text-center">
                          <div className={`text-lg font-semibold ${color}`}>{count}</div>
                          <div className="text-[10px] text-neutral-500">{label}问题</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Overview */}
                  {correctionResult.overview && (
                    <div className="p-4 border-b border-neutral-800">
                      <h4 className="text-xs font-semibold text-neutral-400 mb-2 flex items-center gap-1.5">
                        <span>📝</span> AI 总评
                      </h4>
                      <p className="text-sm text-neutral-300 leading-relaxed">{correctionResult.overview}</p>
                    </div>
                  )}

                  {/* Grammar errors */}
                  {correctionResult.grammarErrors?.length > 0 && (
                    <div className="p-4 border-b border-neutral-800">
                      <h4 className="text-xs font-semibold text-cyan-400 mb-2 flex items-center gap-1.5">
                        <span>🔧</span> 语法错误 ({correctionResult.grammarErrors.length})
                      </h4>
                      <div className="space-y-2">
                        {correctionResult.grammarErrors.map((e, i) => (
                          <div key={i} className="bg-neutral-800 rounded-lg p-2.5">
                            <div className="flex items-center gap-1.5 text-xs mb-1">
                              <span className="text-red-400 line-through">{e.original}</span>
                              <span className="text-neutral-600">→</span>
                              <span className="text-emerald-400">{e.correction}</span>
                            </div>
                            <p className="text-[11px] text-neutral-500">{e.explanation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Spelling errors */}
                  {correctionResult.spellingErrors?.length > 0 && (
                    <div className="p-4 border-b border-neutral-800">
                      <h4 className="text-xs font-semibold text-amber-400 mb-2 flex items-center gap-1.5">
                        <span>🔤</span> 拼写错误 ({correctionResult.spellingErrors.length})
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {correctionResult.spellingErrors.map((e, i) => (
                          <span key={i} className="text-xs bg-neutral-800 px-2.5 py-1 rounded-lg">
                            <span className="text-red-400 line-through mr-1.5">{e.original}</span>
                            <span className="text-neutral-600">→</span>
                            <span className="text-emerald-400 ml-1.5">{e.correction}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Advanced suggestions */}
                  {correctionResult.advancedSuggestions?.length > 0 && (
                    <div className="p-4 border-b border-neutral-800">
                      <h4 className="text-xs font-semibold text-blue-400 mb-2 flex items-center gap-1.5">
                        <span>✨</span> 高级表达建议 ({correctionResult.advancedSuggestions.length})
                      </h4>
                      <div className="space-y-2">
                        {correctionResult.advancedSuggestions.map((s, i) => (
                          <div key={i} className="bg-neutral-800 rounded-lg p-2.5">
                            <div className="flex items-center gap-1.5 text-xs mb-1">
                              <span className="text-neutral-400">{s.original}</span>
                              <span className="text-neutral-600">→</span>
                              <span className="text-blue-400 font-medium">{s.suggestion}</span>
                            </div>
                            <p className="text-[11px] text-neutral-500">{s.reason}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Structure feedback */}
                  {correctionResult.structureFeedback?.length > 0 && (
                    <div className="p-4 border-b border-neutral-800">
                      <h4 className="text-xs font-semibold text-violet-400 mb-2 flex items-center gap-1.5">
                        <span>🏗</span> 结构优化 ({correctionResult.structureFeedback.length})
                      </h4>
                      <div className="space-y-2">
                        {correctionResult.structureFeedback.map((f, i) => (
                          <div key={i} className="bg-neutral-800 rounded-lg p-2.5">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
                              <span className="text-xs font-medium text-violet-400">{f.issue}</span>
                            </div>
                            <p className="text-xs text-neutral-300 mb-1">{f.comment}</p>
                            <p className="text-[11px] text-neutral-500 italic">{f.suggestion}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Corrected essay */}
                  {correctionResult.correctedEssay && (
                    <div className="p-4">
                      <h4 className="text-xs font-semibold text-emerald-400 mb-2 flex items-center gap-1.5">
                        <span>✅</span> 修改后作文
                      </h4>
                      <div className="bg-neutral-800 rounded-xl p-4 border border-neutral-700 prose-custom">
                        <ReactMarkdown>{correctionResult.correctedEssay}</ReactMarkdown>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Outline */}
              {data.outline?.length > 0 && (
                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                  <h4 className="text-sm font-semibold mb-3">💡 写作思路</h4>
                  <div className="space-y-2.5">
                    {data.outline.map((step, i) => (
                      <div key={i} className="flex items-start gap-3 bg-neutral-800 rounded-xl p-3">
                        <span className="w-6 h-6 rounded-full bg-violet-500/10 text-violet-400 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <p className="text-sm text-neutral-300">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                <button onClick={() => setShowAnswer(!showAnswer)} className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${showAnswer ? 'bg-emerald-500/5 border border-emerald-500/20' : 'bg-neutral-800 hover:bg-neutral-700'}`}>
                  <span className="text-sm font-medium">✨ 参考范文</span>
                  <span className="text-xs text-neutral-500">{showAnswer ? '点击收起' : '点击查看'}</span>
                </button>
                {showAnswer && (
                  <div className="mt-3 p-5 bg-neutral-800 rounded-xl border border-neutral-700 prose-custom">
                    <ReactMarkdown>{data.modelEssay}</ReactMarkdown>
                  </div>
                )}
              </div>

              {data.keyVocabulary?.length > 0 && (
                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                  <h4 className="text-sm font-semibold mb-3">📖 重点词汇与表达</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {data.keyVocabulary.map((v, i) => (
                      <div key={i} className="bg-neutral-800 rounded-xl p-3">
                        <p className="text-sm font-medium text-violet-400 mb-1">{v.word}</p>
                        <p className="text-xs text-neutral-400">{v.usage}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {data.structureTips?.length > 0 && (
                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                  <h4 className="text-sm font-semibold mb-3">🏗 结构建议</h4>
                  <ul className="space-y-2">
                    {data.structureTips.map((t, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-neutral-300">
                        <span className="text-violet-400 font-medium">{i + 1}.</span>{t}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <button onClick={() => handleSelectLevel(selectedLevel)} className="text-xs text-neutral-500 hover:text-violet-400 transition-colors">
                换一题 →
              </button>
            </div>
          )}

          {/* ===== Cloze ===== */}
          {data && data.type === 'cloze' && (
            (() => {
              // Debug: log FULL cloze data
              console.log('[Cloze] Full data:', JSON.stringify(data, null, 2))
              console.log('[Cloze] answers:', data.answers, '| isArray:', Array.isArray(data.answers))
              console.log('[Cloze] options:', data.options, '| type:', typeof data.options, '| isArray:', Array.isArray(data.options))

              // Validate
              const answersOk = Array.isArray(data.answers) && data.answers.length > 0
              const optionsOk = data.options && typeof data.options === 'object' && !Array.isArray(data.options)
              const everyAnswerHasOptions = answersOk && optionsOk &&
                data.answers.every((a) => {
                  const key = String(a != null ? a.number : '')
                  const opts = data.options[key]
                  return Array.isArray(opts) && opts.length >= 4
                })

              if (!answersOk || !optionsOk || !everyAnswerHasOptions) {
                console.error('[Cloze] Invalid:', { answersOk, optionsOk, everyAnswerHasOptions })
                return (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-8 text-center" key="cloze-error">
                    <p className="text-sm text-red-400 mb-2">AI 返回的完形填空数据不完整</p>
                    <p className="text-xs text-neutral-500 mb-3">
                      {!answersOk ? '缺少答案数据' : !optionsOk ? '选项格式异常' : '部分题目缺少选项'}
                    </p>
                    <button onClick={() => handleSelectLevel(selectedLevel)} className="text-xs px-4 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors">
                      重新生成
                    </button>
                  </div>
                )
              }

              const clozeAnswers = data.answers
              const clozeOptions = data.options

              return (
                <div className="space-y-5" key="cloze-content">
                  {/* Passage */}
                  <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-6">
                    <h3 className="text-lg font-semibold mb-1">{data.title || 'Cloze Test'}</h3>
                    <div className="bg-neutral-800 rounded-xl p-4 border border-neutral-700 mt-4">
                      <p className="text-sm text-neutral-200 leading-relaxed whitespace-pre-wrap">{data.passage || ''}</p>
                    </div>
                  </div>

                  {/* Interactive Questions */}
                  <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
                    <h4 className="text-sm font-semibold mb-4">📝 选择答案</h4>

                    <div className="space-y-4">
                      {clozeAnswers.map((a) => {
                        const aNum = a != null ? a.number : null
                        const key = String(aNum != null ? aNum : '')
                        const opts = Array.isArray(clozeOptions[key]) ? clozeOptions[key] : []
                        const userChoice = selectedAnswers[aNum]
                        const isSubmitted = submitted
                        const correctLetter = String(a != null && a.answer ? a.answer : '').charAt(0)
                        const userLetter = String(userChoice != null ? userChoice : '').charAt(0)
                        const isCorrect = isSubmitted && userLetter === correctLetter

                        return (
                          <div key={aNum != null ? aNum : Math.random()} className="bg-neutral-800 rounded-xl p-4">
                            <div className="flex items-center gap-2 mb-3">
                              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                                isSubmitted
                                  ? isCorrect
                                    ? 'bg-emerald-500/20 text-emerald-400'
                                    : 'bg-red-500/20 text-red-400'
                                  : userChoice
                                    ? 'bg-cyan-500/20 text-cyan-400'
                                    : 'bg-neutral-700 text-neutral-400'
                              }`}>
                                {aNum != null ? aNum : '?'}
                              </span>
                              {isSubmitted && !isCorrect && (
                                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                  正确答案: {a.answer || ''}
                                </span>
                              )}
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              {opts.map((opt, oi) => {
                                const optStr = String(opt != null ? opt : '')
                                const letter = optStr.charAt(0)
                                const selected = userLetter === letter
                                const isThisCorrect = letter === correctLetter

                                return (
                                  <button
                                    key={oi}
                                    disabled={isSubmitted}
                                    onClick={() => setSelectedAnswers((p) => ({ ...p, [aNum]: optStr }))}
                                    className={`text-left px-3 py-2.5 rounded-lg text-xs transition-all duration-200 ${
                                      isSubmitted
                                        ? isThisCorrect
                                          ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                                          : selected && !isThisCorrect
                                            ? 'bg-red-500/10 border border-red-500/30 text-red-300'
                                            : 'bg-neutral-900 border border-transparent text-neutral-600'
                                        : selected
                                          ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-300'
                                          : 'bg-neutral-900 border border-transparent text-neutral-300 hover:bg-neutral-700 hover:border-neutral-600'
                                    }`}
                                  >
                                    {optStr}
                                  </button>
                                )
                              })}
                            </div>

                            {isSubmitted && a != null && a.explanation && (
                              <div className="mt-3 pt-3 border-t border-neutral-700">
                                <p className="text-xs text-neutral-400">{a.explanation}</p>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-3 mt-5">
                      {!submitted ? (
                        <button
                          onClick={() => setSubmitted(true)}
                          disabled={Object.keys(selectedAnswers).length < clozeAnswers.length}
                          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-sm font-medium disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200"
                        >
                          提交答案
                        </button>
                      ) : (
                        <>
                          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-800">
                            <span className="text-sm font-bold text-gradient">
                              {clozeAnswers.filter((a) => {
                                const ul = String(selectedAnswers[a != null ? a.number : null] || '').charAt(0)
                                return ul === String(a != null && a.answer ? a.answer : '').charAt(0)
                              }).length}
                              /
                              {clozeAnswers.length}
                            </span>
                            <span className="text-xs text-neutral-500">正确</span>
                          </div>
                          <button
                            onClick={() => { setSubmitted(false); setSelectedAnswers({}) }}
                            className="px-5 py-2.5 rounded-xl border border-neutral-700 text-neutral-300 text-sm font-medium hover:bg-neutral-800 transition-all"
                          >
                            重新作答
                          </button>
                        </>
                      )}
                      <button onClick={() => handleSelectLevel(selectedLevel)} className="text-xs text-neutral-500 hover:text-emerald-400 transition-colors ml-auto">
                        换一题 →
                      </button>
                    </div>
                  </div>
                </div>
              )
            })()
          )}
        </>
      )}
    </Layout>
  )
}
