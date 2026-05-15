import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

const categories = [
  { key: 'middle_school', label: '中考词汇' },
  { key: 'gaokao', label: '高考词汇' },
  { key: 'cet4', label: '四级词汇' },
  { key: 'cet6', label: '六级词汇' },
  { key: 'postgrad', label: '考研词汇' },
  { key: 'ielts', label: '雅思词汇' },
  { key: '', label: '全部' },
]

const levelCards = [
  { key: 'middle_school', label: '中考词汇', emoji: '📘', desc: '初中英语核心词汇', color: 'emerald', borderHover: 'hover:border-emerald-500/30', iconBg: 'bg-emerald-500/10', iconColor: 'text-emerald-400' },
  { key: 'gaokao', label: '高考词汇', emoji: '📗', desc: '高中英语必备词汇', color: 'cyan', borderHover: 'hover:border-cyan-500/30', iconBg: 'bg-cyan-500/10', iconColor: 'text-cyan-400' },
  { key: 'cet4', label: '四级词汇', emoji: '📙', desc: '大学英语四级核心', color: 'blue', borderHover: 'hover:border-blue-500/30', iconBg: 'bg-blue-500/10', iconColor: 'text-blue-400' },
  { key: 'cet6', label: '六级词汇', emoji: '📓', desc: '大学英语六级核心', color: 'violet', borderHover: 'hover:border-violet-500/30', iconBg: 'bg-violet-500/10', iconColor: 'text-violet-400' },
  { key: 'postgrad', label: '考研词汇', emoji: '📕', desc: '研究生入学考试词汇', color: 'amber', borderHover: 'hover:border-amber-500/30', iconBg: 'bg-amber-500/10', iconColor: 'text-amber-400' },
  { key: 'ielts', label: '雅思词汇', emoji: '📖', desc: '雅思考试高频词汇', color: 'pink', borderHover: 'hover:border-pink-500/30', iconBg: 'bg-pink-500/10', iconColor: 'text-pink-400' },
]

async function lookupWord(word) {
  const res = await fetch('/api/vocabulary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word }),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || `请求失败 (${res.status})`)
  }
  return res.json()
}

function authHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function fetchWords(level, page = 1, token) {
  const params = new URLSearchParams({ limit: '50', page: String(page) })
  if (level) params.set('level', level)
  const res = await fetch(`/api/words?${params}`, { headers: authHeaders(token) })
  if (!res.ok) throw new Error('获取单词列表失败')
  return res.json()
}

async function fetchFavorites(token) {
  const res = await fetch('/api/words/favorites', { headers: authHeaders(token) })
  if (!res.ok) throw new Error('获取收藏列表失败')
  return res.json()
}

async function toggleFavorite(id, token) {
  const res = await fetch(`/api/words/${id}/favorite`, {
    method: 'POST',
    headers: authHeaders(token),
  })
  if (!res.ok) throw new Error('收藏操作失败')
  return res.json()
}

