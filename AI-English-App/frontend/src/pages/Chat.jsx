import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { API_BASE } from '../api'

async function callChatAPI(message) {
  console.log(`[Chat] 📤 Sending to backend: ${message.slice(0, 50)}...`)
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  })
  if (!res.ok) {
    console.error(`[Chat] ❌ Backend error: ${res.status}`)
    throw new Error(`API error: ${res.status}`)
  }
  const data = await res.json()
  console.log(`[Chat] 📥 Response: ${data.reply.slice(0, 50)}...`)
  return data.reply
}

const initialConversations = [
  {
    id: '1',
    title: 'Daily English Practice',
    date: 'Today',
    messages: [
      { role: 'user', content: "Hi! I want to practice my spoken English. I always feel nervous when speaking.", time: '10:30 AM' },
      { role: 'assistant', content: "Hello! That's completely normal — many learners feel the same way. The good news is that practicing with AI is stress-free! 😊\n\nLet's start with a simple warm-up:\n\n**Tell me about your day today.** Use 3-4 sentences, and don't worry about mistakes. I'll give you gentle corrections afterward.\n\nReady? Go ahead!", time: '10:31 AM' },
      { role: 'user', content: "I wake up at 7 o'clock. I eat breakfast and go to work. My work is software engineer. I have a meeting in the morning.", time: '10:32 AM' },
      { role: 'assistant', content: "Good job! Your sentences are clear and easy to understand. Let me give you a few small corrections:\n\n🔧 **Corrections:**\n1. \"I wake up at 7\" → **\"I woke up at 7\"** (past tense, since the day has passed)\n2. \"My work is software engineer\" → **\"I work as a software engineer\"** (more natural)\n3. \"I have a meeting\" → **\"I had a meeting\"** (past tense)\n\n✨ **Polished version:**\n*\"I woke up at 7, had breakfast, and went to work. I work as a software engineer, and I had a meeting this morning.\"*\n\nTry reading it aloud — it flows much better! Would you like to continue talking about work?", time: '10:33 AM' },
    ],
  },
  {
    id: '2',
    title: 'Grammar: Present Perfect',
    date: 'Yesterday',
    messages: [
      { role: 'user', content: "Can you explain the Present Perfect tense? I always confuse it with Past Simple.", time: '3:15 PM' },
      { role: 'assistant', content: "That's one of the most common confusions, even for intermediate learners! Let me break it down simply:\n\nThe **Present Perfect** (*have/has + past participle*) is like a **bridge** between the past and now. 🌉\n\nUse it for:\n1. **Life experiences**: *I have visited Paris.* 🗼\n2. **Recent actions**: *She has just arrived.* 🚗\n3. **Unfinished time**: *I have studied English for 5 years.* 📚\n\n---\n**Past Simple** is for finished, specific moments:\n- *I visited Paris **last year**.* (specific time ✅)\n- NOT: *I have visited Paris last year.* ❌\n\nWould you like some practice exercises?", time: '3:16 PM' },
      { role: 'user', content: "Yes please! Give me some exercises.", time: '3:17 PM' },
      { role: 'assistant', content: "Great attitude! Let's practice. Fill in the blanks with Present Perfect or Past Simple:\n\n1. I _______ (never / try) sushi before.\n2. She _______ (go) to London last summer.\n3. They _______ (already / finish) their homework.\n4. We _______ (watch) that movie yesterday.\n5. He _______ (live) in Beijing since 2020.\n\nWrite your answers and I'll check them! ✍️", time: '3:18 PM' },
    ],
  },
  {
    id: '3',
    title: 'Vocabulary: Travel Words',
    date: '2 days ago',
    messages: [
      { role: 'user', content: "I'm planning a trip to London. What English words should I know for traveling?", time: '9:00 AM' },
      { role: 'assistant', content: "How exciting! London is a fantastic city! 🎡 Let me give you essential travel vocabulary organized by situation:\n\n**✈️ At the Airport:**\n- *boarding pass* (登机牌)\n- *departure gate* (登机口)\n- *baggage claim* (行李领取处)\n- *customs* (海关)\n\n**🚇 Getting Around:**\n- *Oyster card* (交通卡)\n- *platform* (站台)\n- *single / return ticket* (单程/往返票)\n- *\"Which line goes to...?\"* \n\n**🍽️ At a Restaurant:**\n- *\"Could I see the menu?\"*\n- *\"I'd like to order...\"*\n- *\"Can I have the bill, please?\"*\n\nWhich of these would you like to practice first?", time: '9:02 AM' },
    ],
  },
]

const suggestions = [
  { text: 'Practice daily conversation', icon: '💬', prompt: 'I want to practice daily English conversation.' },
  { text: 'Learn grammar rules', icon: '📖', prompt: 'Can you help me with English grammar?' },
  { text: 'Build my vocabulary', icon: '📝', prompt: 'I want to learn new English vocabulary.' },
  { text: 'Prepare for an interview', icon: '🎯', prompt: 'Help me prepare for a job interview in English.' },
]

