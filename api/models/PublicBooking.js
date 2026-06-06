const mongoose = require('mongoose');

const publicBookingSchema = new mongoose.Schema({
  patientName: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String, default: '' },
  department: { type: String, required: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  reason: { type: String, default: '' },
  status: { type: String, enum: ['New', 'Contacted', 'Confirmed', 'Cancelled'], default: 'New' }
}, { timestamps: true });

module.exports = mongoose.model('PublicBooking', publicBookingSchema);
