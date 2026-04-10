import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import LoginModal from './LoginModal'

export default function Layout() {
  const { isAdmin, signOut } = useAuth()
  const [showLogin, setShowLogin] = useState(false)

  return (
    <>
      <header className="header">
        <Link to="/" className="header-logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          現場管理
        </Link>
        <div className="header-right">
          {isAdmin ? (
            <>
              <span className="admin-badge">管理者</span>
              <button className="btn btn-secondary btn-sm" onClick={signOut}>
                ログアウト
              </button>
            </>
          ) : (
            <button className="btn btn-secondary btn-sm" onClick={() => setShowLogin(true)}>
              管理者ログイン
            </button>
          )}
        </div>
      </header>

      <main className="main-content">
        <Outlet />
      </main>

      {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}
    </>
  )
}
