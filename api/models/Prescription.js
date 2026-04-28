const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  dosage:   { type: String, required: true },
  freq:     { type: String, required: true },
  duration: { type: String, required: true },
  timing:   { type: String, enum: ['Before Food', 'After Food'], default: 'After Food' },
});

const prescriptionSchema = new mongoose.Schema({
  patient:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctor:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  department: { type: String, required: true },
  diagnosis:  { type: String, required: true },
  symptoms:   { type: String },
  medicines:  [medicineSchema],
  tests:      [{ name: String, instructions: String }],
  notes:      { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Prescription', prescriptionSchema);
