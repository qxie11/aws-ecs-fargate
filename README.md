# 🐳 Docker Training: Fullstack Microservices, Cloud Infrastructure & CI/CD

An end-to-end DevOps demonstration project featuring:
- **Applications**: React 18 SPA (Vite + Nginx), NestJS 11 REST API, PostgreSQL 16 Alpine, and Redis 7 Alpine In-Memory Cache.
- **Local Development**: Docker Compose with Hot Module Replacement (Vite HMR + NestJS Watch mode via bind mounts).
- **Cloud Infrastructure (IaC)**: Terraform provisioning AWS ECS Fargate, ECR, VPC, Subnets, and S3 inside [LocalStack](https://localstack.cloud/).
- **CI/CD Pipeline**: GitHub Actions workflow (executable locally via `act`) automating multi-stage image builds, ECR pushes, and ECS service deployments across `dev`, `stage`, and `prod` environments.

---

## 📁 Project Structure

```text
docker-training/
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Actions / act CI/CD deployment pipeline
│
├── infrastructure/             # Infrastructure as Code (Terraform)
│   ├── environments/           # Per-environment variable configurations
│   │   ├── dev.tfvars          # Development environment values
│   │   ├── stage.tfvars        # Staging environment values
│   │   └── prod.tfvars         # Production environment values
│   ├── terraform.tfvars.example# Template for Terraform variables
│   ├── providers.tf            # AWS Provider (LocalStack) & S3 Remote State Backend
│   ├── vpc.tf                  # VPC & Subnet definitions for ECS
│   ├── main.tf                 # S3 bucket, ECR repositories, ECS cluster, tasks & services
│   ├── variables.tf            # Project variables and defaults
│   └── outputs.tf              # Exported resource ARNs and URLs
│
├── backend/                    # NestJS REST API
│   ├── src/                    # Controllers, Services, and App Module
│   │   ├── app.controller.ts   # REST endpoints (/api/items, /api/status, /api/cache/clear)
│   │   ├── app.service.ts      # PostgreSQL connection pooling & Redis caching logic
│   │   └── main.ts             # Entry point (CORS enabled, host 0.0.0.0)
│   ├── .env.example            # Environment variables template for standalone NestJS
│   ├── Dockerfile              # Multi-stage Dockerfile (development & production runner)
│   └── package.json
│
├── frontend/                   # React Single Page Application (SPA)
│   ├── src/                    # Dashboard UI with live telemetry & Redis cache controls
│   ├── .env.example            # Environment variables template for Vite
│   ├── Dockerfile              # Multi-stage Dockerfile (development & Nginx runner)
│   ├── nginx.conf              # Reverse proxy configuration for /api/ routes
│   ├── vite.config.js          # Vite config with HMR polling & backend proxy
│   └── package.json
│
├── .env.example                # Central environment variables template for Docker Compose
├── docker-compose.yml          # Orchestration for local development with Hot Reload
├── docker-compose-proxy.yml    # Nginx reverse proxy with shared proxy-network
├── .secrets                    # Mock AWS credentials for local act executions
└── README.md
```

---

## 🌐 Architecture Overview

```text
                                [ Client / Browser ]
                                          │
                  ┌───────────────────────┴───────────────────────┐
                  ▼                                               ▼
      http://localhost:3000                           http://localhost:3001
      [ React SPA (Vite / Nginx) ]                   [ NestJS REST API ] ──▶ [/metrics]
                  │                                               │
                  │ /api/* proxy                                  │
                  └───────────────────────┬───────────────────────┘
                                          │
                        ┌─────────────────┴─────────────────┐
                        ▼                                   ▼
              [ Redis 7 In-Memory ]              [ PostgreSQL 16 DB ]
              • Key-Value Cache                  • Persistent Storage
              • Hits Counter (INCR)              • Named Volume: postgres_data
              • Port: localhost:6380             • Port: localhost:5433
                        │                                   │
                        ▼                                   ▼
              [ Redis Exporter ]                 [ Postgres Exporter ]
              • Port: localhost:9121             • Port: localhost:9187
                        │                                   │
                        └─────────────────┬─────────────────┘
                                          │
                                          ▼
                                [ Prometheus Server ] ◀── [ cAdvisor: 8085 ]
                                • Scrape Interval: 5s
                                • Port: localhost:9090
                                          │
                                          ▼
                                [ Grafana Dashboards ]
                                • Auto-provisioned Datasources & Dashboards
                                • Port: localhost:3002 (Anonymous Admin)
```

---

## 💻 Local Development (Docker Compose with Hot Reload & Observability)

Docker Compose is pre-configured with **volume mounts, file polling, and fullstack observability** for instant feedback without manual rebuilds.

### 1. Configure environment (optional):
```bash
cp .env.example .env
```

### 2. Start the cluster:
```bash
docker compose up -d
```

### 3. Available local endpoints:
| Service | Host Port | Internal Port | URL / Access |
|---|---|---|---|
| **Frontend (Vite HMR)** | `3000` | `3000` | [http://localhost:3000](http://localhost:3000) |
| **Backend API (Nest Watch)** | `3001` | `3001` | [http://localhost:3001](http://localhost:3001) |
| **Backend Metrics** | `3001` | `3001` | [http://localhost:3001/metrics](http://localhost:3001/metrics) |
| **Grafana Dashboard** | `3002` | `3000` | [http://localhost:3002](http://localhost:3002) (Auto-login) |
| **Prometheus TSDB** | `9090` | `9090` | [http://localhost:9090](http://localhost:9090) |
| **PostgreSQL 16** | `5433` | `5432` | `localhost:5433` (user: `postgres`, db: `docker_training`) |
| **Postgres Exporter** | `9187` | `9187` | [http://localhost:9187/metrics](http://localhost:9187/metrics) |
| **Redis 7** | `6380` | `6379` | `localhost:6380` (`redis-cli -p 6380`) |
| **Redis Exporter** | `9121` | `9121` | [http://localhost:9121/metrics](http://localhost:9121/metrics) |
| **cAdvisor (Containers)** | `8085` | `8080` | [http://localhost:8085](http://localhost:8085) |

### 4. Hot Reload in action:
- Modify [frontend/src/App.jsx](frontend/src/App.jsx) &rarr; Vite immediately hot-updates the browser via WebSocket.
- Modify [backend/src/app.service.ts](backend/src/app.service.ts) &rarr; NestJS automatically recompiles in watch mode.

### 5. Interactive CLI access:
```bash
# Connect to Redis CLI inside the container
docker compose exec redis redis-cli

# Connect to PostgreSQL CLI inside the container
docker compose exec postgres psql -U postgres -d docker_training

# View live container logs
docker compose logs -f
```

---

## 📊 Fullstack Observability (Prometheus & Grafana)

The project includes an enterprise-ready observability stack automatically provisioned upon startup:

- **NestJS Custom Metrics (`/metrics`)**:
  - `http_requests_total` (labeled by method, route, and status code).
  - `http_request_duration_seconds` (latency percentiles: p50, p95, p99).
  - `app_cache_hits_total` & `app_cache_misses_total` (cache hit ratio).
  - `app_db_queries_total` & `app_db_query_duration_seconds` (DB query performance).
  - Standard Node.js metrics (event loop lag, heap memory used/total, active handles).
- **Postgres Exporter (`:9187`)**:
  - Database connections, commits/rollbacks, tuple operations, and cache hit ratio.
- **Redis Exporter (`:9121`)**:
  - Redis memory usage, connected clients, commands processed per second.
- **cAdvisor (`:8085`)**:
  - Real-time container-level resource consumption (CPU %, RAM, Network I/O).
- **Grafana (`http://localhost:3002`)**:
  - Auto-login enabled (anonymous Admin role).
  - Pre-loaded dashboard: `🐳 Docker Training - Fullstack Observability`.

---

## ☁️ Cloud Infrastructure (Terraform & AWS ECS)

The infrastructure is written in **Terraform** and targets **LocalStack** (AWS emulator on port `4566`):

- **Remote State**: S3 bucket (`terraform-state-bucket-local`) with state locking via DynamoDB (`terraform-state-locks-local`).
- **Networking**: VPC `docker-training-vpc` (`10.0.0.0/16`) with two subnets in `us-east-1a` and `us-east-1b`.
- **S3 Bucket**: `docker-training-bucket-local` with public read access policy.
- **ECR Repositories**:
  - `docker-training-frontend`
  - `docker-training-backend`
- **ECS Cluster**: `docker-training-cluster` (AWS Fargate launch type).
- **Multi-Environment Deployments**:
  - `dev` environment &rarr; Task definitions & services with `VIRTUAL_HOST=dev.localhost`
  - `stage` environment &rarr; Task definitions & services with `VIRTUAL_HOST=stage.localhost`
  - `prod` environment &rarr; Task definitions & services with `VIRTUAL_HOST=localhost,prod.localhost`

### Provision infrastructure:
```bash
cd infrastructure
terraform init

# Apply with default parameters (local):
terraform apply -auto-approve

# Or apply specific environment configurations:
terraform apply -var-file=environments/dev.tfvars -auto-approve
terraform apply -var-file=environments/stage.tfvars -auto-approve
terraform apply -var-file=environments/prod.tfvars -auto-approve
```

---

## 🚀 CI/CD Pipeline (.github/workflows/deploy.yml)

The GitHub Actions pipeline builds production Docker images (`--target runner`), pushes them to LocalStack ECR, and triggers zero-downtime rolling ECS service deployments.

### Branch mapping:
| Git Branch | Target Environment | Image Tag | ECS Service |
|---|---|---|---|
| `dev` | Development | `dev` | `*-service-dev` |
| `stage` | Staging | `stage` | `*-service-stage` |
| `main` | Production | `prod` | `*-service-prod` |

### Run CI/CD locally with `act`:
```bash
# Deploy Development environment:
act push -s AWS_ACCESS_KEY_ID=mock_access_key -s AWS_SECRET_ACCESS_KEY=mock_secret_key -b dev

# Deploy Staging environment:
act push -s AWS_ACCESS_KEY_ID=mock_access_key -s AWS_SECRET_ACCESS_KEY=mock_secret_key -b stage

# Deploy Production environment:
act push -s AWS_ACCESS_KEY_ID=mock_access_key -s AWS_SECRET_ACCESS_KEY=mock_secret_key -b main
```

---

## 🚦 Local Subdomain Routing (nginx-proxy)

The project includes automated reverse proxy routing via `nginxproxy/nginx-proxy` attached to a shared bridge network (`proxy-network`). Containers automatically register their virtual host:

### Local Development Domains:
- **Frontend SPA**: `http://app.docker.localhost`
- **Backend API**: `http://api.docker.localhost`

### ECS Fargate Deployments (LocalStack):
- **Development**: `http://dev.localhost`
- **Staging**: `http://stage.localhost`
- **Production**: `http://localhost`

To start the reverse proxy:
```bash
docker compose -f docker-compose-proxy.yml up -d
```

---

## 🧹 Cleanup

```bash
# Stop local development containers
docker compose down

# Stop local development containers and delete volumes (full DB reset)
docker compose down -v

# Destroy cloud infrastructure in LocalStack
cd infrastructure
terraform destroy -auto-approve
```
