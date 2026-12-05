# AWS ECS Fargate Stack

Production-ready **AWS ECS Fargate** infrastructure and fullstack microservices stack managed with **Terraform** and **LocalStack** for local cloud emulation.

## Architecture Overview

- **Networking (`infrastructure/vpc.tf`)**: Multi-AZ VPC with Public Subnets (ALB) and Private Subnets (ECS Fargate Tasks), Internet Gateway, optional NAT Gateway, and isolated Route Tables.
- **Security (`infrastructure/security_groups.tf`, `infrastructure/secrets.tf`)**: Least-privilege Security Groups (`alb_sg` -> `ecs_tasks_sg`), **AWS Secrets Manager** for database credentials, and **IMMUTABLE** ECR image tags with `scan_on_push`.
- **Load Balancing & Scaling (`infrastructure/alb.tf`, `infrastructure/autoscaling.tf`)**: Application Load Balancer (ALB) with path-based routing (`/api/*`, `/metrics` -> Backend `:3001`, `/*` -> Frontend `:80`) and Target Tracking CPU Auto Scaling (70%).
- **Local Development & Observability (`docker-compose.yml`)**: Full local stack with **LocalStack**, PostgreSQL, Redis, Prometheus, Grafana, Loki, Promtail, and cAdvisor.

## Quick Start

### 1. Local Stack (Docker Compose + LocalStack)
```bash
docker compose up -d
docker compose ps
```

### 2. Provision Infrastructure (Terraform)
```bash
cd infrastructure
terraform init
terraform apply
```
