# NEXUS ERP Management System

A modern, modular Enterprise Resource Planning (ERP) system designed to streamline business operations through a centralized workspace.

## Overview

NEXUS ERP helps businesses manage their daily operations, including employees, inventory, products, customers, suppliers, purchases, sales and reports.

## Key Modules

- **Dashboard** – Business overview and key statistics.
- **Employee Management** – Manage employee records.
- **Department Management** – Organize departments and designations.
- **Inventory Management** – Monitor products and stock.
- **Category Management** – Organize product categories.
- **Customer Management** – Manage customer information.
- **Supplier Management** – Manage supplier relationships.
- **Purchase Management** – Handle purchase records.
- **Sales Management** – Manage sales transactions.
- **Reports** – View business reports and insights.
- **Authentication** – Secure login and role-based access.

## Technology Stack

### Frontend

- React.js
- TypeScript
- Vite
- React Router
- Axios
- Framer Motion
- Recharts
- CSS

### Backend

- Python
- FastAPI
- SQLAlchemy
- Pydantic
- Alembic
- JWT Authentication

### Database

- PostgreSQL

### Development Tools

- Git & GitHub
- Visual Studio Code
- Postman

## Project Structure

```text
Mini-ERP-System/
├── backend/
│   ├── alembic/
│   ├── app/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── schemas/
│   │   └── services/
│   ├── requirements.txt
│   └── alembic.ini
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── styles/
│   └── package.json
│
└── README.md
```

## Local Setup

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd Mini-ERP-System
```

### 2. Backend Setup

```bash
cd backend

python -m venv venv
```

Activate the virtual environment:

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the backend environment variables and PostgreSQL database before starting the server.

Run the backend:

```bash
python -m uvicorn app.main:app --reload
```

Backend API: `http://127.0.0.1:8000`

API Documentation: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend

npm install

npm run dev
```

Frontend: `http://localhost:5173`

Configure the frontend API URL according to the backend environment.

## Security

- Environment files and sensitive credentials must not be committed.
- Authentication uses JWT-based access tokens.
- Access to operational modules is controlled by user roles.

## Project Status

Under development and review.

## License

All rights reserved. This project is intended for its designated client and development use.
