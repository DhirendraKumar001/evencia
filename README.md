# Evencia

Evencia is a full-stack event discovery and ticket booking application. It helps users browse events, filter plans, create bookings, complete Razorpay payments, and manage their profiles. Administrators can create events, update capacity, review bookings, and manage the catalog.

## Features

- User registration and login with JWT authentication
- Event search, category filters, date filters, and price filters
- Event details and availability tracking
- Free ticket booking and Razorpay payment bookings
- Booking history and confirmed booking cancellation
- Refund handling for eligible Razorpay payments
- Admin dashboard for events and bookings
- Responsive React interface

## Tech Stack

**Frontend**

- React
- Vite
- React Router
- Tailwind CSS

**Backend**

- Node.js
- Express
- MySQL
- JSON Web Tokens
- bcryptjs
- Razorpay

## Project Structure

```text
Evencia/
├── frontend/       React and Vite client
├── backend/        Express API and MySQL models
└── README.md
```

## Prerequisites

- Node.js 18 or newer
- npm
- MySQL 8 or compatible
- A Razorpay test account for paid bookings

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/DhirendraKumar001/evencia.git
cd evencia
```

### 2. Configure the backend

Copy the example environment file and replace the placeholder values:

```bash
cd backend
cp .env.example .env
```

Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` for MySQL. Configure `JWT_SECRET`, `JWT_EXPIRES_IN`, and Razorpay test credentials. Never commit the real `.env` file.

### 3. Install dependencies

From the project root:

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 4. Start MySQL and the application

The backend creates the required database tables automatically when it starts:

```bash
cd backend
npm run dev
```

In a second terminal, start the frontend:

```bash
cd frontend
npm run dev
```

The frontend is available at `http://localhost:5173` by default. The API runs on `http://localhost:5000/api` unless configured differently.

Create an admin account or promote an existing account with the provided backend scripts:

```bash
cd backend
npm run make-admin
```

Refer to the script prompts and environment values before running it.

## Frontend Environment

The frontend reads `VITE_API_URL` from `frontend/.env`.

```text
VITE_API_URL=http://localhost:5000/api
```

## Validation

Run the backend tests:

```bash
cd backend
npm test
```

Check the frontend build and lint rules:

```bash
cd frontend
npm run build
npm run lint
```

## API Overview

- `POST /api/auth/register` - Register a user
- `POST /api/auth/login` - Sign in
- `GET /api/auth/me` - Get the current authenticated user
- `GET /api/events` - List upcoming events
- `GET /api/events/search` - Search and filter events
- `POST /api/bookings` - Create a free booking
- `POST /api/bookings/event/:id` - Start a paid or free event booking
- `POST /api/bookings/verify-payment` - Verify a Razorpay payment
- `GET /api/bookings/my` - List the current user's bookings

## Security

Keep database passwords, JWT secrets, and Razorpay credentials in local environment files. The repository ignores `.env` files and should not contain production credentials.

## AI-Assisted Development

AI assistance was used in this project to help with:

- Designing and implementing the React and Vite frontend
- Building the Node.js, Express, and MySQL backend
- Implementing JWT authentication and role-based admin access
- Creating event discovery, filtering, booking, and cancellation flows
- Integrating Razorpay payment order creation and payment verification
- Developing booking and refund handling for paid and free events
- Adding backend tests for event bookings and Razorpay orders
- Structuring the project, environment setup, and README documentation
