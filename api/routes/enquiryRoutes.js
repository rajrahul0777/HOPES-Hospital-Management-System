const express = require('express');
const router = express.Router();
const Enquiry = require('../models/Enquiry');
const PublicBooking = require('../models/PublicBooking');
const User = require('../models/User');
const { createNotification } = require('../utils/notify');

// POST - Create a new enquiry from landing page
router.post('/submit', async (req, res) => {
  try {
    const { name, email, phone, message } = req.body;
    if (!name || !email || !phone || !message) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const newEnquiry = new Enquiry({ name, email, phone, message });
    await newEnquiry.save();

    // Notify all admins in parallel to avoid blocking the response
    const admins = await User.find({ role: 'admin' });
    Promise.all(admins.map(admin =>
      createNotification({
        user: admin._id,
        title: 'New Website Enquiry',
        message: `${name} has submitted a new contact enquiry.`,
        type: 'general',
        link: '/admin/enquiries'
      })
    )).catch(err => console.error('Notification Error:', err));

    res.status(201).json({ message: 'Enquiry submitted successfully' });
  } catch (error) {
    console.error('Enquiry Error:', error);
    res.status(500).json({ message: 'Server error while submitting enquiry' });
  }
});

// GET - All enquiries (for Admin)
router.get('/all', async (req, res) => {
  try {
    const enquiries = await Enquiry.find().sort({ createdAt: -1 });
    res.json(enquiries);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching enquiries' });
  }
});

// PATCH - Update enquiry status (for Admin)
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const enquiry = await Enquiry.findByIdAndUpdate(req.params.id, { status }, { new: true });
    res.json(enquiry);
  } catch (error) {
    res.status(500).json({ message: 'Error updating enquiry status' });
  }
});

// ── PUBLIC BOOKING ROUTES ─────────────────────────────────────────────────────

// GET - All public/walk-in appointment bookings (for Admin)
router.get('/public-bookings/all', async (req, res) => {
  try {
    const bookings = await PublicBooking.find().sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching public bookings' });
  }
});

// PATCH - Update public booking status (for Admin)
router.patch('/public-bookings/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await PublicBooking.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Error updating booking status' });
  }
});

// DELETE - Delete a public booking (for Admin)
router.delete('/public-bookings/:id', async (req, res) => {
  try {
    await PublicBooking.findByIdAndDelete(req.params.id);
    res.json({ message: 'Booking deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting booking' });
  }
});

module.exports = router;
