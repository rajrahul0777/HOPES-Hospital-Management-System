const express = require('express');
const router = express.Router();
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');

// @route   GET api/doctors
// @desc    Get all doctors
// @access  Private
router.get('/', authMiddleware, async (req, res) => {
  try {
    let selectFields = '-password';
    // If not admin, hide email and phone for privacy
    if (req.user.role !== 'admin') {
      selectFields = '-password -email -phone -address';
    }
    const doctors = await User.find({ role: 'doctor' }).select(selectFields);
    res.json(doctors);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/doctors/department-patients
// @desc    Get patients who have appointments in the doctor's department
// @access  Private (Doctor Only)
const Appointment = require('../models/Appointment');
router.get('/department-patients', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'doctor' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    let query = {};
    if (req.user.role === 'doctor') {
      query = { doctor: req.user.id };
    }
    
    // Find appointments based on query and get unique patients
    const appointments = await Appointment.find(query)
      .populate('patient', 'name _id gender age bloodGroup email phone') // select fields temporarily to filter
      .sort({ createdAt: -1 });

    // Extract unique patients from appointments
    const patientsMap = {};
    appointments.forEach(app => {
      if (app.patient && !patientsMap[app.patient._id]) {
        const patientData = {
          _id: app.patient._id,
          name: app.patient.name,
          gender: app.patient.gender,
          age: app.patient.age,
          bloodGroup: app.patient.bloodGroup,
          lastVisit: new Date(app.date).toLocaleDateString()
        };

        // Only include contact info if admin
        if (req.user.role === 'admin') {
          patientData.email = app.patient.email;
          patientData.phone = app.patient.phone;
        }

        patientsMap[app.patient._id] = patientData;
      }
    });

    res.json(Object.values(patientsMap));
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// @route   GET api/doctors/me
// @desc    Get current doctor's profile & availability
// @access  Private (Doctor Only)
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const doc = await User.findById(req.user.id).select('-password');
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST api/doctors/availability
// @desc    Update doctor's availability (general or date-specific)
// @access  Private (Doctor Only)
router.post('/availability', authMiddleware, async (req, res) => {
  try {
    const { days, startTime, endTime, slotDuration, specificDate, isAvailable, doctorID } = req.body;
    
    // If admin is updating, use doctorID from body. If doctor is updating, use their own ID.
    const targetID = (req.user.role === 'admin' && doctorID) ? doctorID : req.user.id;

    if (req.user.role !== 'admin' && req.user.role !== 'doctor') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const doc = await User.findById(targetID);
    if (!doc) return res.status(404).json({ message: 'Doctor not found' });

    if (specificDate) {
      // Get existing or create new
      const current = doc.dailySchedules.get(specificDate) || {};
      const newSched = {
        startTime: startTime || current.startTime,
        endTime: endTime || current.endTime,
        slotDuration: slotDuration || current.slotDuration,
        isBlocked: isAvailable !== undefined ? !isAvailable : (current.isBlocked !== undefined ? current.isBlocked : false)
      };
      doc.dailySchedules.set(specificDate, newSched);
    } else {
      doc.availability = { days, startTime, endTime, slotDuration };
    }

    await doc.save();
    res.json(doc);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
