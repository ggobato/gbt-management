# GBT Management

An internal business management system designed for a small B2B uniform manufacturing company.

The application aims to centralize customer information, order management, production tracking, deliveries and financial operations, improving operational efficiency and providing visibility into production costs and profitability.

## Project Status

Under active development. The backend foundation and the customer management module are implemented, organized in a modular structure ready to receive new modules.

## Technology Stack

### Backend
- Python 3.12
- FastAPI
- SQLAlchemy (Core, parameterized SQL)
- SQLite
- Pydantic
- Uvicorn

### Frontend (planned)
The frontend stack is still being defined. The main goals are a simple interface for daily operations and clear financial dashboards.

## Current Features

### Customers
- Customer registration
- Customer listing (active only by default, with optional inactive filter)
- Customer retrieval by ID
- Partial customer updates
- Customer deactivation and reactivation (soft delete)

### General
- Input validation (CNPJ, CEP, UF and email format)
- Empty values normalized to null
- Database integrity constraints
- Transaction management
- Interactive API documentation (Swagger UI and ReDoc)

## Project Structure

```
gbt-management/
├── backend/
│   ├── app/
│   │   ├── crud/
│   │   │   ├── __init__.py
│   │   │   └── clientes.py
│   │   ├── routers/
│   │   │   ├── __init__.py
│   │   │   └── clientes.py
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   └── clientes.py
│   │   ├── __init__.py
│   │   ├── database.py
│   │   └── main.py
│   └── requirements.txt
├── database/
│   ├── schema_01_clientes.sql
│   ├── schema.sql
│   └── init_db.py
├── .gitignore
└── README.md
```

### Backend Organization

Each business module (customers, orders, ...) is split into three layers:

| Layer | Responsibility |
|---|---|
| `schemas/` | Pydantic models: validate and describe the shape of the data |
| `routers/` | HTTP endpoints: receive requests, call crud functions, return status codes |
| `crud/` | Database access: parameterized SQL queries that return plain dicts |

A request flows through the layers in one direction:

```
request → main.py → routers/ → crud/ → database.py → SQLite
```

`main.py` only creates the application and registers the routers. `database.py` creates the SQLite connection and enables foreign keys on every connection.

Adding a new module means creating one file in each layer (for example `schemas/pedidos.py`, `routers/pedidos.py` and `crud/pedidos.py`) and registering the router in `main.py`.

### Database Files

| File | Purpose |
|---|---|
| `schema_01_clientes.sql` | Working schema used in current development (users, customers and customer attachments) |
| `schema.sql` | Full reference schema for the finished system (40 tables). New modules are brought into the working database from it step by step |
| `init_db.py` | Creates a database from the full reference schema. Not used in the current development flow |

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

### Create and activate a virtual environment

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

### Install dependencies

```bash
python -m pip install -r backend/requirements.txt
```

### Initialize the database

Creates `database/gestao_teste.db` from the working schema:

```bash
python -c "import sqlite3; from pathlib import Path; conn = sqlite3.connect('database/gestao_teste.db'); conn.executescript(Path('database/schema_01_clientes.sql').read_text(encoding='utf-8')); conn.close()"
```

Run this only once, on a new database. The application refuses to start if the database file does not exist.

### Start the application

```bash
python -m uvicorn app.main:app --app-dir backend --reload
```

The API will be available at:

- API: http://127.0.0.1:8000
- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc

## API Endpoints

### General

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | API root |
| GET | `/health` | Health check (API and database connection) |

### Customers

| Method | Endpoint | Description |
|---|---|---|
| GET | `/clientes` | List active customers (`?incluir_inativos=true` to include inactive ones) |
| POST | `/clientes` | Register a customer |
| GET | `/clientes/{cliente_id}` | Retrieve a customer (active or inactive) |
| PATCH | `/clientes/{cliente_id}` | Update customer information (only the fields sent are changed) |
| DELETE | `/clientes/{cliente_id}` | Deactivate a customer |
| PATCH | `/clientes/{cliente_id}/reativar` | Reactivate a customer |

Customer deletion is implemented as soft deletion (`ativo = 0`) to preserve historical business relationships.

### Validation Rules

| Field | Rule |
|---|---|
| `razao_social` | Required, cannot be empty |
| `cnpj` | 14 characters (alphanumeric format supported); dots, slash and dash are removed; must be unique |
| `cep` | 8 digits; dash is removed |
| `uf` | Valid Brazilian state code; converted to uppercase |
| `email` | Valid email format |
| Any text field | Empty or whitespace-only values are stored as null |

## Development Roadmap

- [x] Requirements definition
- [x] Database design
- [x] Backend initialization
- [x] Customer CRUD API
- [x] Backend architecture refactoring
- [ ] Frontend development (customer preview first)
- [ ] Order management
- [ ] Financial management (payments and receivables)
- [ ] Financial dashboards
- [ ] Backup and recovery
- [ ] Local network deployment
- [ ] Authentication and authorization
- [ ] Customer search
- [ ] Customer attachments
- [ ] Production management
- [ ] Delivery management
- [ ] Database migrations
- [ ] Automated testing
- [ ] SQLAlchemy ORM integration (postponed: raw SQL for now)

## Architecture

The system follows an incremental development approach, prioritizing data integrity, maintainability and practical business requirements.

SQLite provides lightweight local persistence, while FastAPI exposes the application functionality through a REST API.

The backend is organized by module and layer (schemas, routers and crud), using parameterized SQL through SQLAlchemy Core.

### Database Conventions

- Money is stored in cents (integer)
- Fractional quantities are stored in thousandths of the unit
- Percentages are stored in basis points (10000 = 100%)
- Dates are stored as ISO 8601 text; automatic timestamps are in UTC
- Tables use `STRICT` mode and foreign keys with `ON DELETE RESTRICT`
- Business records are deactivated or reversed, not deleted

## Data Privacy

This repository contains application source code and database schema definitions only.

Actual business records, local databases, confidential documents, credentials and customer attachments are excluded from version control.

## Development Status Notice

This application is under development and is not yet intended for production use. Authentication, backups and deployment security are planned for future development stages.