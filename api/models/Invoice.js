const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema({
  invoiceId: { type: String, required: true, unique: true },
  patientName: { type: String, required: true },
  amount: { type: Number, required: true },
  type: { type: String, enum: ['Consultation', 'Surgery', 'Lab Test', 'Pharmacy'], default: 'Consultation' },
  status: { type: String, enum: ['Pending', 'Paid', 'Overdue'], default: 'Pending' },
  date: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Invoice', invoiceSchema);
