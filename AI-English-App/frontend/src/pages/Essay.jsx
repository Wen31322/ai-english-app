import { useState } from 'react'
import Layout from '../components/Layout'

const sampleEssay = `Nowadays, more and more people begin to realize the importance of learning English. As a college student, I have been study English for many years. However, I still have many problem in writing.

First, I often make grammar mistake. For example, I always forget to add "s" for third person singular. My teacher said this is a common error between Chinese students.

Second, my vocabulary is limited. I always use simple words like "good", "bad", "important". I know there are many synonyms but I'm not confident to use them.

In my opinion, I think I need more practice and guidence. I believe I can improve my English level if I persist.`

async function callEssayAPI(essay) {
  const res = await fetch('/api/essay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ essay }),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || `请求失败 (${res.status})`)
  }
  return res.json()
}

const emptyResult = {
  grammarErrors: [],
  vocabularySuggestions: [],
  structureFeedback: [],
  score: 0,
  overview: '',
  correctedEssay: '',
}

export default function Essay() {
  const [essayText, setEssayText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('grammar')
  const [wordCount, setWordCount] = useState(0)

  function handleTextChange(e) {
    const text = e.target.value
    setEssayText(text)
    setWordCount(text.trim() ? text.trim().split(/\s+/).length : 0)
    if (result || error) {
      setResult(null)
      setError(null)
    }
  }

  async function handleSubmit() {
    if (!essayText.trim()) return
    setIsLoading(true)
    setError(null)
    setResult(null)

    try {
      const data = await callEssayAPI(essayText)
      setResult({
        ...emptyResult,
        ...data,
      })
      setActiveTab('grammar')
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  function handleLoadSample() {
    setEssayText(sampleEssay)
    setWordCount(sampleEssay.trim().split(/\s+/).length)
    setResult(null)
    setError(null)
  }

  function handleReset() {
    setEssayText('')
    setResult(null)
    setError(null)
    setWordCount(0)
    setActiveTab('grammar')
  }

  const tabs = [
    { key: 'grammar', label: '语法纠错', count: result?.grammarErrors?.length || 0, color: 'cyan' },
    { key: 'vocabulary', label: '词汇建议', count: result?.vocabularySuggestions?.length || 0, color: 'blue' },
    { key: 'structure', label: '结构优化', count: result?.structureFeedback?.length || 0, color: 'violet' },
    { key: 'overview', label: 'AI 总评', count: null, color: 'emerald' },
    { key: 'corrected', label: '修改后作文', count: null, color: 'amber' },
  ]

  return (
    <Layout>
      <div className="flex flex-col lg:flex-row gap-6">

        {/* ===== Left: Input Area ===== */}
        <div className="flex-1 min-w-0">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">作文输入</h2>
              <div className="flex items-center gap-2">
                {!result && !isLoading && (
                  <button
                    onClick={handleLoadSample}
                    className="text-xs text-neutral-500 hover:text-cyan-400 transition-colors"
                  >
                    载入范文
                  </button>
                )}
                {(result || error) && (
                  <button
                    onClick={handleReset}
                    className="text-xs text-neutral-500 hover:text-cyan-400 transition-colors"
                  >
                    重新批改
                  </button>
                )}
              </div>
            </div>

            <textarea
              value={essayText}
              onChange={handleTextChange}
              placeholder="请在此粘贴或输入英文作文（至少 30 个字符）..."
              rows={16}
              disabled={isLoading}
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-4 text-sm text-white placeholder-neutral-500 resize-none focus:outline-none focus:border-cyan-500/50 transition-colors disabled:opacity-60 disabled:cursor-default"
            />

            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center gap-3 text-xs text-neutral-500">
                <span>字数：<span className="text-white font-medium">{wordCount}</span></span>
                <span className="w-px h-3 bg-neutral-700" />
                <span>建议：120-180 词</span>
              </div>

              <button
                onClick={handleSubmit}
                disabled={!essayText.trim() || isLoading}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-medium disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200"
              >
                {isLoading ? (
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
                    提交批改
                  </>
                )}
              </button>
            </div>

            {/* Error message */}
            {error && (
              <div className="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400">
                {error}
              </div>
            )}
          </div>
        </div>

        {/* ===== Right: Results ===== */}
        <div className="lg:w-[420px] flex-shrink-0">
          {!result && !error && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 text-center h-full flex flex-col items-center justify-center min-h-[300px]">
              <div className="w-14 h-14 rounded-2xl bg-neutral-800 flex items-center justify-center mb-4">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7 text-neutral-600">
                  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
                  <rect x="8" y="2" width="8" height="4" rx="1"/>
                  <path d="m9 14 2 2 4-4"/>
                </svg>
              </div>
              <p className="text-sm text-neutral-400 mb-1">提交作文后</p>
              <p className="text-xs text-neutral-600">DeepSeek AI 将自动批改并生成详细报告</p>
            </div>
          )}

          {result && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden">
              {/* Score header */}
              <div className="p-5 border-b border-neutral-800 text-center">
                <div className="text-5xl font-bold text-gradient mb-1">{result.score}</div>
                <p className="text-xs text-neutral-500">综合评分 / 100</p>
                <div className="flex justify-center gap-4 mt-3">
                  {[
                    ['语法', result.grammarErrors?.length || 0, 'text-cyan-400'],
                    ['词汇', result.vocabularySuggestions?.length || 0, 'text-blue-400'],
                    ['结构', result.structureFeedback?.length || 0, 'text-violet-400'],
                  ].map(([label, count, color]) => (
                    <div key={label} className="text-center">
                      <div className={`text-lg font-semibold ${color}`}>{count}</div>
                      <div className="text-[10px] text-neutral-500">{label}问题</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-neutral-800 overflow-x-auto">
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setActiveTab(t.key)}
                    className={`flex-shrink-0 py-2.5 px-3 text-xs font-medium transition-colors relative ${
                      activeTab === t.key ? 'text-white' : 'text-neutral-500 hover:text-neutral-300'
                    }`}
                  >
                    {t.label}
                    {t.count !== null && t.count > 0 && (
                      <span className={`ml-1 px-1 py-0.5 rounded text-[10px] ${
                        activeTab === t.key ? 'bg-cyan-500/20 text-cyan-400' : 'bg-neutral-800 text-neutral-500'
                      }`}>
                        {t.count}
                      </span>
                    )}
                    {activeTab === t.key && (
                      <div className="absolute bottom-0 inset-x-2 h-0.5 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full" />
                    )}
                  </button>
                ))}
              </div>

              {/* Tab content */}
              <div className="p-4 max-h-[420px] overflow-y-auto">
                {activeTab === 'grammar' && (
                  result.grammarErrors.length > 0 ? (
                    <div className="space-y-3">
                      {result.grammarErrors.map((item, i) => (
                        <div key={i} className="bg-neutral-800 rounded-xl p-3">
                          <div className="flex items-center gap-1.5 text-xs mb-1.5">
                            <span className="text-red-400 line-through">{item.original}</span>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-3 h-3 text-neutral-600">
                              <path d="M5 12h14M12 5l7 7-7 7"/>
                            </svg>
                            <span className="text-emerald-400 font-medium">{item.correction}</span>
                          </div>
                          <p className="text-xs text-neutral-400">{item.explanation}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-neutral-500 py-4 text-center">未发现语法错误 🎉</p>
                  )
                )}

                {activeTab === 'vocabulary' && (
                  result.vocabularySuggestions.length > 0 ? (
                    <div className="space-y-3">
                      {result.vocabularySuggestions.map((item, i) => (
                        <div key={i} className="bg-neutral-800 rounded-xl p-3">
                          <div className="flex items-center gap-1.5 text-xs mb-1.5">
                            <span className="text-neutral-400">{item.original}</span>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-3 h-3 text-neutral-600">
                              <path d="M5 12h14M12 5l7 7-7 7"/>
                            </svg>
                            <span className="text-blue-400 font-medium">{item.suggestion}</span>
                          </div>
                          <p className="text-xs text-neutral-400">{item.explanation}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-neutral-500 py-4 text-center">词汇表达已经很好了 👍</p>
                  )
                )}

                {activeTab === 'structure' && (
                  result.structureFeedback.length > 0 ? (
                    <div className="space-y-3">
                      {result.structureFeedback.map((item, i) => (
                        <div key={i} className="bg-neutral-800 rounded-xl p-3">
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
                            <span className="text-xs font-medium text-violet-400">{item.issue}</span>
                          </div>
                          <p className="text-xs text-neutral-300 mb-2">{item.comment}</p>
                          {item.suggestion && (
                            <div className="bg-neutral-900 rounded-lg p-2.5 border border-neutral-700">
                              <p className="text-xs text-neutral-400 italic">{item.suggestion}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-neutral-500 py-4 text-center">结构已达到较好水平 ✅</p>
                  )
                )}

                {activeTab === 'overview' && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-2xl">📝</span>
                      <span className="text-sm font-semibold">AI 总评</span>
                    </div>
                    <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-wrap">
                      {result.overview}
                    </p>
                  </div>
                )}

                {activeTab === 'corrected' && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-2xl">✨</span>
                      <span className="text-sm font-semibold">修改后作文</span>
                    </div>
                    <div className="bg-neutral-800 rounded-xl p-4 border border-neutral-700">
                      <p className="text-sm text-neutral-200 leading-relaxed whitespace-pre-wrap">
                        {result.correctedEssay}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
