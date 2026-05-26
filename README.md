# DeskFlow — Support Ticket Triage Board

A MERN stack support ticket system with SLA tracking, status transitions, and a kanban-style board UI.

## Project Structure

```
deskflow/
├── backend/          # Express + MongoDB API
│   ├── src/
│   │   ├── index.js
│   │   ├── models/Ticket.js
│   │   └── routes/tickets.js
│   └── package.json
└── frontend/         # React SPA
    ├── src/
    │   ├── App.js
    │   ├── api.js
    │   └── components/
    └── package.json
```

## Setup

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB Atlas URI
npm run dev
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
# Edit .env: REACT_APP_API_URL=http://localhost:5000
npm start
```

## Features

- **Board View**: 4 columns (Open, In Progress, Resolved, Closed)
- **Status Transitions**: Enforced server-side — forward one step, backward one step only
- **SLA Tracking**: Priority-based targets (urgent: 1h, high: 4h, medium: 24h, low: 72h)
- **Derived Fields**: `ageMinutes` and `slaBreached` computed at read time
- **Filters**: Filter by priority and SLA-breached status (combinable)
- **Stats Strip**: Live counts per status + breached ticket count
- **Drag & Drop**: Drag cards between columns with transition validation
- **Inline Errors**: Form validation with field-level error messages

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /tickets | Create a ticket |
| GET | /tickets | List tickets (supports ?status, ?priority, ?breached=true) |
| PATCH | /tickets/:id | Update ticket (enforces transition rules) |
| DELETE | /tickets/:id | Delete a ticket |
| GET | /tickets/stats | Aggregate stats |

## Deployment

- **Backend**: Render / Railway / Fly.io — set `MONGODB_URI` and `PORT` env vars
- **Frontend**: Vercel / Netlify — set `REACT_APP_API_URL` to your deployed backend URL
