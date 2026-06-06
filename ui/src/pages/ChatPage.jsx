import React, { useState, useEffect, useRef, useContext, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { AuthContext } from '../context/AuthContext';
import Header from '../components/Header';

const ROLE_COLORS = {
  doctor:  'linear-gradient(135deg,#1a73e8,#00b4d8)',
  patient: 'linear-gradient(135deg,#06d6a0,#1a73e8)',
  admin:   'linear-gradient(135deg,#f39c12,#e74c3c)',
};
const ROLE_LABEL = { doctor: 'Doctor', patient: 'Patient', admin: 'Admin' };

const timeLabel = (date) => {
  if (!date) return '';
  const d = new Date(date);
  const now = new Date();
  const diffDays = Math.floor((now - d) / 86400000);
  if (diffDays === 0) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7)  return d.toLocaleDateString('en-US', { weekday: 'short' });
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

const ChatPage = ({ breadcrumb }) => {
  const { token, user } = useContext(AuthContext);

  const [contacts, setContacts]           = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [messages, setMessages]           = useState([]);
  const [input, setInput]                 = useState('');
  const [search, setSearch]               = useState('');
  const [sending, setSending]             = useState(false);
  const [loadingMsgs, setLoadingMsgs]     = useState(false);
  const [loadingContacts, setLoadingContacts] = useState(true);

  const chatEndRef = useRef(null);
  const inputRef   = useRef(null);
  const fileInputRef = useRef(null);
  const pollRef    = useRef(null);

  const api = (path, opts = {}) =>
    axios({ url: `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/chat${path}`, headers: { Authorization: `Bearer ${token}` }, ...opts });

  // ── Load contacts ───────────────────────────────────────
  const loadContacts = useCallback(async () => {
    try {
      const res = await api('/contacts');
      setContacts(res.data);
    } catch {}
    setLoadingContacts(false);
  }, [token]);

  useEffect(() => { loadContacts(); }, [loadContacts]);

  // ── Load messages for selected contact ──────────────────
  const loadMessages = useCallback(async (contactId) => {
    if (!contactId) return;
    setLoadingMsgs(true);
    try {
      const res = await api(`/messages/${contactId}`);
      setMessages(res.data);
      // Mark unread → 0 in contacts list
      setContacts(prev =>
        prev.map(c => c._id === contactId ? { ...c, unread: 0 } : c)
      );
    } catch {}
    setLoadingMsgs(false);
  }, [token]);

  useEffect(() => {
    if (!selectedContact) return;
    loadMessages(selectedContact._id);

    // Poll for new messages every 4 seconds
    clearInterval(pollRef.current);
    pollRef.current = setInterval(() => {
      loadMessages(selectedContact._id);
      loadContacts(); // refresh unread counts
    }, 4000);
    return () => clearInterval(pollRef.current);
  }, [selectedContact?._id]);

  // Auto-scroll on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Send message ────────────────────────────────────────
  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || !selectedContact || sending) return;
    setSending(true);
    const text = input.trim();
    setInput('');
    inputRef.current?.focus();

    // Optimistic update
    const optimistic = {
      _id: `tmp_${Date.now()}`,
      sender: user?.id || 'me',
      receiver: selectedContact._id,
      text,
      createdAt: new Date().toISOString(),
      optimistic: true,
    };
    setMessages(prev => [...prev, optimistic]);

    try {
      const res = await api('/send', {
        method: 'POST',
        data: { receiver: selectedContact._id, text },
      });
      // Replace optimistic with real message
      setMessages(prev => prev.map(m => m._id === optimistic._id ? res.data : m));
      setContacts(prev => prev.map(c =>
        c._id === selectedContact._id
          ? { ...c, lastMessage: text, lastTime: new Date().toISOString() }
          : c
      ));
    } catch {
      // Remove optimistic on failure
      setMessages(prev => prev.filter(m => m._id !== optimistic._id));
    }
    setSending(false);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedContact || sending) return;
    
    // Check file size (e.g. 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large. Max 5MB allowed.');
      return;
    }

    setSending(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('receiver', selectedContact._id);

    try {
      const res = await api('/send-file', {
        method: 'POST',
        data: formData,
        headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${token}` }
      });
      setMessages(prev => [...prev, res.data]);
      setContacts(prev => prev.map(c =>
        c._id === selectedContact._id
          ? { ...c, lastMessage: `📁 ${file.name}`, lastTime: new Date().toISOString() }
          : c
      ));
    } catch (err) {
      toast.error('Failed to send file.');
    } finally {
      setSending(false);
      e.target.value = ''; // Reset input
    }
  };

  const filteredContacts = contacts.filter(c =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.role?.toLowerCase().includes(search.toLowerCase())
  );

  const initials = (name = '') => name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const isMine   = (msg) => (msg.sender?._id || msg.sender) === (user?._id || user?.id);

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Messages" breadcrumb={breadcrumb} />
        <div className="page-body" style={{ padding: 0 }}>
          <div className="card-panel overflow-hidden mx-3 mt-3 mb-3"
            style={{ height: 'calc(100vh - 148px)', display: 'flex', flexDirection: 'row' }}>

            {/* ── Contacts Sidebar ─────────────────────── */}
            <div style={{
              width: 280, flexShrink: 0,
              borderRight: '1px solid var(--border)',
              display: 'flex', flexDirection: 'column',
              background: '#f8fafc'
            }}>
              {/* Header */}
              <div style={{ padding: '16px 14px', borderBottom: '1px solid var(--border)', background: '#fff' }}>
                <div style={{ fontWeight: 700, fontSize: '.95rem', marginBottom: 10 }}>
                  Messages
                  {contacts.reduce((s, c) => s + (c.unread || 0), 0) > 0 && (
                    <span style={{
                      background: '#e74c3c', color: '#fff', borderRadius: 10,
                      padding: '1px 7px', fontSize: '.65rem', marginLeft: 7, fontWeight: 700
                    }}>
                      {contacts.reduce((s, c) => s + (c.unread || 0), 0)}
                    </span>
                  )}
                </div>
                <div style={{ position: 'relative' }}>
                  <i className="bi bi-search" style={{
                    position: 'absolute', left: 10, top: '50%',
                    transform: 'translateY(-50%)', color: 'var(--text-light)', fontSize: '.85rem'
                  }}></i>
                  <input
                    type="text"
                    placeholder="Search contacts…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    style={{
                      width: '100%', paddingLeft: 32, paddingRight: 12,
                      paddingTop: 8, paddingBottom: 8,
                      border: '1.5px solid var(--border)', borderRadius: 20,
                      fontSize: '.8rem', outline: 'none', background: '#f8fafc'
                    }}
                  />
                </div>
              </div>

              {/* Contact list */}
              <div style={{ flex: 1, overflowY: 'auto' }}>
                {loadingContacts ? (
                  <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-light)' }}>
                    <div className="spinner-border spinner-border-sm" style={{ color: 'var(--primary)' }}></div>
                  </div>
                ) : filteredContacts.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-light)', fontSize: '.82rem' }}>
                    No contacts found
                  </div>
                ) : filteredContacts.map(c => {
                  const active = selectedContact?._id === c._id;
                  return (
                    <div
                      key={c._id}
                      onClick={() => setSelectedContact(c)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '11px 14px', cursor: 'pointer',
                        background: active ? 'var(--primary-light)' : 'transparent',
                        borderLeft: active ? '3px solid var(--primary)' : '3px solid transparent',
                        transition: 'all .15s',
                      }}
                      onMouseOver={e => { if (!active) e.currentTarget.style.background = '#f0f4ff'; }}
                      onMouseOut={e  => { if (!active) e.currentTarget.style.background = 'transparent'; }}
                    >
                      {/* Avatar */}
                      <div style={{
                        width: 42, height: 42, borderRadius: '50%', flexShrink: 0,
                        background: ROLE_COLORS[c.role] || ROLE_COLORS.patient,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#fff', fontWeight: 700, fontSize: '.85rem'
                      }}>{initials(c.name)}</div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                          <div style={{
                            fontWeight: c.unread > 0 ? 700 : 600, fontSize: '.85rem',
                            color: active ? 'var(--primary)' : 'var(--text)',
                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 180
                          }}>
                            {c.role === 'doctor' ? `Dr. ${c.name} (${c.department})` : c.name}
                          </div>
                          <div style={{ fontSize: '.67rem', color: 'var(--text-light)', flexShrink: 0 }}>
                            {timeLabel(c.lastTime)}
                          </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                          <div style={{
                            fontSize: '.75rem', color: c.unread > 0 ? 'var(--text)' : 'var(--text-light)',
                            fontWeight: c.unread > 0 ? 600 : 400,
                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 150
                          }}>
                            {c.lastMessage || <span style={{ fontStyle: 'italic' }}>{c.role === 'doctor' ? c.department : (ROLE_LABEL[c.role] || c.role)}</span>}
                          </div>
                          {c.unread > 0 && (
                            <span style={{
                              background: 'var(--primary)', color: '#fff',
                              borderRadius: 10, padding: '1px 6px',
                              fontSize: '.62rem', fontWeight: 700, flexShrink: 0
                            }}>{c.unread}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── Chat Area ────────────────────────────── */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              {!selectedContact ? (
                /* Empty state */
                <div style={{
                  flex: 1, display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center',
                  color: 'var(--text-light)', background: '#f8fafc'
                }}>
                  <i className="bi bi-chat-square-heart-fill" style={{
                    fontSize: '4rem', color: 'var(--border)', marginBottom: 16
                  }}></i>
                  <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-mid)' }}>HOPES Secure Chat</div>
                  <div style={{ fontSize: '.85rem', marginTop: 6 }}>Select a contact to start messaging</div>
                </div>
              ) : (
                <>
                  {/* Chat header */}
                  <div style={{
                    padding: '12px 18px', borderBottom: '1px solid var(--border)',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    background: '#fff', boxShadow: '0 2px 8px rgba(13,27,42,0.04)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{
                        width: 40, height: 40, borderRadius: '50%',
                        background: ROLE_COLORS[selectedContact.role] || ROLE_COLORS.patient,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#fff', fontWeight: 700, fontSize: '.85rem'
                      }}>{initials(selectedContact.name)}</div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '.92rem' }}>
                          {selectedContact.role === 'doctor' ? `Dr. ${selectedContact.name} (${selectedContact.department})` : selectedContact.name}
                        </div>
                        <div style={{ fontSize: '.72rem', color: 'var(--text-light)' }}>
                          {selectedContact.role === 'doctor' ? selectedContact.department : (ROLE_LABEL[selectedContact.role] || selectedContact.role)}
                          &nbsp;·&nbsp;{selectedContact.email}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => loadMessages(selectedContact._id)}
                      className="btn-sm-icon"
                      style={{ background: 'var(--primary-light)', color: 'var(--primary)', border: 'none' }}
                      title="Refresh"
                    >
                      <i className="bi bi-arrow-clockwise"></i>
                    </button>
                  </div>

                  {/* Messages */}
                  <div style={{ flex: 1, overflowY: 'auto', padding: '20px 20px 8px', background: '#f8fafc' }}>
                    {loadingMsgs && messages.length === 0 ? (
                      <div style={{ textAlign: 'center', paddingTop: 48 }}>
                        <div className="spinner-border" style={{ color: 'var(--primary)', width: 28, height: 28, borderWidth: 3 }}></div>
                      </div>
                    ) : messages.length === 0 ? (
                      <div style={{ textAlign: 'center', paddingTop: 60, color: 'var(--text-light)', fontSize: '.85rem' }}>
                        <i className="bi bi-chat-dots" style={{ fontSize: '2.5rem', display: 'block', marginBottom: 10, color: 'var(--border)' }}></i>
                        No messages yet. Say hello! 👋
                      </div>
                    ) : messages.map((msg, idx) => {
                      const mine = isMine(msg);
                      const showDate = idx === 0 || new Date(messages[idx - 1].createdAt).toDateString() !== new Date(msg.createdAt).toDateString();
                      return (
                        <React.Fragment key={msg._id}>
                          {showDate && (
                            <div style={{ textAlign: 'center', margin: '12px 0 8px' }}>
                              <span style={{
                                background: 'rgba(0,0,0,0.07)', borderRadius: 20,
                                padding: '3px 12px', fontSize: '.7rem', color: 'var(--text-mid)'
                              }}>
                                {new Date(msg.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                            </div>
                          )}
                          <div style={{
                            display: 'flex', flexDirection: 'column',
                            alignItems: mine ? 'flex-end' : 'flex-start',
                            marginBottom: 8
                          }}>
                            <div style={{
                              maxWidth: '70%', padding: '10px 14px',
                              borderRadius: mine ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                              background: mine ? 'var(--primary)' : '#fff',
                              color: mine ? '#fff' : 'var(--text)',
                              fontSize: '.875rem', lineHeight: 1.5,
                              boxShadow: '0 2px 8px rgba(13,27,42,0.08)',
                              opacity: msg.optimistic ? 0.7 : 1,
                            }}>
                              {msg.attachment ? (
                                <div style={{ minWidth: 200 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                                    <div style={{
                                      width: 40, height: 40, borderRadius: 8,
                                      background: mine ? 'rgba(255,255,255,0.2)' : 'var(--primary-light)',
                                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem'
                                    }}>
                                      <i className="bi bi-file-earmark-pdf-fill"></i>
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div style={{ fontWeight: 700, fontSize: '.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {msg.attachment.name}
                                      </div>
                                      <div style={{ fontSize: '.65rem', opacity: 0.8 }}>
                                        {msg.attachment.fileType?.split('/')[1]?.toUpperCase() || 'DOCUMENT'}
                                      </div>
                                    </div>
                                  </div>
                                  <a
                                    href={`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}${msg.attachment.url}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                      display: 'block', textAlign: 'center',
                                      padding: '6px', borderRadius: 6,
                                      background: mine ? '#fff' : 'var(--primary)',
                                      color: mine ? 'var(--primary)' : '#fff',
                                      fontSize: '.75rem', fontWeight: 700, textDecoration: 'none'
                                    }}
                                  >
                                    <i className="bi bi-download me-1"></i> Download / View
                                  </a>
                                  {msg.text && <div style={{ marginTop: 10, borderTop: mine ? '1px solid rgba(255,255,255,0.2)' : '1px solid var(--border)', paddingTop: 8 }}>{msg.text}</div>}
                                </div>
                              ) : (
                                msg.text
                              )}
                            </div>
                            <div style={{ fontSize: '.65rem', color: 'var(--text-light)', marginTop: 3 }}>
                              {timeLabel(msg.createdAt)}
                              {mine && <i className="bi bi-check2-all ms-1" style={{ color: msg.optimistic ? 'var(--text-light)' : 'var(--primary)' }}></i>}
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    })}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Input */}
                  <form onSubmit={handleSend} style={{
                    padding: '12px 16px', borderTop: '1px solid var(--border)',
                    background: '#fff', display: 'flex', gap: 10, alignItems: 'center'
                  }}>
                    <input
                      type="file"
                      ref={fileInputRef}
                      style={{ display: 'none' }}
                      onChange={handleFileChange}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        width: 40, height: 40, borderRadius: '50%', border: 'none',
                        background: 'var(--primary-light)', color: 'var(--primary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', transition: 'all .2s'
                      }}
                      title="Share Report / File"
                    >
                      <i className="bi bi-paperclip" style={{ fontSize: '1.2rem' }}></i>
                    </button>
                    <input
                      ref={inputRef}
                      type="text"
                      placeholder={`Message ${selectedContact.role === 'doctor' ? `Dr. ${selectedContact.name}` : selectedContact.name}…`}
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      style={{
                        flex: 1, padding: '10px 18px',
                        border: '1.5px solid var(--border)', borderRadius: 24,
                        fontSize: '.875rem', outline: 'none', background: '#f8fafc',
                        transition: 'border-color .2s'
                      }}
                      onFocus={e  => e.target.style.borderColor = 'var(--primary)'}
                      onBlur={e   => e.target.style.borderColor = 'var(--border)'}
                    />
                    <button
                      type="submit"
                      disabled={!input.trim() || sending}
                      style={{
                        width: 44, height: 44, borderRadius: '50%', border: 'none',
                        background: input.trim() ? 'var(--primary)' : 'var(--primary-light)',
                        color: input.trim() ? '#fff' : 'var(--primary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: input.trim() ? 'pointer' : 'not-allowed',
                        fontSize: '1rem', transition: 'all .2s', flexShrink: 0,
                      }}
                    >
                      <i className={`bi ${sending ? 'bi-hourglass-split' : 'bi-send-fill'}`} style={{ marginLeft: sending ? 0 : -1 }}></i>
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
