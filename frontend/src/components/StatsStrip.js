import React from 'react';
import './StatsStrip.css';

const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

function StatsStrip({ stats }) {
  const { byStatus, slaBreachedOpen } = stats;

  return (
    <div className="stats-strip">
      <div className="stats-group">
        {Object.entries(byStatus).map(([status, count]) => (
          <div key={status} className={`stat-item stat-${status}`}>
            <span className="stat-count">{count}</span>
            <span className="stat-label">{STATUS_LABELS[status]}</span>
          </div>
        ))}
      </div>
      <div className="stats-divider" />
      <div className={`stat-item stat-breached ${slaBreachedOpen > 0 ? 'has-breached' : ''}`}>
        <span className="stat-count">{slaBreachedOpen}</span>
        <span className="stat-label">⚠ SLA Breached</span>
      </div>
    </div>
  );
}

export default StatsStrip;
