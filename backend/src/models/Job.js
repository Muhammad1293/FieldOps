const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
  content: { type: String, required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  authorRole: { type: String, enum: ['admin', 'technician', 'client'] },
}, { timestamps: true });

const activitySchema = new mongoose.Schema({
  action: { type: String, required: true },
  field: String,
  oldValue: String,
  newValue: String,
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  performedByRole: String,
}, { timestamps: true });

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  status: {
    type: String,
    enum: ['pending', 'assigned', 'in_progress', 'on_hold', 'completed', 'cancelled'],
    default: 'pending'
  },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  technician: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  scheduledAt: Date,
  completedAt: Date,
  location: {
    address: String,
    city: String,
    notes: String,
  },
  notes: [noteSchema],
  activityLog: [activitySchema],
  // Soft delete
  isDeleted: { type: Boolean, default: false },
  deletedAt: Date,
}, { timestamps: true });

jobSchema.index({ client: 1, status: 1 });
jobSchema.index({ technician: 1, status: 1 });
jobSchema.index({ status: 1 });
jobSchema.index({ scheduledAt: 1 });
jobSchema.index({ isDeleted: 1 });

module.exports = mongoose.model('Job', jobSchema);
