import React, { useEffect, useContext, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';
import axios from 'axios';

const VideoCall = () => {
  const { id } = useParams();
  const { user, token } = useContext(AuthContext);
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch appointment details to verify
    const fetchAppt = async () => {
      try {
        const res = await axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/appointments', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const appt = res.data.find(a => a._id === id);
        if (!appt) {
          toast.error('Appointment not found or unauthorized');
          navigate(-1);
          return;
        }
        setAppointment(appt);
        setLoading(false);
      } catch (err) {
        console.error(err);
        navigate(-1);
      }
    };
    if (token) fetchAppt();
  }, [id, token, navigate]);

  useEffect(() => {
    if (!appointment || !user) return;

    // Load Jitsi External API script
    const domain = 'meet.jit.si';
    const roomName = `HOPES-Telehealth-${appointment._id}`;
    
    const options = {
      roomName: roomName,
      width: '100%',
      height: '100%',
      parentNode: document.querySelector('#jitsi-container'),
      userInfo: {
        displayName: user.name,
        email: user.email
      },
      configOverwrite: {
        startWithAudioMuted: false,
        disableInviteFunctions: true
      },
      interfaceConfigOverwrite: {
        TOOLBAR_BUTTONS: [
          'microphone', 'camera', 'closedcaptions', 'desktop', 'fullscreen',
          'fodeviceselection', 'hangup', 'profile', 'chat', 'recording',
          'livestreaming', 'etherpad', 'sharedvideo', 'settings', 'raisehand',
          'videoquality', 'filmstrip', 'invite', 'feedback', 'stats', 'shortcuts',
          'tileview', 'videobackgroundblur', 'download', 'help', 'mute-everyone',
          'security'
        ],
      }
    };

    const script = document.createElement('script');
    script.src = `https://${domain}/external_api.js`;
    script.async = true;
    script.onload = () => {
      const api = new window.JitsiMeetExternalAPI(domain, options);
      api.addEventListener('videoConferenceLeft', () => {
        navigate(-1);
      });
    };
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
      const container = document.querySelector('#jitsi-container');
      if (container) container.innerHTML = '';
    };
  }, [appointment, user, navigate]);

  if (loading) {
    return (
      <div className="d-flex align-items-center justify-content-center" style={{height: '100vh', background: '#0d1b2a'}}>
        <div className="text-center text-white">
          <div className="spinner-border mb-3" style={{width: '3rem', height: '3rem'}}></div>
          <h4>Initializing Secure Connection...</h4>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height: '100vh', background: '#000', display: 'flex', flexDirection: 'column' }}>
      {/* Top Bar */}
      <div className="p-3 d-flex align-items-center justify-content-between" style={{background: 'rgba(13,27,42,0.9)', borderBottom: '1px solid rgba(255,255,255,0.1)', zIndex: 10}}>
        <div className="d-flex align-items-center gap-3">
          <div className="doc-avatar" style={{background: 'var(--primary)', color: '#fff', width: 40, height: 40}}>
            <i className="bi bi-camera-video-fill"></i>
          </div>
          <div>
            <div className="text-white fw-bold" style={{fontSize: '0.95rem'}}>Virtual Consultation — {appointment.department}</div>
            <div className="text-muted small">ID: #{appointment._id.slice(-8).toUpperCase()}</div>
          </div>
        </div>
        <button className="btn-danger-custom" style={{padding: '8px 20px'}} onClick={() => navigate(-1)}>
          <i className="bi bi-x-lg me-2"></i> End Session
        </button>
      </div>

      {/* Jitsi Container */}
      <div id="jitsi-container" style={{ flex: 1 }}></div>
    </div>
  );
};

export default VideoCall;
