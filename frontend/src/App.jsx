import { useState, useEffect, useRef } from 'react'
import { SignedIn, SignedOut, SignInButton, UserButton, useUser, useAuth } from '@clerk/clerk-react'
import { Heart, MessageSquare, Folder, ArrowRight, Code, ExternalLink, Video, FileText, Sun, Moon, Play, ArrowLeft, Share2, Sparkles, X, Send, Search, Mail, Phone, RefreshCw } from 'lucide-react'
import axios from 'axios'

// API base URL
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// Helper to extract YouTube embed URL
const getYouTubeEmbedUrl = (url) => {
  if (!url) return null
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
  const match = url.match(regExp)
  return (match && match[2].length === 11)
    ? `https://www.youtube-nocookie.com/embed/${match[2]}?modestbranding=1&rel=0&iv_load_policy=3&controls=1`
    : null
}

// Preset gradient thumbnail covers for cards
const GRADIENT_COVERS = [
  'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
  'linear-gradient(135deg, #059669 0%, #10b981 100%)',
  'linear-gradient(135deg, #dc2626 0%, #9333ea 100%)',
  'linear-gradient(135deg, #2563eb 0%, #db2777 100%)',
  'linear-gradient(135deg, #d97706 0%, #7c3aed 100%)',
  'linear-gradient(135deg, #0284c7 0%, #059669 100%)'
]

