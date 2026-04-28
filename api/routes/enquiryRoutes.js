const express = require('express');
const router = express.Router();
const Enquiry = require('../models/Enquiry');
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
    const savedEnquiry = await newEnquiry.save();

    // Notify all admins
    const admins = await User.find({ role: 'admin' });
    for (const admin of admins) {
      await createNotification({
        user: admin._id,
        title: 'New Website Enquiry',
        message: `${name} has submitted a new contact enquiry.`,
        type: 'general',
        link: '/admin/enquiries'
      });
    }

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

module.exports = router;
