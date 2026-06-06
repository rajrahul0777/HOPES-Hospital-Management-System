import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import CountUpModule from 'react-countup';
const CountUp = CountUpModule.default || CountUpModule;
import Header from '../../components/Header';
import { AuthContext } from '../../context/AuthContext';

const AdminBilling = () => {
  const { token } = useContext(AuthContext);
  const [invoices, setInvoices] = useState([]);
  const [stats, setStats] = useState({
    totalInvoices: 0,
    totalCollected: 0,
    pendingPayments: 0
  });
  const [loading, setLoading] = useState(true);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  
  const [newInvoice, setNewInvoice] = useState({ patient: '', amount: '', type: 'Consultation', status: 'Pending' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, invoicesRes] = await Promise.all([
        axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/admin/billing/stats', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/admin/billing/invoices', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setStats(statsRes.data);
      setInvoices(invoicesRes.data);
    } catch (err) {
      console.error('Failed to fetch billing data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchData();
  }, [token]);

  const handleAddInvoice = async (e) => {
    e.preventDefault();
    if (!newInvoice.patient || !newInvoice.amount) return toast.warn("Fill required fields");
    
    try {
      await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/admin/billing/invoices', {
        patientName: newInvoice.patient,
        amount: Number(newInvoice.amount),
        type: newInvoice.type,
        status: newInvoice.status
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setShowAddModal(false);
      setNewInvoice({ patient: '', amount: '', type: 'Consultation', status: 'Pending' });
      toast.success("Invoice generated successfully!");
      fetchData(); // Refresh list and stats
    } catch (err) {
      toast.error("Failed to generate invoice");
    }
  };

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/admin/billing/invoices/${id}`, 
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchData(); // Refresh to update stats and list
      toast.success(`Status updated to ${newStatus}`);
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  const handleDelete = async (id) => {
    if (!id) return toast.error("Error: Invalid Invoice ID");
    if(window.confirm('Are you sure you want to delete this invoice?')) {
      try {
        await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/admin/billing/invoices/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Invoice deleted successfully!");
        fetchData(); 
      } catch (err) {
        console.error("Delete error:", err.response || err);
        toast.error(`Failed to delete invoice: ${err.response?.data?.message || err.message}`);
      }
    }
  };

  const handleViewInvoice = (inv) => {
    setSelectedInvoice(inv);
    setShowViewModal(true);
  };

  const handleExport = () => {
    const headers = ['Invoice ID', 'Patient Name', 'Date', 'Type', 'Amount (INR)', 'Status'];
    const csvRows = [headers.join(',')];
    
    invoices.forEach(inv => {
      csvRows.push([
        inv.invoiceId,
        `"${inv.patientName}"`,
        `"${new Date(inv.date).toLocaleDateString()}"`,
        inv.type,
        inv.amount,
        inv.status
      ].join(','));
    });
    
    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `HOPES_Invoices_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-wrapper">
      <div className="main-content">
        <Header title="Billing & Invoices" breadcrumb="Admin / Billing" />
        <div className="page-body">
          
          <div className="row g-3 mb-4">
            <div className="col-xl-4 col-md-6">
              <div className="stat-card" style={{'--c':'#1a73e8','--ib':'#e8f0fe'}}>
                <div className="icon-wrap"><i className="bi bi-receipt-cutoff"></i></div>
                <div className="value">{loading ? '...' : <CountUp end={stats.totalInvoices} duration={1.5} />}</div><div className="label">Total Invoices</div>
              </div>
            </div>
            <div className="col-xl-4 col-md-6">
              <div className="stat-card" style={{'--c':'#06d6a0','--ib':'#d1fae5'}}>
                <div className="icon-wrap"><i className="bi bi-cash-stack"></i></div>
                <div className="value">₹ {loading ? '...' : <CountUp end={stats.totalCollected} separator="," duration={1.5} />}</div><div className="label">Total Collected</div>
              </div>
            </div>
            <div className="col-xl-4 col-md-6">
              <div className="stat-card" style={{'--c':'#e74c3c','--ib':'#fee2e2'}}>
                <div className="icon-wrap"><i className="bi bi-clock-history"></i></div>
                <div className="value">₹ {loading ? '...' : <CountUp end={stats.pendingPayments} separator="," duration={1.5} />}</div><div className="label">Pending Payments</div>
              </div>
            </div>
          </div>

          <div className="card-panel">
            <div className="d-flex align-items-center justify-content-between p-3 pb-0 mb-3 border-bottom pb-3">
              <h5 className="font-heading m-0" style={{fontWeight: 700}}>Recent Invoices</h5>
              <div className="d-flex gap-2">
                <button className="btn-outline-custom" onClick={handleExport}><i className="bi bi-download"></i> Export CSV</button>
                <button className="btn-primary-custom" onClick={() => setShowAddModal(true)}><i className="bi bi-plus-lg"></i> Generate Invoice</button>
              </div>
            </div>
            
            <div className="p-3 pt-0" style={{overflowX: 'auto'}}>
              <table className="table-custom">
                <thead>
                  <tr><th>Invoice ID</th><th>Patient Name</th><th>Date</th><th>Type</th><th>Amount</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {invoices.map((inv, i) => (
                    <tr key={inv._id || i}>
                      <td style={{fontWeight: 600, color: 'var(--primary)'}}>{inv.invoiceId}</td>
                      <td style={{fontWeight: 600}}>{inv.patientName}</td>
                      <td>{new Date(inv.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                      <td><span className="pill-tag pill-blue">{inv.type}</span></td>
                      <td style={{fontWeight: 700}}>₹ {inv.amount.toLocaleString('en-IN')}</td>
                      <td>
                        <span className={`badge-status ${inv.status === 'Paid' ? 'badge-confirmed' : inv.status === 'Pending' ? 'badge-pending' : 'badge-cancelled'}`}>
                          {inv.status}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex gap-1">
                          {inv.status !== 'Paid' && (
                            <button 
                              className="btn-sm-icon" 
                              style={{background: '#d1fae5', color: '#059669', border: 'none'}} 
                              title="Mark as Paid" 
                              onClick={(e) => { e.stopPropagation(); handleUpdateStatus(inv._id, 'Paid'); }}
                            >
                              <i className="bi bi-check-circle-fill"></i>
                            </button>
                          )}
                          <button 
                            className="btn-sm-icon del" 
                            title="Delete" 
                            style={{ cursor: 'pointer', zIndex: 10 }}
                            onClick={(e) => { 
                              e.stopPropagation(); 
                              console.log("Deleting:", inv._id); 
                              handleDelete(inv._id); 
                            }}
                          >
                            <i className="bi bi-trash-fill"></i>
                          </button>
                          <button 
                            className="btn-sm-icon view-btn" 
                            title="View Invoice" 
                            onClick={(e) => { e.stopPropagation(); handleViewInvoice(inv); }}
                          >
                            <i className="bi bi-file-earmark-text"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {invoices.length === 0 && !loading && <tr><td colSpan="7" className="text-center py-4 text-muted">No invoices found</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light pb-2 pt-4 px-4">
                <h5 className="modal-title font-heading" style={{ fontWeight: 700 }}>Generate Invoice</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddModal(false)}></button>
              </div>
              <form onSubmit={handleAddInvoice}>
                <div className="modal-body px-4 pb-4 pt-3 row g-3">
                  <div className="col-md-12"><label className="form-label-custom">Patient Name</label><input type="text" className="form-control-custom w-100" required value={newInvoice.patient} onChange={e=>setNewInvoice({...newInvoice, patient: e.target.value})} placeholder="e.g. Ramesh Kumar" /></div>
                  <div className="col-md-6"><label className="form-label-custom">Amount (₹)</label><input type="number" className="form-control-custom w-100" required value={newInvoice.amount} onChange={e=>setNewInvoice({...newInvoice, amount: e.target.value})} placeholder="e.g. 1500" /></div>
                  <div className="col-md-6"><label className="form-label-custom">Service Type</label>
                    <select className="form-control-custom w-100" value={newInvoice.type} onChange={e=>setNewInvoice({...newInvoice, type: e.target.value})}>
                      <option>Consultation</option><option>Surgery</option><option>Lab Test</option><option>Pharmacy</option>
                    </select>
                  </div>
                  <div className="col-md-12"><label className="form-label-custom">Status</label>
                    <select className="form-control-custom w-100" value={newInvoice.status} onChange={e=>setNewInvoice({...newInvoice, status: e.target.value})}>
                      <option>Pending</option><option>Paid</option><option>Overdue</option>
                    </select>
                  </div>
                  <div className="col-md-12 d-flex gap-2 mt-4">
                    <button type="button" className="btn-outline-custom flex-grow-1" style={{justifyContent: 'center'}} onClick={() => setShowAddModal(false)}>Cancel</button>
                    <button type="submit" className="btn-primary-custom flex-grow-1" style={{justifyContent: 'center'}}>Generate</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* View Invoice Modal */}
      {showViewModal && selectedInvoice && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
              <div className="modal-header border-0 bg-light pb-2 pt-4 px-4">
                <h5 className="modal-title font-heading" style={{ fontWeight: 700 }}>Invoice Details</h5>
                <button type="button" className="btn-close" onClick={() => setShowViewModal(false)}></button>
              </div>
              <div className="modal-body px-4 pb-4 pt-4">
                <div className="text-center mb-4">
                  <div className="mb-2"><i className="bi bi-hospital" style={{fontSize: '2rem', color: 'var(--primary)'}}></i></div>
                  <h4 className="font-heading m-0" style={{fontWeight: 700}}>HOPES Hospital</h4>
                  <div className="text-muted" style={{fontSize: '0.85rem'}}>123 Health Avenue, City</div>
                </div>

                <div className="d-flex justify-content-between mb-4 pb-3 border-bottom">
                  <div>
                    <div className="text-muted" style={{fontSize: '0.8rem'}}>Billed To</div>
                    <div style={{fontWeight: 600}}>{selectedInvoice.patientName}</div>
                  </div>
                  <div className="text-end">
                    <div className="text-muted" style={{fontSize: '0.8rem'}}>Invoice No.</div>
                    <div style={{fontWeight: 600}}>{selectedInvoice.invoiceId}</div>
                    <div className="text-muted mt-1" style={{fontSize: '0.8rem'}}>Date: {new Date(selectedInvoice.date).toLocaleDateString()}</div>
                  </div>
                </div>

                <div className="mb-4">
                  <div className="d-flex justify-content-between mb-2">
                    <span className="text-muted">Service Type</span>
                    <span style={{fontWeight: 600}}>{selectedInvoice.type}</span>
                  </div>
                  <div className="d-flex justify-content-between mb-2">
                    <span className="text-muted">Amount</span>
                    <span style={{fontWeight: 600}}>₹ {selectedInvoice.amount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="d-flex justify-content-between mb-2 pb-2 border-bottom">
                    <span className="text-muted">Tax (0%)</span>
                    <span style={{fontWeight: 600}}>₹ 0</span>
                  </div>
                  <div className="d-flex justify-content-between mt-2 pt-1">
                    <span style={{fontWeight: 700, fontSize: '1.1rem'}}>Total</span>
                    <span style={{fontWeight: 700, fontSize: '1.1rem', color: 'var(--primary)'}}>₹ {selectedInvoice.amount.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="text-center">
                  <div className="mb-3">
                    <span className={`badge-status ${selectedInvoice.status === 'Paid' ? 'badge-confirmed' : selectedInvoice.status === 'Pending' ? 'badge-pending' : 'badge-cancelled'}`}>
                      Status: {selectedInvoice.status}
                    </span>
                  </div>
                  <button className="btn-primary-custom w-100" style={{justifyContent: 'center'}} onClick={() => window.print()}><i className="bi bi-printer"></i> Print Invoice</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default AdminBilling;
