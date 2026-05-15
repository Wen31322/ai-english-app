import { useState } from 'react'
import { Link } from 'react-router-dom'

const features = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        <path d="M8 10h.01M12 10h.01M16 10h.01"/>
      </svg>
    ),
    title: 'AI 英语聊天',
    desc: '与 AI 进行沉浸式英语对话，实时语法纠错，在真实场景中自然提升口语与表达能力。',
    accent: 'cyan',
    gradient: 'from-cyan-500/20 to-transparent',
    borderHover: 'hover:border-cyan-500/40',
    glow: 'glow-cyan',
    iconBg: 'bg-cyan-500/10',
    iconColor: 'text-cyan-400',
    link: '/chat',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
        <rect x="8" y="2" width="8" height="4" rx="1"/>
        <path d="m9 14 2 2 4-4"/>
      </svg>
    ),
    title: '作文批改',
    desc: '上传英文作文，AI 精准批改语法、词汇与结构，提供详细修改建议与评分报告。',
    accent: 'blue',
    gradient: 'from-blue-500/20 to-transparent',
    borderHover: 'hover:border-blue-500/40',
    glow: 'glow-blue',
    iconBg: 'bg-blue-500/10',
    iconColor: 'text-blue-400',
    link: '/essay',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
        <path d="M12 6v12M9 9l3-3 3 3"/>
      </svg>
    ),
    title: '单词学习',
    desc: '智能生成词汇表与例句，结合艾宾浩斯记忆曲线，高效积累核心词汇，攻克词汇难关。',
    accent: 'violet',
    gradient: 'from-violet-500/20 to-transparent',
    borderHover: 'hover:border-violet-500/40',
    glow: 'glow-violet',
    iconBg: 'bg-violet-500/10',
    iconColor: 'text-violet-400',
    link: '/vocabulary',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
        <path d="M22 10.5l-10-5L2 10.5l10 5 10-5z"/>
        <path d="M6 12.5v3.5c0 2 3 4 6 4s6-2 6-4v-3.5"/>
      </svg>
    ),
    title: 'AI 英语训练',
    desc: '阅读 · 翻译 · 写作 · 完形，四大 AI 训练模块，全方位系统提升英语综合能力。',
    accent: 'emerald',
    gradient: 'from-emerald-500/20 to-transparent',
    borderHover: 'hover:border-emerald-500/40',
    glow: 'glow-emerald',
    iconBg: 'bg-emerald-500/10',
    iconColor: 'text-emerald-400',
    link: '/training',
  },
]