function App() {
  const { user } = useUser()
  const { getToken } = useAuth()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)

  // Selected project for detail view (LabLab.ai Detail Page)
  const [selectedProject, setSelectedProject] = useState(null)

  // Theme state ('dark' or 'light')
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light')

  // AI Chat states
  const [chatOpen, setChatOpen] = useState(false)
  const [chatMessages, setChatMessages] = useState([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)

  // Comments drawer states
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [comments, setComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [commentSubmitting, setCommentSubmitting] = useState(false)

  // Search state
  const [searchQuery, setSearchQuery] = useState('')
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Infinite Scroll state
  const [offset, setOffset] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const limit = 20

  const messagesEndRef = useRef(null)
  const commentsEndRef = useRef(null)
  const scrollPositionRef = useRef(0)
  const observerRef = useRef(null)

  // Apply theme class to document body
  useEffect(() => {
    document.body.className = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'))
  }

  // Fetch projects from database
  useEffect(() => {
    setOffset(0)
    setHasMore(true)
    fetchProjects(true, 0)
  }, [user])

  // Scroll to bottom of chat
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [chatMessages, chatLoading])

  // Fetch comments when selectedProject changes and manage scroll
  useEffect(() => {
    if (selectedProject) {
      window.scrollTo(0, 0)
      fetchComments(selectedProject.id)
    } else {
      // Small timeout ensures the DOM has updated and grid is rendered before restoring scroll
      setTimeout(() => {
        window.scrollTo(0, scrollPositionRef.current)
      }, 0)
    }
  }, [selectedProject])

  // Auto-load project from URL
  useEffect(() => {
    if (projects.length > 0 && !selectedProject) {
      const params = new URLSearchParams(window.location.search)
      const projectId = params.get('project')
      if (projectId) {
        const proj = projects.find(p => p.id.toString() === projectId)
        if (proj) {
          setSelectedProject(proj)
        }
      }
    }
  }, [projects])

  const handleSelectProject = (project) => {
    scrollPositionRef.current = window.scrollY
    setSelectedProject(project)
    window.history.pushState(null, '', `?project=${project.id}`)
  }

  const handleCloseProject = () => {
    setSelectedProject(null)
    setChatOpen(false)
    setCommentsOpen(false)
    window.history.pushState(null, '', window.location.pathname)
  }

  const handleShareWhatsApp = () => {
    if (!selectedProject) return
    const url = `https://zadas.netlify.app/?project=${selectedProject.id}`
    const text = `Check out this awesome project idea: ${selectedProject.title}! View here: ${url}`
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank')
  }

  const handleRefresh = async () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setIsRefreshing(true)
    setOffset(0)
    setHasMore(true)
    await fetchProjects(true, 0)
    if (selectedProject) {
      await fetchComments(selectedProject.id)
    }
    // Keep the light red color visible for a moment
    setTimeout(() => setIsRefreshing(false), 600)
  }

  const fetchProjects = async (isInitial = true, currentOffset = 0) => {
    try {
      if (isInitial) setLoading(true)
      else setLoadingMore(true)

      const token = user ? await getToken() : null
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {}
      const response = await axios.get(`${API_URL}/projects?offset=${currentOffset}&limit=${limit}`, config)
      
      const newProjects = response.data
      
      if (newProjects.length < limit) {
        setHasMore(false)
      } else {
        setHasMore(true)
      }

      if (isInitial) {
        setProjects(newProjects)
      } else {
        setProjects(prev => {
          // Prevent duplicates by checking ID
          const existingIds = new Set(prev.map(p => p.id))
          const filteredNew = newProjects.filter(p => !existingIds.has(p.id))
          return [...prev, ...filteredNew]
        })
      }
    } catch (error) {
      console.error("Error fetching projects:", error)
      // Fallback LabLab style sample projects
      const sampleProjects = [
        {
          id: 1,
          title: "BobGuard: AI PR Architect",
          description: "BobGuard is a CLI tool that uses IBM Bob's full repository context to perform surgical architectural analysis and pull request risk scores.",
          likes_count: 42,
          comments_count: 12,
          is_liked: false,
          github_url: "https://github.com",
          demo_url: "https://sandbox-lake-beta.vercel.app",
          video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          pdf_url: "https://drive.google.com"
        },
        {
          id: 2,
          title: "code-archaeologist",
          description: "An AI agent that mines git history, PRs, issues, and tests to explain why code exists — not just what it does.",
          likes_count: 36,
          comments_count: 8,
          is_liked: true,
          github_url: "https://github.com",
          video_url: "https://youtube.com"
        },
        {
          id: 3,
          title: "PRism — The Intelligence Engine",
          description: "PRism mathematically scores pull request risk. Using AST parsing, graph centrality, and IBM Bob context to streamline DevOps.",
          likes_count: 24,
          comments_count: 5,
          is_liked: false,
          github_url: "https://github.com",
          demo_url: "https://demo.com"
        }
      ]
      if (isInitial) {
        setProjects(sampleProjects)
        setHasMore(false)
      }
    } finally {
      if (isInitial) setLoading(false)
      else setLoadingMore(false)
    }
  }

  // Intersection Observer for Infinite Scrolling
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading && !loadingMore && !searchQuery && !selectedProject) {
          const nextOffset = offset + limit
          setOffset(nextOffset)
          fetchProjects(false, nextOffset)
        }
      },
      { rootMargin: '100px', threshold: 0.1 }
    )
    if (observerRef.current) {
      observer.observe(observerRef.current)
    }
    return () => {
      if (observerRef.current) observer.unobserve(observerRef.current)
    }
  }, [hasMore, loading, loadingMore, offset, searchQuery, selectedProject, user, getToken])

  // Fetch comments for current project
  const fetchComments = async (projectId) => {
    try {
      setCommentsLoading(true)
      const token = user ? await getToken() : null
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {}
      const response = await axios.get(`${API_URL}/projects/${projectId}/comments`, config)
      setComments(response.data)
    } catch (err) {
      console.error("Error fetching comments:", err)
    } finally {
      setCommentsLoading(false)
    }
  }

  // Submit comment
  const handleAddComment = async (e) => {
    e.preventDefault()
    if (!newComment.trim()) return

    try {
      setCommentSubmitting(true)
      const token = await getToken()
      const response = await axios.post(
        `${API_URL}/projects/${selectedProject.id}/comment`,
        { content: newComment.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      // Prepend to comments list
      setComments(prev => [response.data, ...prev])
      setNewComment('')

      // Sync counts on state list
      setProjects(prev => prev.map(p => {
        if (p.id === selectedProject.id) {
          return { ...p, comments_count: (p.comments_count || 0) + 1 }
        }
        return p
      }))

      setSelectedProject(prev => ({
        ...prev,
        comments_count: (prev.comments_count || 0) + 1
      }))
    } catch (err) {
      console.error("Failed to post comment:", err)
    } finally {
      setCommentSubmitting(false)
    }
  }

  // Handle Like Toggle
  const handleToggleLike = async (projectId, e) => {
    if (e) e.stopPropagation()
    if (!user) {
      alert("Please log in with Google to like project ideas!")
      return
    }

    try {
      const token = await getToken()
      const response = await axios.post(`${API_URL}/projects/${projectId}/like`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })

      // Update state
      setProjects(prev => prev.map(p => {
        if (p.id === projectId) {
          return { ...p, is_liked: response.data.liked, likes_count: response.data.likes_count }
        }
        return p
      }))

      if (selectedProject && selectedProject.id === projectId) {
        setSelectedProject(prev => ({
          ...prev,
          is_liked: response.data.liked,
          likes_count: response.data.likes_count
        }))
      }
    } catch (err) {
      console.error("Like toggle failed:", err)
    }
  }

  // Open Chat Drawer & Initialize Chat messages
  const handleOpenChat = () => {
    if (!user) {
      alert("Please login with Google to chat with AI!")
      return
    }
    setChatOpen(true)
    setChatMessages([
      {
        role: 'model',
        content: `Hello! I am your AI Mentor for "${selectedProject.title}". How can I help you understand this project's objectives, architecture, or features?`
      }
    ])
  }

  // Send Message to Gemini API
  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!chatInput.trim() || chatLoading) return

    const userMessage = { role: 'user', content: chatInput.trim() }
    setChatMessages(prev => [...prev, userMessage])
    setChatInput('')
    setChatLoading(true)

    try {
      const token = await getToken()
      const response = await axios.post(
        `${API_URL}/projects/${selectedProject.id}/chat`,
        {
          message: userMessage.content,
          history: chatMessages.map(m => ({ role: m.role, content: m.content }))
        },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      setChatMessages(prev => [...prev, { role: 'model', content: response.data.response }])
    } catch (err) {
      console.error("AI Chat error:", err)
      setChatMessages(prev => [...prev, {
        role: 'error',
        content: "AI Mentor is currently offline. Please configure a valid Google Gemini API Key in the backend server."
      }])
    } finally {
      setChatLoading(false)
    }
  }

  return (
    <>
      {/* Premium Header/Navbar */}
      <header>
        <div className="container nav-container">
          <a
            href="#"
            className="logo"
            onClick={(e) => {
              e.preventDefault()
              handleCloseProject()
            }}
          >
            <img src="/logo.png" alt="Zadas Logo" className="logo-img" style={{ height: '32px', width: 'auto', objectFit: 'contain' }} />
            <span>Zadas<span className="logo-accent">.</span></span>
          </a>

          <div className="nav-links">
            <button
              className="theme-toggle-btn"
              onClick={handleRefresh}
              title="Refresh Page"
              style={isRefreshing ? { color: '#ef4444' } : {}}
            >
              <RefreshCw size={18} />
            </button>

            {/* Theme Switcher */}
            <button
              className="theme-toggle-btn"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <SignedOut>
              <SignInButton mode="modal">
                <button className="btn-primary">
                  Continue with Google
                </button>
              </SignInButton>
            </SignedOut>
            <SignedIn>
              <div className="user-profile-badge">
                <span className="student-tag">Student Dashboard</span>
                <UserButton afterSignOutUrl="/" />
              </div>
            </SignedIn>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="container">
        <SignedOut>
          <div className="auth-prompt-card">
            <img src="/logo.png" alt="Zadas Logo" style={{ height: '56px', width: 'auto', marginBottom: '1.5rem', display: 'inline-block', objectFit: 'contain' }} />
            <h2>Welcome to Zadas</h2>
            <p>
              Log in with your student account via Google to browse graduation project ideas, watch presentations, read slide decks, and discuss details with our AI Mentor.
            </p>
            <SignInButton mode="modal">
              <button className="btn-primary" style={{ padding: '0.85rem 2.5rem', fontSize: '1rem' }}>
                Continue with Google
              </button>
            </SignInButton>
          </div>
        </SignedOut>

        <SignedIn>
          {/* GRID VIEW */}
          {!selectedProject && (
            <>
              <div className="hero">
                <h1>Explore Graduation <span>Project Ideas</span></h1>
                <p>Welcome to Zadas. Browse project innovations, view slide presentation decks, watch demos, and chat interactively with your personal AI Mentor.</p>

                {/* Search Bar */}
                <div className="search-wrapper">
                  <Search size={18} className="search-icon" />
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Search projects by name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button className="search-clear" onClick={() => setSearchQuery('')}>
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>

              {loading ? (
                <div className="lablab-grid">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div key={n} className="lablab-card">
                      <div className="skeleton skeleton-thumbnail" />
                      <div className="card-content">
                        <div className="skeleton skeleton-title" />
                        <div className="skeleton skeleton-text" />
                        <div className="skeleton skeleton-text" />
                        <div className="skeleton skeleton-text short" />
                        <div style={{ display: 'flex', gap: '1.25rem', marginTop: '1.5rem' }}>
                          <div className="skeleton skeleton-text short" style={{ width: '40px', height: '14px' }} />
                          <div className="skeleton skeleton-text short" style={{ width: '40px', height: '14px' }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="lablab-grid">
                  {projects.filter(p => p.title.toLowerCase().includes(searchQuery.toLowerCase())).map((project, idx) => {
                    const gradientBg = GRADIENT_COVERS[idx % GRADIENT_COVERS.length]
                    return (
                      <div
                        key={project.id}
                        className="lablab-card"
                        onClick={() => handleSelectProject(project)}
                      >
                        {/* Cover Thumbnail Banner */}
                        <div className="card-thumbnail" style={{ background: gradientBg }}>
                          <div className="card-thumbnail-overlay" />

                          <div className="thumbnail-title-center">
                            {project.title}
                          </div>

                          <div className="thumbnail-badge-top-right">
                            <Share2 size={13} />
                          </div>

                          {project.video_url && (
                            <div className="thumbnail-badge-play">
                              <Play size={10} fill="#fff" /> Play Demo
                            </div>
                          )}
                        </div>

                        {/* Card Body Details */}
                        <div className="card-content">
                          <h3 className="card-title">{project.title}</h3>
                          <p className="card-description">
                            {project.description || "No description provided for this project submission."}
                          </p>

                          {/* Likes & Comments Count Stats */}
                          <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', marginBottom: '1.1rem', fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }} className={project.is_liked ? 'liked' : ''}>
                              <Heart size={14} fill={project.is_liked ? 'var(--like-color)' : 'none'} color={project.is_liked ? 'var(--like-color)' : 'currentColor'} />
                              {project.likes_count || 0}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                              <MessageSquare size={14} />
                              {project.comments_count || 0}
                            </span>
                          </div>

                          <div className="card-tags">
                            {project.video_url && <span className="tag-pill" style={{ color: '#ef4444', background: 'rgba(239, 68, 68, 0.06)', borderColor: 'rgba(239, 68, 68, 0.15)' }}>Video</span>}
                            {project.pdf_url && <span className="tag-pill" style={{ color: '#8b5cf6', background: 'rgba(139, 92, 246, 0.06)', borderColor: 'rgba(139, 92, 246, 0.15)' }}>Slides</span>}
                            {project.demo_url && <span className="tag-pill" style={{ color: '#10b981', background: 'rgba(16, 185, 129, 0.06)', borderColor: 'rgba(16, 185, 129, 0.15)' }}>Live Demo</span>}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Infinite Scroll Loaders & Observer Trigger */}
              {!loading && !selectedProject && !searchQuery && (
                <>
                  {loadingMore && (
                    <div className="lablab-grid" style={{ marginTop: '2rem' }}>
                      {[1, 2, 3].map((n) => (
                        <div key={`loader-${n}`} className="lablab-card">
                          <div className="skeleton skeleton-thumbnail" />
                          <div className="card-content">
                            <div className="skeleton skeleton-title" />
                            <div className="skeleton skeleton-text" />
                            <div className="skeleton skeleton-text" />
                            <div className="skeleton skeleton-text short" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {!hasMore && projects.length > 0 && (
                    <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                      You've reached the end of the projects!
                    </div>
                  )}

                  <div ref={observerRef} style={{ height: '20px', width: '100%' }} />
                </>
              )}
            </>
          )}

          {/* PROJECT DETAIL PAGE VIEW */}
          {selectedProject && (
            <div className="detail-view-container">
              <button className="back-btn" onClick={handleCloseProject}>
                <ArrowLeft size={16} /> Submissions / {selectedProject.title}
              </button>

              <div className="detail-layout">
                {/* Left Main Column */}
                <div className="main-detail-col">
                  {/* Video Player Box */}
                  <div className="video-player-wrapper">
                    {getYouTubeEmbedUrl(selectedProject.video_url) ? (
                      <>
                        <iframe
                          src={getYouTubeEmbedUrl(selectedProject.video_url)}
                          title={selectedProject.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                        <div className="youtube-top-shield" title="Play video inside application" />
                        <div className="youtube-bottom-left-shield" title="Play video inside application" />
                        <div className="youtube-bottom-right-shield" title="Play video inside application" />
                      </>
                    ) : (
                      <div className="video-placeholder">
                        <Video size={40} color="var(--accent)" />
                        <h3>{selectedProject.title}</h3>
                        <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                          No video presentation attached to this project
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Header & Title Bar */}
                  <div className="detail-header">
                    <div className="detail-title-group">
                      <h1>{selectedProject.title}</h1>
                    </div>

                    <div className="detail-actions-bar">
                      <button
                        className={`like-badge-btn ${selectedProject.is_liked ? 'liked' : ''}`}
                        onClick={(e) => handleToggleLike(selectedProject.id, e)}
                      >
                        <Heart size={16} />
                        <span>{selectedProject.likes_count || 0}</span>
                      </button>

                      <button
                        className="like-badge-btn"
                        onClick={() => {
                          setChatOpen(false)
                          setCommentsOpen(prev => !prev)
                        }}
                        style={commentsOpen ? { borderColor: 'var(--accent)', color: 'var(--accent)', background: 'var(--badge-bg)' } : {}}
                      >
                        <MessageSquare size={16} />
                        <span>{selectedProject.comments_count || 0}</span>
                      </button>

                      <button
                        className="like-badge-btn"
                        onClick={handleShareWhatsApp}
                      >
                        <Share2 size={16} />
                        <span>Share</span>
                      </button>
                    </div>
                  </div>

                  {/* Links and AI Action Buttons Row */}
                  <div className="detail-buttons-row">
                    {selectedProject.github_url && (
                      <a href={selectedProject.github_url} target="_blank" rel="noopener noreferrer" className="detail-action-btn">
                        <Code size={16} /> GitHub
                      </a>
                    )}
                    {selectedProject.pdf_url && (
                      <a href={selectedProject.pdf_url} target="_blank" rel="noopener noreferrer" className="detail-action-btn" style={{ color: '#8b5cf6', borderColor: 'rgba(139, 92, 246, 0.2)' }}>
                        <FileText size={16} /> Presentation
                      </a>
                    )}
                    {selectedProject.demo_url && (
                      <a href={selectedProject.demo_url} target="_blank" rel="noopener noreferrer" className="detail-action-btn" style={{ color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.2)' }}>
                        <ExternalLink size={16} /> Live Demo
                      </a>
                    )}

                    <button
                      className="detail-action-btn ai-btn"
                      onClick={handleOpenChat}
                    >
                      <Sparkles size={16} /> Discuss with AI
                    </button>
                  </div>

                  {/* Description Box */}
                  <div className="detail-description-box">
                    <p style={{ whiteSpace: 'pre-line' }}>
                      {selectedProject.description || "No detailed description provided for this project."}
                    </p>
                  </div>

                </div>


                {/* Right Sidebar Exploration Column */}
                <div className="sidebar-col">
                  <div className="sidebar-title">Explore Projects</div>

                  {([...projects]
                    .filter(p => p.id !== selectedProject.id)
                    .sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0))
                    .slice(0, 5))
                    .map(p => (
                      <div
                        key={p.id}
                        className="mini-card"
                        onClick={() => {
                          handleSelectProject(p)
                          setChatOpen(false)
                          setCommentsOpen(false)
                        }}
                      >
                        <h4>{p.title}</h4>
                        <p>{p.description || "Project submission"}</p>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* Sliding AI Chat Drawer */}
          <div className={`chat-drawer ${chatOpen ? 'open' : ''}`}>
            <div className="chat-header">
              <div>
                <h3 style={{ margin: 0 }}>AI Mentor</h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  Discussing {selectedProject?.title}
                </span>
              </div>
              <button className="chat-close-btn" onClick={() => setChatOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <div className="chat-messages-container">
              {chatMessages.map((msg, idx) => (
                <div key={idx} className={`chat-message-bubble ${msg.role}`}>
                  <p style={{ whiteSpace: 'pre-line', margin: 0 }}>{msg.content}</p>
                </div>
              ))}
              {chatLoading && (
                <div className="chat-thinking">
                  <div className="dot"></div>
                  <div className="dot"></div>
                  <div className="dot"></div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form className="chat-input-bar" onSubmit={handleSendMessage}>
              <input
                type="text"
                className="chat-input-field"
                placeholder="Ask AI about this project..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={chatLoading}
              />
              <button type="submit" className="chat-send-btn" disabled={chatLoading}>
                <Send size={16} />
              </button>
            </form>
          </div>

          {/* Sliding Comments Drawer */}
          <div className={`chat-drawer ${commentsOpen ? 'open' : ''}`}>
            <div className="chat-header">
              <div>
                <h3 style={{ margin: 0 }}>Discussions</h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {comments.length} comment{comments.length !== 1 ? 's' : ''}
                </span>
              </div>
              <button className="chat-close-btn" onClick={() => setCommentsOpen(false)}>
                <X size={16} />
              </button>
            </div>

            {/* Comment submission form */}
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)', flexShrink: 0 }}>
              <form onSubmit={handleAddComment} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <textarea
                  className="chat-input-field"
                  style={{
                    width: '100%',
                    minHeight: '80px',
                    borderRadius: '10px',
                    resize: 'vertical',
                    fontFamily: 'inherit',
                    lineHeight: '1.5'
                  }}
                  placeholder="Write a comment or ask a question..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  required
                />
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ alignSelf: 'flex-end' }}
                  disabled={commentSubmitting}
                >
                  {commentSubmitting ? 'Posting...' : 'Post Comment'}
                </button>
              </form>
            </div>

            {/* Comments feed */}
            <div className="chat-messages-container" style={{ padding: '1.25rem 1.5rem', gap: '1.25rem' }}>
              {commentsLoading ? (
                <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem 0' }}>
                  Loading discussions...
                </div>
              ) : comments.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem 0' }}>
                  No comments yet. Be the first to start the discussion!
                </div>
              ) : (
                comments.map(c => (
                  <div key={c.id} className="comment-item" style={{ border: 'none', paddingBottom: '1.25rem', borderBottom: '1px solid var(--border-color)' }}>
                    <div className="comment-avatar">
                      {c.user_avatar ? (
                        <img src={c.user_avatar} alt={c.user_name} style={{ width: 36, height: 36, borderRadius: '50%' }} />
                      ) : (
                        <div className="avatar-placeholder" style={{ width: 36, height: 36 }}>{c.user_name[0].toUpperCase()}</div>
                      )}
                    </div>
                    <div className="comment-body">
                      <div className="comment-meta">
                        <strong>{c.user_name}</strong>
                        <span>{new Date(c.created_at).toLocaleDateString()}</span>
                      </div>
                      <p className="comment-text">{c.content}</p>
                    </div>
                  </div>
                ))
              )}
              <div ref={commentsEndRef} />
            </div>
          </div>
        </SignedIn>
      </main>

      {/* Premium Footer */}
      <footer className="site-footer">
        <div className="container footer-container">
          <div className="footer-brand">
            <p className="footer-tagline">
              Empowering students to share, collaborate, and scale their final year graduation project innovations.
            </p>
          </div>

          <div className="footer-logo-center">
            <img src="/logo.png" alt="Zadas Logo" />
            <span>Zadas<span className="logo-accent">.</span></span>
          </div>

          <div className="footer-links-grid">
            <div className="footer-links-col">
              <h4>Platform</h4>
              <a href="#" onClick={(e) => { e.preventDefault(); handleCloseProject(); }}>Browse Ideas</a>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer">Contribution</a>
              <a href="https://clerk.com" target="_blank" rel="noopener noreferrer">Student Security</a>
            </div>

            <div className="footer-links-col">
              <h4>Get in Touch</h4>
              <a href="mailto:team.zadas@gmail.com" className="footer-contact-item">
                <Mail size={14} />
                <span>team.zadas@gmail.com</span>
              </a>
              <a href="tel:+923357027184" className="footer-contact-item">
                <Phone size={14} />
                <span>+92 335 7027184</span>
              </a>
              <div className="footer-socials" style={{ marginTop: '0.5rem', display: 'flex', gap: '0.85rem' }}>
                <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="social-icon" style={{ color: 'var(--text-muted)' }}>
                  <Code size={18} />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="container footer-bottom-inner">
            <p>&copy; {new Date().getFullYear()} Zadas. All rights reserved.</p>
            <p>Made with ❤️ for Innovators</p>
          </div>
        </div>
      </footer>
    </>
  )
}

export default App;