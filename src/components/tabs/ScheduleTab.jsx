import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'

const COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444',
  '#8b5cf6', '#06b6d4', '#f97316', '#84cc16',
  '#ec4899', '#6366f1',
]

const DAY_WIDTH = 36

function dayStart(d) {
  const r = new Date(d)
  r.setHours(0, 0, 0, 0)
  return r
}

function addDays(d, n) {
  const r = new Date(d)
  r.setDate(r.getDate() + n)
  return r
}

function diffDays(a, b) {
  return Math.round((dayStart(b) - dayStart(a)) / 86400000)
}

// ==================== TaskModal ====================
function TaskModal({ task, siteId, onClose, onSaved }) {
  const [form, setForm] = useState({
    task_name: task?.task_name ?? '',
    assignee: task?.assignee ?? '',
    start_date: task?.start_date ?? '',
    end_date: task?.end_date ?? '',
    color: task?.color ?? '#3b82f6',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSave = async () => {
    if (!form.task_name.trim()) { setError('工種を入力してください'); return }
    if (!form.start_date || !form.end_date) { setError('開始日・終了日を入力してください'); return }
    if (form.start_date > form.end_date) { setError('開始日は終了日より前にしてください'); return }

    setSaving(true)
    if (task) {
      await supabase.from('schedules').update({
        task_name: form.task_name.trim(),
        assignee: form.assignee.trim() || null,
        start_date: form.start_date,
        end_date: form.end_date,
        color: form.color,
      }).eq('id', task.id)
    } else {
      const { data: existing } = await supabase
        .from('schedules').select('sort_order').eq('site_id', siteId).order('sort_order', { ascending: false }).limit(1)
      const nextOrder = existing?.length ? existing[0].sort_order + 1 : 0
      await supabase.from('schedules').insert({
        site_id: siteId,
        task_name: form.task_name.trim(),
        assignee: form.assignee.trim() || null,
        start_date: form.start_date,
        end_date: form.end_date,
        color: form.color,
        sort_order: nextOrder,
      })
    }
    setSaving(false)
    onSaved()
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">{task ? '工程を編集' : '工程を追加'}</div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">工種 *</label>
            <input className="form-input" value={form.task_name} onChange={(e) => setForm({ ...form, task_name: e.target.value })} placeholder="例：基礎工事" autoFocus />
          </div>
          <div className="form-group">
            <label className="form-label">担当</label>
            <input className="form-input" value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })} placeholder="例：田中建設" />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">開始日 *</label>
              <input type="date" className="form-input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">終了日 *</label>
              <input type="date" className="form-input" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">カラー</label>
            <div className="color-picker-row">
              {COLORS.map((c) => (
                <div
                  key={c}
                  className={`color-swatch ${form.color === c ? 'selected' : ''}`}
                  style={{ background: c }}
                  onClick={() => setForm({ ...form, color: c })}
                />
              ))}
            </div>
          </div>
          {error && <p className="error-msg">{error}</p>}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>キャンセル</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? '保存中...' : '保存'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ==================== GanttChart ====================
function GanttChart({ tasks, site, isAdmin, onEdit, onDelete }) {
  const allDates = []
  tasks.forEach((t) => {
    allDates.push(dayStart(t.start_date))
    allDates.push(dayStart(t.end_date))
  })
  if (site.period_start) allDates.push(dayStart(site.period_start))
  if (site.period_end) allDates.push(dayStart(site.period_end))

  if (!allDates.length) return null

  const minRaw = new Date(Math.min(...allDates.map((d) => d.getTime())))
  const maxRaw = new Date(Math.max(...allDates.map((d) => d.getTime())))
  const rangeStart = addDays(minRaw, -2)
  const rangeEnd = addDays(maxRaw, 3)
  const totalDays = diffDays(rangeStart, rangeEnd) + 1

  const today = dayStart(new Date())
  const todayOffset = diffDays(rangeStart, today)

  const days = Array.from({ length: totalDays }, (_, i) => addDays(rangeStart, i))

  // Build month groups
  const months = []
  days.forEach((day, i) => {
    const key = `${day.getFullYear()}-${day.getMonth()}`
    if (!months.length || months[months.length - 1].key !== key) {
      months.push({ key, label: `${day.getFullYear()}年${day.getMonth() + 1}月`, start: i, count: 1 })
    } else {
      months[months.length - 1].count++
    }
  })

  const getBar = (task) => {
    const left = diffDays(rangeStart, task.start_date) * DAY_WIDTH
    const width = (diffDays(task.start_date, task.end_date) + 1) * DAY_WIDTH
    return { left, width: Math.max(width, DAY_WIDTH * 0.5) }
  }

  return (
    <div className="gantt-wrapper">
      <div className="gantt-scroll">
        <div className="gantt-container">
          {/* Fixed left column */}
          <div className="gantt-left">
            <div className="gantt-left-header">
              <div className="gantt-col-header">工種</div>
              <div className="gantt-col-header">担当</div>
            </div>
            {tasks.map((task) => (
              <div key={task.id} className="gantt-task-row">
                <div className="gantt-task-cell">{task.task_name}</div>
                <div className="gantt-task-cell">{task.assignee || '―'}</div>
              </div>
            ))}
          </div>

          {/* Scrollable chart area */}
          <div className="gantt-right" style={{ minWidth: totalDays * DAY_WIDTH }}>
            {/* Month header */}
            <div className="gantt-month-row">
              {months.map((m) => (
                <div key={m.key} className="gantt-month-cell" style={{ width: m.count * DAY_WIDTH }}>
                  {m.label}
                </div>
              ))}
            </div>

            {/* Day header */}
            <div className="gantt-day-row">
              {days.map((day, i) => {
                const isWeekend = day.getDay() === 0 || day.getDay() === 6
                const isToday = day.getTime() === today.getTime()
                return (
                  <div
                    key={i}
                    className={`gantt-day-cell${isWeekend ? ' weekend' : ''}${isToday ? ' today-col' : ''}`}
                    style={{ width: DAY_WIDTH }}
                  >
                    {day.getDate()}
                  </div>
                )
              })}
            </div>

            {/* Bars */}
            <div className="gantt-bars-area">
              {tasks.map((task) => {
                const { left, width } = getBar(task)
                return (
                  <div key={task.id} className="gantt-bar-row">
                    {days.map((day, i) => (
                      <div
                        key={i}
                        className={`gantt-grid-cell${day.getDay() === 0 || day.getDay() === 6 ? ' weekend' : ''}`}
                        style={{ width: DAY_WIDTH }}
                      />
                    ))}
                    <div
                      className="gantt-bar"
                      style={{
                        left,
                        width,
                        background: task.color || '#3b82f6',
                        cursor: isAdmin ? 'pointer' : 'default',
                      }}
                      onClick={isAdmin ? () => onEdit(task) : undefined}
                      title={`${task.task_name}${task.assignee ? ' / ' + task.assignee : ''} (${task.start_date} 〜 ${task.end_date})`}
                    >
                      {width > 64 ? task.task_name : ''}
                    </div>
                  </div>
                )
              })}

              {/* Today marker */}
              {todayOffset >= 0 && todayOffset < totalDays && (
                <div
                  className="gantt-today-line"
                  style={{ left: todayOffset * DAY_WIDTH + DAY_WIDTH / 2 }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Legend with edit/delete actions (admin only) */}
      {isAdmin && (
        <div className="gantt-legend">
          {tasks.map((task) => (
            <div key={task.id} className="gantt-legend-item">
              <div className="gantt-legend-dot" style={{ background: task.color }} />
              <span className="gantt-legend-label">{task.task_name}</span>
              <div className="gantt-legend-actions">
                <button className="btn btn-ghost btn-sm" style={{ padding: '2px 8px', fontSize: 12 }} onClick={() => onEdit(task)}>編集</button>
                <button className="btn btn-ghost btn-sm" style={{ padding: '2px 8px', fontSize: 12, color: '#dc2626' }} onClick={() => onDelete(task.id)}>削除</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ==================== ScheduleTab ====================
export default function ScheduleTab({ siteId, site }) {
  const { isAdmin } = useAuth()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [toast, setToast] = useState('')

  useEffect(() => { fetchTasks() }, [siteId])

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const fetchTasks = async () => {
    const { data } = await supabase
      .from('schedules')
      .select('*')
      .eq('site_id', siteId)
      .order('sort_order')
    setTasks(data || [])
    setLoading(false)
  }

  const handleEdit = (task) => {
    setEditingTask(task)
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('この工程を削除しますか？')) return
    await supabase.from('schedules').delete().eq('id', id)
    fetchTasks()
    showToast('削除しました')
  }

  if (loading) return <div className="loading">読み込み中...</div>

  return (
    <>
      {isAdmin && (
        <div className="tab-toolbar">
          <button className="btn btn-primary btn-sm" onClick={() => { setEditingTask(null); setShowModal(true) }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            工程を追加
          </button>
        </div>
      )}

      {tasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📅</div>
          <div className="empty-state-text">工程がありません</div>
          {isAdmin && <div className="empty-state-sub">「工程を追加」から工程を登録してください</div>}
        </div>
      ) : (
        <GanttChart
          tasks={tasks}
          site={site}
          isAdmin={isAdmin}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      )}

      {showModal && (
        <TaskModal
          task={editingTask}
          siteId={siteId}
          onClose={() => setShowModal(false)}
          onSaved={() => { fetchTasks(); showToast('保存しました') }}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
