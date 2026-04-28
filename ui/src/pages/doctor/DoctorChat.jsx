import React, { useState, useRef, useEffect } from 'react';
import Header from '../../components/Header';

const DoctorChat = () => {
  const [contacts, setContacts] = useState([
    { id: 'C1', name: 'Priya Rawat', role: 'Patient', lastMessage: 'Thank you doctor!', time: '10:45 AM', unread: 0, online: true, color: 'var(--primary)' },
    { id: 'C2', name: 'Admin Staff', role: 'Administration', lastMessage: 'Please review the new schedule.', time: '09:30 AM', unread: 2, online: true, color: '#f39c12' },
    { id: 'C3', name: 'Rahul Mehta', role: 'Patient', lastMessage: 'Can I change my medicine?', time: 'Yesterday', unread: 1, online: false, color: '#06d6a0' },
    { id: 'C4', name: 'Dr. S. Kapoor', role: 'Colleague', lastMessage: 'Got it, thanks.', time: 'Monday', unread: 0, online: false, color: '#7c3aed' },
  ]);

  const [selectedContact, setSelectedContact] = useState(contacts[0]);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [chats, setChats] = useState({
    'C1': [
      { id: 1, text: 'Hello doctor, I have been taking the medicine as prescribed.', sender: 'them', time: '10:00 AM' },
      { id: 2, text: 'That is good to hear. How is your blood pressure?', sender: 'me', time: '10:30 AM' },
      { id: 3, text: 'It has normalized now. Thank you doctor!', sender: 'them', time: '10:45 AM' },
    ],
    'C2': [
      { id: 1, text: 'Dr., we have a new admission in ward 4.', sender: 'them', time: '09:15 AM' },
      { id: 2, text: 'Please review the new schedule.', sender: 'them', time: '09:30 AM' },
    ],
    'C3': [
      { id: 1, text: 'Doctor, the new pills are causing slight nausea.', sender: 'them', time: 'Yesterday' },
      { id: 2, text: 'Stop taking them immediately. Visit the clinic tomorrow.', sender: 'me', time: 'Yesterday' },
      { id: 3, text: 'Can I change my medicine?', sender: 'them', time: 'Yesterday' },
    ],
    'C4': [
      { id: 1, text: 'Could you cover my shift this Friday?', sender: 'them', time: 'Monday' },
      { id: 2, text: 'Sure, I can do that.', sender: 'me', time: 'Monday' },
      { id: 3, text: 'Got it, thanks.', sender: 'them', time: 'Monday' },
    ]
  });

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedContact, chats]);

  useEffect(() => {
    let interval;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } else {
      setRecordingTime(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const newMsg = {
      id: Date.now(),
      text: `📎 Attached: ${file.name}`,
      sender: 'me',
      time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
    };

    setChats(prev => ({
      ...prev,
      [selectedContact.id]: [...(prev[selectedContact.id] || []), newMsg]
    }));
    
    e.target.value = null; // reset input
  };

  const handleMicClick = () => {
    if (isRecording) {
      setIsRecording(false);
      const newMsg = {
        id: Date.now(),
        text: `🎤 Voice Message (0:${recordingTime < 10 ? '0'+recordingTime : recordingTime})`,
        sender: 'me',
        time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
      };
      setChats(prev => ({
        ...prev,
        [selectedContact.id]: [...(prev[selectedContact.id] || []), newMsg]
      }));
    } else {
      setIsRecording(true);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!messageInput.trim()) return;

    const newMsg = {
      id: Date.now(),
      text: messageInput,
      sender: 'me',
      time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
    };

    setChats(prev => ({
      ...prev,
      [selectedContact.id]: [...(prev[selectedContact.id] || []), newMsg]
    }));
    
    setMessageInput('');
  };

  const filteredContacts = contacts.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()) || c.role.toLowerCase().includes(searchQuery.toLowerCase()));

  const handleContactSelect = (c) => {
    setSelectedContact(c);
    if (c.unread > 0) {
      setContacts(contacts.map(contact => contact.id === c.id ? { ...contact, unread: 0 } : contact));
    }
  };

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Messages" breadcrumb="Doctor / Chat" />
        <div className="page-body">
          <div className="card-panel overflow-hidden" style={{height: 'calc(100vh - 180px)'}}>
            <div className="row g-0 h-100">
              
              {/* Sidebar */}
              <div className="col-md-4 col-lg-3 border-end h-100 d-flex flex-column bg-light">
                <div className="p-3 border-bottom bg-white">
                  <h6 className="font-heading mb-3" style={{fontWeight: 700}}>Recent Chats</h6>
                  <div className="header-search" style={{width: '100%', minWidth: '100%'}}>
                    <i className="bi bi-search"></i>
                    <input type="text" placeholder="Search contacts..." style={{width:'100%',paddingLeft:'36px',border:'1.5px solid var(--border)',borderRadius:'20px',paddingTop:'8px',paddingBottom:'8px',fontSize:'.85rem',outline:'none', background: '#f8fafc'}} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                  </div>
                </div>
                
                <div className="flex-grow-1 overflow-auto p-2">
                  {filteredContacts.map(c => (
                    <div 
                      key={c.id} 
                      className="d-flex align-items-center p-3 mb-1 position-relative" 
                      style={{borderRadius: '12px', cursor: 'pointer', background: selectedContact?.id === c.id ? '#e8f0fe' : 'transparent', transition: 'all 0.2s'}}
                      onClick={() => handleContactSelect(c)}
                    >
                      <div className="position-relative me-3">
                        <div className="doc-avatar" style={{background: c.color, width: '45px', height: '45px', fontSize: '1rem', color: '#fff'}}>
                          {c.name.split(' ').map(w=>w[0]).join('').slice(0,2)}
                        </div>
                        {c.online && <span className="position-absolute bottom-0 end-0 rounded-circle border border-2 border-white" style={{width: '12px', height: '12px', background: '#06d6a0', right: '-2px'}}></span>}
                      </div>
                      <div className="flex-grow-1 min-w-0">
                        <div className="d-flex justify-content-between align-items-baseline mb-1">
                          <div style={{fontWeight: 600, fontSize: '0.9rem', color: selectedContact?.id === c.id ? 'var(--primary)' : 'inherit', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{c.name}</div>
                          <div className="text-muted" style={{fontSize: '0.7rem'}}>{c.time}</div>
                        </div>
                        <div className="d-flex justify-content-between align-items-center">
                          <div className="text-sub text-truncate" style={{fontSize: '0.8rem', maxWidth: '140px', fontWeight: c.unread > 0 ? 600 : 400, color: c.unread > 0 ? 'var(--text)' : 'var(--text-light)'}}>{c.lastMessage}</div>
                          {c.unread > 0 && <span className="badge bg-danger rounded-pill" style={{fontSize: '0.65rem'}}>{c.unread}</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                  {filteredContacts.length === 0 && <div className="text-center text-muted p-4" style={{fontSize: '0.85rem'}}>No contacts found</div>}
                </div>
              </div>

              {/* Chat Area */}
              <div className="col-md-8 col-lg-9 h-100 d-flex flex-column bg-white">
                {selectedContact ? (
                  <>
                    {/* Chat Header */}
                    <div className="p-3 border-bottom d-flex align-items-center justify-content-between shadow-sm" style={{zIndex: 10}}>
                      <div className="d-flex align-items-center">
                        <div className="position-relative me-3">
                          <div className="doc-avatar" style={{background: selectedContact.color, width: '40px', height: '40px', fontSize: '0.9rem', color: '#fff'}}>
                            {selectedContact.name.split(' ').map(w=>w[0]).join('').slice(0,2)}
                          </div>
                        </div>
                        <div>
                          <h6 className="font-heading mb-0" style={{fontWeight: 700}}>{selectedContact.name}</h6>
                          <div style={{fontSize: '0.75rem', color: selectedContact.online ? '#059669' : 'var(--text-light)', fontWeight: selectedContact.online ? 600 : 400}}>
                            {selectedContact.online ? 'Online' : 'Offline'} • {selectedContact.role}
                          </div>
                        </div>
                      </div>
                      <div className="d-flex gap-2">
                        <button className="btn-sm-icon edit"><i className="bi bi-search"></i></button>
                        <button className="btn-sm-icon view-btn"><i className="bi bi-camera-video-fill"></i></button>
                        <button className="btn-sm-icon"><i className="bi bi-three-dots-vertical"></i></button>
                      </div>
                    </div>

                    {/* Messages Container */}
                    <div className="flex-grow-1 p-4 overflow-auto" style={{background: '#f8fafc'}}>
                      {chats[selectedContact.id]?.length > 0 ? (
                        chats[selectedContact.id].map((msg, index) => {
                          const isMe = msg.sender === 'me';
                          return (
                            <div key={msg.id} className={`d-flex flex-column mb-3 ${isMe ? 'align-items-end' : 'align-items-start'}`}>
                              <div 
                                className="p-3 shadow-sm" 
                                style={{
                                  maxWidth: '75%', 
                                  background: isMe ? 'var(--primary)' : '#fff', 
                                  color: isMe ? '#fff' : 'var(--text)',
                                  borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                                  fontSize: '0.9rem',
                                  lineHeight: '1.5'
                                }}
                              >
                                {msg.text}
                              </div>
                              <div className="text-muted mt-1" style={{fontSize: '0.7rem'}}>
                                {msg.time} {isMe && <i className="bi bi-check2-all text-primary ms-1"></i>}
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="h-100 d-flex flex-column align-items-center justify-content-center text-muted">
                          <div style={{fontSize: '3rem', opacity: 0.2}}><i className="bi bi-chat-dots"></i></div>
                          <div className="mt-2" style={{fontSize: '0.9rem'}}>No messages yet. Say hello!</div>
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className="p-3 border-top bg-white">
                      <input type="file" ref={fileInputRef} style={{display: 'none'}} onChange={handleFileUpload} />
                      <form onSubmit={handleSendMessage} className="d-flex align-items-center gap-2">
                        <button type="button" className="btn-sm-icon edit border-0 bg-light" title="Attach file" onClick={() => fileInputRef.current?.click()}><i className="bi bi-paperclip"></i></button>
                        
                        {isRecording ? (
                          <div className="flex-grow-1 d-flex align-items-center px-3" style={{borderRadius: '24px', height: '42px', background: '#fee2e2', border: '1px solid #fca5a5', color: '#dc2626'}}>
                            <span className="spinner-grow spinner-grow-sm me-2 text-danger" role="status"></span>
                            Recording... 0:{recordingTime < 10 ? '0'+recordingTime : recordingTime}
                          </div>
                        ) : (
                          <input 
                            type="text" 
                            className="form-control-custom flex-grow-1" 
                            placeholder="Type your message here..." 
                            style={{borderRadius: '24px', padding: '10px 20px', background: '#f8fafc', border: '1px solid var(--border)'}}
                            value={messageInput}
                            onChange={e => setMessageInput(e.target.value)}
                          />
                        )}

                        <button type="button" className="btn-sm-icon border-0" style={{background: isRecording ? '#fee2e2' : 'var(--bg-light)', color: isRecording ? '#dc2626' : 'var(--text-light)'}} title="Voice note" onClick={handleMicClick}>
                          <i className="bi bi-mic"></i>
                        </button>

                        {!isRecording && (
                          <button type="submit" className="btn-primary-custom rounded-circle p-0 d-flex align-items-center justify-content-center" style={{width: '45px', height: '45px', minWidth: '45px'}} disabled={!messageInput.trim()}>
                            <i className="bi bi-send-fill" style={{marginLeft: '-2px'}}></i>
                          </button>
                        )}
                      </form>
                    </div>
                  </>
                ) : (
                  <div className="h-100 d-flex flex-column align-items-center justify-content-center text-muted bg-light">
                    <div style={{fontSize: '5rem', color: 'var(--border)'}}><i className="bi bi-chat-square-text"></i></div>
                    <div className="mt-3 font-heading" style={{fontSize: '1.2rem'}}>HOPES Secure Messaging</div>
                    <p className="mt-2" style={{fontSize: '0.9rem'}}>Select a conversation from the left to start messaging.</p>
                  </div>
                )}
              </div>
              
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorChat;
