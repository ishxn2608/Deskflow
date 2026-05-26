import React from 'react';
import './TicketCard.css';

const STATUS_ORDER = ['open', 'in_progress', 'resolved', 'closed'];

const PRIORITY_COLORS = {
  low: { bg: '#dcfce7', text: '#166534', border: '#86efac' },
  medium: { bg: '#fef9c3', text: '#854d0e', border: '#fde047' },
  high: { bg: '#ffedd5', text: '#9a3412', border: '#fdba74' },
  urgent: { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5' },
};

function formatAge(minutes) {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h < 24) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  const d = Math.floor(h / 24);
  const rh = h % 24;
  return rh > 0 ? `${d}d ${rh}h` : `${d}d`;
}

function getAdjacentStatuses(currentStatus) {
  const idx = STATUS_ORDER.indexOf(currentStatus);
  const result = [];
  if (idx > 0) result.push(STATUS_ORDER[idx - 1]);
  if (idx < STATUS_ORDER.length - 1) result.push(STATUS_ORDER[idx + 1]);
  return result;
}

const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

function TicketCard({ ticket, onMove, onDelete, moveError, onDragStart }) {
  const priorityStyle = PRIORITY_COLORS[ticket.priority] || PRIORITY_COLORS.low;
  const adjacentStatuses = getAdjacentStatuses(ticket.status);

  return (
    <div
      className={`ticket-card ${ticket.slaBreached ? 'sla-breached' : ''}`}
      draggable
      onDragStart={onDragStart}
    >
      {ticket.slaBreached && (
        <div className="sla-badge">⚠ SLA Breached</div>
      )}

      <div className="card-header">
        <span
          className="priority-badge"
          style={{
            backgroundColor: priorityStyle.bg,
            color: priorityStyle.text,
            border: `1px solid ${priorityStyle.border}`,
          }}
        >
          {ticket.priority.toUpperCase()}
        </span>
        <span className="ticket-age">{formatAge(ticket.ageMinutes)}</span>
      </div>

      <h3 className="ticket-subject">{ticket.subject}</h3>
      <p className="ticket-email">{ticket.customerEmail}</p>

      {moveError && <div className="move-error">{moveError}</div>}

      <div className="card-actions">
        <div className="move-buttons">
          {adjacentStatuses.map((s) => {
            const isForward = STATUS_ORDER.indexOf(s) > STATUS_ORDER.indexOf(ticket.status);
            return (
              <button
                key={s}
                className={`btn-move ${isForward ? 'btn-forward' : 'btn-backward'}`}
                onClick={() => onMove(ticket._id, s)}
                title={`Move to ${STATUS_LABELS[s]}`}
              >
                {isForward ? `→ ${STATUS_LABELS[s]}` : `← ${STATUS_LABELS[s]}`}
              </button>
            );
          })}
        </div>
        <button
          className="btn-delete"
          onClick={() => onDelete(ticket._id)}
          title="Delete ticket"
        >
          🗑
        </button>
      </div>
    </div>
  );
}

export default TicketCard;
