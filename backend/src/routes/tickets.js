const express = require('express');
const router = express.Router();
const { Ticket, PRIORITIES, STATUSES, SLA_TARGETS } = require('../models/Ticket');

// Status transition rules
// Forward: open -> in_progress -> resolved -> closed (no skipping)
// Backward: one step only (e.g. resolved -> in_progress)
const STATUS_ORDER = ['open', 'in_progress', 'resolved', 'closed'];

function isValidTransition(from, to) {
  const fromIdx = STATUS_ORDER.indexOf(from);
  const toIdx = STATUS_ORDER.indexOf(to);
  if (fromIdx === -1 || toIdx === -1) return false;
  const diff = toIdx - fromIdx;
  // Forward: exactly one step
  if (diff === 1) return true;
  // Backward: exactly one step
  if (diff === -1) return true;
  return false;
}

// Helper: serialize ticket with derived fields
function serializeTicket(ticket) {
  const obj = ticket.toJSON();
  // toJSON with virtuals already includes ageMinutes and slaBreached
  return obj;
}

// POST /tickets — Create a ticket
router.post('/', async (req, res) => {
  try {
    const { subject, description, customerEmail, priority } = req.body;

    // Manual validation for clear error messages
    const errors = [];
    if (!subject || !subject.trim()) errors.push('subject is required');
    if (!description || !description.trim()) errors.push('description is required');
    if (!customerEmail || !customerEmail.trim()) errors.push('customerEmail is required');
    else if (!/^\S+@\S+\.\S+$/.test(customerEmail)) errors.push('customerEmail must be a valid email');
    if (!priority) errors.push('priority is required');
    else if (!PRIORITIES.includes(priority)) errors.push(`priority must be one of: ${PRIORITIES.join(', ')}`);

    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join('; ') });
    }

    const ticket = new Ticket({ subject, description, customerEmail, priority });
    await ticket.save();

    return res.status(201).json(serializeTicket(ticket));
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ error: messages.join('; ') });
    }
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /tickets/stats — Aggregate stats (must be before /:id)
router.get('/stats', async (req, res) => {
  try {
    // Count per status
    const statusCounts = await Ticket.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    // Count per priority
    const priorityCounts = await Ticket.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]);

    // SLA breached: compute in JS since it's a derived field
    const allOpenTickets = await Ticket.find({
      status: { $in: ['open', 'in_progress'] },
    });

    let slaBreachedCount = 0;
    const now = new Date();
    for (const ticket of allOpenTickets) {
      const targetMinutes = SLA_TARGETS[ticket.priority];
      const ageMinutes = Math.floor((now - ticket.createdAt) / 60000);
      if (ageMinutes > targetMinutes) slaBreachedCount++;
    }

    // Format response
    const byStatus = {};
    STATUSES.forEach((s) => (byStatus[s] = 0));
    statusCounts.forEach((item) => {
      byStatus[item._id] = item.count;
    });

    const byPriority = {};
    PRIORITIES.forEach((p) => (byPriority[p] = 0));
    priorityCounts.forEach((item) => {
      byPriority[item._id] = item.count;
    });

    return res.json({
      byStatus,
      byPriority,
      slaBreachedOpen: slaBreachedCount,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /tickets — List tickets with optional filters
router.get('/', async (req, res) => {
  try {
    const { status, priority, breached } = req.query;

    // Validate query params
    if (status && !STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` });
    }
    if (priority && !PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: `priority must be one of: ${PRIORITIES.join(', ')}` });
    }

    const query = {};
    if (status) query.status = status;
    if (priority) query.priority = priority;

    let tickets = await Ticket.find(query).sort({ createdAt: -1 });

    // Apply breached filter in JS (derived field)
    if (breached === 'true') {
      const now = new Date();
      tickets = tickets.filter((ticket) => {
        const targetMinutes = SLA_TARGETS[ticket.priority];
        const end = ticket.resolvedAt ? ticket.resolvedAt : now;
        const ageMinutes = Math.floor((end - ticket.createdAt) / 60000);
        return ageMinutes > targetMinutes;
      });
    }

    return res.json(tickets.map(serializeTicket));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /tickets/:id — Update a ticket (status transition)
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, subject, description, customerEmail, priority } = req.body;

    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    // Handle status transition
    if (status !== undefined) {
      if (!STATUSES.includes(status)) {
        return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` });
      }

      if (status !== ticket.status) {
        if (!isValidTransition(ticket.status, status)) {
          return res.status(400).json({
            error: `Invalid status transition: ${ticket.status} → ${status}. Allowed: one step forward or one step backward.`,
          });
        }

        // Set resolvedAt when moving to resolved
        if (status === 'resolved') {
          ticket.resolvedAt = new Date();
        }

        // Clear resolvedAt when moving back from resolved
        if (ticket.status === 'resolved' && status === 'in_progress') {
          ticket.resolvedAt = null;
        }

        ticket.status = status;
      }
    }

    // Allow updating other fields
    if (subject !== undefined) ticket.subject = subject;
    if (description !== undefined) ticket.description = description;
    if (customerEmail !== undefined) {
      if (!/^\S+@\S+\.\S+$/.test(customerEmail)) {
        return res.status(400).json({ error: 'customerEmail must be a valid email' });
      }
      ticket.customerEmail = customerEmail;
    }
    if (priority !== undefined) {
      if (!PRIORITIES.includes(priority)) {
        return res.status(400).json({ error: `priority must be one of: ${PRIORITIES.join(', ')}` });
      }
      ticket.priority = priority;
    }

    await ticket.save();
    return res.json(serializeTicket(ticket));
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid ticket ID' });
    }
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ error: messages.join('; ') });
    }
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /tickets/:id — Delete a ticket
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const ticket = await Ticket.findByIdAndDelete(id);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    return res.json({ message: 'Ticket deleted successfully' });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid ticket ID' });
    }
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
