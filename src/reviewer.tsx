import { useEffect, useMemo, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { familyNames, taxonomy } from './taxonomy'

type Language = 'zh' | 'en'
type Decision = 'yes' | 'no' | 'maybe'
type Sample = { id: string; sample_code: string; photo_1_path: string; photo_2_path: string; created_at: string }
type Review = { sample_id: string; decision: Decision; family: string | null; note: string; updated_at: string }

const labels = {
  zh: {
    role: '助理审核', title: '葡萄座腔菌目初筛', subtitle: '查看两张照片，记录形态初筛判断。',
    samples: '待审核样本', taxonomy: '分类目录', exit: '退出审核', search: '搜索样本编号',
    all: '全部结果', pending: '待判断', yes: '是', maybe: '可能是', no: '不是',
    allFamilies: '全部科', unknown: '暂无法判断到科', sample: '样本详情', photo1: '图片 1', photo2: '图片 2',
    open: '查看原图', decision: '判断结果', family: '可能所属科', note: '备注',
    notePlaceholder: '记录判断依据、关键形态特征或需要补拍的信息…', save: '保存判断', saving: '正在保存…', saved: '判断已保存',
    empty: '暂无符合条件的样本', loading: '正在加载…', invalid: '审核链接无效或已被撤销。',
    choose: '请选择判断结果', source: '分类来源', genus: '个属', resultCount: '条结果'
  },
  en: {
    role: 'Research assistant review', title: 'Botryosphaeriales screening', subtitle: 'Review two photos and record a morphological assessment.',
    samples: 'Samples', taxonomy: 'Taxonomy', exit: 'Leave review', search: 'Search sample ID',
    all: 'All results', pending: 'Pending', yes: 'Yes', maybe: 'Possibly', no: 'No',
    allFamilies: 'All families', unknown: 'Family uncertain', sample: 'Sample detail', photo1: 'Photo 1', photo2: 'Photo 2',
    open: 'Open original', decision: 'Assessment', family: 'Possible family', note: 'Notes',
    notePlaceholder: 'Record supporting features, reasoning or photos that need to be retaken…', save: 'Save assessment', saving: 'Saving…', saved: 'Assessment saved',
    empty: 'No matching samples', loading: 'Loading…', invalid: 'This review link is invalid or has been revoked.',
    choose: 'Select an assessment', source: 'Taxonomy source', genus: 'genera', resultCount: 'results'
  }
} as const

export function ReviewerWorkspace({ client, token, onExit }: { client: SupabaseClient; token: string; onExit: () => void }) {
  const [lang, setLang] = useState<Language>(() => localStorage.getItem('botry-language') === 'en' ? 'en' : 'zh')
  const t = (key: keyof typeof labels.zh) => labels[lang][key]
  const [samples, setSamples] = useState<Sample[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({})
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [page, setPage] = useState<'samples' | 'taxonomy'>('samples')
  const [query, setQuery] = useState('')
  const [resultFilter, setResultFilter] = useState('all')
  const [familyFilter, setFamilyFilter] = useState('all')
  const [decision, setDecision] = useState<Decision | ''>('')
  const [family, setFamily] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { localStorage.setItem('botry-language', lang); document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en' }, [lang])
  useEffect(() => { void loadData() }, [token])

  async function loadData() {
    setLoading(true)
    const { data, error: requestError } = await client.functions.invoke('review-access', { body: { action: 'list', token } })
    if (requestError || data?.error) {
      const status = (requestError as { context?: Response } | null)?.context?.status
      if (status === 401 || data?.error === 'Invalid or revoked review link') setInvalid(true)
      else setError(data?.error ?? requestError?.message ?? 'Request failed')
    } else {
      const rows = (data.samples ?? []) as Sample[]
      setSamples(rows)
      setReviews((data.reviews ?? []) as Review[])
      setPhotoUrls(data.photoUrls ?? {})
      setSelectedId(current => current && rows.some(item => item.id === current) ? current : rows[0]?.id ?? null)
      setInvalid(false)
    }
    setLoading(false)
  }

  const reviewMap = useMemo(() => new Map(reviews.map(item => [item.sample_id, item])), [reviews])
  const selected = samples.find(item => item.id === selectedId) ?? null
  const selectedReview = selected ? reviewMap.get(selected.id) : undefined
  useEffect(() => {
    setDecision(selectedReview?.decision ?? '')
    setFamily(selectedReview?.family ?? '')
    setNote(selectedReview?.note ?? '')
  }, [selectedId, selectedReview?.updated_at])
  const filtered = samples.filter(sample => {
    const review = reviewMap.get(sample.id)
    return sample.sample_code.toLowerCase().includes(query.trim().toLowerCase()) &&
      (resultFilter === 'all' || (resultFilter === 'pending' ? !review : review?.decision === resultFilter)) &&
      (familyFilter === 'all' || (familyFilter === 'unknown' ? review && review.decision !== 'no' && !review.family : review?.family === familyFilter))
  })

  async function saveReview() {
    if (!selected || !decision) { setError(t('choose')); return }
    setSaving(true); setError(''); setMessage('')
    const { data, error: requestError } = await client.functions.invoke('review-access', {
      body: { action: 'save', token, sample_id: selected.id, decision, family: decision === 'no' ? null : family || null, note }
    })
    if (requestError || data?.error) setError(data?.error ?? requestError?.message ?? 'Request failed')
    else { setMessage(t('saved')); await loadData() }
    setSaving(false)
  }

  const badge = (review?: Review) => review ? t(review.decision) : t('pending')
  const languageSwitch = <div className="language-switch"><button className={lang === 'zh' ? 'active' : ''} onClick={() => setLang('zh')}>中文</button><span>/</span><button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>EN</button></div>

  if (loading && !samples.length && !invalid) return <div className="gate"><div className="spinner" />{t('loading')}</div>
  if (invalid) return <div className="gate"><div className="gate-card"><div className="brand-mark">B</div>{languageSwitch}<h1>{t('invalid')}</h1><button className="secondary" onClick={onExit}>{t('exit')}</button></div></div>

  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><div className="brand-mark">B</div><div><strong>BotryScope</strong><small>RESEARCH WORKSPACE</small></div></div><div className="sidebar-label">MENU</div><nav><button className={page === 'samples' ? 'nav-active' : ''} onClick={() => setPage('samples')}><span>▦</span>{t('samples')}</button><button className={page === 'taxonomy' ? 'nav-active' : ''} onClick={() => setPage('taxonomy')}><span>≋</span>{t('taxonomy')}</button></nav><div className="sidebar-bottom"><div className="taxonomy-teaser"><div className="teaser-icon">✦</div><strong>Botryosphaeriales</strong><p>6 families · 32 genera</p><button onClick={() => setPage('taxonomy')}>{t('taxonomy')} ↗</button></div><div className="user-row"><div className="avatar">R</div><div><strong>{t('role')}</strong></div></div></div></aside>
    <main className="main-area"><header className="topbar"><div className="breadcrumb">BotryScope <span>/</span> {t(page)}</div><div className="top-actions">{languageSwitch}<button className="text-button" onClick={onExit}>{t('exit')}</button></div></header><div className="content">
      {page === 'samples' && <><section className="hero"><div><span className="eyebrow">BOTRYOSPHAERIALES · SCREENING</span><h1>{t('title')}</h1><p>{t('subtitle')}</p></div><div className="hero-art" aria-hidden="true"><div className="ring ring-1"/><div className="ring ring-2"/><div className="ring ring-3"/><div className="spore spore-1"/><div className="spore spore-2"/><div className="spore spore-3"/></div></section><section className="section-head"><div><h2>{t('samples')}</h2><p>{filtered.length} {t('resultCount')}</p></div><button className="secondary" onClick={() => void loadData()} disabled={loading}>↻</button></section><div className="filters"><input className="search" placeholder={`⌕  ${t('search')}`} value={query} onChange={e => setQuery(e.target.value)} /><select value={resultFilter} onChange={e => setResultFilter(e.target.value)}><option value="all">{t('all')}</option><option value="pending">{t('pending')}</option><option value="yes">{t('yes')}</option><option value="maybe">{t('maybe')}</option><option value="no">{t('no')}</option></select><select value={familyFilter} onChange={e => setFamilyFilter(e.target.value)}><option value="all">{t('allFamilies')}</option><option value="unknown">{t('unknown')}</option>{familyNames.map(name => <option key={name}>{name}</option>)}</select></div><div className="workspace-grid"><div className="sample-list">{filtered.length ? filtered.map(sample => { const review = reviewMap.get(sample.id); return <button className={`sample-card ${selectedId === sample.id ? 'selected' : ''}`} key={sample.id} onClick={() => setSelectedId(sample.id)}><div className="sample-thumb">{photoUrls[sample.photo_1_path] && <img src={photoUrls[sample.photo_1_path]} alt={sample.sample_code} />}</div><div className="sample-info"><strong>{sample.sample_code}</strong><span>{new Date(sample.created_at).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US')}</span><small>{review?.family ?? (review?.decision === 'no' ? '—' : t('unknown'))}</small></div><span className={`pill ${review?.decision ?? 'pending'}`}>{badge(review)}</span></button> }) : <div className="empty"><span>◌</span><strong>{t('empty')}</strong></div>}</div><div className="detail-panel">{selected && <><div className="detail-header"><div><span className="eyebrow">SAMPLE DETAIL</span><h2>{selected.sample_code}</h2></div><span className={`pill ${selectedReview?.decision ?? 'pending'}`}>{badge(selectedReview)}</span></div><div className="photo-grid">{[selected.photo_1_path, selected.photo_2_path].map((path, i) => <div className="photo-block" key={path}><div className="photo-frame">{photoUrls[path] && <img src={photoUrls[path]} alt={`${selected.sample_code} ${i + 1}`} />}</div><div className="photo-caption"><span>{i ? t('photo2') : t('photo1')}</span>{photoUrls[path] && <a href={photoUrls[path]} target="_blank" rel="noreferrer">{t('open')} ↗</a>}</div></div>)}</div><div className="assessment"><h3>{t('sample')}</h3><label className="field-label">{t('decision')}</label><div className="decision-row">{(['yes', 'maybe', 'no'] as const).map(value => <button key={value} className={`decision-choice ${value} ${decision === value ? 'chosen' : ''}`} onClick={() => { setDecision(value); if (value === 'no') setFamily('') }}>{value === 'yes' ? '✓' : value === 'maybe' ? '?' : '×'} &nbsp;{t(value)}</button>)}</div>{decision && decision !== 'no' && <label className="form-field">{t('family')}<select value={family} onChange={e => setFamily(e.target.value)}><option value="">{t('unknown')}</option>{familyNames.map(name => <option key={name}>{name}</option>)}</select></label>}<label className="form-field">{t('note')}<textarea rows={4} maxLength={5000} placeholder={t('notePlaceholder')} value={note} onChange={e => setNote(e.target.value)} /></label><button className="primary save-button" onClick={() => void saveReview()} disabled={saving || !decision}>{saving ? t('saving') : t('save')}</button></div></>}</div></div></>}
      {page === 'taxonomy' && <div className="single-page taxonomy-page"><span className="eyebrow">BOTRYOSPHAERIALES · TAXONOMY</span><h1>{t('taxonomy')}</h1><div className="family-list">{taxonomy.map((item, index) => <details key={item.family}><summary><span className="family-num">0{index + 1}</span><strong>{item.family}</strong><small>{item.genera.length} {t('genus')}</small><span className="chevron">⌄</span></summary><div className="genera-list">{item.genera.map(genus => <span key={genus}>{genus}</span>)}</div></details>)}</div><p className="source-note"><a href="https://botryosphaeriales.org/outline.php" target="_blank" rel="noreferrer">{t('source')} ↗</a></p></div>}
      {(error || message) && <div className={`toast ${error ? 'error' : 'success'}`} role="status"><span>{error || message}</span><button onClick={() => { setError(''); setMessage('') }}>×</button></div>}
    </div></main>
  </div>
}

