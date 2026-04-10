import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import SiteCard from '../components/SiteCard'

const STATUS_OPTIONS = ['未着工', '進行中', '完了', '中断']

function AddSiteModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    name: '',
    address: '',
    status: '未着工',
    parking: '',
    period_start: '',
    period_end: '',
    notes: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSave = async () => {
    if (!form.name.trim()) { setError('現場名は必須です'); return }
    setSaving(true)
    const { error } = await supabase.from('sites').insert({
      name: form.name.trim(),
      address: form.address.trim(),
      status: form.status,
      parking: form.parking.trim() || null,
      period_start: form.period_start || null,
      period_end: form.period_end || null,
      notes: form.notes.trim() || null,
    })
    if (error) { console.error('Supabase insert error:', error); setError(`保存に失敗しました: ${error.message}`); setSaving(false); return }
    onSaved()
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">現場を追加</div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">現場名 *</label>
            <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="例：〇〇ビル改修工事" autoFocus />
          </div>
          <div className="form-group">
            <label className="form-label">住所</label>
            <input className="form-input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="例：東京都渋谷区渋谷1-1-1" />
          </div>
          <div className="form-group">
            <label className="form-label">ステータス</label>
            <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">駐車場</label>
            <input className="form-input" value={form.parking} onChange={(e) => setForm({ ...form, parking: e.target.value })} placeholder="例：現場前路上可" />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">工期（開始）</label>
              <input type="date" className="form-input" value={form.period_start} onChange={(e) => setForm({ ...form, period_start: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">工期（終了）</label>
              <input type="date" className="form-input" value={form.period_end} onChange={(e) => setForm({ ...form, period_end: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">特記事項</label>
            <textarea className="form-textarea" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="作業上の注意点など" />
          </div>
          {error && <p className="error-msg">{error}</p>}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>キャンセル</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? '保存中...' : '追加'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function HomePage() {
  const { isAdmin } = useAuth()
  const [sites, setSites] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)

  useEffect(() => { fetchSites() }, [])

  const fetchSites = async () => {
    const { data } = await supabase.from('sites').select('*').order('created_at', { ascending: false })
    setSites(data || [])
    setLoading(false)
  }

  if (loading) return <div className="loading">読み込み中...</div>

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">現場一覧</h1>
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            現場を追加
          </button>
        )}
      </div>

      {sites.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🏗️</div>
          <div className="empty-state-text">現場がまだありません</div>
          {isAdmin && <div className="empty-state-sub">「現場を追加」から登録してください</div>}
        </div>
      ) : (
        <div className="sites-grid">
          {sites.map((site) => <SiteCard key={site.id} site={site} />)}
        </div>
      )}

      {showAdd && (
        <AddSiteModal
          onClose={() => setShowAdd(false)}
          onSaved={() => { fetchSites(); setShowAdd(false) }}
        />
      )}
    </>
  )
}
