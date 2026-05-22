# ApplyBoard

ApplyBoard is a full-stack internship application tracker built with React, Node.js, and Express. It helps students manage applications, deadlines, interviews, contacts, notes, and follow-ups from one dashboard.

## Features

- Add, edit, delete, search, and filter applications
- Dashboard metrics for active applications, interviews, offers, and urgent follow-ups
- Status pipeline for Saved, Applied, Assessment, Interview, Offer, and Rejected
- Deadline tracking with overdue and upcoming states
- Responsive frontend built for desktop and mobile
- REST API with server-side validation
- Production build served by the Express backend

## Tech Stack

- React
- JavaScript
- HTML
- CSS
- Node.js
- Express

## Run Locally

```bash
npm install
npm run dev
```

Frontend: `http://localhost:5173`

Backend: `http://localhost:5001/api/health`

## Build

```bash
npm run build
npm start
```

## Deploy On Render

1. Push this project to GitHub.
2. Create a new Web Service on Render.
3. Connect the GitHub repository.
4. Use these settings:

```text
Build Command: npm install && npm run build
Start Command: npm start
```

Render also detects `render.yaml` automatically.

## API Routes

```text
GET    /api/health
GET    /api/applications
POST   /api/applications
PATCH  /api/applications/:id
DELETE /api/applications/:id
GET    /api/metrics
```
