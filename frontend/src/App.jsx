import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from './api.js'

const statuses = [
  ['submitted', 'Submitted'], ['assigned', 'Assigned'], ['in_progress', 'In progress'],
  ['revision_requested', 'Needs your review'], ['ready_for_approval', 'Ready for approval'],
  ['approved', 'Approved'], ['completed', 'Completed'],
]
const statusName = Object.fromEntries(statuses)
const resources = [
  ['Poster design', 'Guidelines for print posters', 'DESIGN GUIDE'],
  ['Social media kit', 'Sizes and content for social posts', 'TEMPLATE'],
  ['Event branding', 'Assets for community events', 'DESIGN GUIDE'],
]
const demoAccounts = [
  ['Planning office', 'planning@example.test', 'Demo123!'],
  ['Designer', 'designer@example.test', 'Demo123!'],
  ['PIO head', 'pio@example.test', 'Demo123!'],
  ['Health office', 'health@example.test', 'Demo123!'],
]

function storedUser() {
  try { return JSON.parse(localStorage.getItem('disenyoDeskUser') || 'null') } catch { return null }
}
function niceRole(role = '') {
  return role.split('_').map((part) => part ? part[0].toUpperCase() + part.slice(1) : '').join(' ')
}
function dateLabel(value) {
  if (!value) return '—'
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)
  if (!year || !month || !day) return '—'
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}
function todayInputDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
function statusClass(status) {
  if (status === 'revision_requested') return 'review'
  if (status === 'submitted') return 'submitted'
  if (['completed', 'approved'].includes(status)) return 'complete'
  return 'progress'
}

