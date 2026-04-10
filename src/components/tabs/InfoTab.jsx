import { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'

const STATUS_OPTIONS = ['未着工', '進行中', '完了', '中断']

function fmtDate(d) {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' })
}

export default function InfoTab({ site, onUpdate }) {
  const { isAdmin } = useAuth()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ ...site })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const handleSave = async () => {
    setSaving(true)
    const { error } = await supabase
      .from('sites')
      .update({
        name: form.name,
        address: form.address,
        status: form.status,
        parking: form.parking || null,
        period_start: form.period_start || null,
        period_end: form.period_end || null,
        notes: form.notes || null,
      })
      .eq('id', site.id)

    setSaving(false)
    if (error) {
      console.error('update error:', error)
      showToast(`保存に失敗しました: ${error.message}`)
    } else {
      setEditing(false)
      onUpdate()
      showToast('保存しました')
    }
  }

  const handleCancel = () => {
    setForm({ ...site })
    setEditing(false)
  }

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.address)}`

  if (editing) {
    return (
      <>
        <div className="form-group">
          <label className="form-label">現場名</label>
          <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">住所</label>
          <input className="form-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">ステータス</label>
          <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">駐車場</label>
          <input className="form-input" value={form.parking || ''} onChange={(e) => setForm({ ...form, parking: e.target.value })} placeholder="例：現場前路上可、〇〇コインパーキング" />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">工期（開始）</label>
            <input type="date" className="form-input" value={form.period_start || ''} onChange={(e) => setForm({ ...form, period_start: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">工期（終了）</label>
            <input type="date" className="form-input" value={form.period_end || ''} onChange={(e) => setForm({ ...form, period_end: e.target.value })} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">特記事項</label>
          <textarea className="form-textarea" rows={4} value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="作業上の注意点、搬入時間など" />
        </div>
        <div className="edit-actions">
          <button className="btn btn-secondary" onClick={handleCancel}>キャンセル</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? '保存中...' : '保存'}
          </button>
        </div>
        {toast && <div className="toast">{toast}</div>}
      </>
    )
  }

  return (
    <>
      {isAdmin && (
        <div className="tab-toolbar">
          <button className="btn btn-secondary btn-sm" onClick={() => setEditing(true)}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            編集
          </button>
        </div>
      )}
      <div className="info-grid">
        <div className="info-row">
          <div className="info-label">ステータス</div>
          <div className="info-value">
            <span className="status-badge" data-status={site.status}>{site.status}</span>
          </div>
        </div>
        <div className="info-row">
          <div className="info-label">住所</div>
          <div className="info-value">
            {site.address
              ? <a href={mapsUrl} target="_blank" rel="noopener noreferrer">📍 {site.address}</a>
              : '-'}
          </div>
        </div>
        <div className="info-row">
          <div className="info-label">駐車場</div>
          <div className="info-value">{site.parking || '-'}</div>
        </div>
        <div className="info-row">
          <div className="info-label">工期</div>
          <div className="info-value">
            {(site.period_start || site.period_end)
              ? `${fmtDate(site.period_start)} 〜 ${fmtDate(site.period_end)}`
              : '-'}
          </div>
        </div>
        <div className="info-row">
          <div className="info-label">特記事項</div>
          <div className="info-value" style={{ whiteSpace: 'pre-wrap' }}>{site.notes || '-'}</div>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
