# Vending Machine Stock Management API

## Project Overview
The Vending Machine Stock Management API is a backend application developed using Node.js, Express.js and MongoDB. It manages vending machine products, machine slots and stock quantities through REST APIs.

## Technologies Used
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- bcryptjs
- JSON Web Token (JWT)
- dotenv
- Postman
- Git and GitHub

## Main Features
- User registration and login
- Password hashing using bcryptjs
- JWT-based authentication
- Customer and technician roles
- Product CRUD operations
- Machine CRUD operations
- Slot and stock validation
- Technician-only stock refill
- MongoDB database integration

## Business Rules
1. Only technicians can refill machine stock.
2. Each slot can contain only one product.
3. Stock cannot exceed slot capacity.
4. Stock cannot be negative.
5. Duplicate slot numbers are not allowed.
6. Products must exist before assigning them to slots.

## Project Structure

```text
LG12-Vending-Machine-API/
├── config/
├── controllers/
├── middleware/
├── models/
├── routes/
├── scripts/
├── .env
├── .env.example
├── .gitignore
├── nodemon.json
├── server.js
├── package.json
└── README.md
```

## Installation

Clone the repository:

```bash
git clone https://github.com/nareshdayyala009/LG12-Vending-Machine-API.git
```

Navigate into the project:

```bash
cd LG12-Vending-Machine-API
```

Install dependencies:

```bash
npm install
```

## Environment Variables

Create a `.env` file in the project root:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Never upload your actual `.env` file to GitHub.

## Run the Project

Development mode:

```bash
npm run dev
```

Normal mode:

```bash
npm start
```

## API Routes

### Authentication

| Method | Endpoint |
|---|---|
| POST | /api/auth/register |
| POST | /api/auth/login |
| GET | /api/auth/me |

### Products

| Method | Endpoint |
|---|---|
| POST | /api/products |
| GET | /api/products |
| GET | /api/products/:id |
| PUT | /api/products/:id |
| DELETE | /api/products/:id |

### Machines

| Method | Endpoint |
|---|---|
| POST | /api/machines |
| GET | /api/machines |
| GET | /api/machines/:id |
| PUT | /api/machines/:id |
| DELETE | /api/machines/:id |
| PATCH | /api/machines/:id/slots/:slotNumber/refill |

## Testing

The API was tested using Postman.

Testing includes:
- User registration and login
- JWT authentication
- Role-based authorization
- Product CRUD operations
- Machine CRUD operations
- Duplicate slot validation
- Invalid product and machine IDs
- Negative stock validation
- Stock capacity validation
- Technician-only refill

## Team Members

- Bhargav – Server setup and user registration
- Akhilesh – Login and JWT authentication
- D. Naresh – Authentication middleware and access control
- Varun Krishna – CRUD operations and stock limit rules
- Nagaraju – Validation, error handling and testing

## Conclusion

The Vending Machine Stock Management API provides a backend solution for managing vending machine products, machines and stock. It uses authentication, role-based authorization and validation to maintain reliable stock management.
