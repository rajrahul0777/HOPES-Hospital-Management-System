const express = require('express');
const router  = express.Router();
const Prescription  = require('../models/Prescription');
const authMiddleware = require('../middleware/authMiddleware');
const { createNotification } = require('../utils/notify');

const User = require('../models/User');

// GET /api/prescriptions/count (doctor stats)
router.get('/count', authMiddleware, async (req, res) => {
  try {
    const count = await Prescription.countDocuments({ doctor: req.user.id });
    res.json({ count });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/prescriptions
// Patient → their own | Doctor → prescriptions in their department | Admin → all
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { role, id, department } = req.user;
    let query = {};
    if (role === 'patient') query = { patient: id };
    if (role === 'doctor')  query = { doctor: id }; // Only see prescriptions created by self

    const rxs = await Prescription.find(query)
      .populate('patient', 'name email')
      .populate('doctor',  'name email')
      .sort({ createdAt: -1 });

    res.json(rxs);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/prescriptions  (doctor creates)
router.post('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'doctor' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only doctors can create prescriptions' });
    }
    const { patient, diagnosis, symptoms, medicines, tests, notes } = req.body;
    
    // Ensure we have doctor's department
    let dept = req.user.department;
    if (!dept && req.user.role === 'doctor') {
      const doc = await User.findById(req.user.id);
      dept = doc.department;
    }

    const rx = new Prescription({
      patient,
      doctor: req.user.id,
      department: dept || 'General',
      diagnosis,
      symptoms,
      medicines,
      tests,
      notes,
    });
    await rx.save();
    const populated = await rx.populate('patient', 'name email');

    // Notify patient in background
    createNotification({
      user: patient,
      title: 'New Prescription Added',
      message: `Dr. ${req.user.name || 'Your doctor'} has added a new prescription for: ${diagnosis}.`,
      type: 'prescription',
      link: `/patient/prescriptions?id=${rx._id}`,
    }).catch(err => console.error('Prescription notification error:', err));

    res.status(201).json(populated);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/prescriptions/:id  (doctor/admin)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const rx = await Prescription.findById(req.params.id);
    if (!rx) return res.status(404).json({ message: 'Prescription not found' });

    // Only creator or admin can delete
    if (req.user.role !== 'admin' && rx.doctor.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized to delete this prescription' });
    }

    await Prescription.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