export default function Home() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="min-h-screen bg-neutral-950 text-white relative overflow-hidden">

      {/* ===== Background orbs ===== */}
      <div className="orb w-[600px] h-[600px] bg-cyan-500 -top-40 -right-40" />
      <div className="orb w-[500px] h-[500px] bg-blue-600 -bottom-20 -left-32" />
      <div className="orb w-[400px] h-[400px] bg-violet-600 top-1/2 right-0 -translate-y-1/2" />

      {/* ===== Navbar ===== */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-neutral-950/70 backdrop-blur-xl border-b border-neutral-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
                <span className="text-white font-bold text-sm">AI</span>
              </div>
              <span className="font-semibold text-lg tracking-tight">
                AI <span className="text-neutral-400 font-normal">English</span>
              </span>
            </Link>

            {/* Desktop nav links */}
            <div className="hidden md:flex items-center gap-6">
              <Link to="/" className="text-sm text-white transition-colors duration-200">首页</Link>
              <Link to="/chat" className="text-sm text-neutral-400 hover:text-white transition-colors duration-200">AI 聊天</Link>
              <Link to="/essay" className="text-sm text-neutral-400 hover:text-white transition-colors duration-200">作文批改</Link>
              <Link to="/vocabulary" className="text-sm text-neutral-400 hover:text-white transition-colors duration-200">单词学习</Link>
              <Link to="/training" className="text-sm text-neutral-400 hover:text-white transition-colors duration-200">AI 训练</Link>
              <Link
                to="/chat"
                className="text-sm px-4 py-2 rounded-lg bg-white text-neutral-900 font-medium hover:bg-neutral-200 transition-colors duration-200 ml-2"
              >
                开始使用
              </Link>
            </div>

            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 text-neutral-400 hover:text-white transition-colors"
              aria-label="Toggle menu"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
                {mobileOpen ? (
                  <path d="M18 6L6 18M6 6l12 12" />
                ) : (
                  <path d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>

          {/* Mobile menu */}
          {mobileOpen && (
            <div className="md:hidden py-4 border-t border-neutral-800/50 flex flex-col gap-3 animate-fade-up">
              <Link to="/" className="text-sm text-white py-1 transition-colors">首页</Link>
              <Link to="/chat" className="text-sm text-neutral-400 hover:text-white py-1 transition-colors">AI 聊天</Link>
              <Link to="/essay" className="text-sm text-neutral-400 hover:text-white py-1 transition-colors">作文批改</Link>
              <Link to="/vocabulary" className="text-sm text-neutral-400 hover:text-white py-1 transition-colors">单词学习</Link>
              <Link to="/training" className="text-sm text-neutral-400 hover:text-white py-1 transition-colors">AI 训练</Link>
              <Link to="/chat" className="text-sm px-4 py-2 rounded-lg bg-white text-neutral-900 font-medium text-center mt-2">
                开始使用
              </Link>
            </div>
          )}
        </div>
      </nav>

      {/* ===== Hero ===== */}
      <section className="relative pt-32 pb-16 md:pt-40 md:pb-24">
        <div className="absolute inset-0 bg-grid" />

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-neutral-800 bg-neutral-900/50 text-xs text-neutral-400 mb-8 animate-fade-up">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            AI 驱动的新一代英语学习体验
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight leading-[1.1] mb-6 animate-fade-up animate-fade-up-delay-1">
            用 <span className="text-gradient">AI</span> 重新定义
            <br />
            <span>英语学习方式</span>
          </h1>

          <p className="text-base sm:text-lg text-neutral-400 max-w-2xl mx-auto mb-10 animate-fade-up animate-fade-up-delay-2">
            智能对话、精准批改、科学记词、考试训练——四大 AI 引擎，
            为你打造沉浸式英语学习环境，让每一次练习都高效且有趣。
          </p>

          <div className="flex items-center justify-center gap-4 animate-fade-up animate-fade-up-delay-3">
            <Link
              to="/chat"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-medium text-base transition-all duration-300 animate-pulse-glow"
            >
              免费开始
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </Link>
            <Link
              to="/chat"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl border border-neutral-700 hover:border-neutral-500 text-neutral-300 hover:text-white font-medium text-base transition-all duration-300"
            >
              了解更多
            </Link>
          </div>

          <div className="flex items-center justify-center gap-8 sm:gap-12 mt-16 pt-8 border-t border-neutral-800/50 animate-fade-up animate-fade-up-delay-4">
            {[
              { num: '50万+', label: '活跃学习者' },
              { num: '98%', label: '满意度' },
              { num: 'AI', label: '多模型驱动' },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <div className="text-2xl sm:text-3xl font-bold text-gradient">{s.num}</div>
                <div className="text-xs sm:text-sm text-neutral-500 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Features ===== */}
      <section className="relative py-20 md:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
              核心<span className="text-gradient">功能</span>
            </h2>
            <p className="text-neutral-400 text-base max-w-xl mx-auto">
              四大 AI 模块，全面覆盖英语学习的每一个环节
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((f, i) => (
              <Link
                key={f.title}
                to={f.link}
                className={`relative bg-neutral-900 border border-neutral-800 rounded-2xl p-6 card-lift cursor-pointer group ${f.borderHover} transition-colors duration-300 animate-fade-up`}
                style={{ animationDelay: `${0.15 * i}s`, opacity: 0 }}
              >
                <div className={`absolute inset-0 rounded-2xl bg-gradient-to-b ${f.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`} />

                <div className="relative">
                  <div className={`w-12 h-12 rounded-xl ${f.iconBg} ${f.iconColor} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                    {f.icon}
                  </div>

                  <h3 className="text-lg font-semibold mb-2.5 tracking-tight">
                    {f.title}
                  </h3>

                  <p className="text-sm text-neutral-400 leading-relaxed">
                    {f.desc}
                  </p>

                  <div className={`mt-5 flex items-center gap-1.5 text-sm font-medium ${f.iconColor} opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-0 group-hover:translate-x-1`}>
                    开始使用
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
                      <path d="M5 12h14M12 5l7 7-7 7"/>
                    </svg>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Footer ===== */}
      <footer className="border-t border-neutral-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-neutral-500">
            <div className="w-5 h-5 rounded bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
              <span className="text-white font-bold text-[10px]">AI</span>
            </div>
            AI English. All rights reserved.
          </div>
          <div className="flex items-center gap-6 text-sm text-neutral-500">
            <a href="#" className="hover:text-neutral-300 transition-colors">隐私政策</a>
            <a href="#" className="hover:text-neutral-300 transition-colors">服务条款</a>
            <a href="#" className="hover:text-neutral-300 transition-colors">联系我们</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
