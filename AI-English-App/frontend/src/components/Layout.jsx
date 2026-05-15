import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const pageMeta = {
  '/chat': { title: 'AI 英语聊天', desc: '与 AI 进行沉浸式英语对话，实时语法纠错' },
  '/essay': { title: '作文批改', desc: 'AI 精准批改语法、词汇与结构，提供详细修改建议' },
  '/vocabulary': { title: '单词学习', desc: '科学记忆法 + AI 例句生成，高效积累词汇量' },
  '/training': { title: 'AI 英语训练', desc: '阅读 · 翻译 · 写作 · 完形，四大模块系统提升' },
}

export default function Layout({ children }) {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const meta = pageMeta[pathname] || { title: 'AI English', desc: '' }

  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      {/* Top nav */}
      <nav className="sticky top-0 z-40 bg-neutral-950/70 backdrop-blur-xl border-b border-neutral-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center gap-4">
          {/* Back to home */}
          <Link
            to="/"
            className="flex items-center gap-1.5 text-sm text-neutral-400 hover:text-white transition-colors flex-shrink-0"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
              <path d="m12 19-7-7 7-7M19 12H5"/>
            </svg>
            <span className="hidden sm:inline">首页</span>
          </Link>

          <span className="w-px h-4 bg-neutral-800" />

          {/* Page title */}
          <div className="flex-1 min-w-0">
            <h1 className="text-sm font-semibold text-white truncate">{meta.title}</h1>
          </div>

          {/* Quick nav links */}
          <div className="hidden sm:flex items-center gap-3 text-xs text-neutral-500">
            {Object.entries(pageMeta).map(([path, m]) => (
              <Link
                key={path}
                to={path}
                className={`hover:text-neutral-300 transition-colors px-2 py-1 rounded ${
                  pathname === path ? 'text-cyan-400 bg-cyan-400/10' : ''
                }`}
              >
                {m.title}
              </Link>
            ))}
          </div>

          {/* User info + logout */}
          {user && (
            <div className="hidden sm:flex items-center gap-2">
              <span className="w-px h-4 bg-neutral-800" />
              <span className="text-xs text-neutral-400">{user.username}</span>
              <button
                onClick={logout}
                className="text-xs text-neutral-600 hover:text-red-400 transition-colors"
              >
                退出
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* Page content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>
    </div>
  )
}
