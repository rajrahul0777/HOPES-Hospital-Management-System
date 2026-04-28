const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:   { type: String, required: true },
  message: { type: String, required: true },
  type:    { type: String, enum: ['appointment', 'prescription', 'feedback', 'general'], default: 'general' },
  read:    { type: Boolean, default: false },
  link:    { type: String }, // optional front-end route to navigate to
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
