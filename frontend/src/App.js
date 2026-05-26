import React, { useState, useEffect, useCallback } from 'react';
import { api } from './api';
import Board from './components/Board';
import CreateTicketModal from './components/CreateTicketModal';
import StatsStrip from './components/StatsStrip';
import Filters from './components/Filters';
import './App.css';

function App() {
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [filters, setFilters] = useState({ priority: '', breached: false });

  const fetchTickets = useCallback(async () => {
    try {
      setError(null);
      const params = {};
      if (filters.priority) params.priority = filters.priority;
      if (filters.breached) params.breached = true;
      const data = await api.getTickets(params);
      setTickets(data);
    } catch (err) {
      setError(err.message);
    }
  }, [filters]);

  const fetchStats = useCallback(async () => {
    try {
      const data = await api.getStats();
      setStats(data);
    } catch (err) {
      console.error('Stats fetch failed:', err.message);
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchTickets(), fetchStats()]);
    setLoading(false);
  }, [fetchTickets, fetchStats]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleTicketCreated = (newTicket) => {
    setTickets((prev) => [newTicket, ...prev]);
    fetchStats();
    setShowModal(false);
  };

  const handleTicketMoved = async (ticketId, newStatus) => {
    try {
      const updated = await api.updateTicket(ticketId, { status: newStatus });
      setTickets((prev) =>
        prev.map((t) => (t._id === ticketId ? updated : t))
      );
      fetchStats();
    } catch (err) {
      throw err; // Let the Board component handle the error display
    }
  };

  const handleTicketDeleted = async (ticketId) => {
    try {
      await api.deleteTicket(ticketId);
      setTickets((prev) => prev.filter((t) => t._id !== ticketId));
      fetchStats();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="header-left">
            <h1 className="app-title">
              <span className="title-icon">🎫</span> DeskFlow
            </h1>
            <span className="app-subtitle">Support Ticket Triage</span>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + New Ticket
          </button>
        </div>
      </header>

      <main className="app-main">
        {stats && <StatsStrip stats={stats} />}

        <Filters filters={filters} onChange={setFilters} />

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Loading tickets...</p>
          </div>
        ) : error ? (
          <div className="error-state">
            <p>⚠️ {error}</p>
            <button className="btn btn-secondary" onClick={loadAll}>
              Retry
            </button>
          </div>
        ) : (
          <Board
            tickets={tickets}
            onMove={handleTicketMoved}
            onDelete={handleTicketDeleted}
          />
        )}
      </main>

      {showModal && (
        <CreateTicketModal
          onClose={() => setShowModal(false)}
          onCreated={handleTicketCreated}
        />
      )}
    </div>
  );
}

export default App;
