# ERP POC V1 - Approval Flow Orchestration App

A standalone AI Agentic App that centralizes and automates cross-departmental approval flows for finance-related activities (Tenders/RFPs, policy updates, staff transfers, appointments, etc.).

## Architecture

- **Frontend:** React 18 + TypeScript + Tailwind CSS + Vite
- **Backend:** Node.js + Express + SQLite (dev) / PostgreSQL (prod)
- **AI:** OpenAI API for triage, document summarization, compliance checks
- **Containerization:** Docker Compose

## Project Structure

```
ERP_POC_V1/
├── server/              # Express backend API
│   ├── src/
│   │   ├── index.js     # Entry point
│   │   ├── db.js        # SQLite database connection
│   │   ├── routes/      # API route handlers
│   │   ├── services/    # Business logic (AI, notifications)
│   │   └── controllers/ # Route controllers
├── client/              # React frontend
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── pages/       # Page components
│   │   └── services/    # API client services
├── Docs/                # Project documentation
│   ├── plan.md          # Detailed POC plan
│   └── ERP_POC_V1_Plan.pdf
├── docker-compose.yml   # Multi-service orchestration
└── .gitignore
```

## Quick Start

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- OpenAI API key

### Local Development

1. **Clone & Setup**
   ```bash
   cd D:\Applications\ERP_POC_V1
   ```

2. **Backend**
   ```bash
   cd server
   npm install
   cp .env.example .env
   # Edit .env and add your OPENAI_API_KEY
   npm run dev
   ```

3. **Frontend**
   ```bash
   cd client
   npm install
   npm run dev
   ```

4. **Or with Docker Compose**
   ```bash
   docker-compose up --build
   ```

### Access Points
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000
- API Health: http://localhost:5000/api/health

## Core Features

- Visual workflow builder with conditional branching
- Request submission with document upload
- AI-powered triage & compliance checking
- Smart reminders & auto-escalation
- Full audit trail
- Role-based dashboards

## License

MIT - Built for POC demonstration