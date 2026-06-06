# Order Allocation System

A production-ready order management system with real-time stock allocation, concurrency control, and atomic transactions.

## 🚀 Features

- **Atomic Order Processing**: Uses database transactions with row-level locking
- **Concurrency Control**: Prevents overselling with `SELECT FOR UPDATE`
- **JWT Authentication**: Secure API endpoints with token-based auth
- **Rate Limiting**: Prevents abuse (max 5 orders per minute per user)
- **Pagination**: Efficient data fetching with server-side pagination
- **Soft Delete**: Products can be soft-deleted preserving data integrity
- **Comprehensive Logging**: Request logging and error tracking
- **Modern UI**: Responsive design with Tailwind CSS

## 🛠️ Tech Stack

### Backend

- Node.js with Express
- PostgreSQL (raw SQL, no ORM)
- JWT for authentication
- bcrypt for password hashing
- express-rate-limit for rate limiting
- Winston for logging

### Frontend

- Next.js 14 (App Router)
- Tailwind CSS
- Axios for API calls
- React Hot Toast for notifications
- React Icons

## 📦 Installation

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm or yarn

### Database Setup

1. Create PostgreSQL database:

```bash
createdb order_allocation_db
```