export default function App() {
  const [user, setUser] = useState(storedUser)
  const [page, setPage] = useState('Overview')
  const [requests, setRequests] = useState([])
  const [requestMeta, setRequestMeta] = useState({ page: 1, limit: 20, total: 0 })
  const [requestPage, setRequestPage] = useState(1)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [designFiles, setDesignFiles] = useState([])
  const [revisions, setRevisions] = useState([])
  const [reports, setReports] = useState({ requests: [], designers: [] })
  const [login, setLogin] = useState({ email: '', password: '' })
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({})
  const [selectedFile, setSelectedFile] = useState(null)
  const [approvalRequestId, setApprovalRequestId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [checkingSession, setCheckingSession] = useState(Boolean(storedUser()))
  const [loadingRequests, setLoadingRequests] = useState(false)
  const [loadingPage, setLoadingPage] = useState(false)
  const [busy, setBusy] = useState(false)
  const [health, setHealth] = useState({ state: 'checking', php: '' })
  const requestPollInFlight = useRef(false)

  useEffect(() => {
    if (!user) return
    let active = true
    api.get('health.php')
      .then((result) => {
        if (active) setHealth({ state: result?.db === 'ok' ? 'ok' : 'db-error', php: '' })
      })
      .catch((err) => {
        if (active && err.status !== 401) setHealth({ state: 'offline', php: '' })
      })
    return () => { active = false }
  }, [user?.id])

  const isOffice = user?.role === 'requesting_office' && Number(user?.office_id) > 0
  const isDesigner = user?.role === 'designer'
  const isPio = user?.role === 'pio_head'
  const requestPageLabel = isDesigner ? 'Assigned requests' : isPio ? 'All requests' : 'My requests'

  const fetchRequests = useCallback(async (
    pageNumber = requestPage,
    query = debouncedSearch,
    { silent = false } = {}
  ) => {
    if (!user) return
    if (!silent) setLoadingRequests(true)

    try {
      const params = new URLSearchParams({ page: String(pageNumber), limit: '20' })
      if (query.trim()) params.set('q', query.trim())

      // A unique value ensures each refresh retrieves current API data.
      params.set('_refresh', String(Date.now()))

      const result = await api.get(`requests.php?${params.toString()}`)
      setRequests(Array.isArray(result.data) ? result.data : [])
      setRequestMeta({
        page: Number(result.page) || pageNumber,
        limit: Number(result.limit) || 20,
        total: Number(result.total) || 0,
      })

      if (!silent) setError('')
    } catch (err) {
      if (err.status === 401) {
        localStorage.removeItem('disenyoDeskUser')
        setUser(null)
        setLogin({ email: '', password: '' })
        setError('Your session expired. Sign in again.')
      } else if (!silent) {
        setError(err.message || 'Could not load requests.')
      }
    } finally {
      if (!silent) setLoadingRequests(false)
      setCheckingSession(false)
    }
  }, [user, requestPage, debouncedSearch])

  const fetchDesignFiles = useCallback(async () => {
    setLoadingPage(true)
    try {
      const result = await api.get('design_files.php')
      setDesignFiles(Array.isArray(result) ? result : [])
      setError('')
    } catch (err) { setError(err.message || 'Could not load design files.') }
    finally { setLoadingPage(false) }
  }, [])

  const fetchRevisions = useCallback(async () => {
    setLoadingPage(true)
    try {
      const result = await api.get('revisions.php')
      setRevisions(Array.isArray(result) ? result : [])
      setError('')
    } catch (err) { setError(err.message || 'Could not load revisions.') }
    finally { setLoadingPage(false) }
  }, [])

  const fetchReports = useCallback(async () => {
    setLoadingPage(true)
    try {
      const result = await api.get('reports.php')
      setReports({ requests: result.requests || [], designers: result.designers || [] })
      setError('')
    } catch (err) { setError(err.message || 'Could not load reports.') }
    finally { setLoadingPage(false) }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search)
      setRequestPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    if (!user) { setCheckingSession(false); return }
    fetchRequests()
  }, [user?.id, fetchRequests])

  useEffect(() => {
    if (!user) return

    let active = true

    const refreshRequests = async () => {
      if (
        !active ||
        loadingRequests ||
        document.visibilityState !== 'visible' ||
        requestPollInFlight.current
      ) {
        return
      }

      requestPollInFlight.current = true
      try {
        await fetchRequests(requestPage, debouncedSearch, { silent: true })
      } finally {
        requestPollInFlight.current = false
      }
    }

    const intervalId = window.setInterval(refreshRequests, 30_000)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshRequests()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      active = false
      window.clearInterval(intervalId)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [user?.id, loadingRequests, fetchRequests, requestPage, debouncedSearch])

  useEffect(() => {
    if (!user) return
    if (page === 'Design files') fetchDesignFiles()
    if (page === 'Revisions') fetchRevisions()
    if (page === 'Reports' && isPio) fetchReports()
  }, [user?.id, page, isPio, fetchDesignFiles, fetchRevisions, fetchReports])

  const visibleRequests = useMemo(() => {
    if (statusFilter === 'all') return requests
    return requests.filter((item) => item.status === statusFilter)
  }, [requests, statusFilter])
  const requestTitles = useMemo(() => new Map(requests.map((item) => [Number(item.id), item.title])), [requests])
  const totalPages = Math.max(1, Math.ceil(requestMeta.total / requestMeta.limit))
  const activeCount = requests.filter((item) => !['completed', 'approved'].includes(item.status)).length
  const progressCount = requests.filter((item) => ['assigned', 'in_progress', 'ready_for_approval'].includes(item.status)).length
  const reviewCount = requests.filter((item) => item.status === 'revision_requested').length
  const firstName = user?.full_name?.trim().split(/\s+/)[0] || 'there'

  async function signIn(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await api.post('auth.php', login)
      localStorage.setItem('disenyoDeskUser', JSON.stringify(result.user))
      setUser(result.user)
      setPage('Overview')
      setNotice('Signed in successfully.')
    } catch (err) { setError(err.message || 'Could not sign in.') }
    finally { setBusy(false); setCheckingSession(false) }
  }

  async function signOut() {
    try { await api.del('auth.php') }
    catch (err) { setError(err.message || 'Could not sign out.') }
    finally {
      localStorage.removeItem('disenyoDeskUser')
      setUser(null)
      setRequests([])
      setDesignFiles([])
      setRevisions([])
      setLogin({ email: '', password: '' })
      setNotice('')
    }
  }

  function goTo(nextPage) {
    setPage(nextPage); setError(''); setNotice('')
  }

  function openModal(type, item = null) {
    setError('')
    setSelectedFile(null)
    if (type === 'new-request') setForm({ title: '', details: '', due_date: '' })
    if (type === 'edit-request') setForm({
      title: item.title || '', details: item.details || '', due_date: String(item.due_date || '').slice(0, 10),
      designer_id: item.designer_id ?? '', status: item.status || 'submitted',
      revision_rounds_allowed: item.revision_rounds_allowed || 2,
    })
    if (type === 'designer-status') setForm({ status: ['in_progress', 'ready_for_approval'].includes(item.status) ? item.status : 'in_progress' })
    if (type === 'feedback') setForm({ request_id: item?.id ?? '', feedback: '' })
    if (type === 'upload') setForm({ request_id: item?.id ?? '' })
    if (type === 'file-version') setForm({ version_number: item.version_number })
    setModal({ type, item })
  }

  async function refreshAfter(type) {
    if (['new-request', 'edit-request', 'designer-status', 'delete-request', 'feedback', 'delete-revision'].includes(type)) {
      await fetchRequests()
      if (['feedback', 'delete-revision'].includes(type)) await fetchRevisions()
    }
    if (['upload', 'file-version', 'delete-file'].includes(type)) await fetchDesignFiles()
    if (type === 'approve-round') await fetchReports()
  }

  async function submitModal(event) {
    event.preventDefault()
    if (!modal) return
    setBusy(true); setError(''); setNotice('')
    const { type, item } = modal
    try {
      if (type === 'new-request') {
        await api.post('requests.php', { title: form.title.trim(), details: form.details.trim(), due_date: form.due_date })
        setNotice('Request submitted.')
      } else if (type === 'edit-request') {
        await api.put(`requests.php?id=${item.id}`, {
          title: form.title.trim(), details: form.details.trim(), due_date: form.due_date,
          designer_id: form.designer_id === '' ? null : Number(form.designer_id),
          status: form.status, revision_rounds_allowed: Number(form.revision_rounds_allowed),
        })
        setNotice('Request updated.')
      } else if (type === 'designer-status') {
        await api.put(`requests.php?id=${item.id}`, { status: form.status })
        setNotice('Request status updated.')
      } else if (type === 'feedback') {
        await api.post('revisions.php', { request_id: Number(form.request_id), feedback: form.feedback.trim() })
        setNotice('Feedback submitted.')
      } else if (type === 'upload') {
        if (!selectedFile) throw new Error('Choose a JPG, PNG, or PDF file to upload.')
        const body = new FormData()
        body.append('request_id', String(form.request_id))
        body.append('file', selectedFile)
        await api.upload('design_files.php', body)
        setNotice('Design file uploaded.')
      } else if (type === 'file-version') {
        await api.put(`design_files.php?id=${item.id}`, { version_number: Number(form.version_number) })
        setNotice('Design file version updated.')
      } else if (type === 'edit-revision') {
        await api.put(`revisions.php?id=${item.id}`, { feedback: form.feedback.trim() })
        setNotice('Feedback updated.')
      }
      setModal(null)
      await refreshAfter(type)
    } catch (err) { setError(err.message || 'The API could not complete this action.') }
    finally { setBusy(false) }
  }

  async function deleteRequest(item) {
    if (!window.confirm(`Delete request “${item.title}”? This also removes its related records.`)) return
    setError(''); setNotice('')
    try { await api.del(`requests.php?id=${item.id}`); setNotice('Request deleted.'); await refreshAfter('delete-request') }
    catch (err) { setError(err.message || 'Could not delete the request.') }
  }

  async function deleteDesignFile(item) {
    if (!window.confirm(`Delete design file version ${item.version_number}? The stored file will also be removed.`)) return
    setError(''); setNotice('')
    try { await api.del(`design_files.php?id=${item.id}`); setNotice('Design file deleted.'); await refreshAfter('delete-file') }
    catch (err) { setError(err.message || 'Could not delete the design file.') }
  }

  async function deleteRevision(item) {
    if (!window.confirm(`Delete revision round ${item.round_number}? Only the latest round can be deleted.`)) return
    setError(''); setNotice('')
    try { await api.del(`revisions.php?id=${item.id}`); setNotice('Revision deleted.'); await refreshAfter('delete-revision') }
    catch (err) { setError(err.message || 'Could not delete the revision.') }
  }

  async function approveRound(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('')
    try {
      await api.post('revisions_approvals.php', { request_id: Number(approvalRequestId) })
      setNotice('One extra revision round approved.')
      setApprovalRequestId('')
      if (page === 'Reports') await fetchReports()
    } catch (err) { setError(err.message || 'Could not approve the extra round.') }
    finally { setBusy(false) }
  }

  async function approveFromRequest(item) {
    setBusy(true); setError(''); setNotice('')
    try {
      await api.post('revisions_approvals.php', { request_id: Number(item.id) })
      setNotice(`One extra revision round approved for request #${item.id}.`)
    } catch (err) { setError(err.message || 'Could not approve the extra round.') }
    finally { setBusy(false) }
  }

  if (checkingSession && user) return <main className="session-check"><span className="spinner" />Checking your session…</main>

  if (!user) return (
    <main className="login-screen">
      <section className="login-card">
        <a className="login-brand" href="/"><span className="brand-name">disenyo desk</span><span className="brand-caption">INFORMATION OFFICE</span></a>
        <div className="login-rule" />
        <p className="eyebrow">YOUR DESIGN WORKSPACE</p>
        <h1>Welcome back.</h1>
        <p className="login-intro">Sign in with your Information Office demo account to continue.</p>

        <form autoComplete="off" className="login-form" onSubmit={signIn}>
          <label>Email address<input autoComplete="off" onChange={(e) => setLogin({ ...login, email: e.target.value })} placeholder="you@example.com" required type="email" value={login.email} /></label>
          <label>Password<input autoComplete="new-password" onChange={(e) => setLogin({ ...login, password: e.target.value })} placeholder="Enter your password" required type="password" value={login.password} /></label>
          {error && <p className="error-message" role="alert">{error}</p>}
          <button className="primary-button login-button" disabled={busy} type="submit">{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>

        <div className="demo-account-box">
          <p className="demo-account-title">
            DEMO ACCOUNTS
            <span>Tap an account to fill its email and password.</span>
          </p>
          <div className="demo-account-list">
            {demoAccounts.map(([label, email, password]) => (
              <button
                key={email}
                onClick={() => {
                  setLogin({ email, password })
                  setError('')
                }}
                type="button"
              >
                <strong>{label}</strong>
                <span>{email}</span>
                <span>Password: {password}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
      <aside className="login-aside"><p className="eyebrow">A CALMER WAY TO CREATE</p><p className="login-quote">Good ideas deserve a clear path from request to finished design.</p><span className="login-aside-mark">D</span></aside>
    </main>
  )

  const navigation = [
    ['Overview', '⌂'], ['Requests', '▤'], ['Design files', '▧'], ['Revisions', '↺'],
    ...(isPio ? [['Reports', '▥']] : []), ['Resource library', '◇'],
  ]

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#overview" onClick={() => goTo('Overview')}><span className="brand-name">disenyo desk</span><span className="brand-caption">INFORMATION OFFICE</span></a>
        <div className="sidebar-rule" />
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map(([label, icon]) => <button key={label} className={`nav-link ${page === label ? 'active' : ''}`} onClick={() => goTo(label)} type="button"><span className="nav-icon" aria-hidden="true">{icon}</span><span>{label === 'Requests' ? requestPageLabel : label}</span></button>)}
          {isOffice && <button className="nav-link" onClick={() => openModal('new-request')} type="button"><span className="nav-icon" aria-hidden="true">＋</span><span>New request</span></button>}
        </nav>
        <div className={`sidebar-bottom connection-${health.state}`}><span className="online-dot" />{health.state === 'checking' ? 'Checking API and database…' : health.state === 'ok' ? 'API and database connected' : 'API or database connection issue'}</div>
      </aside>

      <main className="main-content">
        <div className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-divider">/</span><strong>{page === 'Requests' ? requestPageLabel : page}</strong></div>
          <p className={'connection-status ' + health.state} role="status"><span className="connection-dot" />{health.state === 'checking' ? 'Checking API and database…' : health.state === 'ok' ? 'API and database connected' : 'API or database connection issue'}</p>
          <div className="profile"><div className="profile-copy"><strong>{user.full_name}</strong><span>{niceRole(user.role)}</span></div><div className="avatar" aria-hidden="true">{user.full_name?.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</div><button className="signout-button" onClick={signOut} type="button">Sign out</button></div>
        </div>

        <section className="page-content">
          <header className="welcome">
            <div><p className="eyebrow">{niceRole(user.role).toUpperCase()}</p><h1>{page === 'Overview' ? `Good morning, ${firstName}.` : page === 'Requests' ? requestPageLabel : page}</h1><p className="welcome-copy">Track requests, designs, feedback, and approvals in one place.</p></div>
            {isOffice && <button className="primary-button" onClick={() => openModal('new-request')} type="button"><span aria-hidden="true">＋</span> New request</button>}
          </header>

          {error && <div className="api-error" role="alert"><span>!</span>{error}</div>}
          {notice && <p className="notice" role="status">{notice}</p>}

          {(page === 'Overview' || page === 'Requests') && (
            <>
              {page === 'Overview' && <section className="summary-cards" aria-label="Request summary"><article className="summary-card"><span className="summary-label">ACTIVE ON THIS PAGE</span><strong>{String(activeCount).padStart(2, '0')}</strong></article><article className="summary-card"><span className="summary-label">IN PROGRESS</span><strong>{String(progressCount).padStart(2, '0')}</strong></article><article className="summary-card"><span className="summary-label">NEEDS REVIEW</span><strong>{String(reviewCount).padStart(2, '0')}</strong></article></section>}
              <section className="queue-section">
                <div className="section-heading"><div><p className="eyebrow">LIVE FROM YOUR WORKSPACE</p><h2>{page === 'Overview' ? 'Request queue' : requestPageLabel}</h2></div><button className="refresh-button" disabled={loadingRequests} onClick={() => fetchRequests()} type="button">{loadingRequests ? 'Refreshing…' : '↻ Refresh'}</button></div>
                <div className="queue-tools"><label className="search-box"><span aria-hidden="true">⌕</span><input aria-label="Search requests" onChange={(e) => setSearch(e.target.value)} placeholder="Search requests" value={search} /></label><select aria-label="Filter by status" className="status-filter" onChange={(e) => setStatusFilter(e.target.value)} value={statusFilter}><option value="all">All statuses</option>{statuses.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>
                <div className="request-list"><div className="request-list-heading"><span>REQUEST</span><span>DUE DATE</span><span>STATUS</span><span>ACTIONS</span></div>
                  {loadingRequests && requests.length === 0 ? <p className="empty-state">Loading requests…</p> : visibleRequests.map((item) => (
                    <article className="request-row" key={item.id}>
                      <div className="request-info"><strong>{item.title}</strong><span>#{item.id} · {item.office_name || 'Office'}{item.designer_name ? ` · ${item.designer_name}` : ''}</span></div>
                      <span className="due-date">{dateLabel(item.due_date)}</span>
                      <span className={`status-badge ${statusClass(item.status)}`}>{statusName[item.status] || item.status}</span>
                      <div className="row-actions">
                        {isPio && <button className="small-action" onClick={() => openModal('edit-request', item)} type="button">Edit</button>}
                        {isDesigner && <button className="small-action" onClick={() => openModal('designer-status', item)} type="button">Update status</button>}
                        {isOffice && !['approved', 'completed'].includes(item.status) && <button className="small-action" onClick={() => openModal('feedback', item)} type="button">Feedback</button>}
                        {isPio && item.status === 'revision_requested' && <button className="small-action" disabled={busy} onClick={() => approveFromRequest(item)} type="button">Approve extra round</button>}
                        {isPio && <button className="small-action danger-action" onClick={() => deleteRequest(item)} type="button">Delete</button>}
                      </div>
                    </article>
                  ))}
                  {!loadingRequests && visibleRequests.length === 0 && <p className="empty-state">{requests.length ? 'No requests match this status.' : 'No requests found for this account.'}</p>}
                </div>
                {page === 'Requests' && <div className="pagination"><span>Page {requestMeta.page} of {totalPages} · {requestMeta.total} total requests</span><div><button className="secondary-button" disabled={requestPage <= 1 || loadingRequests} onClick={() => setRequestPage((n) => Math.max(1, n - 1))} type="button">Previous</button><button className="secondary-button" disabled={requestPage >= totalPages || loadingRequests} onClick={() => setRequestPage((n) => Math.min(totalPages, n + 1))} type="button">Next</button></div></div>}
              </section>
              {page === 'Overview' && <section className="guide-card"><div className="guide-mark" aria-hidden="true">D</div><div className="guide-copy"><p className="eyebrow">REQUEST GUIDE</p><h2>Have a design in mind?</h2><p>Follow each request from submission through design, feedback, and approval.</p>{isOffice && <button className="text-link" onClick={() => openModal('new-request')} type="button">START A NEW REQUEST <span aria-hidden="true">→</span></button>}</div></section>}
            </>
          )}

          {page === 'Design files' && <section className="data-section"><div className="section-heading"><div><p className="eyebrow">VERSION HISTORY</p><h2>Design files</h2></div>{isDesigner && <button className="primary-button" onClick={() => openModal('upload')} type="button">＋ Upload design</button>}</div>
            <div className="data-list"><div className="data-list-heading design-grid"><span>REQUEST</span><span>VERSION</span><span>UPLOADED</span><span>FILE</span><span>ACTIONS</span></div>
              {loadingPage ? <p className="empty-state">Loading design files…</p> : designFiles.map((file) => {
                const canDelete = isPio || (isDesigner && Number(file.uploaded_by) === Number(user.id))
                return <article className="data-row design-grid" key={file.id}><div className="request-info"><strong>{file.request_title || `Request #${file.request_id}`}</strong><span>Request #{file.request_id}</span></div><span>v{file.version_number}</span><span>{dateLabel(file.uploaded_at)}</span><a className="file-link" href={`/${file.file_path}`} rel="noreferrer" target="_blank">Open file ↗</a><div className="row-actions">{isPio && <button className="small-action" onClick={() => openModal('file-version', file)} type="button">Edit version</button>}{canDelete && <button className="small-action danger-action" onClick={() => deleteDesignFile(file)} type="button">Delete</button>}</div></article>
              })}
              {!loadingPage && designFiles.length === 0 && <p className="empty-state">No design files have been uploaded yet.</p>}
            </div>
          </section>}

          {page === 'Revisions' && <section className="data-section"><div className="section-heading"><div><p className="eyebrow">FEEDBACK HISTORY</p><h2>Revisions</h2></div>{isOffice && <button className="primary-button" onClick={() => openModal('feedback')} type="button">＋ Give feedback</button>}</div>
            <div className="data-list"><div className="data-list-heading revision-grid"><span>REQUEST</span><span>ROUND</span><span>FEEDBACK</span><span>DATE</span><span>ACTIONS</span></div>
              {loadingPage ? <p className="empty-state">Loading revisions…</p> : revisions.map((revision) => <article className="data-row revision-grid" key={revision.id}><div className="request-info"><strong>{requestTitles.get(Number(revision.request_id)) || `Request #${revision.request_id}`}</strong><span>Request #{revision.request_id}</span></div><span>Round {revision.round_number}</span><p className="feedback-copy">{revision.feedback}</p><span>{dateLabel(revision.created_at)}</span><div className="row-actions">{(isOffice || isPio) && <button className="small-action" onClick={() => openModal('edit-revision', revision)} type="button">Edit</button>}{(isOffice || isPio) && <button className="small-action danger-action" onClick={() => deleteRevision(revision)} type="button">Delete</button>}</div></article>)}
              {!loadingPage && revisions.length === 0 && <p className="empty-state">No revision feedback yet.</p>}
            </div>
            {isOffice && <p className="inline-help">The API checks the request owner and revision-round limit when feedback is submitted.</p>}
          </section>}

          {page === 'Reports' && isPio && <section className="data-section"><div className="section-heading"><div><p className="eyebrow">PIO HEAD</p><h2>Turnaround reports</h2></div><button className="refresh-button" disabled={loadingPage} onClick={fetchReports} type="button">{loadingPage ? 'Refreshing…' : '↻ Refresh'}</button></div>
            <form className="approval-form" onSubmit={approveRound}><div><p className="eyebrow">REVISION CONTROL</p><h3>Approve one extra round</h3><p>Enter the request ID. The API records this approval for the PIO Head.</p></div><input aria-label="Request ID" min="1" onChange={(e) => setApprovalRequestId(e.target.value)} placeholder="Request ID" required type="number" value={approvalRequestId} /><button className="primary-button" disabled={busy} type="submit">Approve extra round</button></form>
            <h3 className="report-subheading">Completed requests</h3><div className="data-list"><div className="data-list-heading report-grid"><span>REQUEST</span><span>DESIGNER</span><span>CREATED</span><span>COMPLETED</span><span>TURNAROUND</span></div>{loadingPage ? <p className="empty-state">Loading reports…</p> : reports.requests.map((row) => <article className="data-row report-grid" key={row.request_id}><strong>{row.title}</strong><span>{row.designer_name || 'Unassigned'}</span><span>{dateLabel(row.created_at)}</span><span>{dateLabel(row.completed_at)}</span><span>{row.turnaround_days} days</span></article>)}{!loadingPage && reports.requests.length === 0 && <p className="empty-state">No completed requests to report yet.</p>}</div>
            <h3 className="report-subheading">Designer averages</h3><div className="designer-report-grid">{reports.designers.map((designer) => <article className="summary-card" key={designer.designer_id}><span className="summary-label">{designer.designer_name}</span><strong>{designer.average_turnaround_days ?? '—'} days</strong><span className="muted-text">{designer.completed_requests} completed requests</span></article>)}</div>
          </section>}

          {page === 'Resource library' && <section className="resource-grid">{resources.map(([title, description, type]) => <article className="resource-card" key={title}><span className="resource-type">{type}</span><h2>{title}</h2><p>{description}</p><span className="text-link">GUIDE <span aria-hidden="true">→</span></span></article>)}</section>}
        </section>

        <footer className="page-footer"><span>DISENYO DESK</span><span>Thoughtful design, made together.</span></footer>
      </main>

      {modal && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null) }}><section aria-modal="true" className="request-modal" role="dialog"><button aria-label="Close" className="modal-close" onClick={() => setModal(null)} type="button">×</button>
        <p className="eyebrow">{modal.type.includes('revision') || modal.type === 'feedback' ? 'REVISION WORKFLOW' : 'INFORMATION OFFICE'}</p>
        <h2>{modal.type === 'new-request' ? 'New design request' : modal.type === 'edit-request' ? 'Edit request' : modal.type === 'designer-status' ? 'Update request status' : modal.type === 'feedback' ? 'Submit feedback' : modal.type === 'upload' ? 'Upload design file' : modal.type === 'file-version' ? 'Edit file version' : 'Edit feedback'}</h2>
        <form onSubmit={submitModal}>
          {['new-request', 'edit-request'].includes(modal.type) && <>
            <label>Request title<input maxLength="200" onChange={(e) => setForm({ ...form, title: e.target.value })} required value={form.title || ''} /></label>
            <label>Due date<input min={modal.type === 'new-request' ? todayInputDate() : undefined} onChange={(e) => setForm({ ...form, due_date: e.target.value })} required type="date" value={form.due_date || ''} /></label>
            <label>Details<textarea maxLength="5000" onChange={(e) => setForm({ ...form, details: e.target.value })} required rows="4" value={form.details || ''} /></label>
          </>}
          {modal.type === 'edit-request' && isPio && <>
            <label>Assigned designer ID<input min="1" onChange={(e) => setForm({ ...form, designer_id: e.target.value })} placeholder="Leave empty to unassign" type="number" value={form.designer_id ?? ''} /></label>
            <label>Status<select onChange={(e) => setForm({ ...form, status: e.target.value })} value={form.status}>{statuses.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
            <label>Allowed revision rounds<input min="1" onChange={(e) => setForm({ ...form, revision_rounds_allowed: e.target.value })} required type="number" value={form.revision_rounds_allowed ?? 2} /></label>
          </>}
          {modal.type === 'designer-status' && <label>New status<select onChange={(e) => setForm({ status: e.target.value })} value={form.status}><option value="in_progress">In progress</option><option value="ready_for_approval">Ready for approval</option></select></label>}
          {modal.type === 'feedback' && <><label>Request ID<input min="1" onChange={(e) => setForm({ ...form, request_id: e.target.value })} required type="number" value={form.request_id ?? ''} /></label><label>Feedback<textarea maxLength="5000" onChange={(e) => setForm({ ...form, feedback: e.target.value })} required rows="4" value={form.feedback || ''} /></label></>}
          {modal.type === 'edit-revision' && <label>Feedback<textarea maxLength="5000" onChange={(e) => setForm({ ...form, feedback: e.target.value })} required rows="4" value={form.feedback || modal.item.feedback} /></label>}
          {modal.type === 'upload' && <><label>Request ID<input min="1" onChange={(e) => setForm({ ...form, request_id: e.target.value })} required type="number" value={form.request_id ?? ''} /></label><label>Design file (JPG, PNG, or PDF; up to 10 MB)<input accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} required type="file" /></label></>}
          {modal.type === 'file-version' && <label>Version number<input min="1" onChange={(e) => setForm({ ...form, version_number: e.target.value })} required type="number" value={form.version_number ?? ''} /></label>}
          {error && <p className="error-message" role="alert">{error}</p>}
          <div className="modal-actions"><button className="secondary-button" onClick={() => setModal(null)} type="button">Cancel</button><button className="primary-button" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save'}</button></div>
        </form>
      </section></div>}
    </div>
  )
}