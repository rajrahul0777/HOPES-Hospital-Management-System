import React, { useState, useEffect, useContext, useRef } from 'react';
import axios from 'axios';
import Sidebar from './Sidebar';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const TYPE_ICON = {
  appointment:  { icon: 'bi-calendar-event-fill', bg: '#e8f0fe', color: '#1a73e8' },
  prescription: { icon: 'bi-file-medical-fill',   bg: '#d1fae5', color: '#065f46' },
  feedback:     { icon: 'bi-star-fill',            bg: '#fff7ed', color: '#f39c12' },
  general:      { icon: 'bi-bell-fill',            bg: '#f3e8ff', color: '#7c3aed' },
};

const timeAgo = (date) => {
  const secs = Math.floor((Date.now() - new Date(date)) / 1000);
  if (secs < 60)   return 'Just now';
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
};

const Header = ({ title, breadcrumb }) => {
  const { token } = useContext(AuthContext);
  const navigate  = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const dropRef = useRef(null);

  const unread = notifications.filter(n => !n.read).length;

  const fetchNotifications = () => {
    if (!token) return;
    axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/notifications', {
      headers: { Authorization: `Bearer ${token}` },
    }).then(r => setNotifications(r.data)).catch(() => {});
  };

  useEffect(() => {
    fetchNotifications();
    // Poll every 30s for new notifications
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [token]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const markAllRead = async () => {
    await axios.patch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/notifications/read-all', {}, {
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const markOneRead = async (id, link) => {
    await axios.patch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/notifications/${id}/read`, {}, {
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
    setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
    setOpen(false);
    if (link) navigate(link);
  };

  return (
    <>
      <Sidebar />

      <div
        className="page-header py-3 px-4 bg-white border-bottom d-flex align-items-center justify-content-between"
        style={{ position: 'sticky', top: 0, zIndex: 100, boxShadow: '0 2px 8px rgba(13,27,42,0.06)' }}
      >
        {/* Left: Title */}
        <div>
          <div className="page-title">{title}</div>
          <div className="breadcrumb-text">{breadcrumb}</div>
        </div>

        {/* Right: Bell */}
        <div ref={dropRef} style={{ position: 'relative' }}>
          <button
            onClick={() => { setOpen(prev => { if (!prev) fetchNotifications(); return !prev; }); }}
            style={{
              width: 38, height: 38, borderRadius: 10, border: 'none',
              background: unread > 0 ? 'var(--primary)' : 'var(--primary-light)',
              color: unread > 0 ? '#fff' : 'var(--primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', fontSize: '1.05rem', position: 'relative',
              transition: 'all .2s',
            }}
          >
            <i className="bi bi-bell-fill"></i>
            {unread > 0 && (
              <span style={{
                position: 'absolute', top: -4, right: -4,
                background: '#e74c3c', color: '#fff',
                width: 17, height: 17, borderRadius: '50%',
                fontSize: '.62rem', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '2px solid #fff',
              }}>{unread > 9 ? '9+' : unread}</span>
            )}
          </button>

          {/* Dropdown */}
          {open && (
            <div style={{
              position: 'absolute', top: 46, right: 0,
              width: 340, background: '#fff',
              borderRadius: 14, boxShadow: '0 12px 40px rgba(13,27,42,0.15)',
              border: '1px solid var(--border)', zIndex: 999,
              overflow: 'hidden',
            }}>
              {/* Header */}
              <div style={{
                padding: '14px 16px', display: 'flex',
                alignItems: 'center', justifyContent: 'space-between',
                borderBottom: '1px solid var(--border)',
              }}>
                <div style={{ fontWeight: 700, fontSize: '.9rem' }}>
                  Notifications {unread > 0 && (
                    <span style={{
                      background: '#e74c3c', color: '#fff',
                      borderRadius: 10, padding: '1px 7px',
                      fontSize: '.65rem', marginLeft: 6,
                    }}>{unread}</span>
                  )}
                </div>
                {unread > 0 && (
                  <button onClick={markAllRead} style={{
                    background: 'none', border: 'none',
                    color: 'var(--primary)', fontSize: '.75rem',
                    fontWeight: 600, cursor: 'pointer',
                  }}>Mark all read</button>
                )}
              </div>

              {/* List */}
              <div style={{ maxHeight: 340, overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-light)', fontSize: '.85rem' }}>
                    <i className="bi bi-bell-slash" style={{ fontSize: '2rem', display: 'block', marginBottom: 8, color: 'var(--border)' }}></i>
                    No notifications yet
                  </div>
                ) : notifications.map(n => {
                  const style = TYPE_ICON[n.type] || TYPE_ICON.general;
                  return (
                    <div
                      key={n._id}
                      onClick={() => markOneRead(n._id, n.link)}
                      style={{
                        display: 'flex', gap: 12, padding: '12px 16px',
                        cursor: 'pointer', transition: 'background .15s',
                        background: n.read ? '#fff' : 'rgba(26,115,232,0.04)',
                        borderBottom: '1px solid var(--border)',
                      }}
                      onMouseOver={e => e.currentTarget.style.background = 'var(--primary-light)'}
                      onMouseOut={e  => e.currentTarget.style.background = n.read ? '#fff' : 'rgba(26,115,232,0.04)'}
                    >
                      <div style={{
                        width: 36, height: 36, borderRadius: 9, flexShrink: 0,
                        background: style.bg, color: style.color,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '.9rem',
                      }}>
                        <i className={`bi ${style.icon}`}></i>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: n.read ? 500 : 700, fontSize: '.82rem', marginBottom: 2 }}>
                          {n.title}
                          {!n.read && (
                            <span style={{
                              width: 7, height: 7, borderRadius: '50%',
                              background: 'var(--primary)', display: 'inline-block', marginLeft: 6,
                            }}></span>
                          )}
                        </div>
                        <div style={{ fontSize: '.77rem', color: 'var(--text-mid)', lineHeight: 1.4 }}>{n.message}</div>
                        <div style={{ fontSize: '.7rem', color: 'var(--text-light)', marginTop: 3 }}>{timeAgo(n.createdAt)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Header;
