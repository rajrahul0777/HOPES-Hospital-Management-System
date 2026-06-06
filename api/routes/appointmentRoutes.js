const express = require('express');
const router  = express.Router();
const Appointment    = require('../models/Appointment');
const User           = require('../models/User');
const PublicBooking  = require('../models/PublicBooking');
const authMiddleware = require('../middleware/authMiddleware');
const { createNotification } = require('../utils/notify');

// @route   GET api/appointments
// @desc    Get appointments — all for admin/doctor, own for patient
// @access  Private
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { role, id } = req.user;
    const { doctor, patient } = req.query;

    let query = {};
    if (role === 'patient') {
      query = { patient: id };
    } else if (role === 'doctor') {
      query = { doctor: id };
    } else if (role === 'admin') {
      if (doctor) query.doctor = doctor;
      if (patient) query.patient = patient;
    }
    let patientFields = 'name';
    let doctorFields = 'name';

    if (role === 'admin') {
      patientFields = 'name email phone';
      doctorFields = 'name email phone department';
    } else if (role === 'doctor') {
      // Doctor can see patient name but maybe not email
      patientFields = 'name gender age';
      doctorFields = 'name department';
    } else {
      // Patient can see doctor name/dept
      doctorFields = 'name department';
      patientFields = 'name';
    }

    const appointments = await Appointment.find(query)
      .populate('patient', patientFields)
      .populate('doctor', doctorFields)
      .sort({ date: -1, createdAt: -1 });
    res.json(appointments);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET api/appointments/stats/my
// @desc    Get patient appointment stats
// @access  Private (Patient Only)
router.get('/stats/my', authMiddleware, async (req, res) => {
  try {
    const me = req.user.id;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const upcoming = await Appointment.countDocuments({ patient: me, date: { $gte: startOfToday }, status: { $ne: 'Cancelled' } });
    const past     = await Appointment.countDocuments({ patient: me, date: { $lt: startOfToday } });
    
    // Also get the next appointment
    const nextAppt = await Appointment.findOne({ patient: me, date: { $gte: startOfToday }, status: 'Confirmed' })
      .sort({ date: 1 })
      .populate('doctor', 'name');

    res.json({ upcoming, past, nextAppt });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// @route   POST api/appointments
// @desc    Create a new appointment
// @access  Private
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { doctor, department, date, time, reason, appointmentType, patient: bodyPatient } = req.body;
    let patient = req.user.id; // Extracted from auth token (default for patients)

    // If admin is booking, allow them to specify the patient
    if (req.user.role === 'admin' && bodyPatient) {
      patient = bodyPatient;
    }

    const newAppointment = new Appointment({
      patient,
      doctor,
      department,
      date,
      time,
      reason,
      appointmentType
    });

    const appointment = await newAppointment.save();

    // ✅ Respond IMMEDIATELY — don't wait for notifications
    res.status(201).json(appointment);

    // 🔔 Fire all notifications in background (non-blocking)
    const dateStr = new Date(date).toDateString();
    const notifyTasks = [
      // Notify patient
      createNotification({
        user: patient,
        title: 'Appointment Booked',
        message: `Your appointment for ${department} on ${dateStr} at ${time} has been scheduled.`,
        type: 'appointment',
        link: `/patient/appointments?id=${appointment._id}`,
      }),
      // Notify doctor
      createNotification({
        user: doctor,
        title: 'New Appointment Request',
        message: `A patient has booked an appointment in ${department} on ${dateStr} at ${time}.`,
        type: 'appointment',
        link: `/doctor/appointments?id=${appointment._id}`,
      }),
    ];

    // Fetch admins and notify them all in parallel
    User.find({ role: 'admin' }).then(admins => {
      const adminNotifs = admins.map(admin =>
        createNotification({
          user: admin._id,
          title: 'New Appointment Booked',
          message: `An appointment was booked for ${department} on ${dateStr} at ${time}.`,
          type: 'appointment',
          link: `/admin/appointments?id=${appointment._id}`
        })
      );
      Promise.all([...notifyTasks, ...adminNotifs]).catch(err =>
        console.error('Background notification error:', err)
      );
    }).catch(err => console.error('Failed to fetch admins for notification:', err));

  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PATCH api/appointments/:id/status
// @desc    Update appointment status
// @access  Private
router.patch('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    const appt = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('patient', 'name').populate('doctor', 'name');
    if (!appt) return res.status(404).json({ message: 'Appointment not found' });

    // Notify patient about status change
    const statusMessages = {
      Confirmed: `Your appointment with Dr. ${appt.doctor?.name} has been confirmed.`,
      Completed: `Your appointment with Dr. ${appt.doctor?.name} has been marked as completed.`,
      Cancelled: `Your appointment with Dr. ${appt.doctor?.name} has been cancelled.`,
    };
    if (statusMessages[status]) {
      createNotification({
        user: appt.patient._id,
        title: `Appointment ${status}`,
        message: statusMessages[status],
        type: 'appointment',
        link: `/patient/appointments?id=${appt._id}`,
      }).catch(err => console.error('Status update notification error:', err));
    }

    res.json(appt);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE api/appointments/:id
// @desc    Delete an appointment
// @access  Private
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await Appointment.findByIdAndDelete(req.params.id);
    res.json({ message: 'Appointment deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST api/appointments/book-public
// @desc    Public appointment booking from landing page (no auth needed)
// @access  Public
router.post('/book-public', async (req, res) => {
  try {
    const { patientName, phone, email, department, date, time, reason } = req.body;

    if (!patientName || !phone || !department || !date || !time) {
      return res.status(400).json({ message: 'Name, phone, department, date and time are required.' });
    }

    // ✅ Save booking to database first
    const booking = await PublicBooking.create({
      patientName, phone, email: email || '',
      department, date, time, reason: reason || ''
    });

    // Respond immediately with saved booking id
    res.status(201).json({ message: 'Appointment request submitted successfully!', bookingId: booking._id });

    // Fire notifications in background (non-blocking)
    const dateStr = new Date(date).toDateString();
    const notifyTasks = [];

    // Find all active doctors in the selected department
    const departmentDoctors = await User.find({ role: 'doctor', department: department, status: 'Active' });
    const admins = await User.find({ role: 'admin' });

    // Notify each doctor in the department
    departmentDoctors.forEach(doctor => {
      notifyTasks.push(
        createNotification({
          user: doctor._id,
          title: 'New Walk-in Appointment Request',
          message: `Patient ${patientName} (Phone: ${phone}${email ? ', Email: ' + email : ''}) has requested an appointment in ${department} on ${dateStr} at ${time}. Reason: ${reason || 'Not specified'}`,
          type: 'appointment',
          link: `/doctor/appointments`,
        })
      );
    });

    // Notify all admins — link now points to the walk-in requests tab
    admins.forEach(admin => {
      notifyTasks.push(
        createNotification({
          user: admin._id,
          title: 'New Public Appointment Booking',
          message: `Walk-in request from ${patientName} (Phone: ${phone}${email ? ', Email: ' + email : ''}) for ${department} on ${dateStr} at ${time}. Reason: ${reason || 'Not specified'}`,
          type: 'appointment',
          link: `/admin/enquiries?tab=walkin`,
        })
      );
    });

    Promise.all(notifyTasks).catch(err =>
      console.error('Public booking notification error:', err)
    );

  } catch (err) {
    console.error('Public appointment booking error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

