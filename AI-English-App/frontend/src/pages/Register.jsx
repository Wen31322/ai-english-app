import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!username.trim() || !password.trim()) return
    if (password.length < 4) {
      setError('密码至少需要 4 个字符')
      return
    }
    setIsLoading(true)
    setError('')
    try {
      await register(username.trim(), password)
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
            <span className="text-white font-bold text-base">AI</span>
          </div>
          <span className="font-semibold text-xl tracking-tight">
            AI <span className="text-neutral-400 font-normal">English</span>
          </span>
        </Link>

        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
          <h1 className="text-xl font-semibold text-center mb-6">注册</h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-neutral-400 mb-1.5">用户名</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="2-20 个字符"
                disabled={isLoading}
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-500/50 transition-colors disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-xs text-neutral-400 mb-1.5">密码</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少 4 个字符"
                disabled={isLoading}
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-500/50 transition-colors disabled:opacity-50"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={!username.trim() || !password.trim() || isLoading}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-medium disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200"
            >
              {isLoading ? '注册中...' : '注册'}
            </button>
          </form>

          <p className="text-center text-xs text-neutral-500 mt-4">
            已有账号？{' '}
            <Link to="/login" className="text-cyan-400 hover:text-cyan-300 transition-colors">
              立即登录
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
