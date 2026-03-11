# E-Commerce Backend API Documentation

## Base URL
```
http://localhost:3000/api
```

## Authentication
All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

---

## Authentication Endpoints

### Register User
**POST** `/auth/register`

Request body:
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123",
  "first_name": "John",
  "last_name": "Doe"
}
```

Response (201):
```json
{
  "user": {
    "id": 1,
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe"
  }
}
```

### Login
**POST** `/auth/login`

Request body:
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123"
}
```

Response (200):
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "user@example.com"
  }
}
```

---

## Product Endpoints

### Get All Products
**GET** `/products?page=1&limit=20&category=electronics`

Query parameters:
- `page` (optional): Page number, default 1
- `limit` (optional): Items per page, default 20
- `category` (optional): Filter by category

Response (200):
```json
{
  "products": [
    {
      "id": 1,
      "sku": "PROD-001",
      "name": "Laptop",
      "description": "High-performance laptop",
      "price": "999.99",
      "stock_quantity": 50,
      "category": "electronics",
      "is_active": true,
      "created_at": "2024-01-15T10:30:00Z",
      "updated_at": "2024-01-15T10:30:00Z"
    }
  ],
  "page": 1,
  "limit": 20
}
```

### Get Product by ID
**GET** `/products/:id`

Response (200):
```json
{
  "product": {
    "id": 1,
    "sku": "PROD-001",
    "name": "Laptop",
    "description": "High-performance laptop",
    "price": "999.99",
    "stock_quantity": 50,
    "category": "electronics",
    "is_active": true,
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z"
  }
}
```

### Create Product (Admin Only)
**POST** `/products`

Headers:
```
Authorization: Bearer <admin_token>
```

Request body:
```json
{
  "sku": "PROD-002",
  "name": "Desktop Computer",
  "description": "Powerful desktop for gaming",
  "price": 1299.99,
  "stock_quantity": 30,
  "category": "electronics"
}
```

Response (201):
```json
{
  "product": {
    "id": 2,
    "sku": "PROD-002",
    "name": "Desktop Computer",
    "description": "Powerful desktop for gaming",
    "price": "1299.99",
    "stock_quantity": 30,
    "category": "electronics",
    "is_active": true,
    "created_at": "2024-01-15T11:00:00Z",
    "updated_at": "2024-01-15T11:00:00Z"
  }
}
```

---

## Order Endpoints

### Create Order
**POST** `/orders`

Headers:
```
Authorization: Bearer <token>
```

Request body:
```json
{
  "items": [
    {
      "product_id": 1,
      "quantity": 2
    },
    {
      "product_id": 2,
      "quantity": 1
    }
  ],
  "shipping_address": "123 Main St, City, State 12345"
}
```

Response (201):
```json
{
  "order": {
    "id": 1,
    "user_id": 1,
    "order_number": "ORD-1705318200000-abc123def",
    "total_amount": "3199.97",
    "status": "pending",
    "payment_status": "unpaid",
    "shipping_address": "123 Main St, City, State 12345",
    "created_at": "2024-01-15T12:00:00Z",
    "updated_at": "2024-01-15T12:00:00Z"
  }
}
```

### Get User's Orders
**GET** `/orders?page=1&limit=10`

Headers:
```
Authorization: Bearer <token>
```

Query parameters:
- `page` (optional): Page number, default 1
- `limit` (optional): Items per page, default 10

Response (200):
```json
{
  "orders": [
    {
      "id": 1,
      "user_id": 1,
      "order_number": "ORD-1705318200000-abc123def",
      "total_amount": "3199.97",
      "status": "pending",
      "payment_status": "unpaid",
      "shipping_address": "123 Main St, City, State 12345",
      "created_at": "2024-01-15T12:00:00Z",
      "updated_at": "2024-01-15T12:00:00Z"
    }
  ],
  "page": 1,
  "limit": 10
}
```

### Get Order by ID
**GET** `/orders/:id`

Headers:
```
Authorization: Bearer <token>
```

Response (200):
```json
{
  "order": {
    "id": 1,
    "user_id": 1,
    "order_number": "ORD-1705318200000-abc123def",
    "total_amount": "3199.97",
    "status": "pending",
    "payment_status": "unpaid",
    "shipping_address": "123 Main St, City, State 12345",
    "items": [
      {
        "product_id": 1,
        "quantity": 2,
        "unit_price": "999.99"
      }
    ],
    "created_at": "2024-01-15T12:00:00Z",
    "updated_at": "2024-01-15T12:00:00Z"
  }
}
```

### Update Order Status (Admin Only)
**PATCH** `/orders/:id/status`

Headers:
```
Authorization: Bearer <admin_token>
```

Request body:
```json
{
  "status": "shipped"
}
```

Valid statuses: `pending`, `processing`, `shipped`, `delivered`, `cancelled`

Response (200):
```json
{
  "order": {
    "id": 1,
    "user_id": 1,
    "order_number": "ORD-1705318200000-abc123def",
    "total_amount": "3199.97",
    "status": "shipped",
    "payment_status": "unpaid",
    "shipping_address": "123 Main St, City, State 12345",
    "created_at": "2024-01-15T12:00:00Z",
    "updated_at": "2024-01-15T12:00:00Z"
  }
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "errors": ["email must be a valid email", "password must be at least 8 characters"]
}
```

### 401 Unauthorized
```json
{
  "error": "Invalid token"
}
```

### 403 Forbidden
```json
{
  "error": "Admin access required"
}
```

### 404 Not Found
```json
{
  "error": "Product not found"
}
```

### 409 Conflict
```json
{
  "error": "Resource already exists"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal server error"
}
```

---

## Rate Limiting
- Rate limit: 100 requests per 15 minutes per IP
- Headers returned:
  - `X-RateLimit-Limit`: 100
  - `X-RateLimit-Remaining`: Remaining requests
  - `X-RateLimit-Reset`: Reset time in seconds
