const express = require('express');
const router  = express.Router();
const Feedback = require('../models/Feedback');
const User     = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');
const { createNotification } = require('../utils/notify');

// POST /api/feedback — patient submits/updates feedback for a doctor
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { doctor, rating, comment } = req.body;
    if (!doctor || !rating) return res.status(400).json({ message: 'Doctor and rating are required' });

    // Upsert: one review per patient-doctor pair
    const feedback = await Feedback.findOneAndUpdate(
      { patient: req.user.id, doctor },
      { rating, comment },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Notify all admins in background with specific details
    Promise.all([
      User.findById(req.user.id).select('name'),
      User.findById(doctor).select('name'),
      User.find({ role: 'admin' }).select('_id')
    ]).then(([patientInfo, doctorInfo, admins]) => {
      const pName = patientInfo?.name || 'A patient';
      const dName = doctorInfo?.name || 'a doctor';
      
      admins.forEach(admin => {
        createNotification({
          user: admin._id,
          title: 'New Patient Feedback',
          message: `${pName} submitted a ${rating}-star rating for Dr. ${dName}.`,
          type: 'feedback',
          link: '/admin/feedback'
        }).catch(err => console.error('Feedback notification error:', err));
      });
    }).catch(err => console.error('Failed to prepare feedback notification:', err));

    res.json(feedback);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/feedback/top-doctors — returns top 5 doctors sorted by avg rating
router.get('/top-doctors', authMiddleware, async (req, res) => {
  try {
    const results = await Feedback.aggregate([
      {
        $group: {
          _id: '$doctor',
          avgRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
        }
      },
      { $sort: { avgRating: -1, totalReviews: -1, _id: 1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'doctorInfo'
        }
      },
      { $unwind: '$doctorInfo' },
      {
        $project: {
          _id: 1,
          avgRating: { $round: ['$avgRating', 2] },
          totalReviews: 1,
          name: '$doctorInfo.name',
          email: '$doctorInfo.email',
        }
      }
    ]);

    res.json(results);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/feedback/my-feedback — patient's own submitted feedbacks
router.get('/my-feedback', authMiddleware, async (req, res) => {
  try {
    const feedbacks = await Feedback.find({ patient: req.user.id })
      .populate('doctor', 'name email');
    res.json(feedbacks);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/feedback — Admin gets all feedback
router.get('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Access denied' });
    const feedbacks = await Feedback.find()
      .populate('patient', 'name email')
      .populate('doctor', 'name email department')
      .sort({ createdAt: -1 });
    res.json(feedbacks);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
