import { useNavigate } from 'react-router-dom'

function fmtDate(d) {
  if (!d) return null
  return new Date(d).toLocaleDateString('ja-JP', { year: 'numeric', month: 'short', day: 'numeric' })
}

export default function SiteCard({ site }) {
  const navigate = useNavigate()

  const dateLabel = (() => {
    const s = fmtDate(site.period_start)
    const e = fmtDate(site.period_end)
    if (s && e) return `${s} 〜 ${e}`
    if (s) return `${s} 〜`
    return '工期未設定'
  })()

  return (
    <div className="site-card" onClick={() => navigate(`/sites/${site.id}`)}>
      <div className="site-card-header">
        <div>
          <div className="site-card-name">{site.name}</div>
          {site.address && (
            <div className="site-card-address">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              {site.address}
            </div>
          )}
        </div>
        <span className="status-badge" data-status={site.status}>{site.status}</span>
      </div>
      <div className="site-card-footer">
        <span className="site-card-dates">{dateLabel}</span>
      </div>
    </div>
  )
}
