import React, { useContext } from 'react';
import Header from '../components/Header';
import { AuthContext } from '../context/AuthContext';

const Placeholder = ({ title }) => {
  const { user } = useContext(AuthContext);
  
  const getBreadcrumb = () => {
    if (!user) return title;
    return `${user.role.charAt(0).toUpperCase() + user.role.slice(1)} / ${title}`;
  };

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title={title} breadcrumb={getBreadcrumb()} />
        <div className="page-body">
          <div className="card-panel p-5 text-center mt-4">
            <div style={{fontSize: '4rem', color: 'var(--border)'}}><i className="bi bi-tools"></i></div>
            <h4 className="text-muted mt-3 mb-2">{title}</h4>
            <p className="text-sub">This page is currently under construction. We are working on migrating it.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Placeholder;
