import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import InfoTab from '../components/tabs/InfoTab'
import DrawingsTab from '../components/tabs/DrawingsTab'
import ScheduleTab from '../components/tabs/ScheduleTab'

const TABS = [
  { id: 'info', label: '現場情報' },
  { id: 'drawings', label: '図面' },
  { id: 'schedule', label: '工程表' },
]

export default function SiteDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAdmin } = useAuth()
  const [site, setSite] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('info')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => { fetchSite() }, [id])

  const fetchSite = async () => {
    const { data } = await supabase.from('sites').select('*').eq('id', id).single()
    setSite(data)
    setLoading(false)
  }

  if (loading) return <div className="loading">読み込み中...</div>
  if (!site) return <div className="loading">現場が見つかりません</div>

  const handleDelete = async () => {
    if (!window.confirm(`「${site.name}」を削除しますか？\nこの操作は取り消せません。`)) return
    setDeleting(true)
    const { error } = await supabase.from('sites').delete().eq('id', id)
    if (error) {
      console.error('delete error:', error)
      alert(`削除に失敗しました: ${error.message}`)
      setDeleting(false)
    } else {
      navigate('/')
    }
  }

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.address)}`

  return (
    <>
      <Link to="/" className="back-btn">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        現場一覧に戻る
      </Link>

      <div className="site-detail">
        <div className="site-detail-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <h1 className="site-detail-title">{site.name}</h1>
              <span className="status-badge" data-status={site.status}>{site.status}</span>
            </div>
            {site.address && (
              <div className="site-detail-address">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer">{site.address}</a>
              </div>
            )}
          </div>
          {isAdmin ? (
            <button className="btn btn-danger btn-sm" onClick={handleDelete} disabled={deleting}>
              {deleting ? '削除中...' : '現場を削除'}
            </button>
          ) : (
            <span className="view-badge">閲覧モード</span>
          )}
        </div>

        <div className="tabs-nav">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="tab-content">
          {activeTab === 'info' && <InfoTab site={site} onUpdate={fetchSite} />}
          {activeTab === 'drawings' && <DrawingsTab siteId={id} />}
          {activeTab === 'schedule' && <ScheduleTab siteId={id} site={site} />}
        </div>
      </div>
    </>
  )
}
