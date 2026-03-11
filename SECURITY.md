# Security Best Practices & Implementation

## Overview

This document outlines the security measures implemented in the e-commerce backend and best practices for maintaining security in production.

## 1. Authentication Security

### Password Hashing
```javascript
// Using bcryptjs with configurable rounds
const hashedPassword = await bcrypt.hash(password, 10);
// Rounds: 10 for development, 12+ for production
```

**Why**: Bcrypt is slow by design, making brute-force attacks impractical.

### Account Lockout Mechanism
```javascript
// After 5 failed login attempts, account locks for 15 minutes
if (user.failed_login_attempts >= 5) {
  const lockTime = new Date(Date.now() + 15 * 60 * 1000);
  await pool.query('UPDATE users SET locked_until = $1 WHERE id = $2', [lockTime, user.id]);
}
```

**Why**: Prevents brute-force attacks on user accounts.

### JWT Token Security
```javascript
// Tokens signed with HS256 and configurable expiration
const token = jwt.sign(
  { id: user.id, email: user.email },
  process.env.JWT_SECRET,
  { expiresIn: '24h' }
);
```

**Best Practices**:
- Use strong, randomly generated JWT_SECRET (minimum 32 bytes)
- Set short expiration times (24 hours or less)
- Implement token refresh mechanism for long sessions
- Store tokens securely on client (HttpOnly cookies preferred)
- Revoke tokens on logout (maintain blacklist in Redis)

## 2. Authorization & Access Control

### Role-Based Access Control (RBAC)
```javascript
const verifyAdmin = async (req, res, next) => {
  const result = await pool.query(
    'SELECT role FROM users WHERE id = $1',
    [req.user.id]
  );
  
  if (result.rows[0].role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};
```

**Protected Endpoints**:
- POST /products (admin only)
- PATCH /orders/:id/status (admin only)

### User Isolation
```javascript
// Users can only access their own orders
router.get('/:id', verifyToken, async (req, res, next) => {
  const order = await orderService.getOrderById(req.params.id, req.user.id);
  // Query includes: WHERE o.id = $1 AND o.user_id = $2
});
```

## 3. Data Protection

### SQL Injection Prevention
```javascript
// ✓ SAFE: Parameterized queries
const result = await pool.query(
  'SELECT * FROM users WHERE email = $1',
  [email]
);

// ✗ UNSAFE: String concatenation
const result = await pool.query(`SELECT * FROM users WHERE email = '${email}'`);
```

**All queries in this codebase use parameterized queries.**

### Input Validation
```javascript
const schemas = {
  register: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    first_name: Joi.string().max(100),
    last_name: Joi.string().max(100),
  }),
};

router.post('/register', validate(schemas.register), async (req, res) => {
  // Only validated data reaches handler
});
```

**Validation Rules**:
- Email format validation
- Password minimum 8 characters
- String length limits
- Type checking
- Required field validation

### Sensitive Data Handling
```javascript
// ✓ Never log passwords
console.log({ email: user.email }); // OK

// ✗ Never expose password hashes
res.json({ user: { ...user, password_hash: undefined } }); // Remove before sending

// ✓ Use HTTPS for all data in transit
// ✓ Encrypt sensitive data at rest (database encryption)
```

## 4. API Security

### Helmet.js Security Headers
```javascript
app.use(helmet());
// Sets:
// - X-Frame-Options: DENY (prevents clickjacking)
// - X-Content-Type-Options: nosniff (prevents MIME sniffing)
// - Strict-Transport-Security (enforces HTTPS)
// - Content-Security-Policy (prevents XSS)
// - X-XSS-Protection (legacy XSS protection)
```

### CORS Configuration
```javascript
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true,
}));
```

**Production Configuration**:
```bash
ALLOWED_ORIGINS=https://yourdomain.com,https://app.yourdomain.com
```

**Never use `*` in production.**

### Rate Limiting
```javascript
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: 'Too many requests, please try again later',
});

app.use('/api/', limiter);
```

**Recommended Limits**:
- General API: 100 requests/15 minutes
- Login endpoint: 5 requests/15 minutes
- Password reset: 3 requests/hour

### HTTPS/TLS
```nginx
# Nginx configuration
server {
    listen 443 ssl http2;
    ssl_certificate /path/to/cert.crt;
    ssl_certificate_key /path/to/key.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
}
```

## 5. Database Security

