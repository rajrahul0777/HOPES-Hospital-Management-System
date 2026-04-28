const express = require('express');
const router  = express.Router();
const User    = require('../models/User');
const Appointment = require('../models/Appointment');
const Invoice = require('../models/Invoice');
const Feedback = require('../models/Feedback');
const authMiddleware = require('../middleware/authMiddleware');

// ─── DOCTORS STATS ───────────────────────────────────────────────────────────

// @route   GET api/admin/doctors/stats
// @desc    Get aggregate stats for doctors management page
// @access  Private (Admin Only)
router.get('/doctors/stats', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const totalDoctors = await User.countDocuments({ role: 'doctor' });
    const activeDoctors = await User.countDocuments({ role: 'doctor', status: 'Active' });
    
    // Calculate Average Rating from Feedback
    const feedbacks = await Feedback.find();
    let avgRating = 0;
    if (feedbacks.length > 0) {
      const sum = feedbacks.reduce((acc, f) => acc + f.rating, 0);
      avgRating = (sum / feedbacks.length).toFixed(1);
    } else {
      avgRating = "0.0";
    }

    res.json({
      totalDoctors,
      activeDoctors,
      avgRating
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/admin/stats
// @desc    Get aggregate stats for admin dashboard
// @access  Private (Admin Only)
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const totalDoctors = await User.countDocuments({ role: 'doctor' });
    const totalPatients = await User.countDocuments({ role: 'patient' });
    const totalAdmins = await User.countDocuments({ role: 'admin' });
    const totalAppointments = await Appointment.countDocuments();
    const completedAppointments = await Appointment.countDocuments({ status: 'Completed' });
    const cancelledAppointments = await Appointment.countDocuments({ status: 'Cancelled' });
    
    // Get unique departments from users (doctors)
    const departments = await User.distinct('department', { role: 'doctor', department: { $ne: null } });

    // Calculate Hospital Health Metrics
    const feedbacks = await Feedback.find();
    let patientSatisfaction = 5.0; // Default
    if (feedbacks.length > 0) {
      const sum = feedbacks.reduce((acc, f) => acc + f.rating, 0);
      patientSatisfaction = (sum / feedbacks.length).toFixed(1);
    }

    const activeDoctors = await User.countDocuments({ role: 'doctor', status: 'Active' });
    const staffAttendance = totalDoctors > 0 ? Math.round((activeDoctors / totalDoctors) * 100) : 100;
    
    // Simple heuristic for overall health: weighted avg of satisfaction and appointment success rate
    const successRate = totalAppointments > 0 ? ((totalAppointments - cancelledAppointments) / totalAppointments) * 100 : 100;
    const overallHealth = Math.round(( (patientSatisfaction / 5) * 100 * 0.4 ) + (successRate * 0.4) + (staffAttendance * 0.2));

    // Calculate Real Revenue
    const paidInvoices = await Invoice.find({ status: 'Paid' });
    const totalRevenue = paidInvoices.reduce((sum, inv) => sum + inv.amount, 0);

    // Calculate Real Trend (Recent 7 days vs Prior 7 days)
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const recentApptsCount = await Appointment.countDocuments({ createdAt: { $gte: sevenDaysAgo } });
    const olderApptsCount = await Appointment.countDocuments({ createdAt: { $gte: fourteenDaysAgo, $lt: sevenDaysAgo } });

    let calculatedTrend = '+0%';
    if (olderApptsCount === 0 && recentApptsCount > 0) {
      calculatedTrend = '+100%';
    } else if (olderApptsCount > 0) {
      const diff = ((recentApptsCount - olderApptsCount) / olderApptsCount) * 100;
      calculatedTrend = diff > 0 ? `+${diff.toFixed(1)}%` : `${diff.toFixed(1)}%`;
    }

    res.json({
      doctors: totalDoctors,
      patients: totalPatients,
      admins: totalAdmins,
      appointments: totalAppointments,
      departments: departments.length,
      revenue: totalRevenue,
      hospitalHealth: {
        overall: overallHealth,
        satisfaction: patientSatisfaction,
        attendance: staffAttendance,
        trend: calculatedTrend
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/admin/billing/stats
// @desc    Get billing stats (Total Collected, Pending)
// @access  Private (Admin Only)
router.get('/billing/stats', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const totalInvoices = await Invoice.countDocuments();
    const paidInvoices = await Invoice.find({ status: 'Paid' });
    const pendingInvoices = await Invoice.find({ status: { $in: ['Pending', 'Overdue'] } });

    const totalCollected = paidInvoices.reduce((sum, inv) => sum + inv.amount, 0);
    const pendingPayments = pendingInvoices.reduce((sum, inv) => sum + inv.amount, 0);

    res.json({
      totalInvoices,
      totalCollected,
      pendingPayments
    });
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// @route   GET api/admin/billing/invoices
// @desc    Get all invoices
// @access  Private (Admin Only)
router.get('/billing/invoices', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    const invoices = await Invoice.find().sort({ createdAt: -1 });
    res.json(invoices);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// @route   POST api/admin/billing/invoices
// @desc    Create a new invoice
// @access  Private (Admin Only)
router.post('/billing/invoices', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { patientName, amount, type, status } = req.body;
    
    const count = await Invoice.countDocuments();
    const invoiceId = `INV-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;

    const newInvoice = new Invoice({ invoiceId, patientName, amount, type, status });
    await newInvoice.save();
    res.status(201).json(newInvoice);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// @route   PUT api/admin/billing/invoices/:id
// @desc    Update invoice status
// @access  Private (Admin Only)
router.put('/billing/invoices/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { status } = req.body;
    const invoice = await Invoice.findByIdAndUpdate(req.params.id, { status }, { new: true });
    res.json(invoice);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// @route   DELETE api/admin/billing/invoices/:id
// @desc    Delete an invoice
// @access  Private (Admin Only)
router.delete('/billing/invoices/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    await Invoice.findByIdAndDelete(req.params.id);
    res.json({ message: 'Invoice deleted' });
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// ─── DEPARTMENTS ──────────────────────────────────────────────────────────────

// @route   GET api/admin/departments
// @desc    Get all departments with live doctor & patient counts
// @access  Private (Admin Only)
router.get('/departments', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    // All unique departments from doctors
    const deptNames = await User.distinct('department', { role: 'doctor', department: { $ne: null } });

    const results = await Promise.all(deptNames.map(async (deptName, idx) => {
      const doctorsCount = await User.countDocuments({ role: 'doctor', department: deptName });
      const uniquePatients = await Appointment.distinct('patient', { department: deptName });
      // Find the most senior doctor as head
      const headDoc = await User.findOne({ role: 'doctor', department: deptName }).sort({ createdAt: 1 });

      return {
        id: `DEP-${String(idx + 1).padStart(2, '0')}`,
        name: deptName,
        head: headDoc ? `Dr. ${headDoc.name}` : 'TBD',
        doctorsCount,
        patientsCount: uniquePatients.length,
        status: 'Active'
      };
    }));

    res.json(results);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// ─── USERS ───────────────────────────────────────────────────────────────────

// @route   GET api/admin/users
// @desc    Get all users — supports optional ?role= filter
// @access  Private (Admin Only)
router.get('/users', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { role } = req.query; // optional ?role=doctor|patient|admin
    const filter = role ? { role } : {};
    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/admin/users
// @desc    Create a new staff user (Admin or Doctor)
// @access  Private (Admin Only)
router.post('/users', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { name, email, password, role, department, phone } = req.body;

    if (!['admin', 'doctor'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role for staff creation' });
    }

    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: 'User already exists' });
    }

    user = new User({
      name,
      email,
      password,
      role,
      phone,
      ...(role === 'doctor' && department ? { department } : {})
    });

    await user.save();
    res.status(201).json({ message: `${role} created successfully`, user: { id: user._id, name, email, role, department } });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   DELETE api/admin/users/:id
// @desc    Delete a user
// @access  Private (Admin Only)
router.delete('/users/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT api/admin/users/:id
// @desc    Update user details (name, email, department, status)
// @access  Private (Admin Only)
router.put('/users/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { name, email, department, status, phone } = req.body;
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, department, status, phone },
      { new: true }
    ).select('-password');
    if (!updated) return res.status(404).json({ message: 'User not found' });
    res.json(updated);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PATCH api/admin/users/:id/toggle-access
// @desc    Toggle doctor's login access (block / unblock)
// @access  Private (Admin Only)
router.patch('/users/:id/toggle-access', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role !== 'doctor') {
      return res.status(400).json({ message: 'Access control only applies to doctors' });
    }

    user.accessBlocked = !user.accessBlocked;
    await user.save();

    res.json({
      message: user.accessBlocked
        ? `Dr. ${user.name}'s access has been BLOCKED`
        : `Dr. ${user.name}'s access has been RESTORED`,
      accessBlocked: user.accessBlocked,
      userId: user._id
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
