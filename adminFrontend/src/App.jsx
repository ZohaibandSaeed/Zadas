import { useState, useEffect } from 'react'
import { Folder, Mail, Lock, PlusCircle, LogOut, Trash2, Link as LinkIcon, AlertCircle, CheckCircle, Video, FileText } from 'lucide-react'
import axios from 'axios'

// API base URL
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function App() {
  // Token state from sessionStorage
  const [token, setToken] = useState(sessionStorage.getItem('adminToken') || '')

  // Login fields
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)

  // Dashboard views: 'list' or 'add'
  const [view, setView] = useState('list')
  const [projects, setProjects] = useState([])
  const [listLoading, setListLoading] = useState(true)

  // Add Project fields
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [pdfUrl, setPdfUrl] = useState('')
  const [githubUrl, setGithubUrl] = useState('')
  const [demoUrl, setDemoUrl] = useState('')

  const [actionError, setActionError] = useState('')
  const [actionSuccess, setActionSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Clear notifications after 5 seconds
  useEffect(() => {
    if (actionError || actionSuccess) {
      const timer = setTimeout(() => {
        setActionError('')
        setActionSuccess('')
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [actionError, actionSuccess])

  // Fetch projects on load or token change
  useEffect(() => {
    if (token) {
      fetchProjects()
    }
  }, [token])

  const fetchProjects = async () => {
    try {
      setListLoading(true)
      const response = await axios.get(`${API_URL}/projects`)
      setProjects(response.data)
    } catch (err) {
      console.error("Error fetching projects:", err)
      setProjects([])
    } finally {
      setListLoading(false)
    }
  }

  // Handle Login submission
  const handleLogin = async (e) => {
    e.preventDefault()
    setLoginError('')
    setLoginLoading(true)

    try {
      const response = await axios.post(`${API_URL}/admin/login`, {
        username: email,
        password: password
      })

      const accessToken = response.data.access_token
      sessionStorage.setItem('adminToken', accessToken)
      setToken(accessToken)
    } catch (err) {
      const errMsg = err.response?.data?.detail || "Invalid email or password."
      setLoginError(errMsg)
    } finally {
      setLoginLoading(false)
    }
  }

  // Handle Logout
  const handleLogout = () => {
    sessionStorage.removeItem('adminToken')
    setToken('')
    setEmail('')
    setPassword('')
  }

  // Handle Project Creation
  const handleAddProject = async (e) => {
    e.preventDefault()
    setActionError('')
    setActionSuccess('')
    setSubmitting(true)

    const formData = new FormData()
    formData.append('title', title)
    formData.append('description', description)
    if (videoUrl) formData.append('video_url', videoUrl)
    if (pdfUrl) formData.append('pdf_url', pdfUrl)
    if (githubUrl) formData.append('github_url', githubUrl)
    if (demoUrl) formData.append('demo_url', demoUrl)

    try {
      await axios.post(`${API_URL}/projects`, formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      })

      setActionSuccess("Project idea created successfully!")
      // Reset form
      setTitle('')
      setDescription('')
      setVideoUrl('')
      setPdfUrl('')
      setGithubUrl('')
      setDemoUrl('')

      // Go back to list view
      setView('list')
      fetchProjects()
    } catch (err) {
      const errMsg = err.response?.data?.detail || "Project creation failed. Please check fields."
      setActionError(errMsg)
    } finally {
      setSubmitting(false)
    }
  }

  // Handle Delete Project
  const handleDeleteProject = async (projectId) => {
    if (!window.confirm("Are you sure you want to delete this project idea?")) {
      return
    }

    try {
      await axios.delete(`${API_URL}/projects/${projectId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      setActionSuccess("Project deleted successfully!")
      fetchProjects()
    } catch (err) {
      const errMsg = err.response?.data?.detail || "Deletion failed."
      setActionError(errMsg)
    }
  }

  // --- RENDER LOGIN SCREEN ---
  if (!token) {
    return (
      <div className="auth-wrapper">
        <div className="auth-card">
          <div className="auth-header">
            <Folder size={40} color="#6d28d9" style={{ marginBottom: '1rem', display: 'inline-block' }} />
            <h2>Admin Console</h2>
            <p>Please log in using your administrator credentials</p>
          </div>

          {loginError && (
            <div className="error-message">
              <AlertCircle size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} color="#9ca3af" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                <input
                  type="email"
                  className="form-control"
                  style={{ paddingLeft: '2.5rem', width: '100%' }}
                  placeholder="username@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} color="#9ca3af" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                <input
                  type="password"
                  className="form-control"
                  style={{ paddingLeft: '2.5rem', width: '100%' }}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn-primary btn-block" disabled={loginLoading} style={{ marginTop: '1.5rem' }}>
              {loginLoading ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // --- RENDER ADMIN DASHBOARD ---
  return (
    <div className="dashboard-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div>
          <div className="sidebar-logo">
            <Folder size={22} />
            <span>Admin Console</span>
          </div>

          <nav>
            <ul className="menu-list">
              <li>
                <div
                  className={`menu-item ${view === 'list' ? 'active' : ''}`}
                  onClick={() => setView('list')}
                >
                  <Folder size={18} />
                  <span>All Projects</span>
                </div>
              </li>
              <li>
                <div
                  className={`menu-item ${view === 'add' ? 'active' : ''}`}
                  onClick={() => setView('add')}
                >
                  <PlusCircle size={18} />
                  <span>Add Project Idea</span>
                </div>
              </li>
            </ul>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="menu-item" onClick={handleLogout} style={{ color: '#dc2626' }}>
            <LogOut size={18} />
            <span>Sign Out</span>
          </div>
        </div>
      </aside>

      {/* Main Panel Content */}
      <main className="main-content">
        <div className="page-header">
          <div className="page-title">
            <h2>{view === 'list' ? 'Manage Projects' : 'Upload Project Idea'}</h2>
            <p>
              {view === 'list'
                ? 'View, edit, or delete existing project ideas.'
                : 'Create ideas and add video links and presentation slide links.'}
            </p>
          </div>
        </div>

        {/* Notifications */}
        {actionError && (
          <div className="error-message">
            <AlertCircle size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
            {actionError}
          </div>
        )}
        {actionSuccess && (
          <div className="success-message">
            <CheckCircle size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
            {actionSuccess}
          </div>
        )}

        {/* List View */}
        {view === 'list' && (
          <div className="panel-card">
            <h3>Project Ideas List</h3>
            {listLoading ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#9ca3af', fontSize: '0.95rem' }}>
                Fetching projects from database...
              </div>
            ) : projects.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#9ca3af', fontSize: '0.95rem' }}>
                No project ideas found. Click &ldquo;Add Project Idea&rdquo; to create one.
              </div>
            ) : (
              <div className="table-responsive">
                <table>
                  <thead>
                    <tr>
                      <th>Project Title</th>
                      <th>Video URL (YouTube)</th>
                      <th>PDF Slides (Google Drive)</th>
                      <th>GitHub URL</th>
                      <th>Demo URL</th>
                      <th style={{ textAlign: 'center' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map((project) => (
                      <tr key={project.id}>
                        <td style={{ fontWeight: 600 }}>{project.title}</td>
                        <td>
                          {project.video_url ? (
                            <a href={project.video_url} target="_blank" rel="noopener noreferrer" className="badge-url" style={{ color: '#dc2626', borderColor: '#fca5a5', background: '#fff5f5' }}>
                              <Video size={12} /> Watch Video
                            </a>
                          ) : (
                            <span style={{ color: '#d1d5db' }}>—</span>
                          )}
                        </td>
                        <td>
                          {project.pdf_url ? (
                            <a href={project.pdf_url} target="_blank" rel="noopener noreferrer" className="badge-url" style={{ color: '#2563eb', borderColor: '#bfdbfe', background: '#eff6ff' }}>
                              <FileText size={12} /> Open Slides
                            </a>
                          ) : (
                            <span style={{ color: '#d1d5db' }}>—</span>
                          )}
                        </td>
                        <td>
                          {project.github_url ? (
                            <a href={project.github_url} target="_blank" rel="noopener noreferrer" className="badge-url">
                              <LinkIcon size={12} /> Repo Link
                            </a>
                          ) : (
                            <span style={{ color: '#d1d5db' }}>—</span>
                          )}
                        </td>
                        <td>
                          {project.demo_url ? (
                            <a href={project.demo_url} target="_blank" rel="noopener noreferrer" className="badge-url" style={{ color: '#059669', borderColor: '#a7f3d0', background: '#f0fdf9' }}>
                              <LinkIcon size={12} /> Live Demo
                            </a>
                          ) : (
                            <span style={{ color: '#d1d5db' }}>—</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            className="btn-delete"
                            onClick={() => handleDeleteProject(project.id)}
                            title="Delete project"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Add Project Form View */}
        {view === 'add' && (
          <div className="panel-card" style={{ maxWidth: '700px' }}>
            <h3>Create Project Idea</h3>
            <form onSubmit={handleAddProject}>
              <div className="form-group">
                <label>Project Title *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Smart Irrigation System using IoT"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  disabled={submitting}
                />
              </div>

              <div className="form-group">
                <label>Description & Objectives (Optional)</label>
                <textarea
                  className="form-control"
                  placeholder="Write a clear, detailed overview of the project idea (Optional)..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="form-group">
                <label>Video Presentation URL / YouTube Link (Optional)</label>
                <input
                  type="url"
                  className="form-control"
                  placeholder="e.g. https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="form-group">
                <label>PDF Slides URL / Google Drive Shareable Link (Optional)</label>
                <input
                  type="url"
                  className="form-control"
                  placeholder="e.g. https://drive.google.com/file/d/.../view?usp=sharing"
                  value={pdfUrl}
                  onChange={(e) => setPdfUrl(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="form-group">
                <label>GitHub Repository Link (Optional)</label>
                <input
                  type="url"
                  className="form-control"
                  placeholder="e.g. https://github.com/user/project"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="form-group">
                <label>Live Demo Website URL (Optional)</label>
                <input
                  type="url"
                  className="form-control"
                  placeholder="e.g. https://myproject-demo.vercel.app"
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <button
                type="submit"
                className="btn-primary"
                style={{ marginTop: '2rem', width: '100%', padding: '0.9rem' }}
                disabled={submitting}
              >
                {submitting ? 'Creating Project...' : 'Create Project Idea'}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
