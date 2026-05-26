import React from 'react';
import './Filters.css';

const PRIORITIES = ['', 'low', 'medium', 'high', 'urgent'];

function Filters({ filters, onChange }) {
  const handlePriority = (e) => {
    onChange((prev) => ({ ...prev, priority: e.target.value }));
  };

  const handleBreached = (e) => {
    onChange((prev) => ({ ...prev, breached: e.target.checked }));
  };

  const handleClear = () => {
    onChange({ priority: '', breached: false });
  };

  const hasFilters = filters.priority || filters.breached;

  return (
    <div className="filters-bar">
      <span className="filters-label">Filters:</span>

      <div className="filter-group">
        <label htmlFor="filter-priority">Priority</label>
        <select
          id="filter-priority"
          value={filters.priority}
          onChange={handlePriority}
        >
          <option value="">All</option>
          {PRIORITIES.filter(Boolean).map((p) => (
            <option key={p} value={p}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <label className="filter-checkbox">
        <input
          type="checkbox"
          checked={filters.breached}
          onChange={handleBreached}
        />
        SLA Breached only
      </label>

      {hasFilters && (
        <button className="btn-clear-filters" onClick={handleClear}>
          Clear filters
        </button>
      )}
    </div>
  );
}

export default Filters;
