
import { useState } from 'react'
import {
  Bell, Search, Command, ChevronDown,
  CalendarDays, CheckCheck, UserRound,
  Settings, LogOut, X
} from 'lucide-react'

export default function Topbar() {
  const [search, setSearch] = useState('')
  const [showNotifications, setShowNotifications] = useState(false)
  const [showProfile, setShowProfile] = useState(false)

  const today = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  return (
    <header className="topbar">
      <div className="breadcrumb">
        <span>Workspace</span>
        <span className="breadcrumb-divider">/</span>
        <strong>Overview</strong>
      </div>

      <div className="topbar-actions">
        <div className="search-box">
          <Search size={17} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search anything..."
          />
          {search ? (
            <button
              className="search-clear"
              onClick={() => setSearch('')}
              type="button"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          ) : (
            <kbd><Command size={11} /> K</kbd>
          )}
        </div>

        <div className="topbar-divider" />

        <div className="topbar-relative">
          <button
            className={`icon-button notification-button ${showNotifications ? 'selected' : ''}`}
            type="button"
            onClick={() => {
              setShowNotifications(!showNotifications)
              setShowProfile(false)
            }}
            aria-label="Notifications"
          >
            <Bell size={19} />
            <span />
          </button>

          {showNotifications && (
            <div className="topbar-dropdown notification-dropdown">
              <div className="dropdown-heading">
                <strong>Notifications</strong>
                <span>Recent updates</span>
              </div>
              <div className="notification-empty">
                <div className="empty-icon"><CheckCheck size={22} /></div>
                <strong>You're all caught up!</strong>
                <span>New notifications will appear here.</span>
              </div>
            </div>
          )}
        </div>

        <div className="topbar-date">
          <CalendarDays size={16} />
          <span>{today}</span>
        </div>

        <div className="topbar-relative">
          <button
            className={`topbar-user ${showProfile ? 'selected' : ''}`}
            type="button"
            onClick={() => {
              setShowProfile(!showProfile)
              setShowNotifications(false)
            }}
          >
            <div className="profile-avatar">SP</div>
            <ChevronDown size={15} />
          </button>

          {showProfile && (
            <div className="topbar-dropdown profile-dropdown">
              <div className="profile-dropdown-heading">
                <div className="profile-avatar">SP</div>
                <div>
                  <strong>Soumya Patanaik</strong>
                  <span>Administrator</span>
                </div>
              </div>
              <div className="dropdown-divider" />
              <button type="button">
                <UserRound size={16} /> My Profile
              </button>
              <button type="button">
                <Settings size={16} /> Settings
              </button>
              <button type="button" className="logout-option">
                <LogOut size={16} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
