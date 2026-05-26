import React, { useState } from 'react';
import TicketCard from './TicketCard';
import './Board.css';

const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};
const STATUS_COLORS = {
  open: '#3b82f6',
  in_progress: '#f59e0b',
  resolved: '#10b981',
  closed: '#6b7280',
};

// Drag-and-drop: valid transitions
const STATUS_ORDER = ['open', 'in_progress', 'resolved', 'closed'];
function isValidTransition(from, to) {
  const fromIdx = STATUS_ORDER.indexOf(from);
  const toIdx = STATUS_ORDER.indexOf(to);
  const diff = toIdx - fromIdx;
  return diff === 1 || diff === -1;
}

function Board({ tickets, onMove, onDelete }) {
  const [draggedTicket, setDraggedTicket] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);
  const [dropError, setDropError] = useState({}); // { colStatus: errorMsg }
  const [moveError, setMoveError] = useState({}); // { ticketId: errorMsg }

  const getTicketsByStatus = (status) =>
    tickets.filter((t) => t.status === status);

  const handleDragStart = (ticket) => {
    setDraggedTicket(ticket);
    setDropError({});
  };

  const handleDragOver = (e, status) => {
    e.preventDefault();
    setDragOverCol(status);
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    setDragOverCol(null);
    if (!draggedTicket) return;
    if (draggedTicket.status === targetStatus) {
      setDraggedTicket(null);
      return;
    }

    if (!isValidTransition(draggedTicket.status, targetStatus)) {
      setDropError((prev) => ({
        ...prev,
        [targetStatus]: `Cannot move from "${draggedTicket.status}" to "${targetStatus}"`,
      }));
      setTimeout(() => setDropError((prev) => ({ ...prev, [targetStatus]: null })), 2500);
      setDraggedTicket(null);
      return;
    }

    try {
      await onMove(draggedTicket._id, targetStatus);
    } catch (err) {
      setDropError((prev) => ({ ...prev, [targetStatus]: err.message }));
      setTimeout(() => setDropError((prev) => ({ ...prev, [targetStatus]: null })), 2500);
    }
    setDraggedTicket(null);
  };

  const handleMove = async (ticketId, newStatus) => {
    try {
      setMoveError((prev) => ({ ...prev, [ticketId]: null }));
      await onMove(ticketId, newStatus);
    } catch (err) {
      setMoveError((prev) => ({ ...prev, [ticketId]: err.message }));
      setTimeout(() => setMoveError((prev) => ({ ...prev, [ticketId]: null })), 3000);
    }
  };

  return (
    <div className="board">
      {STATUSES.map((status) => {
        const colTickets = getTicketsByStatus(status);
        const isDragOver = dragOverCol === status;
        const canDrop =
          draggedTicket &&
          draggedTicket.status !== status &&
          isValidTransition(draggedTicket.status, status);

        return (
          <div
            key={status}
            className={`board-column ${isDragOver && canDrop ? 'drag-over' : ''} ${
              isDragOver && !canDrop && draggedTicket ? 'drag-invalid' : ''
            }`}
            onDragOver={(e) => handleDragOver(e, status)}
            onDragLeave={() => setDragOverCol(null)}
            onDrop={(e) => handleDrop(e, status)}
          >
            <div
              className="column-header"
              style={{ borderTopColor: STATUS_COLORS[status] }}
            >
              <span className="column-title">{STATUS_LABELS[status]}</span>
              <span className="column-count">{colTickets.length}</span>
            </div>

            {dropError[status] && (
              <div className="drop-error">{dropError[status]}</div>
            )}

            <div className="column-cards">
              {colTickets.length === 0 ? (
                <div className="empty-column">No tickets</div>
              ) : (
                colTickets.map((ticket) => (
                  <TicketCard
                    key={ticket._id}
                    ticket={ticket}
                    onMove={handleMove}
                    onDelete={onDelete}
                    moveError={moveError[ticket._id]}
                    onDragStart={() => handleDragStart(ticket)}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default Board;
