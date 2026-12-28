import { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createClient, type User } from '@supabase/supabase-js'
import { familyNames, taxonomy } from './taxonomy'
import { ReviewerWorkspace } from './reviewer'
import './styles.css'

type Language = 'zh' | 'en'
type Decision = 'yes' | 'no' | 'maybe'
type Role = 'admin' | 'reviewer'
type Sample = {
  id: string; sample_code: string; photo_1_path: string; photo_2_path: string;
  created_at: string; created_by: string
}
type Review = {
  sample_id: string; reviewer_id: string; decision: Decision;
  family: string | null; note: string; updated_at: string
}

const words = {
  zh: {
    eyebrow: '真菌类群筛选工作台', title: '葡萄座腔菌目初筛', subtitle: '用形态照片整理候选样本，为后续 DNA 鉴定建立清晰的筛选记录。',
    workspace: '工作台', upload: '上传样本', taxonomy: '分类目录', access: '助理审核链接', source: '分类来源', signOut: '退出登录',
    accessTitle: '助理专属审核链接', accessDesc: '生成链接后发给助理。她打开链接即可审核，不需要账号。',
    accessWarning: '任何拿到此链接的人都能查看照片和填写判断。请私下发送，需要时可随时撤销。',
    accessActive: '当前有一个有效链接。若已丢失，可重新生成；旧链接会自动失效。',
    accessInactive: '当前没有有效的审核链接。', accessCreate: '生成新链接', accessRevoke: '撤销链接', accessCopy: '复制链接', accessCopied: '链接已复制',
    loginTitle: '登录工作台', loginSubtitle: '授权成员输入邮箱，点击邮件链接即可进入。', email: '邮箱', password: '密码', login: '使用密码登录',
    sendLink: '发送登录链接', linkSent: '登录链接已发送，请检查邮箱并点击链接。', passwordOption: '使用密码登录',
    configTitle: '尚未连接数据服务', configText: '请先按照 README 配置 Supabase 项目和环境变量。',
    loading: '正在加载…', accessDenied: '此账号尚未获得访问权限，请联系管理员。',
    total: '样本总数', pending: '待判断', likely: '是', possible: '可能是', excluded: '不是',
    sampleLibrary: '样本列表', sampleLibraryDesc: '浏览照片、筛选判断结果并导出记录。',
    search: '搜索样本编号', all: '全部结果', pendingFilter: '待判断', familyFilter: '全部科', unknownFamily: '暂无法判断到科',
    export: '导出 Excel', refresh: '刷新', empty: '暂无样本', emptyHint: '上传第一份样本后，它会显示在这里。',
    noMatch: '没有符合条件的样本', noMatchHint: '请调整搜索或筛选条件。',
    selectSample: '选择左侧样本查看两张照片与判断记录。', photo1: '图片 1', photo2: '图片 2',
    reviewTitle: '形态初筛判断', decision: '判断结果', family: '可能所属科', note: '备注',
    notePlaceholder: '记录判断依据、关键形态特征或需要补拍的信息…',
    saveReview: '保存判断', saving: '正在保存…', saved: '判断已保存', notReviewed: '尚未判断',
    reviewOnly: '助理可在此填写判断；你可以查看结果。',
    uploadTitle: '上传新样本', uploadDesc: '每个样本填写唯一编号，并上传两张图片。', sampleCode: '样本编号',
    sampleCodePlaceholder: '例如：BOT-2026-001', choosePhoto: '选择图片', imageRules: '支持常见图片格式，每张不超过 20 MB。',
    submitUpload: '上传样本', uploading: '正在上传…', uploaded: '样本上传成功',
    bothPhotos: '请上传两张图片。', invalidImage: '请选择 JPG、PNG、WebP 或 GIF 图片，且每张不超过 20 MB。',
    codeRequired: '请填写样本编号。', duplicateCode: '样本编号已存在，请换一个编号。',
    taxonomyTitle: '六科分类目录', taxonomyDesc: '点击科名展开所属的属。此目录用于初筛参考，属不作为必选判断。',
    genera: '个属', sourceNote: '依据 botryosphaeriales.org 的 Taxa 页面整理；分类变化时应复核来源。',
    exportSample: '样本编号', exportDecision: '判断结果', exportFamily: '科', exportNote: '备注', exportTime: '判断时间',
    noDecision: '待判断', failed: '操作失败，请重试。', admin: '上传者', reviewer: '判断者',
    results: '条结果', chooseDecision: '请选择判断结果', photoOpen: '查看原图'
  },
  en: {
    eyebrow: 'Fungal screening workspace', title: 'Botryosphaeriales screening', subtitle: 'Organize morphological photo assessments before DNA identification.',
    workspace: 'Workspace', upload: 'Upload sample', taxonomy: 'Taxonomy', access: 'Review link', source: 'Taxonomy source', signOut: 'Sign out',
    accessTitle: 'Private review link', accessDesc: 'Send this link to the research assistant. She can review without an account.',
    accessWarning: 'Anyone holding this link can view photos and submit assessments. Share it privately and revoke it when needed.',
    accessActive: 'A review link is active. Generate a new one if you lost it; the old link will stop working.',
    accessInactive: 'No review link is active.', accessCreate: 'Generate new link', accessRevoke: 'Revoke link', accessCopy: 'Copy link', accessCopied: 'Link copied',
    loginTitle: 'Sign in', loginSubtitle: 'Enter your email and click the link we send you.', email: 'Email', password: 'Password', login: 'Sign in with password',
    sendLink: 'Email me a sign-in link', linkSent: 'Sign-in link sent. Check your email and click the link.', passwordOption: 'Sign in with password',
    configTitle: 'Data service not connected', configText: 'Set up Supabase and environment variables as described in the README.',
    loading: 'Loading…', accessDenied: 'This account has not been granted access. Please contact the administrator.',
    total: 'Total samples', pending: 'Pending', likely: 'Yes', possible: 'Possibly', excluded: 'No',
    sampleLibrary: 'Samples', sampleLibraryDesc: 'Browse photos, filter assessments and export records.',
    search: 'Search sample ID', all: 'All results', pendingFilter: 'Pending', familyFilter: 'All families', unknownFamily: 'Family uncertain',
    export: 'Export Excel', refresh: 'Refresh', empty: 'No samples yet', emptyHint: 'Upload the first sample to see it here.',
    noMatch: 'No matching samples', noMatchHint: 'Try another search or filter.',
    selectSample: 'Select a sample to view its photos and assessment.', photo1: 'Photo 1', photo2: 'Photo 2',
    reviewTitle: 'Morphological assessment', decision: 'Assessment', family: 'Possible family', note: 'Notes',
    notePlaceholder: 'Record supporting features, reasoning or photos that need to be retaken…',
    saveReview: 'Save assessment', saving: 'Saving…', saved: 'Assessment saved', notReviewed: 'Not assessed yet',
    reviewOnly: 'The research assistant can assess this sample; you can view the result.',
    uploadTitle: 'Upload a new sample', uploadDesc: 'Enter a unique sample ID and upload two photos.', sampleCode: 'Sample ID',
    sampleCodePlaceholder: 'e.g. BOT-2026-001', choosePhoto: 'Choose photo', imageRules: 'Common image formats, up to 20 MB per photo.',
    submitUpload: 'Upload sample', uploading: 'Uploading…', uploaded: 'Sample uploaded',
    bothPhotos: 'Please select two photos.', invalidImage: 'Choose JPG, PNG, WebP or GIF files no larger than 20 MB each.',
    codeRequired: 'Please enter a sample ID.', duplicateCode: 'This sample ID already exists.',
    taxonomyTitle: 'Six-family taxonomy', taxonomyDesc: 'Expand a family to see its genera. Genus is reference information, not a required assessment.',
    genera: 'genera', sourceNote: 'Based on the Taxa page at botryosphaeriales.org; check the source when taxonomy changes.',
    exportSample: 'Sample ID', exportDecision: 'Assessment', exportFamily: 'Family', exportNote: 'Notes', exportTime: 'Assessed at',
    noDecision: 'Pending', failed: 'Something went wrong. Please try again.', admin: 'Uploader', reviewer: 'Reviewer',
    results: 'results', chooseDecision: 'Select an assessment', photoOpen: 'Open original'
  }
} as const

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
const db = url && key ? createClient(url, key) : null
const bucket = 'sample-photos'

