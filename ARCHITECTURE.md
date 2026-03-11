# E-Commerce Backend Architecture

## System Overview

This is a production-ready, scalable e-commerce backend built with Node.js, Express, and PostgreSQL. The architecture follows industry best practices for security, performance, and maintainability.

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Applications                      │
└────────────────────────┬────────────────────────────────────┘
                         │
                    HTTP/HTTPS
                         │
┌────────────────────────▼────────────────────────────────────┐
│                   Load Balancer (Nginx)                      │
│              (Horizontal Scaling Layer)                      │
└────────────────────────┬────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
┌───────▼──────┐ ┌──────▼──────┐ ┌──────▼──────┐
│  API Server  │ │ API Server  │ │ API Server  │
│   Instance 1 │ │ Instance 2  │ │ Instance N  │
└───────┬──────┘ └──────┬──────┘ └──────┬──────┘
        │                │                │
        └────────────────┼────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
┌───────▼──────┐  ┌──────▼──────┐  ┌─────▼──────┐
│  PostgreSQL  │  │    Redis    │  │  Audit Log │
│   Primary    │  │   Cache     │  │  Database  │
└──────────────┘  └─────────────┘  └────────────┘
```

## Core Components

### 1. API Layer (`src/routes/`)
- **auth.js**: User registration and login
- **products.js**: Product catalog management
- **orders.js**: Order processing and management

### 2. Service Layer (`src/services/`)
- **authService.js**: Authentication logic with account lockout
- **productService.js**: Product operations with caching
- **orderService.js**: Order processing with transactions

### 3. Middleware (`src/middleware/`)
- **auth.js**: JWT verification and role-based access control
- **validation.js**: Request body validation using Joi
- **errorHandler.js**: Centralized error handling

### 4. Data Layer
- **PostgreSQL**: Primary data store with connection pooling
- **Redis**: Caching layer for products and sessions

## Security Architecture

### Authentication & Authorization
1. **Password Security**
   - Bcrypt hashing with configurable rounds (default: 10)
   - Passwords never stored in plain text
   - Account lockout after 5 failed attempts (15 minutes)

2. **JWT Tokens**
   - Signed with HS256 algorithm
   - Configurable expiration (default: 24 hours)
   - Verified on every protected endpoint

3. **Role-Based Access Control (RBAC)**
   - Admin-only endpoints for product creation and order management
   - User isolation for order access

### API Security
1. **Helmet.js**: Sets security HTTP headers
   - X-Frame-Options: DENY
   - X-Content-Type-Options: nosniff
   - Strict-Transport-Security
   - Content-Security-Policy

2. **CORS**: Configurable origin whitelist
3. **Rate Limiting**: 100 requests per 15 minutes per IP
4. **Input Validation**: Joi schema validation on all inputs
5. **SQL Injection Prevention**: Parameterized queries throughout

### Data Protection
1. **Audit Logging**: All critical actions logged with user ID and IP
2. **Transaction Safety**: Database transactions for order processing
3. **Connection Pooling**: Secure connection management

## Scalability Features

### Horizontal Scaling
- Stateless API servers (can run multiple instances)
- Load balancer distributes traffic
- Shared PostgreSQL database
- Shared Redis cache

### Performance Optimization
1. **Caching Strategy**
   - Product listings cached for 1 hour
   - Individual products cached for 1 hour
   - Cache invalidation on updates

2. **Database Optimization**
   - Connection pooling (max 20 connections)
   - Indexed columns for fast queries
   - Pagination for large result sets

3. **Response Compression**
   - Gzip compression enabled
   - Reduces bandwidth usage

### Database Scaling
- Read replicas for product queries
- Write operations to primary
- Connection pooling prevents connection exhaustion

## Data Models

### Users Table
```sql
- id (PK)
- email (UNIQUE)
- password_hash
- first_name, last_name
- is_active
- failed_login_attempts
- locked_until (for account lockout)
- created_at, updated_at
```

### Products Table
```sql
- id (PK)
- sku (UNIQUE)
- name, description
- price
- stock_quantity
- category
- is_active
- created_at, updated_at
```

### Orders Table
```sql
- id (PK)
- user_id (FK)
- order_number (UNIQUE)
- total_amount
- status (pending, processing, shipped, delivered, cancelled)
- payment_status (unpaid, paid, refunded)
- shipping_address
- created_at, updated_at
```

### Order Items Table
```sql
- id (PK)
- order_id (FK)
- product_id (FK)
- quantity
- unit_price (snapshot at order time)
- created_at
```

### Audit Logs Table
```sql
- id (PK)
- user_id (FK)
- action
- resource_type, resource_id
- changes (JSONB)
- ip_address
- created_at
```

## Deployment Considerations

### Environment Variables
- Database credentials
- JWT secret (must be strong and unique)
- Redis connection details
- Rate limiting configuration
- CORS allowed origins

### Monitoring & Logging
- Morgan HTTP request logging
- Error logging with stack traces
- Audit trail for compliance
- Health check endpoint

### Database Backups
- Regular automated backups
- Point-in-time recovery capability
- Separate audit log database for compliance

### Infrastructure
- Use managed PostgreSQL (AWS RDS, Azure Database)
- Use managed Redis (AWS ElastiCache, Azure Cache)
- Deploy behind load balancer
- Use HTTPS/TLS for all connections
- Implement WAF (Web Application Firewall)

## Performance Metrics

### Expected Performance
- Product listing: <100ms (cached)
- Product detail: <50ms (cached)
- User registration: <200ms
- Login: <300ms (bcrypt hashing)
- Order creation: <500ms (transaction)
- Order retrieval: <100ms

### Scalability Targets
- 1000+ concurrent users
- 10,000+ requests per minute
- Sub-second response times for cached endpoints
- Horizontal scaling to N instances

## Future Enhancements

1. **Payment Integration**
   - Stripe/PayPal integration
   - Payment webhook handling
   - PCI compliance

2. **Search & Filtering**
   - Elasticsearch for advanced search
   - Faceted filtering

3. **Notifications**
   - Email notifications
   - SMS alerts
   - Push notifications

4. **Analytics**
   - User behavior tracking
   - Sales analytics
   - Inventory forecasting

5. **API Versioning**
   - /api/v1/, /api/v2/ endpoints
   - Backward compatibility

6. **GraphQL**
   - Alternative to REST API
   - Reduced over-fetching
