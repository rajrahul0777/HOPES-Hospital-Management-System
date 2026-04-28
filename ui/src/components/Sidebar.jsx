import React, { useContext } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

/* ── Nav config per role ── */
const NAV = {
  admin: [
    {
      section: 'Overview',
      links: [
        { to: '/admin',              icon: 'bi-grid-fill',             label: 'Dashboard'     },
      ]
    },
    {
      section: 'Management',
      links: [
        { to: '/admin/appointments', icon: 'bi-calendar-check-fill',   label: 'Appointments'  },
        { to: '/admin/schedule',     icon: 'bi-calendar3',             label: 'Schedules'     },
        { to: '/admin/users',        icon: 'bi-people-fill',           label: 'Users'         },
        { to: '/admin/doctors',      icon: 'bi-person-badge-fill',     label: 'Doctors'       },
        { to: '/admin/departments',  icon: 'bi-building-fill',         label: 'Departments'   },
        { to: '/admin/feedback',     icon: 'bi-star-fill',             label: 'Patient Feedback' },
        { to: '/admin/enquiries',    icon: 'bi-envelope-paper-fill',   label: 'Patient Enquiries' },
      ]
    },
    {
      section: 'Finance',
      links: [
        { to: '/admin/billing',      icon: 'bi-receipt-cutoff',        label: 'Billing'       },
      ]
    },
    {
      section: 'Account',
      links: [
        { to: '/admin/profile',      icon: 'bi-person-circle',         label: 'My Profile'    },
      ]
    },
  ],
  doctor: [
    {
      section: 'Overview',
      links: [
        { to: '/doctor',             icon: 'bi-grid-fill',             label: 'Dashboard'     },
      ]
    },
    {
      section: 'Clinical',
      links: [
        { to: '/doctor/appointments',icon: 'bi-calendar-check-fill',   label: 'Appointments'  },
        { to: '/doctor/schedule',    icon: 'bi-clock-fill',            label: 'My Schedule'   },
        { to: '/doctor/prescriptions',icon:'bi-file-medical-fill',     label: 'Prescriptions' },
      ]
    },
    {
      section: 'Communication',
      links: [
        { to: '/doctor/chat',        icon: 'bi-chat-dots-fill',        label: 'Chat'          },
      ]
    },
    {
      section: 'Account',
      links: [
        { to: '/doctor/profile',     icon: 'bi-person-circle',         label: 'My Profile'    },
      ]
    },
  ],
  patient: [
    {
      section: 'Overview',
      links: [
        { to: '/patient',            icon: 'bi-grid-fill',             label: 'Dashboard'     },
      ]
    },
    {
      section: 'Appointments',
      links: [
        { to: '/patient/book-appointment', icon: 'bi-calendar-plus-fill', label: 'Book Appointment' },
        { to: '/patient/appointments',     icon: 'bi-calendar-check-fill', label: 'My Appointments'  },
      ]
    },
    {
      section: 'Health Records',
      links: [
        { to: '/patient/prescriptions', icon: 'bi-file-medical-fill',  label: 'Prescriptions' },
        { to: '/patient/chat',          icon: 'bi-chat-dots-fill',     label: 'Chat'          },
      ]
    },
    {
      section: 'Account',
      links: [
        { to: '/patient/profile',    icon: 'bi-person-circle',         label: 'My Profile'    },
      ]
    },
  ],
};

const Sidebar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const role  = user?.role || 'patient';
  const sections = NAV[role] || [];

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : role === 'admin' ? 'AD' : role === 'doctor' ? 'DR' : 'PT';

  const roleLabel = { admin: 'Administrator', doctor: 'Doctor', patient: 'Patient' }[role] || role;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">
          <i className="bi bi-heart-pulse-fill"></i>
        </div>
        <div className="logo-text">HOPES System</div>
        <div className="zone-label">{roleLabel} Portal</div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, paddingTop: 8 }}>
        {sections.map(sec => (
          <div key={sec.section}>
            <div className="sidebar-section-title">{sec.section}</div>
            <ul className="sidebar-nav">
              {sec.links.map(link => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    end={link.to === `/${role}`}
                    className={({ isActive }) => isActive ? 'active' : ''}
                  >
                    <i className={`bi ${link.icon}`}></i>
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer — User + Logout */}
      <div className="sidebar-footer">
        <div className="user-mini mb-3">
          <div className="avatar">{initials}</div>
          <div className="info">
            <div className="name">{user?.name || 'User'}</div>
            <div className="role">{user?.email || roleLabel}</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          style={{
            width: '100%', padding: '9px 14px',
            background: 'rgba(231,76,60,0.12)',
            border: '1px solid rgba(231,76,60,0.25)',
            borderRadius: 9, color: '#e74c3c',
            fontSize: '.82rem', fontWeight: 600,
            cursor: 'pointer', display: 'flex',
            alignItems: 'center', gap: 8,
            transition: 'all .2s',
          }}
          onMouseOver={e => e.currentTarget.style.background = 'rgba(231,76,60,0.22)'}
          onMouseOut={e  => e.currentTarget.style.background = 'rgba(231,76,60,0.12)'}
        >
          <i className="bi bi-box-arrow-left"></i>
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
