const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path = require('path');
const Message = require('../models/Message');
const User    = require('../models/User');
const Appointment = require('../models/Appointment');
const authMiddleware = require('../middleware/authMiddleware');
const { createNotification } = require('../utils/notify');

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// GET /api/chat/contacts
// Returns the list of people the logged-in user has chatted with,
// plus: for patients → doctors with appointments; for doctors → all patients who have appointments
router.get('/contacts', authMiddleware, async (req, res) => {
  try {
    const me = req.user.id;
    const role = req.user.role;

    // Get distinct people this user has messaged or received messages from
    const sentTo   = await Message.distinct('receiver', { sender: me });
    const heardFrom = await Message.distinct('sender',  { receiver: me });
    const chatted  = [...new Set([...sentTo.map(String), ...heardFrom.map(String)])];

    // Also include relevant contacts based on role even if no messages yet
    let suggested = [];
    if (role === 'patient') {
      // Find doctors with whom the patient has any appointment
      const doctorIds = await Appointment.distinct('doctor', { patient: me });
      suggested = await User.find({ _id: { $in: doctorIds } }).select('_id name email role department').lean();
    } else if (role === 'doctor') {
      // Find patients with whom the doctor has any appointment
      const patientIds = await Appointment.distinct('patient', { doctor: me });
      suggested = await User.find({ _id: { $in: patientIds } }).select('_id name email role').lean();
    } else {
      // admin sees everyone
      suggested = await User.find({ _id: { $ne: me } }).select('_id name email role department').lean();
    }

    // Merge: chatted contacts + suggested, deduped
    const contactIds = new Set([...chatted, ...suggested.map(s => String(s._id))]);
    const contacts = await User.find({ _id: { $in: [...contactIds] } }).select('_id name email role department').lean();

    // Attach unread count and last message for each
    const enriched = await Promise.all(contacts.map(async (c) => {
      const lastMsg = await Message.findOne({
        $or: [{ sender: me, receiver: c._id }, { sender: c._id, receiver: me }]
      }).sort({ createdAt: -1 });
      const unread = await Message.countDocuments({ sender: c._id, receiver: me, read: false });
      let previewText = lastMsg?.text || '';
      if (!previewText && lastMsg?.attachment) previewText = `📁 ${lastMsg.attachment.name}`;
      return { ...c, lastMessage: previewText, lastTime: lastMsg?.createdAt || null, unread };
    }));

    // Sort: chatted (with messages) first, then by last message time
    enriched.sort((a, b) => {
      if (b.lastTime && !a.lastTime) return 1;
      if (a.lastTime && !b.lastTime) return -1;
      return new Date(b.lastTime) - new Date(a.lastTime);
    });

    res.json(enriched);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/chat/messages/:userId — conversation between me and :userId
router.get('/messages/:userId', authMiddleware, async (req, res) => {
  try {
    const me    = req.user.id;
    const other = req.params.userId;

    const messages = await Message.find({
      $or: [
        { sender: me,    receiver: other },
        { sender: other, receiver: me    },
      ]
    }).sort({ createdAt: 1 });

    // Mark received messages as read
    await Message.updateMany(
      { sender: other, receiver: me, read: false },
      { read: true }
    );

    res.json(messages);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/chat/send — send a message
router.post('/send', authMiddleware, async (req, res) => {
  try {
    const { receiver, text } = req.body;
    if (!receiver || !text?.trim()) {
      return res.status(400).json({ message: 'receiver and text required' });
    }

    const msg = await Message.create({
      sender: req.user.id,
      receiver,
      text: text.trim(),
    });

    // Notify receiver
    const sender = await User.findById(req.user.id).select('name role');
    const roleLabel = sender.role === 'doctor' ? `Dr. ${sender.name}` : sender.name;
    await createNotification({
      user: receiver,
      title: 'New Message',
      message: `${roleLabel} sent you a message: "${text.trim().slice(0, 60)}${text.length > 60 ? '…' : ''}"`,
      type: 'general',
      link: `/${(await User.findById(receiver).select('role')).role}/chat`,
    });

    res.status(201).json(msg);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/chat/send-file — send a file
router.post('/send-file', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    const { receiver, text } = req.body;
    if (!receiver || !req.file) {
      return res.status(400).json({ message: 'receiver and file required' });
    }

    const msg = await Message.create({
      sender: req.user.id,
      receiver,
      text: text || '',
      attachment: {
        name: req.file.originalname,
        fileType: req.file.mimetype,
        url: `/uploads/${req.file.filename}`
      }
    });

    // Notify receiver
    const sender = await User.findById(req.user.id).select('name role');
    const roleLabel = sender.role === 'doctor' ? `Dr. ${sender.name}` : sender.name;
    await createNotification({
      user: receiver,
      title: 'New Document Shared',
      message: `${roleLabel} shared a file with you: ${req.file.originalname}`,
      type: 'general',
      link: `/${(await User.findById(receiver).select('role')).role}/chat`,
    });

    res.status(201).json(msg);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
