const mongoose = require('mongoose');

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

// SLA targets in minutes
const SLA_TARGETS = {
  urgent: 60,       // 1 hour
  high: 240,        // 4 hours
  medium: 1440,     // 24 hours
  low: 4320,        // 72 hours
};

const ticketSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    customerEmail: {
      type: String,
      required: [true, 'Customer email is required'],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    priority: {
      type: String,
      required: [true, 'Priority is required'],
      enum: {
        values: PRIORITIES,
        message: 'Priority must be one of: low, medium, high, urgent',
      },
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: 'Status must be one of: open, in_progress, resolved, closed',
      },
      default: 'open',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Virtual: ageMinutes
ticketSchema.virtual('ageMinutes').get(function () {
  const end = this.resolvedAt ? this.resolvedAt : new Date();
  return Math.floor((end - this.createdAt) / 60000);
});

// Virtual: slaBreached
ticketSchema.virtual('slaBreached').get(function () {
  const target = SLA_TARGETS[this.priority];
  const age = this.ageMinutes;
  if (this.status === 'resolved' || this.status === 'closed') {
    // Breached if it took longer than the target to resolve
    return age > target;
  }
  // Unresolved: breached if age exceeds target
  return age > target;
});

// Ensure virtuals are included in JSON output
ticketSchema.set('toJSON', { virtuals: true });
ticketSchema.set('toObject', { virtuals: true });

const Ticket = mongoose.model('Ticket', ticketSchema);

module.exports = { Ticket, PRIORITIES, STATUSES, SLA_TARGETS };
