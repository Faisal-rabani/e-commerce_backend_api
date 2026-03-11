# E-Commerce Backend

A production-ready, scalable e-commerce backend built with Node.js, Express, and PostgreSQL. Designed to handle product listings, order processing, and user authentication with enterprise-grade security and performance.

## Features

- **User Management**: Secure registration, login with account lockout protection
- **Product Catalog**: Browse products with pagination and caching
- **Order Processing**: Create orders with inventory management and transactions
- **Authentication**: JWT-based authentication with role-based access control
- **Security**: Bcrypt password hashing, SQL injection prevention, rate limiting, CORS
- **Performance**: Redis caching, connection pooling, response compression
- **Scalability**: Horizontal scaling support, stateless API design
- **Audit Logging**: Track all critical actions for compliance
- **Error Handling**: Centralized error handling with secure error messages

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 12+
- Redis 6+

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd ecommerce-backend
```

2. Install dependencies
```bash
npm install
```

3. Configure environment
```bash
cp .env.example .env
# Edit .env with your database credentials
```

4. Initialize database
```bash
npm run migrate
```

5. Start development server
```bash
npm run dev
```

Server runs on `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Products
- `GET /api/products` - Get all products (paginated)
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product (admin only)

### Orders
- `POST /api/orders` - Create order
- `GET /api/orders` - Get user's orders
- `GET /api/orders/:id` - Get order by ID
- `PATCH /api/orders/:id/status` - Update order status (admin only)

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for detailed endpoint documentation.

## Architecture

The system is built with a layered architecture:

```
Routes (API endpoints)
    ↓
Middleware (validation, auth, error handling)
    ↓
Services (business logic)
    ↓
Data Layer (PostgreSQL, Redis)
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed architecture documentation.

## Security

This backend implements multiple security layers:

- **Authentication**: JWT tokens with configurable expiration
- **Authorization**: Role-based access control (RBAC)
- **Password Security**: Bcrypt hashing with account lockout
- **API Security**: Helmet.js headers, CORS, rate limiting
- **Data Protection**: Parameterized queries, input validation
- **Audit Logging**: Track all critical actions
- **HTTPS/TLS**: Enforced in production

See [SECURITY.md](./SECURITY.md) for comprehensive security documentation.

## Deployment

### Docker
```bash
docker-compose up -d
```

### Kubernetes
```bash
kubectl apply -f k8s/deployment.yaml
```

### Cloud Platforms
- AWS (RDS + ElastiCache + EC2/ECS)
- Azure (Database for PostgreSQL + Azure Cache for Redis)
- Google Cloud (Cloud SQL + Memorystore)

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions.

## Performance

### Caching Strategy
- Product listings: 1 hour cache
- Individual products: 1 hour cache
- Automatic cache invalidation on updates

### Database Optimization
- Connection pooling (max 20 connections)
- Indexed columns for fast queries
- Pagination for large result sets
- Transaction support for data consistency

### Response Optimization
- Gzip compression enabled
- JSON response formatting
- Minimal payload sizes

## Scalability

### Horizontal Scaling
- Stateless API servers (run multiple instances)
- Load balancer distributes traffic
- Shared PostgreSQL database
- Shared Redis cache

### Expected Performance
- 1000+ concurrent users
- 10,000+ requests per minute
- Sub-second response times for cached endpoints

## Environment Variables

```bash
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ecommerce
DB_USER=postgres
DB_PASSWORD=your_password

# JWT
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRY=24h

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Server
PORT=3000
NODE_ENV=development

# Security
BCRYPT_ROUNDS=10
MAX_LOGIN_ATTEMPTS=5
LOCK_TIME=15m

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## Project Structure

```
src/
├── config/
│   ├── database.js       # PostgreSQL connection pool
│   └── redis.js          # Redis client
├── db/
│   └── migrations.js     # Database schema
├── middleware/
│   ├── auth.js           # JWT verification & RBAC
│   ├── validation.js     # Input validation
│   └── errorHandler.js   # Error handling
├── services/
│   ├── authService.js    # Authentication logic
│   ├── productService.js # Product operations
│   └── orderService.js   # Order processing
├── routes/
│   ├── auth.js           # Auth endpoints
│   ├── products.js       # Product endpoints
│   └── orders.js         # Order endpoints
└── index.js              # Express app setup
```

## Testing

```bash
npm test
```

## Monitoring

### Health Check
```bash
curl http://localhost:3000/health
```

### Logs
- HTTP request logs (Morgan)
- Error logs with stack traces
- Audit logs for compliance

## Contributing

1. Create a feature branch
2. Make your changes
3. Run tests
4. Submit a pull request

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.

## Roadmap

- [ ] Payment integration (Stripe/PayPal)
- [ ] Advanced search with Elasticsearch
- [ ] Email notifications
- [ ] SMS alerts
- [ ] Analytics dashboard
- [ ] GraphQL API
- [ ] API versioning
- [ ] Webhook support
- [ ] Inventory forecasting
- [ ] Recommendation engine
