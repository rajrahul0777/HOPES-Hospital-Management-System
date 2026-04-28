const express = require('express');
const router  = express.Router();
const Notification   = require('../models/Notification');
const authMiddleware = require('../middleware/authMiddleware');

// GET /api/notifications — get logged-in user's notifications (newest first)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// PATCH /api/notifications/read-all — mark ALL as read
// ⚠️ Must be ABOVE /:id routes so Express doesn't treat "read-all" as an :id param
router.patch('/read-all', authMiddleware, async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user.id, read: false }, { read: true });
    res.json({ message: 'All marked as read' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// PATCH /api/notifications/:id/read — mark ONE as read
router.patch('/:id/read', authMiddleware, async (req, res) => {
  try {
    const n = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { read: true },
      { new: true }
    );
    if (!n) return res.status(404).json({ message: 'Not found' });
    res.json(n);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
