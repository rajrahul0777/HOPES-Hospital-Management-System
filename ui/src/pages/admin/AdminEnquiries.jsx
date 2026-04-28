import React, { useState, useEffect } from 'react';
import Header from '../../components/Header';
import Sidebar from '../../components/Sidebar';
import { useNavigate } from 'react-router-dom';

const AdminEnquiries = () => {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchEnquiries();
  }, []);

  const fetchEnquiries = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/enquiries/all');
      const data = await response.json();
      setEnquiries(data);
    } catch (error) {
      console.error('Error fetching enquiries:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const response = await fetch(`http://localhost:5000/api/enquiries/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (response.ok) {
        fetchEnquiries();
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  return (
    <div className="app-wrapper">
      <Sidebar />
      <div className="main-content">
        <Header title="Patient Enquiries" breadcrumb="Admin / Patient Enquiries" />
        <div className="page-body fade-up">
          <div className="card-panel shadow-sm">
            <div className="p-4 bg-white border-bottom d-flex justify-content-between align-items-center">
              <div>
                <h4 className="fw-bold mb-1">Enquiry Management</h4>
                <p className="text-muted small mb-0">Track and respond to patient questions from the landing page.</p>
              </div>
              <span className="badge-status badge-confirmed px-3 py-2">
                {enquiries.length} Enquiries Total
              </span>
            </div>

            <div className="p-0">
              {loading ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary" role="status"></div>
                  <p className="mt-2 text-muted">Loading enquiries...</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-custom mb-0">
                    <thead>
                      <tr>
                        <th className="ps-4">Date</th>
                        <th>Patient Details</th>
                        <th>Contact info</th>
                        <th style={{minWidth: '300px'}}>Message</th>
                        <th>Status</th>
                        <th className="pe-4 text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {enquiries.length > 0 ? enquiries.map((enq) => (
                        <tr key={enq._id}>
                          <td className="ps-4 text-muted small">
                            {new Date(enq.createdAt).toLocaleDateString()}
                          </td>
                          <td>
                            <div className="fw-bold">{enq.name}</div>
                            <div className="text-sub">Ref: {enq._id.slice(-6).toUpperCase()}</div>
                          </td>
                          <td>
                            <div className="d-flex flex-column gap-1">
                              <span className="small text-dark"><i className="bi bi-envelope me-2"></i>{enq.email}</span>
                              <span className="small text-muted"><i className="bi bi-telephone me-2"></i>{enq.phone}</span>
                            </div>
                          </td>
                          <td style={{minWidth: '300px'}}>
                            <div className="text-muted small" style={{lineHeight: '1.5'}}>
                              {enq.message}
                            </div>
                          </td>
                          <td>
                            <span className={`badge-status ${
                              enq.status === 'New' ? 'badge-pending' : 
                              enq.status === 'In Progress' ? 'badge-completed' : 
                              'badge-active'
                            }`}>
                              {enq.status}
                            </span>
                          </td>
                          <td className="pe-4 text-end">
                            <select 
                              className="form-control-custom form-control-sm py-1"
                              style={{width: 'auto', display: 'inline-block', fontSize: '0.75rem'}}
                              value={enq.status}
                              onChange={(e) => updateStatus(enq._id, e.target.value)}
                            >
                              <option value="New">New</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Resolved">Resolved</option>
                            </select>
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan="6" className="text-center py-5 text-muted">No enquiries found</td>
                        </tr>
                      )}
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

export default AdminEnquiries;