### Connection Security
```javascript
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 20, // Connection pooling
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

**Best Practices**:
- Use environment variables for credentials
- Enable SSL connections to database
- Use VPC security groups to restrict access
- Enable database encryption at rest
- Use strong, unique passwords

### Transaction Safety
```javascript
async createOrder(userId, items, shippingAddress) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Multiple operations
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
}
```

**Why**: Ensures data consistency. If any operation fails, all changes are rolled back.

### Audit Logging
```javascript
await client.query(
  `INSERT INTO audit_logs (user_id, action, resource_type, resource_id, ip_address)
   VALUES ($1, $2, $3, $4, $5)`,
  [userId, 'CREATE_ORDER', 'order', order.id, req.ip]
);
```

**Logged Actions**:
- User registration
- Login attempts
- Order creation
- Order status changes
- Product creation/updates

## 6. Error Handling

### Secure Error Messages
```javascript
// ✓ SAFE: Generic error message
res.status(401).json({ error: 'Invalid credentials' });

// ✗ UNSAFE: Reveals user existence
res.status(401).json({ error: 'Email not found' });
res.status(401).json({ error: 'Password incorrect' });
```

### Error Logging
```javascript
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err); // Log full error internally
  
  // Send generic error to client
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
};
```

## 7. Environment Security

### Secrets Management
```bash
# .env file (NEVER commit to git)
JWT_SECRET=<strong-random-secret>
DB_PASSWORD=<strong-password>
REDIS_PASSWORD=<strong-password>

# .gitignore
.env
.env.local
*.key
*.pem
```

### Secure Defaults
```javascript
// Use strong defaults
BCRYPT_ROUNDS=12 // Production
MAX_LOGIN_ATTEMPTS=5
LOCK_TIME=15m
RATE_LIMIT_MAX_REQUESTS=100
```

## 8. Compliance & Monitoring

### PCI DSS Compliance (if handling payments)
- Never store full credit card numbers
- Use tokenization (Stripe, PayPal)
- Encrypt sensitive data
- Maintain audit logs
- Regular security assessments

### GDPR Compliance
- Implement data deletion endpoints
- Maintain audit logs for data access
- Encrypt personal data
- Implement data export functionality
- Get explicit consent for data collection

### Monitoring & Alerting
```javascript
// Monitor for suspicious activity
- Multiple failed login attempts
- Unusual API usage patterns
- Database connection errors
- Rate limit violations
- Unauthorized access attempts
```

## 9. Security Checklist

### Development
- [ ] Use environment variables for all secrets
- [ ] Validate all user inputs
- [ ] Use parameterized queries
- [ ] Implement proper error handling
- [ ] Add audit logging
- [ ] Use HTTPS in development
- [ ] Enable CORS properly
- [ ] Implement rate limiting

### Deployment
- [ ] Change all default passwords
- [ ] Generate strong JWT secret
- [ ] Enable HTTPS/TLS
- [ ] Configure firewall rules
- [ ] Enable database encryption
- [ ] Enable Redis encryption
- [ ] Set up monitoring and alerts
- [ ] Enable database backups
- [ ] Configure VPC security groups
- [ ] Enable WAF rules
- [ ] Set up DDoS protection
- [ ] Implement log aggregation

### Ongoing
- [ ] Regular security audits
- [ ] Dependency vulnerability scanning
- [ ] Penetration testing
- [ ] Security training for team
- [ ] Incident response plan
- [ ] Regular backup testing
- [ ] Update dependencies regularly
- [ ] Monitor security advisories

## 10. Common Vulnerabilities & Mitigations

### OWASP Top 10

1. **Injection** → Parameterized queries ✓
2. **Broken Authentication** → JWT + account lockout ✓
3. **Sensitive Data Exposure** → HTTPS + encryption ✓
4. **XML External Entities** → Not applicable (JSON only)
5. **Broken Access Control** → RBAC + user isolation ✓
6. **Security Misconfiguration** → Helmet.js + secure defaults ✓
7. **XSS** → Input validation + CSP headers ✓
8. **Insecure Deserialization** → Joi validation ✓
9. **Using Components with Known Vulnerabilities** → npm audit ✓
10. **Insufficient Logging & Monitoring** → Audit logs ✓

## Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [Express Security](https://expressjs.com/en/advanced/best-practice-security.html)
- [PostgreSQL Security](https://www.postgresql.org/docs/current/sql-syntax.html)
