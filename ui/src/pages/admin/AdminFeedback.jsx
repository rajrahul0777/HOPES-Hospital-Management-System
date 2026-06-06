import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import Header from '../../components/Header';
import { AuthContext } from '../../context/AuthContext';

const AdminFeedback = () => {
  const { token } = useContext(AuthContext);
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFeedback = async () => {
    try {
      const res = await axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/feedback', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFeedbacks(res.data);
    } catch (err) {
      console.error('Failed to fetch feedback', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchFeedback();
  }, [token]);

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Patient Feedback" breadcrumb="Admin / Feedback" />
        
        <div className="page-body">
          <div className="card-panel">
            <div className="p-4 border-bottom">
              <h5 className="font-heading m-0" style={{fontWeight: 800}}>Service Reviews & Ratings</h5>
              <p className="text-sub m-0">View all feedback submitted by patients for our medical staff.</p>
            </div>

            <div className="p-4">
              {loading ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary"></div>
                  <div className="mt-2 text-sub">Loading reviews...</div>
                </div>
              ) : feedbacks.length === 0 ? (
                <div className="text-center py-5">
                  <i className="bi bi-star text-muted" style={{fontSize: '3rem'}}></i>
                  <div className="mt-3 text-sub">No feedback entries found yet.</div>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table-custom">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Patient</th>
                        <th>Doctor</th>
                        <th>Department</th>
                        <th>Rating</th>
                        <th>Comment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {feedbacks.map(f => (
                        <tr key={f._id} className="fade-up">
                          <td style={{fontSize: '.82rem', whiteSpace: 'nowrap'}}>
                            {new Date(f.createdAt).toLocaleDateString()}
                          </td>
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              <div className="doc-avatar" style={{width: 32, height: 32}}>{f.patient?.name?.[0] || 'P'}</div>
                              <div>
                                <div className="fw-700" style={{fontSize: '.85rem'}}>{f.patient?.name}</div>
                                <div className="text-sub" style={{fontSize: '.72rem'}}>{f.patient?.email}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="fw-700" style={{fontSize: '.85rem'}}>Dr. {f.doctor?.name}</div>
                          </td>
                          <td>
                            <span className="pill-tag pill-blue" style={{fontSize: '.72rem'}}>{f.doctor?.department || 'OPD'}</span>
                          </td>
                          <td>
                            <div className="d-flex align-items-center gap-1">
                              {[1,2,3,4,5].map(s => (
                                <i key={s} className={`bi bi-star${s <= f.rating ? '-fill' : ''}`} style={{color: s <= f.rating ? '#f39c12' : '#e2e8f0', fontSize: '.8rem'}}></i>
                              ))}
                              <span className="ms-1 fw-800" style={{fontSize: '.85rem'}}>{f.rating}</span>
                            </div>
                          </td>
                          <td>
                            <div style={{maxWidth: '300px', fontSize: '.82rem', color: 'var(--text-mid)', lineHeight: 1.4}}>
                              {f.comment || <em className="text-muted">No comments provided</em>}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminFeedback;
