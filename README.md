# DeskFlow — Support Ticket Triage Board

A MERN stack support ticket system with SLA tracking, status transitions, and a kanban-style board UI.

## Live Demo
- **Frontend (Netlify):** _add your Netlify URL here_
- **Backend (Render):** _add your Render URL here_

## Project Structure

```
deskflow/
├── backend/          # Express + MongoDB API
│   ├── src/
│   │   ├── index.js
│   │   ├── models/Ticket.js
│   │   └── routes/tickets.js
│   ├── render.yaml
│   └── package.json
├── frontend/         # React SPA
│   ├── src/
│   │   ├── App.js
│   │   ├── api.js
│   │   └── components/
│   └── package.json
├── netlify.toml
└── README.md
```

## Local Setup

### Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env: MONGODB_URI=<your Atlas URI>  PORT=5000
node src/index.js
```

### Frontend
```bash
cd frontend
npm install
# Create .env: REACT_APP_API_URL=http://localhost:5000
npm start
```

## Deployment

### Backend → Render (free tier)
1. Go to https://render.com and sign in with GitHub
2. Click **New → Web Service**
3. Connect your `Deskflow` repo
4. Set:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `node src/index.js`
5. Add environment variable:
   - `MONGODB_URI` = your MongoDB Atlas connection string
6. Click **Deploy** — copy the URL (e.g. `https://deskflow-backend.onrender.com`)

### Frontend → Netlify
1. Go to https://netlify.com and sign in with GitHub
2. Click **Add new site → Import an existing project**
3. Connect your `Deskflow` repo
4. Netlify auto-detects `netlify.toml` — no manual config needed
5. Add environment variable:
   - `REACT_APP_API_URL` = your Render backend URL from above
6. Click **Deploy site**

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /tickets | Create a ticket |
| GET | /tickets | List tickets (?status, ?priority, ?breached=true) |
| PATCH | /tickets/:id | Update ticket (enforces transition rules) |
| DELETE | /tickets/:id | Delete a ticket |
| GET | /tickets/stats | Aggregate stats per status/priority + SLA breached count |

## Features
- 4-column kanban board (Open → In Progress → Resolved → Closed)
- Strict status transition rules enforced server-side
- SLA tracking: urgent(1h), high(4h), medium(24h), low(72h)
- Derived fields: `ageMinutes` and `slaBreached` computed at read time
- Drag-and-drop cards between columns with transition validation
- Priority + SLA-breached filters (combinable)
- Stats strip with live counts
- Inline form validation