export default function Chat() {
  const [conversations, setConversations] = useState(initialConversations)
  const [activeId, setActiveId] = useState('1')
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  const activeConversation = conversations.find((c) => c.id === activeId)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeConversation?.messages, isTyping])

  function handleSend(text) {
    const content = text || inputValue.trim()
    if (!content || isTyping) return

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    const userMsg = { role: 'user', content, time: now }

    // Add message to active conversation
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeId
          ? { ...c, messages: [...c.messages, userMsg], date: 'Today' }
          : c,
      ),
    )
    setInputValue('')
    setIsTyping(true)

    // Call backend API
    callChatAPI(content)
      .then((reply) => {
        const aiMsg = {
          role: 'assistant',
          content: reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeId
              ? { ...c, messages: [...c.messages, aiMsg], date: 'Today' }
              : c,
          ),
        )
        setIsTyping(false)
      })
      .catch((err) => {
        console.error('Chat API error:', err)
        const aiMsg = {
          role: 'assistant',
          content: "Sorry, I'm having trouble connecting to the server. Please make sure the backend is running and try again.",
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeId
              ? { ...c, messages: [...c.messages, aiMsg], date: 'Today' }
              : c,
          ),
        )
        setIsTyping(false)
      })
  }

  function handleNewChat() {
    const id = Date.now().toString()
    setConversations((prev) => [
      { id, title: 'New Conversation', date: 'Now', messages: [] },
      ...prev,
    ])
    setActiveId(id)
    setSidebarOpen(false)
    setTimeout(() => inputRef.current?.focus(), 100)
  }

  function handleDeleteConversation(id, e) {
    e.stopPropagation()
    setConversations((prev) => prev.filter((c) => c.id !== id))
    if (id === activeId) {
      const remaining = conversations.filter((c) => c.id !== id)
      setActiveId(remaining[0]?.id || null)
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="h-screen flex bg-neutral-950 text-white overflow-hidden">

      {/* ===== Mobile sidebar backdrop ===== */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ===== Sidebar ===== */}
      <aside
        className={`
          fixed md:relative z-50 md:z-0 h-full w-72 bg-neutral-900 border-r border-neutral-800
          flex flex-col transition-transform duration-300
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        {/* Sidebar header */}
        <div className="p-3 border-b border-neutral-800">
          <Link to="/" className="flex items-center gap-2.5 px-2 py-1.5 mb-2 group">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
              <span className="text-white font-bold text-xs">AI</span>
            </div>
            <span className="font-semibold text-sm tracking-tight">
              AI <span className="text-neutral-400 font-normal">English</span>
            </span>
          </Link>
          <button
            onClick={handleNewChat}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-neutral-700 hover:border-neutral-600 bg-neutral-800/50 hover:bg-neutral-800 text-sm text-neutral-300 hover:text-white transition-all duration-200"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4">
              <path d="M12 5v14M5 12h14"/>
            </svg>
            New Chat
          </button>
        </div>

        {/* Conversations list */}
        <div className="flex-1 overflow-y-auto p-2">
          <p className="px-3 py-2 text-xs font-medium text-neutral-600 uppercase tracking-wider">
            Recent Chats
          </p>
          {conversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => { setActiveId(conv.id); setSidebarOpen(false) }}
              className={`w-full text-left p-3 rounded-xl mb-0.5 transition-all duration-200 group relative ${
                activeId === conv.id
                  ? 'bg-neutral-800 border-l-2 border-cyan-500'
                  : 'hover:bg-neutral-800/50 border-l-2 border-transparent'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className={`text-sm truncate flex-1 ${
                  activeId === conv.id ? 'text-white font-medium' : 'text-neutral-300'
                }`}>
                  {conv.title}
                </h3>
                <span className="text-[10px] text-neutral-600 flex-shrink-0 mt-0.5">{conv.date}</span>
              </div>
              <p className="text-xs text-neutral-500 truncate mt-0.5 pr-4">
                {conv.messages[conv.messages.length - 1]?.content?.slice(0, 60) || 'Start a new conversation...'}
              </p>
              {/* Delete button */}
              <button
                onClick={(e) => handleDeleteConversation(conv.id, e)}
                className="absolute right-2 top-2 p-1 rounded opacity-0 group-hover:opacity-100 text-neutral-600 hover:text-red-400 transition-all duration-200"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-3.5 h-3.5">
                  <path d="M18 6L6 18M6 6l12 12"/>
                </svg>
              </button>
            </button>
          ))}
        </div>

        {/* Sidebar footer */}
        <div className="p-3 border-t border-neutral-800">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center text-sm text-neutral-400">
              U
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-neutral-300 font-medium truncate">Learner</p>
              <p className="text-[10px] text-neutral-600 truncate">Free Plan</p>
            </div>
          </div>
        </div>
      </aside>

      {/* ===== Main Chat Area ===== */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Header */}
        <header className="h-14 border-b border-neutral-800 flex items-center px-4 gap-3 flex-shrink-0 bg-neutral-950/70 backdrop-blur-xl">
          {/* Mobile sidebar toggle */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="md:hidden p-1.5 text-neutral-400 hover:text-white transition-colors"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-5 h-5">
              <path d="M3 12h18M3 6h18M3 18h18"/>
            </svg>
          </button>

          <Link
            to="/"
            className="flex items-center gap-1 text-xs text-neutral-400 hover:text-white transition-colors flex-shrink-0"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
              <path d="m12 19-7-7 7-7M19 12H5"/>
            </svg>
            <span className="hidden sm:inline">首页</span>
          </Link>

          <span className="w-px h-4 bg-neutral-800" />

          <div className="flex-1">
            <h2 className="text-sm font-semibold text-white truncate">
              {activeConversation?.title || 'AI 英语聊天'}
            </h2>
          </div>

          {/* Quick nav */}
          <div className="hidden sm:flex items-center gap-2 text-xs text-neutral-500">
            {[
              { path: '/essay', label: '作文批改' },
              { path: '/vocabulary', label: '单词学习' },
              { path: '/training', label: 'AI 训练' },
            ].map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="hover:text-neutral-300 transition-colors px-2 py-1 rounded"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto">
          {!activeConversation || activeConversation.messages.length === 0 ? (
            /* ===== Welcome / Empty state ===== */
            <div className="h-full flex flex-col items-center justify-center px-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center mb-6">
                <span className="text-white font-bold text-2xl">AI</span>
              </div>
              <h2 className="text-xl font-semibold mb-2">How can I help you today?</h2>
              <p className="text-sm text-neutral-500 mb-8 text-center max-w-md">
                Practice English with AI — get real-time corrections, grammar explanations, and vocabulary suggestions.
              </p>

              {/* Suggestion chips */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg w-full">
                {suggestions.map((s) => (
                  <button
                    key={s.text}
                    onClick={() => {
                      if (!activeConversation) handleNewChat()
                      handleSend(s.prompt)
                    }}
                    className="flex items-center gap-3 p-3 rounded-xl border border-neutral-800 hover:border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-left transition-all duration-200 group"
                  >
                    <span className="text-lg">{s.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-neutral-300 group-hover:text-white transition-colors truncate">
                        {s.text}
                      </p>
                    </div>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4 text-neutral-700 group-hover:text-neutral-500 transition-colors flex-shrink-0">
                      <path d="m9 18 6-6-6-6"/>
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* ===== Message list ===== */
            <div className="max-w-3xl mx-auto px-4 py-6">
              {activeConversation.messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex mb-6 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center flex-shrink-0 mr-3 mt-1">
                      <span className="text-white text-[10px] font-bold">AI</span>
                    </div>
                  )}

                  <div className={`max-w-[75%] ${msg.role === 'user' ? 'order-0' : ''}`}>
                    <div
                      className={`px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-2xl rounded-br-md'
                          : 'bg-neutral-800 text-neutral-200 rounded-2xl rounded-bl-md'
                      }`}
                    >
                      {msg.content}
                    </div>
                    <span className={`text-[10px] text-neutral-600 mt-1 block ${
                      msg.role === 'user' ? 'text-right mr-1' : 'ml-1'
                    }`}>
                      {msg.time}
                    </span>
                  </div>

                  {msg.role === 'user' && (
                    <div className="w-8 h-8 rounded-full bg-neutral-700 flex items-center justify-center flex-shrink-0 ml-3 mt-1">
                      <span className="text-white text-[10px] font-bold">U</span>
                    </div>
                  )}
                </div>
              ))}

              {/* Typing indicator */}
              {isTyping && (
                <div className="flex mb-6 justify-start">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center flex-shrink-0 mr-3 mt-1">
                    <span className="text-white text-[10px] font-bold">AI</span>
                  </div>
                  <div className="bg-neutral-800 rounded-2xl rounded-bl-md px-5 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-neutral-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 rounded-full bg-neutral-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 rounded-full bg-neutral-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* ===== Input area ===== */}
        <div className="border-t border-neutral-800 p-3 sm:p-4 flex-shrink-0">
          <div className="max-w-3xl mx-auto flex items-end gap-2 sm:gap-3 bg-neutral-900 border border-neutral-800 rounded-2xl px-4 py-2 focus-within:border-cyan-500/50 transition-colors duration-200">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your message in English..."
              rows={1}
              className="flex-1 bg-transparent text-sm text-white placeholder-neutral-500 resize-none py-2 focus:outline-none max-h-32"
              style={{ scrollbarWidth: 'thin' }}
            />
            <button
              onClick={() => handleSend()}
              disabled={!inputValue.trim() || isTyping}
              className="p-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 flex-shrink-0"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
              </svg>
            </button>
          </div>
          <p className="text-center text-[10px] text-neutral-600 mt-2">
            AI English Chat — Practice makes perfect. AI may occasionally produce inaccurate information.
          </p>
        </div>
      </div>
    </div>
  )
}
