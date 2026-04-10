import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'

export default function DrawingsTab({ siteId }) {
  const { isAdmin } = useAuth()
  const [drawings, setDrawings] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { fetchDrawings() }, [siteId])

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const fetchDrawings = async () => {
    const { data } = await supabase
      .from('drawings')
      .select('*')
      .eq('site_id', siteId)
      .order('created_at', { ascending: false })
    setDrawings(data || [])
    setLoading(false)
  }

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files)
    if (!files.length) return
    setUploading(true)

    let successCount = 0
    for (const file of files) {
      const ext = file.name.split('.').pop().toLowerCase()
      const filePath = `${siteId}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('drawings')
        .upload(filePath, file)

      if (uploadError) {
        console.error('Storage upload error:', uploadError)
        setError(`アップロード失敗: ${uploadError.message}`)
        continue
      }

      const { error: dbError } = await supabase.from('drawings').insert({
        site_id: siteId,
        name: file.name,
        file_url: filePath,
      })
      if (dbError) {
        console.error('DB insert error:', dbError)
        setError(`DB登録失敗: ${dbError.message}`)
      } else {
        successCount++
      }
    }

    setUploading(false)
    fetchDrawings()
    if (successCount > 0) showToast(`${successCount}件アップロードしました`)
    e.target.value = ''
  }

  const handleDelete = async (drawing) => {
    if (!window.confirm(`「${drawing.name}」を削除しますか？`)) return
    await supabase.storage.from('drawings').remove([drawing.file_url])
    await supabase.from('drawings').delete().eq('id', drawing.id)
    fetchDrawings()
    showToast('削除しました')
  }

  const getPublicUrl = (filePath) => {
    const { data } = supabase.storage.from('drawings').getPublicUrl(filePath)
    return data.publicUrl
  }

  const fmtDate = (d) =>
    new Date(d).toLocaleDateString('ja-JP', { year: 'numeric', month: 'short', day: 'numeric' })

  if (loading) return <div className="loading">読み込み中...</div>

  return (
    <>
      {isAdmin && (
        <div className="tab-toolbar">
          <label className="file-input-label">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
            </svg>
            {uploading ? 'アップロード中...' : 'PDFをアップロード'}
            <input type="file" accept=".pdf,application/pdf" multiple onChange={handleUpload} disabled={uploading} />
          </label>
        </div>
      )}

      {drawings.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📄</div>
          <div className="empty-state-text">図面がありません</div>
          {isAdmin && <div className="empty-state-sub">PDFファイルをアップロードしてください</div>}
        </div>
      ) : (
        <div className="drawings-list">
          {drawings.map((drawing) => (
            <div key={drawing.id} className="drawing-row">
              <a
                href={getPublicUrl(drawing.file_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="drawing-item"
              >
                <div className="drawing-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <polyline points="10 9 9 9 8 9" />
                  </svg>
                </div>
                <div className="drawing-info">
                  <div className="drawing-name">{drawing.name}</div>
                  <div className="drawing-meta">{fmtDate(drawing.created_at)}</div>
                </div>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </a>
              {isAdmin && (
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(drawing)}>
                  削除
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {error && <p className="error-msg" style={{ marginTop: 12 }}>{error}</p>}
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
