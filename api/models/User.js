const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'doctor', 'patient'], default: 'patient' },
  department: { type: String },
  status: { type: String, enum: ['Active', 'Inactive', 'On Leave'], default: 'Active' },
  accessBlocked: { type: Boolean, default: false }, // Admin can block doctor login access
  avatar: { type: String },
  gender: { type: String, enum: ['Male', 'Female', 'Other', 'N/A'], default: 'N/A' },
  age: { type: Number },
  bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'N/A'], default: 'N/A' },
  phone: { type: String },
  address: { type: String },
  availability: {
    days: [String], // ['Mon', 'Tue', ...]
    startTime: { type: String, default: '09:00' },
    endTime: { type: String, default: '17:00' },
    slotDuration: { type: String, default: '30 minutes' }
  },
  dailySchedules: {
    type: Map,
    of: {
      startTime: String,
      endTime: String,
      slotDuration: String,
      isBlocked: { type: Boolean, default: false }
    }
  }
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