export default function Vocabulary() {
  const { getToken } = useAuth()
  const [selectedLevel, setSelectedLevel] = useState(null)
  const [activeCategory, setActiveCategory] = useState('')
  const [words, setWords] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [flippedId, setFlippedId] = useState(null)
  const [showFavorites, setShowFavorites] = useState(false)

  // AI search state
  const [searchWord, setSearchWord] = useState('')
  const [aiResult, setAiResult] = useState(null)
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState(null)

  const loadWords = useCallback(async (level, p = 1) => {
    setIsLoading(true)
    setLoadError(null)
    try {
      const data = await fetchWords(level, p, getToken())
      setWords(data.words || [])
      setTotalPages(data.totalPages || 1)
    } catch (err) {
      setLoadError(err.message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const loadFavorites = useCallback(async () => {
    setIsLoading(true)
    setLoadError(null)
    try {
      const data = await fetchFavorites(getToken())
      setWords(data.words || [])
      setTotalPages(1)
      setPage(1)
    } catch (err) {
      setLoadError(err.message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!selectedLevel) return
    setPage(1)
    if (selectedLevel === 'favorites' || showFavorites) {
      loadFavorites()
    } else {
      loadWords(activeCategory, 1)
    }
  }, [activeCategory, showFavorites, loadWords, loadFavorites, selectedLevel])

  function handleSelectLevel(key) {
    setSelectedLevel(key)
    setActiveCategory(key)
    setShowFavorites(false)
  }

  function handleSelectFavorites() {
    setSelectedLevel('favorites')
    setActiveCategory('')
    setShowFavorites(true)
  }

  function handleBack() {
    setSelectedLevel(null)
    setActiveCategory('')
    setWords([])
    setShowFavorites(false)
    setLoadError(null)
    setFlippedId(null)
  }

  async function handleToggleFavorite(id, e) {
    e.stopPropagation()
    try {
      const result = await toggleFavorite(id, getToken())
      if (showFavorites && !result.favorite) {
        setWords((prev) => prev.filter((w) => w.id !== id))
      } else {
        setWords((prev) =>
          prev.map((w) => (w.id === id ? { ...w, favorite: result.favorite ? 1 : 0 } : w))
        )
      }
    } catch {
      // silently fail for toggle
    }
  }

  async function handleSearch(e) {
    e.preventDefault()
    const w = searchWord.trim()
    if (!w) return
    setIsSearching(true)
    setSearchError(null)
    setAiResult(null)
    try {
      const data = await lookupWord(w)
      setAiResult(data)
    } catch (err) {
      setSearchError(err.message)
    } finally {
      setIsSearching(false)
    }
  }

  const currentLevel = selectedLevel === 'favorites' ? null : levelCards.find((c) => c.key === selectedLevel)
  const showWordList = selectedLevel !== null
  const isFavoritesView = selectedLevel === 'favorites'

  return (
    <Layout>
      {/* ===== AI Word Search ===== */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg">🤖</span>
          <h2 className="text-sm font-semibold text-white">AI 单词查询</h2>
          <span className="text-[10px] text-neutral-600 ml-auto">Powered by DeepSeek</span>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            value={searchWord}
            onChange={(e) => setSearchWord(e.target.value)}
            placeholder="输入英语单词，如：abandon..."
            disabled={isSearching}
            className="flex-1 bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-500/50 transition-colors disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!searchWord.trim() || isSearching}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-medium disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200"
          >
            {isSearching ? (
              <>
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-20" />
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
                查询中
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
                查询
              </>
            )}
          </button>
        </form>

        {searchError && (
          <div className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400">{searchError}</div>
        )}

        {aiResult && (
          <div className="mt-5 p-5 bg-neutral-800 border border-cyan-500/20 rounded-2xl animate-fade-up">
            <div className="flex items-center gap-3 mb-4">
              <div>
                <h3 className="text-2xl font-bold text-white">{aiResult.word || searchWord}</h3>
                {aiResult.phonetic && <p className="text-sm text-cyan-400 mt-0.5">{aiResult.phonetic}</p>}
              </div>
            </div>
            {aiResult.meanings?.length > 0 && (
              <div className="mb-4">
                <h4 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-2">释义</h4>
                <div className="space-y-1.5">
                  {aiResult.meanings.map((m, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-medium mt-0.5">{m.pos || '释义'}</span>
                      <span className="text-sm text-neutral-200">{m.definition}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {aiResult.examples?.length > 0 && (
              <div className="mb-4">
                <h4 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-2">例句</h4>
                <div className="space-y-2">
                  {aiResult.examples.map((e, i) => (
                    <div key={i} className="bg-neutral-900 rounded-lg p-3 border border-neutral-700">
                      <p className="text-sm text-neutral-200 italic">{e.en}</p>
                      <p className="text-xs text-neutral-500 mt-1">{e.zh}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {aiResult.memoryTip && (
              <div className="mb-4 p-3 bg-violet-500/5 border border-violet-500/15 rounded-xl">
                <h4 className="text-xs font-medium text-violet-400 mb-1.5">💡 记忆方法</h4>
                <p className="text-sm text-neutral-300">{aiResult.memoryTip}</p>
              </div>
            )}
            {aiResult.synonyms?.length > 0 && (
              <div>
                <h4 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-2">同义词辨析</h4>
                <div className="flex flex-wrap gap-2">
                  {aiResult.synonyms.map((s, i) => (
                    <div key={i} className="bg-neutral-900 border border-neutral-700 rounded-xl p-2.5 min-w-[140px] flex-1">
                      <span className="text-sm font-medium text-blue-400">{s.word}</span>
                      <span className="text-[10px] text-neutral-500 ml-1.5">{s.pos}</span>
                      {s.difference && <p className="text-xs text-neutral-400 mt-1">{s.difference}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ===== Level Selection Cards ===== */}
      {!showWordList && (
        <>
          <div className="mb-4">
            <h2 className="text-lg font-semibold mb-1">选择词库等级</h2>
            <p className="text-sm text-neutral-400">点击卡片浏览对应等级的词汇列表</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {levelCards.map((card) => (
              <button
                key={card.key}
                onClick={() => handleSelectLevel(card.key)}
                className={`bg-neutral-900 border border-neutral-800 rounded-2xl p-5 text-left card-lift cursor-pointer ${card.borderHover} transition-colors duration-300 group`}
              >
                <div className="flex items-start gap-4">
                  <div className={`w-14 h-14 rounded-2xl ${card.iconBg} ${card.iconColor} flex items-center justify-center text-2xl flex-shrink-0 group-hover:scale-110 transition-transform duration-300`}>
                    {card.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold mb-1">{card.label}</h3>
                    <p className="text-xs text-neutral-500">{card.desc}</p>
                  </div>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4 text-neutral-700 group-hover:text-neutral-400 transition-colors flex-shrink-0 mt-1">
                    <path d="m9 18 6-6-6-6"/>
                  </svg>
                </div>
              </button>
            ))}

            {/* Favorites card */}
            <button
              onClick={handleSelectFavorites}
              className="bg-neutral-900 border border-neutral-800 hover:border-amber-500/30 rounded-2xl p-5 text-left card-lift cursor-pointer transition-colors duration-300 group"
            >
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center text-2xl flex-shrink-0 group-hover:scale-110 transition-transform duration-300">
                  ⭐
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-semibold mb-1">收藏单词</h3>
                  <p className="text-xs text-neutral-500">已收藏的单词列表</p>
                </div>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4 text-neutral-700 group-hover:text-neutral-400 transition-colors flex-shrink-0 mt-1">
                  <path d="m9 18 6-6-6-6"/>
                </svg>
              </div>
            </button>
          </div>
        </>
      )}

      {/* ===== Word List ===== */}
      {showWordList && (
        <>
          {/* Header with back button */}
          <div className="flex items-center gap-3 mb-4">
            <button onClick={handleBack} className="p-1.5 text-neutral-400 hover:text-white transition-colors">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                <path d="m12 19-7-7 7-7M19 12H5"/>
              </svg>
            </button>
            <div className="flex items-center gap-2">
              {isFavoritesView ? (
                <span className="w-5 h-5 rounded bg-amber-500/10 text-amber-400 flex items-center justify-center text-xs">⭐</span>
              ) : currentLevel && (
                <span className={`w-5 h-5 rounded ${currentLevel.iconBg} ${currentLevel.iconColor} flex items-center justify-center text-xs`}>
                  {currentLevel.emoji}
                </span>
              )}
              <h2 className="text-sm font-semibold text-white">
                {isFavoritesView ? '收藏单词' : currentLevel?.label || '词库'}
              </h2>
            </div>
            <span className="text-[10px] text-neutral-600 ml-auto">
              {showFavorites ? `收藏模式 · ${words.length} 个单词` : '点击展开例句 · ⭐收藏'}
            </span>
          </div>

          {/* Category tabs + Favorites toggle */}
          <div className="flex items-center gap-1.5 mb-4 overflow-x-auto pb-1">
            {!showFavorites && categories.map((cat) => (
              <button
                key={cat.key}
                onClick={() => { setActiveCategory(cat.key); setPage(1); setFlippedId(null) }}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-200 ${
                  activeCategory === cat.key
                    ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                    : 'bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
            <div className="w-px h-5 bg-neutral-700 mx-0.5" />
            <button
              onClick={() => { setShowFavorites(!showFavorites); setFlippedId(null) }}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-200 ${
                showFavorites
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                  : 'bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700'
              }`}
            >
              <svg viewBox="0 0 24 24" fill={showFavorites ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
              只看收藏
            </button>
          </div>

          {/* Loading */}
          {isLoading && (
            <div className="text-center py-12">
              <svg className="animate-spin w-8 h-8 mx-auto mb-3 text-cyan-400" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-20" />
                <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <p className="text-sm text-neutral-500">加载词库...</p>
            </div>
          )}

          {/* Error */}
          {loadError && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-5 text-center">
              <p className="text-sm text-red-400 mb-2">{loadError}</p>
              <button onClick={() => loadWords(activeCategory)} className="text-xs px-4 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors">
                重试
              </button>
            </div>
          )}

          {/* Word grid */}
          {!isLoading && !loadError && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {words.length === 0 ? (
                <p className="text-sm text-neutral-500 col-span-full text-center py-8">
                  {showFavorites ? '还没有收藏任何单词' : '暂无单词'}
                </p>
              ) : (
                words.map((w) => {
                  const isFlipped = flippedId === w.id
                  const isFavorite = !!w.favorite

                  return (
                    <div
                      key={w.id}
                      onClick={() => setFlippedId(isFlipped ? null : w.id)}
                      className={`bg-neutral-900 border rounded-2xl p-5 cursor-pointer transition-all duration-300 card-lift ${
                        isFlipped
                          ? 'border-cyan-500/40'
                          : isFavorite
                            ? 'border-amber-500/20 bg-amber-500/5'
                            : 'border-neutral-800 hover:border-neutral-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="text-xl font-semibold text-white">{w.word}</h3>
                            <p className="text-xs text-neutral-500 mt-0.5">{w.phonetic}</p>
                          </div>
                          <button
                            onClick={(e) => handleToggleFavorite(w.id, e)}
                            className={`p-1.5 rounded-lg transition-all duration-200 ${
                              isFavorite
                                ? 'bg-amber-500/20 text-amber-400'
                                : 'bg-neutral-800 text-neutral-600 hover:text-amber-400'
                            }`}
                            title={isFavorite ? '取消收藏' : '收藏单词'}
                          >
                            <svg viewBox="0 0 24 24" fill={isFavorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
                              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                            </svg>
                          </button>
                        </div>
                        <p className="text-sm text-neutral-300 mb-2">{w.meaning}</p>
                        <div className="flex items-center gap-1 text-[10px] text-neutral-600">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3 h-3">
                            <path d="M7 10l5 5 5-5"/>
                          </svg>
                          点击查看例句
                        </div>
                      </div>
                      <div className={`overflow-hidden transition-all duration-300 ${
                        isFlipped ? 'max-h-32 mt-4 pt-4 border-t border-neutral-800 opacity-100' : 'max-h-0 opacity-0'
                      }`}>
                        <p className="text-sm text-neutral-300 italic mb-1.5">{w.example}</p>
                        <p className="text-xs text-neutral-500">{w.example_cn}</p>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )}

          {/* ===== Pagination ===== */}
          {!isLoading && !loadError && words.length > 0 && !showFavorites && (
            <div className="flex items-center justify-center gap-2 mt-8 pb-4">
              <button
                onClick={() => { const p = page - 1; setPage(p); loadWords(activeCategory, p); }}
                disabled={page <= 1}
                className="px-4 py-2 rounded-lg border border-neutral-700 text-sm text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200"
              >
                ← 上一页
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => {
                  if (totalPages <= 7) return true
                  if (p === 1 || p === totalPages) return true
                  if (Math.abs(p - page) <= 1) return true
                  return false
                })
                .reduce((acc, p, i, arr) => {
                  if (i > 0 && p - arr[i - 1] > 1) acc.push('...')
                  acc.push(p)
                  return acc
                }, [])
                .map((p, i) =>
                  p === '...' ? (
                    <span key={'dots' + i} className="w-10 text-center text-neutral-600 text-sm">···</span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => { setPage(p); loadWords(activeCategory, p); }}
                      className={`w-10 h-10 rounded-lg text-sm font-medium transition-all duration-200 ${
                        p === page
                          ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                          : 'border border-neutral-700 text-neutral-400 hover:bg-neutral-800 hover:text-white'
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}

              <button
                onClick={() => { const p = page + 1; setPage(p); loadWords(activeCategory, p); }}
                disabled={page >= totalPages}
                className="px-4 py-2 rounded-lg border border-neutral-700 text-sm text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200"
              >
                下一页 →
              </button>
            </div>
          )}
        </>
      )}
    </Layout>
  )
}
