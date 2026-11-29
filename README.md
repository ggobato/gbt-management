# GBT Management

An internal business management system designed for a small B2B uniform manufacturing company.

The application aims to centralize customer information, order management, production tracking, deliveries and financial operations, improving operational efficiency and providing visibility into production costs and profitability.

## Project Status

Currently under active development. The initial backend infrastructure and customer management API have been implemented.

## Technology Stack

### Backend
- Python
- FastAPI
- SQLAlchemy
- SQLite
- Pydantic
- Uvicorn

### Planned Frontend
- React
- TypeScript
- Tailwind CSS
- Recharts

## Current Features

- Customer registration
- Customer listing
- Customer retrieval by ID
- Partial customer updates
- Customer deactivation and reactivation
- Input validation
- Database integrity constraints
- Transaction management
- Interactive API documentation

## Project Structure

```
gbt-management/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── database.py
│   │   └── schemas.py
│   └── requirements.txt
├── database/
│   ├── schema.sql
│   └── schema_01_clientes.sql
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.12
- Git
- SQLite 3.37 or newer

### Clone the repository

```bash
git clone https://github.com/ggobato/gbt-management.git
cd gbt-management
```

### Create a virtual environment

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

### Install dependencies

```bash
python -m pip install -r backend/requirements.txt
```

### Initialize the database

```bash
python -c "import sqlite3; from pathlib import Path; conn = sqlite3.connect('database/gestao_teste.db'); conn.executescript(Path('database/schema_01_clientes.sql').read_text(encoding='utf-8')); conn.close()"
```

### Start the application

```bash
python -m uvicorn app.main:app --app-dir backend --reload
```

The API will be available at:

- API: http://127.0.0.1:8000
- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | API root |
| GET | `/health` | Health check |
| GET | `/clientes` | List customers |
| POST | `/clientes` | Register a customer |
| GET | `/clientes/{cliente_id}` | Retrieve a customer |
| PATCH | `/clientes/{cliente_id}` | Update customer information |
| DELETE | `/clientes/{cliente_id}` | Deactivate a customer |
| PATCH | `/clientes/{cliente_id}/reativar` | Reactivate a customer |

Customer deletion is implemented through soft deletion to preserve historical business relationships.

## Development Roadmap

- [x] Requirements definition
- [x] Database design
- [x] Backend initialization
- [x] Customer CRUD API
- [ ] Automated testing
- [ ] Backend architecture refactoring
- [ ] SQLAlchemy ORM integration
- [ ] Database migrations
- [ ] Customer search and filtering
- [ ] Customer attachments
- [ ] Order management
- [ ] Production management
- [ ] Delivery management
- [ ] Financial management
- [ ] Frontend development
- [ ] Authentication and authorization
- [ ] Local network deployment
- [ ] Backup and recovery

## Architecture

The system follows an incremental development approach, prioritizing data integrity, maintainability and practical business requirements.

SQLite provides lightweight local persistence, while FastAPI exposes the application functionality through a REST API.

The current implementation uses parameterized SQL through SQLAlchemy, with plans to progressively introduce ORM models and a modular backend architecture.

## Data Privacy

This repository contains application source code and database schema definitions only.

Actual business records, local databases, confidential documents, credentials and customer attachments are excluded from version control.

## Development Status Notice

This application is currently under development and is not yet intended for production use. Authentication, automated testing and deployment security are planned for future development stages.