function App() {
  const [lang, setLang] = useState<Language>(() => localStorage.getItem('botry-language') === 'en' ? 'en' : 'zh')
  const t = (k: keyof typeof words.zh) => words[lang][k]
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [role, setRole] = useState<Role | null>(null)
  const [roleReady, setRoleReady] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)
  const [page, setPage] = useState<'workspace' | 'upload' | 'taxonomy' | 'access'>('workspace')
  const [linkActive, setLinkActive] = useState(false)
  const [generatedLink, setGeneratedLink] = useState('')
  const [linkBusy, setLinkBusy] = useState(false)
  const [samples, setSamples] = useState<Sample[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({})
  const [dataBusy, setDataBusy] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [resultFilter, setResultFilter] = useState('all')
  const [familyFilter, setFamilyFilter] = useState('all')
  const [draftDecision, setDraftDecision] = useState<Decision | ''>('')
  const [draftFamily, setDraftFamily] = useState('')
  const [draftNote, setDraftNote] = useState('')
  const [saveBusy, setSaveBusy] = useState(false)
  const [sampleCode, setSampleCode] = useState('')
  const [photos, setPhotos] = useState<(File | null)[]>([null, null])
  const [uploadBusy, setUploadBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { localStorage.setItem('botry-language', lang); document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en' }, [lang])
  useEffect(() => {
    if (!db) return
    db.auth.getUser().then(({ data }) => { setUser(data.user); setAuthReady(true) })
    const { data: subscription } = db.auth.onAuthStateChange((_event, session) => { setUser(session?.user ?? null); setAuthReady(true) })
    return () => subscription.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!db || !user) { setRole(null); setRoleReady(false); return }
    let live = true
    setRoleReady(false)
    db.from('members').select('role').eq('id', user.id).maybeSingle().then(({ data }) => {
      if (live) { setRole(data?.role === 'admin' || data?.role === 'reviewer' ? data.role : null); setRoleReady(true) }
    })
    return () => { live = false }
  }, [user?.id])
  useEffect(() => { if (role) void loadData() }, [role])
  useEffect(() => { if (role === 'admin') void loadLinkStatus() }, [role])

  async function loadLinkStatus() {
    if (!db) return
    const { data, error: requestError } = await db.functions.invoke('review-access', { body: { action: 'admin-status' } })
    if (requestError || data?.error) setError(data?.error ?? requestError?.message ?? t('failed'))
    else setLinkActive(!!data.active)
  }
  async function createReviewLink() {
    if (!db) return
    setLinkBusy(true); setError(''); setMessage('')
    const { data, error: requestError } = await db.functions.invoke('review-access', { body: { action: 'admin-create' } })
    if (requestError || data?.error) setError(data?.error ?? requestError?.message ?? t('failed'))
    else {
      const site = (import.meta.env.VITE_PUBLIC_SITE_URL || window.location.origin + window.location.pathname).replace(/#.*$/, '')
      setGeneratedLink(`${site}#review=${data.token}`)
      setLinkActive(true)
    }
    setLinkBusy(false)
  }
  async function revokeReviewLink() {
    if (!db) return
    setLinkBusy(true); setError('')
    const { data, error: requestError } = await db.functions.invoke('review-access', { body: { action: 'admin-revoke' } })
    if (requestError || data?.error) setError(data?.error ?? requestError?.message ?? t('failed'))
    else { setGeneratedLink(''); setLinkActive(false) }
    setLinkBusy(false)
  }
  async function copyReviewLink() {
    try { await navigator.clipboard.writeText(generatedLink); setMessage(t('accessCopied')) }
    catch { setError(t('failed')) }
  }

  async function loadData() {
    if (!db) return
    setDataBusy(true)
    setError('')
    const [s, r] = await Promise.all([
      db.from('samples').select('*').order('created_at', { ascending: false }),
      db.from('reviews').select('*')
    ])
    if (s.error || r.error) { setError(s.error?.message ?? r.error?.message ?? t('failed')); setDataBusy(false); return }
    const rows = (s.data ?? []) as Sample[]
    setSamples(rows)
    setReviews((r.data ?? []) as Review[])
    setSelectedId(current => current && rows.some(row => row.id === current) ? current : rows[0]?.id ?? null)
    const signed = await Promise.all(rows.flatMap(row => [row.photo_1_path, row.photo_2_path]).map(async path => {
      const { data } = await db!.storage.from(bucket).createSignedUrl(path, 3600)
      return [path, data?.signedUrl ?? ''] as const
    }))
    setPhotoUrls(Object.fromEntries(signed))
    setDataBusy(false)
  }

  const reviewMap = useMemo(() => new Map(reviews.map(item => [item.sample_id, item])), [reviews])
  const filtered = useMemo(() => samples.filter(sample => {
    const review = reviewMap.get(sample.id)
    const matchResult = resultFilter === 'all' || (resultFilter === 'pending' ? !review : review?.decision === resultFilter)
    const matchFamily = familyFilter === 'all' || (familyFilter === 'unknown' ? review && !review.family && review.decision !== 'no' : review?.family === familyFilter)
    return sample.sample_code.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()) && matchResult && matchFamily
  }), [samples, reviewMap, query, resultFilter, familyFilter])
  const selected = samples.find(item => item.id === selectedId) ?? null
  const selectedReview = selected ? reviewMap.get(selected.id) : undefined
  useEffect(() => {
    setDraftDecision(selectedReview?.decision ?? '')
    setDraftFamily(selectedReview?.family ?? '')
    setDraftNote(selectedReview?.note ?? '')
  }, [selectedId, selectedReview?.updated_at])

  const counts = {
    pending: samples.filter(s => !reviewMap.has(s.id)).length,
    yes: reviews.filter(r => r.decision === 'yes').length,
    maybe: reviews.filter(r => r.decision === 'maybe').length,
    no: reviews.filter(r => r.decision === 'no').length
  }

  async function signIn(event: React.FormEvent) {
    event.preventDefault()
    if (!db) return
    setLoginBusy(true); setError('')
    const { error: authError } = await db.auth.signInWithPassword({ email, password })
    if (authError) setError(authError.message)
    setLoginBusy(false)
  }
  async function sendMagicLink(event: React.FormEvent) {
    event.preventDefault()
    if (!db) return
    setLoginBusy(true); setError(''); setMessage('')
    const { error: authError } = await db.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin + window.location.pathname }
    })
    if (authError) setError(authError.message)
    else setMessage(t('linkSent'))
    setLoginBusy(false)
  }
  async function saveReview() {
    if (!db || !user || !selected || !draftDecision) { setError(t('chooseDecision')); return }
    setSaveBusy(true); setError(''); setMessage('')
    const { error: saveError } = await db.from('reviews').upsert({
      sample_id: selected.id, reviewer_id: user.id, decision: draftDecision,
      family: draftDecision === 'no' ? null : draftFamily || null,
      note: draftNote.trim(), updated_at: new Date().toISOString()
    }, { onConflict: 'sample_id' })
    if (saveError) setError(saveError.message)
    else { setMessage(t('saved')); await loadData() }
    setSaveBusy(false)
  }
  async function uploadSample(event: React.FormEvent) {
    event.preventDefault()
    if (!db || !user) return
    const code = sampleCode.trim()
    if (!code) { setError(t('codeRequired')); return }
    if (photos.some(p => !p)) { setError(t('bothPhotos')); return }
    if (photos.some(p => !p || !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(p.type) || p.size > 20 * 1024 * 1024)) { setError(t('invalidImage')); return }
    setUploadBusy(true); setError(''); setMessage('')
    const id = crypto.randomUUID()
    const paths = [`samples/${id}/photo-1`, `samples/${id}/photo-2`]
    const uploaded: string[] = []
    try {
      for (let i = 0; i < 2; i++) {
        const file = photos[i]!
        const { error: uploadError } = await db.storage.from(bucket).upload(paths[i], file, { contentType: file.type })
        if (uploadError) throw uploadError
        uploaded.push(paths[i])
      }
      const { error: insertError } = await db.from('samples').insert({
        id, sample_code: code, photo_1_path: paths[0], photo_2_path: paths[1], created_by: user.id
      })
      if (insertError) throw insertError
      setSampleCode(''); setPhotos([null, null]); setMessage(t('uploaded')); setPage('workspace')
      await loadData(); setSelectedId(id)
    } catch (caught) {
      if (uploaded.length) await db.storage.from(bucket).remove(uploaded)
      const detail = caught instanceof Error ? caught.message : t('failed')
      setError(detail.includes('samples_sample_code_key') ? t('duplicateCode') : detail)
    } finally { setUploadBusy(false) }
  }
  async function exportExcel() {
    setError('')
    try {
      const ExcelJS = (await import('exceljs')).default
      const workbook = new ExcelJS.Workbook()
      const sheet = workbook.addWorksheet(lang === 'zh' ? '初筛结果' : 'Screening results')
      sheet.columns = [
        { header: t('exportSample'), key: 'code', width: 24 },
        { header: t('exportDecision'), key: 'decision', width: 18 },
        { header: t('exportFamily'), key: 'family', width: 26 },
        { header: t('exportNote'), key: 'note', width: 55 },
        { header: t('exportTime'), key: 'time', width: 24 }
      ]
      sheet.getRow(1).font = { bold: true }
      filtered.forEach(sample => {
        const review = reviewMap.get(sample.id)
        sheet.addRow({
          code: sample.sample_code,
          decision: review ? review.decision === 'yes' ? t('likely') : review.decision === 'no' ? t('excluded') : t('possible') : t('noDecision'),
          family: review?.family ?? (review?.decision !== 'no' && review ? t('unknownFamily') : ''),
          note: review?.note ?? '', time: review ? new Date(review.updated_at).toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-US') : ''
        })
      })
      const buffer = await workbook.xlsx.writeBuffer()
      const blob = new Blob([buffer as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      const href = URL.createObjectURL(blob)
      const link = document.createElement('a'); link.href = href; link.download = `botry-screening-${new Date().toISOString().slice(0, 10)}.xlsx`; link.click()
      URL.revokeObjectURL(href)
    } catch (caught) { setError(caught instanceof Error ? caught.message : t('failed')) }
  }

  const languageSwitch = <div className="language-switch"><button className={lang === 'zh' ? 'active' : ''} onClick={() => setLang('zh')}>中文</button><span>/</span><button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>EN</button></div>
  if (!db) return <div className="gate"><div className="gate-card"><div className="brand-mark">B</div>{languageSwitch}<h1>{t('configTitle')}</h1><p>{t('configText')}</p></div></div>
  if (!authReady) return <div className="gate"><div className="spinner" />{t('loading')}</div>
  if (!user) return <div className="gate"><div className="gate-card login-card"><div className="brand-mark">B</div>{languageSwitch}<span className="eyebrow">BOTRYSCOPE</span><h1>{t('loginTitle')}</h1><p>{t('loginSubtitle')}</p><form onSubmit={sendMagicLink}><label>{t('email')}<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="username" /></label><button className="primary full" disabled={loginBusy}>{loginBusy ? t('loading') : t('sendLink')}</button></form><details className="password-option"><summary>{t('passwordOption')}</summary><form onSubmit={signIn}><label>{t('email')}<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="username" /></label><label>{t('password')}<input type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" /></label><button className="secondary full" disabled={loginBusy}>{loginBusy ? t('loading') : t('login')}</button></form></details>{error && <div className="notice error">{error}</div>}{message && <div className="notice success">{message}</div>}</div></div>
  if (!roleReady) return <div className="gate"><div className="spinner" />{t('loading')}</div>
  if (!role) return <div className="gate"><div className="gate-card"><div className="brand-mark">B</div>{languageSwitch}<h1>{t('accessDenied')}</h1><button className="secondary" onClick={() => db.auth.signOut()}>{t('signOut')}</button></div></div>

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">B</div><div><strong>BotryScope</strong><small>RESEARCH WORKSPACE</small></div></div>
      <div className="sidebar-label">MENU</div>
      <nav>
        <button className={page === 'workspace' ? 'nav-active' : ''} onClick={() => setPage('workspace')}><span>▦</span>{t('workspace')}</button>
        {role === 'admin' && <button className={page === 'upload' ? 'nav-active' : ''} onClick={() => setPage('upload')}><span>＋</span>{t('upload')}</button>}
        {role === 'admin' && <button className={page === 'access' ? 'nav-active' : ''} onClick={() => setPage('access')}><span>↗</span>{t('access')}</button>}
        <button className={page === 'taxonomy' ? 'nav-active' : ''} onClick={() => setPage('taxonomy')}><span>≋</span>{t('taxonomy')}</button>
      </nav>
      <div className="sidebar-bottom"><div className="taxonomy-teaser"><div className="teaser-icon">✦</div><strong>Botryosphaeriales</strong><p>6 families · 32 genera</p><button onClick={() => setPage('taxonomy')}>{t('taxonomy')} ↗</button></div><div className="user-row"><div className="avatar">{user.email?.slice(0, 1).toUpperCase()}</div><div><strong>{user.email}</strong><small>{t(role)}</small></div></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="breadcrumb">BotryScope <span>/</span> {t(page)}</div><div className="top-actions">{languageSwitch}<button className="text-button" onClick={() => db.auth.signOut()}>{t('signOut')}</button></div></header>
      <div className="content">
        {page === 'workspace' && <>
          <section className="hero"><div><span className="eyebrow">BOTRYOSPHAERIALES · SCREENING</span><h1>{t('title')}</h1><p>{t('subtitle')}</p></div><div className="hero-art" aria-hidden="true"><div className="ring ring-1"/><div className="ring ring-2"/><div className="ring ring-3"/><div className="spore spore-1"/><div className="spore spore-2"/><div className="spore spore-3"/></div></section>
          <section className="stats"><div className="stat"><span>{t('total')}</span><strong>{samples.length}</strong><i className="stat-line dark"/></div><div className="stat"><span>{t('pending')}</span><strong>{counts.pending}</strong><i className="stat-line slate"/></div><div className="stat"><span>{t('likely')}</span><strong>{counts.yes}</strong><i className="stat-line green"/></div><div className="stat"><span>{t('possible')}</span><strong>{counts.maybe}</strong><i className="stat-line amber"/></div><div className="stat"><span>{t('excluded')}</span><strong>{counts.no}</strong><i className="stat-line rose"/></div></section>
          <section className="section-head"><div><h2>{t('sampleLibrary')}</h2><p>{t('sampleLibraryDesc')}</p></div><div className="head-actions"><button className="secondary" onClick={() => void loadData()} disabled={dataBusy}>↻ &nbsp;{t('refresh')}</button><button className="primary" onClick={() => void exportExcel()} disabled={!filtered.length}>↓ &nbsp;{t('export')}</button></div></section>
          <div className="filters"><input className="search" placeholder={`⌕  ${t('search')}`} value={query} onChange={e => setQuery(e.target.value)} /><select value={resultFilter} onChange={e => setResultFilter(e.target.value)}><option value="all">{t('all')}</option><option value="pending">{t('pendingFilter')}</option><option value="yes">{t('likely')}</option><option value="maybe">{t('possible')}</option><option value="no">{t('excluded')}</option></select><select value={familyFilter} onChange={e => setFamilyFilter(e.target.value)}><option value="all">{t('familyFilter')}</option><option value="unknown">{t('unknownFamily')}</option>{familyNames.map(name => <option key={name}>{name}</option>)}</select><span className="result-count">{filtered.length} {t('results')}</span></div>
          <div className="workspace-grid"><div className="sample-list">{filtered.length ? filtered.map(sample => { const review = reviewMap.get(sample.id); return <button key={sample.id} className={`sample-card ${selectedId === sample.id ? 'selected' : ''}`} onClick={() => setSelectedId(sample.id)}><div className="sample-thumb">{photoUrls[sample.photo_1_path] && <img src={photoUrls[sample.photo_1_path]} alt={sample.sample_code} />}</div><div className="sample-info"><strong>{sample.sample_code}</strong><span>{new Date(sample.created_at).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US')}</span><small>{review?.family ?? (review?.decision === 'no' ? '—' : t('unknownFamily'))}</small></div><span className={`pill ${review?.decision ?? 'pending'}`}>{review ? review.decision === 'yes' ? t('likely') : review.decision === 'no' ? t('excluded') : t('possible') : t('pending')}</span></button> }) : <div className="empty"><span>◌</span><strong>{samples.length ? t('noMatch') : t('empty')}</strong><p>{samples.length ? t('noMatchHint') : t('emptyHint')}</p></div>}</div>
          <div className="detail-panel">{selected ? <><div className="detail-header"><div><span className="eyebrow">SAMPLE DETAIL</span><h2>{selected.sample_code}</h2></div><span className={`pill ${selectedReview?.decision ?? 'pending'}`}>{selectedReview ? selectedReview.decision === 'yes' ? t('likely') : selectedReview.decision === 'no' ? t('excluded') : t('possible') : t('pending')}</span></div><div className="photo-grid">{[selected.photo_1_path, selected.photo_2_path].map((path, i) => <div className="photo-block" key={path}><div className="photo-frame">{photoUrls[path] && <img src={photoUrls[path]} alt={`${selected.sample_code} ${i + 1}`} />}</div><div className="photo-caption"><span>{i === 0 ? t('photo1') : t('photo2')}</span>{photoUrls[path] && <a href={photoUrls[path]} target="_blank" rel="noreferrer">{t('photoOpen')} ↗</a>}</div></div>)}</div><div className="assessment"><h3>{t('reviewTitle')}</h3>{role === 'reviewer' ? <><label className="field-label">{t('decision')}</label><div className="decision-row">{(['yes', 'maybe', 'no'] as const).map(d => <button key={d} className={`decision-choice ${d} ${draftDecision === d ? 'chosen' : ''}`} onClick={() => { setDraftDecision(d); if (d === 'no') setDraftFamily('') }}>{d === 'yes' ? '✓' : d === 'maybe' ? '?' : '×'} &nbsp;{d === 'yes' ? t('likely') : d === 'maybe' ? t('possible') : t('excluded')}</button>)}</div>{draftDecision && draftDecision !== 'no' && <label className="form-field">{t('family')}<select value={draftFamily} onChange={e => setDraftFamily(e.target.value)}><option value="">{t('unknownFamily')}</option>{familyNames.map(name => <option key={name}>{name}</option>)}</select></label>}<label className="form-field">{t('note')}<textarea rows={4} placeholder={t('notePlaceholder')} value={draftNote} onChange={e => setDraftNote(e.target.value)} /></label><button className="primary save-button" onClick={() => void saveReview()} disabled={saveBusy || !draftDecision}>{saveBusy ? t('saving') : t('saveReview')}</button></> : <>{selectedReview ? <div className="read-review"><div><small>{t('decision')}</small><strong>{selectedReview.decision === 'yes' ? t('likely') : selectedReview.decision === 'no' ? t('excluded') : t('possible')}</strong></div>{selectedReview.decision !== 'no' && <div><small>{t('family')}</small><strong>{selectedReview.family ?? t('unknownFamily')}</strong></div>}<div><small>{t('note')}</small><strong>{selectedReview.note || '—'}</strong></div></div> : <p className="muted">{t('notReviewed')}</p>}<p className="muted small">{t('reviewOnly')}</p></>}</div></> : <div className="empty detail-empty"><span>◎</span><p>{t('selectSample')}</p></div>}</div></div>
        </>}
        {page === 'upload' && role === 'admin' && <div className="single-page"><span className="eyebrow">NEW SAMPLE</span><h1>{t('uploadTitle')}</h1><p>{t('uploadDesc')}</p><form className="upload-form" onSubmit={uploadSample}><label className="form-field">{t('sampleCode')}<input value={sampleCode} onChange={e => setSampleCode(e.target.value)} placeholder={t('sampleCodePlaceholder')} maxLength={100} required /></label><div className="upload-grid">{[0, 1].map(i => <label className="upload-drop" key={i}><span className="upload-icon">＋</span><strong>{i === 0 ? t('photo1') : t('photo2')}</strong><span>{photos[i]?.name ?? t('choosePhoto')}</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e => setPhotos(current => current.map((p, index) => index === i ? e.target.files?.[0] ?? null : p))} /></label>)}</div><p className="muted small">{t('imageRules')}</p><button className="primary" disabled={uploadBusy}>{uploadBusy ? t('uploading') : t('submitUpload')}</button></form></div>}
        {page === 'access' && role === 'admin' && <div className="single-page"><span className="eyebrow">ASSISTANT ACCESS</span><h1>{t('accessTitle')}</h1><p>{t('accessDesc')}</p><div className="access-card"><div className="access-status"><span className={`status-dot ${linkActive ? 'on' : ''}`} /><strong>{linkActive ? t('accessActive') : t('accessInactive')}</strong></div><p>{t('accessWarning')}</p>{generatedLink && <div className="link-copy"><input value={generatedLink} readOnly aria-label={t('access')} /><button className="secondary" onClick={() => void copyReviewLink()}>{t('accessCopy')}</button></div>}<div className="access-actions"><button className="primary" onClick={() => void createReviewLink()} disabled={linkBusy}>{t('accessCreate')}</button>{linkActive && <button className="secondary" onClick={() => void revokeReviewLink()} disabled={linkBusy}>{t('accessRevoke')}</button>}</div></div></div>}
        {page === 'taxonomy' && <div className="single-page taxonomy-page"><span className="eyebrow">BOTRYOSPHAERIALES · TAXONOMY</span><h1>{t('taxonomyTitle')}</h1><p>{t('taxonomyDesc')}</p><div className="family-list">{taxonomy.map((item, index) => <details key={item.family}><summary><span className="family-num">0{index + 1}</span><strong>{item.family}</strong><small>{item.genera.length} {t('genera')}</small><span className="chevron">⌄</span></summary><div className="genera-list">{item.genera.map(genus => <span key={genus}>{genus}</span>)}</div></details>)}</div><p className="source-note">{t('sourceNote')} <a href="https://botryosphaeriales.org/outline.php" target="_blank" rel="noreferrer">{t('source')} ↗</a></p></div>}
        {(error || message) && <div className={`toast ${error ? 'error' : 'success'}`} role="status"><span>{error || message}</span><button onClick={() => { setError(''); setMessage('') }}>×</button></div>}
      </div>
    </main>
  </div>
}

function Root() {
  const [reviewToken, setReviewToken] = useState<string | null>(() => {
    const match = window.location.hash.match(/^#review=([a-f0-9]{64})$/)
    if (match) {
      localStorage.setItem('botry-review-token', match[1])
      history.replaceState(null, '', window.location.pathname + window.location.search)
      return match[1]
    }
    return localStorage.getItem('botry-review-token')
  })
  if (reviewToken && db) return <ReviewerWorkspace client={db} token={reviewToken} onExit={() => { localStorage.removeItem('botry-review-token'); setReviewToken(null) }} />
  return <App />
}

createRoot(document.getElementById('root')!).render(<Root />)

