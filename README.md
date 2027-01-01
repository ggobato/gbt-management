# GBT Management

An internal business management system designed for a small B2B uniform manufacturing company.

The application aims to centralize customer information, order management, production tracking, deliveries and financial operations, improving operational efficiency and providing visibility into production costs and profitability.

## Project Status

Under active development. Customer management, user login and order import are implemented in both the API and the web interface. Financial management of each order is the next module.

## Technology Stack

### Backend
- Python 3.12
- FastAPI
- SQLAlchemy (Core, parameterized SQL)
- SQLite
- Pydantic
- Uvicorn
- openpyxl (order spreadsheets)

### Frontend
- React and TypeScript
- Vite
- Tailwind CSS
- React Router

## Current Features

### Authentication
- Login and logout with server-side sessions (7 days)
- All customer and order routes require login
- Passwords hashed with scrypt; session tokens stored only as hashes
- Command-line script to create users, change passwords and deactivate users

### Customers
- Customer registration
- Customer listing (active only by default, with optional inactive filter)
- Customer retrieval by ID
- Partial customer updates
- Customer deactivation and reactivation (soft delete)
- Customer search by name, contact, email or city
- Address autofill by CEP (ViaCEP)

### Orders
- Order import from the company's Excel template
- Review before saving: errors block the import, warnings do not
- Customer suggested by code or CNPJ
- Order listing with search by order number or customer
- Order details: items, sizes, embroidery and prints, installments and amounts received
- Download of the imported spreadsheet
- Order cancellation (kept in the database, installments canceled and payments reversed)
- Orders listed on the customer page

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
│   │   ├── crud/            # clientes, pedidos, sessoes, usuarios
│   │   ├── routers/         # auth, clientes, pedidos
│   │   ├── schemas/         # auth, clientes
│   │   ├── database.py
│   │   ├── dependencias.py
│   │   ├── importar.py
│   │   ├── leitor_planilha.py
│   │   ├── main.py
│   │   └── seguranca.py
│   ├── gerenciar_usuarios.py
│   ├── ler_planilha.py
│   └── requirements.txt
├── database/
│   ├── migrations/
│   │   ├── 001_clientes.sql
│   │   ├── 002_sessoes.sql
│   │   └── 003_pedidos.sql
│   ├── migrar.py
│   └── schema.sql
├── frontend/
│   ├── public/
│   └── src/
│       ├── api/             # calls to the backend
│       ├── components/      # shared parts (layout, session, form field, order details)
│       ├── lib/             # formatting, styles and session context
│       └── pages/           # one file per screen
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

Adding a new module means creating one file in each layer (for example `schemas/clientes.py`, `routers/clientes.py` and `crud/clientes.py`) and registering the router in `main.py`.

`seguranca.py` hashes passwords and session tokens. `dependencias.py` holds `usuario_logado`, the dependency that rejects requests without a valid session. New modules are protected by adding it when the router is registered in `main.py`.

Orders have no file in `schemas/`, because their data comes from a spreadsheet instead of JSON. `leitor_planilha.py` reads the Excel file and lists errors and warnings. `importar.py` checks the result against the database (customer, repeated order number, payment method) before `crud/pedidos.py` saves everything in one transaction.

### Database Files

| File | Purpose |
|---|---|
| `migrations/` | Numbered SQL files, applied in order. Never edit one after it has been applied |
| `schema.sql` | Full reference schema for the finished system (39 tables). New modules are brought into the working database from it step by step |
| `migrar.py` | Applies pending migrations to the database |

## Getting Started

### Prerequisites

- Python 3.12
- Git
- SQLite 3.37 or newer
- Node.js 22.12 or newer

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

```bash
npm --prefix frontend install
```

### Initialize the database

Creates `database/gestao_teste.db` from the working schema:

```bash
python database/migrar.py
```

Run it again whenever a new file is added to `database/migrations/`: only pending migrations are applied, and a backup is created first.

### Start the application

```bash
python -m uvicorn app.main:app --app-dir backend --reload
```

The API will be available at:

- API: http://127.0.0.1:8000
- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc

### Create a user

```bash
python backend/gerenciar_usuarios.py
```

Choose option 2. The same script lists users, changes passwords and activates or deactivates users.

In another terminal, start the web interface:

```bash
npm --prefix frontend run dev
```

Then open http://localhost:5173.

## API Endpoints

### General

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | API root |
| GET | `/health` | Health check (API and database connection) |

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/login` | Log in and receive the session cookie |
| POST | `/auth/logout` | End the current session |
| GET | `/auth/eu` | Return the logged-in user |

All `/clientes` and `/pedidos` routes return 401 without a valid session.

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

### Orders

| Method | Endpoint | Description |
|---|---|---|
| GET | `/pedidos` | List orders (`?cliente_id=1` for one customer, `?incluir_cancelados=true` to include canceled ones) |
| POST | `/pedidos/conferir` | Read a spreadsheet and return its data, errors, warnings and suggested customer, without saving |
| POST | `/pedidos` | Import a spreadsheet for the chosen customer |
| GET | `/pedidos/{pedido_id}` | Retrieve a complete order |
| GET | `/pedidos/{pedido_id}/planilha` | Download the imported spreadsheet |
| POST | `/pedidos/{pedido_id}/cancelar` | Cancel an order |

Imported spreadsheets are stored in `anexos/pedidos/`, outside version control. The file limit is 5 MB.

To check a spreadsheet in the terminal, without saving anything:

```bash
python backend/ler_planilha.py path/to/order.xlsx
```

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
- [X] Database migrations
- [x] Customer screens (web interface)
- [x] User login
- [x] Customer search
- [x] Order import and order screens
- [ ] Financial management (payments and receivables)
- [ ] Financial dashboards
- [ ] Backup and recovery
- [ ] Local network deployment
- [ ] Customer attachments
- [ ] Production management
- [ ] Delivery management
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

This application is under development and is not yet intended for production use. Automated backups and deployment security are planned for future development stages.