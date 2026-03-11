# Deployment Guide

## Prerequisites

- Node.js 18+
- PostgreSQL 12+
- Redis 6+
- Docker (optional, for containerization)

## Local Development Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env with your local database credentials
```

### 3. Initialize Database
```bash
npm run migrate
```

### 4. Start Development Server
```bash
npm run dev
```

Server runs on `http://localhost:3000`

## Production Deployment

### 1. Environment Configuration

Create `.env` with production values:
```bash
# Database (use managed service)
DB_HOST=your-rds-endpoint.amazonaws.com
DB_PORT=5432
DB_NAME=ecommerce_prod
DB_USER=postgres
DB_PASSWORD=<strong-password>

# JWT (generate strong secret)
JWT_SECRET=<generate-with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
JWT_EXPIRY=24h

# Redis (use managed service)
REDIS_HOST=your-elasticache-endpoint.amazonaws.com
REDIS_PORT=6379
REDIS_PASSWORD=<strong-password>

# Server
PORT=3000
NODE_ENV=production

# Security
BCRYPT_ROUNDS=12
MAX_LOGIN_ATTEMPTS=5
LOCK_TIME=15m

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# CORS
ALLOWED_ORIGINS=https://yourdomain.com,https://app.yourdomain.com
```

### 2. Database Setup (AWS RDS Example)

```bash
# Create RDS PostgreSQL instance
aws rds create-db-instance \
  --db-instance-identifier ecommerce-prod \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --master-username postgres \
  --master-user-password <password> \
  --allocated-storage 100 \
  --backup-retention-period 30

# Run migrations
npm run migrate
```

### 3. Redis Setup (AWS ElastiCache Example)

```bash
# Create ElastiCache cluster
aws elasticache create-cache-cluster \
  --cache-cluster-id ecommerce-cache \
  --cache-node-type cache.t3.micro \
  --engine redis \
  --num-cache-nodes 1
```

### 4. Docker Deployment

Create `Dockerfile`:
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY src ./src

EXPOSE 3000

CMD ["node", "src/index.js"]
```

Create `docker-compose.yml`:
```yaml
version: '3.8'

services:
  api:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DB_HOST=postgres
      - REDIS_HOST=redis
    depends_on:
      - postgres
      - redis

  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: ecommerce
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data

volumes:
  postgres_data:
  redis_data:
```

Build and run:
```bash
docker-compose up -d
```

### 5. Kubernetes Deployment

Create `k8s/deployment.yaml`:
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ecommerce-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: ecommerce-api
  template:
    metadata:
      labels:
        app: ecommerce-api
    spec:
      containers:
      - name: api
        image: your-registry/ecommerce-api:latest
        ports:
        - containerPort: 3000
        env:
        - name: DB_HOST
          valueFrom:
            secretKeyRef:
              name: db-credentials
              key: host
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: db-credentials
              key: password
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: jwt-secret
              key: secret
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: ecommerce-api-service
spec:
  selector:
    app: ecommerce-api
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3000
  type: LoadBalancer
```

Deploy:
```bash
kubectl apply -f k8s/deployment.yaml
```

### 6. Load Balancer Configuration (Nginx)

Create `nginx.conf`:
```nginx
upstream api_backend {
    least_conn;
    server api1:3000;
    server api2:3000;
    server api3:3000;
}

server {
    listen 80;
    server_name api.yourdomain.com;

    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    ssl_certificate /etc/ssl/certs/your-cert.crt;
    ssl_certificate_key /etc/ssl/private/your-key.key;

    # Security headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;

    # Compression
    gzip on;
    gzip_types text/plain application/json;

    location / {
        proxy_pass http://api_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

### 7. Monitoring & Logging

#### CloudWatch (AWS)
```bash
# Install CloudWatch agent
npm install aws-sdk

# Configure logging in src/index.js
const CloudWatchTransport = require('winston-cloudwatch');
```

#### ELK Stack (Elasticsearch, Logstash, Kibana)
```bash
# Install dependencies
npm install winston winston-elasticsearch

# Configure in src/index.js
const ElasticsearchTransport = require('winston-elasticsearch');
```

### 8. CI/CD Pipeline (GitHub Actions)

Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

      - name: Build Docker image
        run: docker build -t ecommerce-api:${{ github.sha }} .

      - name: Push to registry
        run: |
          docker tag ecommerce-api:${{ github.sha }} your-registry/ecommerce-api:latest
          docker push your-registry/ecommerce-api:latest

      - name: Deploy to Kubernetes
        run: |
          kubectl set image deployment/ecommerce-api \
            api=your-registry/ecommerce-api:latest
```

## Health Checks

```bash
# Check API health
curl http://localhost:3000/health

# Response
{
  "status": "ok",
  "timestamp": "2024-01-15T12:00:00.000Z"
}
```

## Scaling Strategies

### Vertical Scaling
- Increase server resources (CPU, RAM)
- Increase database instance size
- Increase Redis memory

### Horizontal Scaling
- Add more API instances behind load balancer
- Use read replicas for database
- Use Redis cluster for caching

### Database Optimization
- Add indexes on frequently queried columns
- Archive old orders to separate table
- Use connection pooling

## Backup & Recovery

### Database Backups
```bash
# Automated daily backups (AWS RDS)
aws rds modify-db-instance \
  --db-instance-identifier ecommerce-prod \
  --backup-retention-period 30

# Manual backup
aws rds create-db-snapshot \
  --db-instance-identifier ecommerce-prod \
  --db-snapshot-identifier ecommerce-backup-$(date +%Y%m%d)
```

### Point-in-Time Recovery
```bash
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier ecommerce-restored \
  --db-snapshot-identifier ecommerce-backup-20240115
```

## Security Checklist

- [ ] Change all default passwords
- [ ] Enable HTTPS/TLS
- [ ] Configure firewall rules
- [ ] Enable database encryption
- [ ] Enable Redis encryption
- [ ] Set up WAF rules
- [ ] Enable audit logging
- [ ] Configure backup retention
- [ ] Set up monitoring alerts
- [ ] Enable VPC security groups
- [ ] Rotate JWT secret regularly
- [ ] Enable database backups
- [ ] Set up DDoS protection
- [ ] Configure rate limiting
- [ ] Enable CORS properly
