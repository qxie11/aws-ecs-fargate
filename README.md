# 🐳 Docker Training: Fullstack Microservices, Cloud Infrastructure & CI/CD

Учебный проект полного цикла:
- **Приложения**: React SPA (Vite + Nginx), NestJS 11 REST API, PostgreSQL 16, Redis 7.
- **Локальная разработка**: Docker Compose с поддержкой Hot Reload (Vite HMR + Nest Watch mode).
- **Облачная инфраструктура (IaC)**: Terraform для AWS ECS Fargate, ECR, VPC, Subnets, S3 в LocalStack.
- **CI/CD**: GitHub Actions (локальный запуск через `act`) для автосборки, публикации в ECR и деплоя в ECS по веткам (`dev`, `stage`, `prod`).

---

## 📁 Структура проекта

```text
docker-training/
├── .github/
│   └── workflows/
│       └── deploy.yml        # CI/CD пайплайн для GitHub Actions / act
├── infrastructure/           # Infrastructure as Code (Terraform)
│   ├── providers.tf          # Провайдер AWS (LocalStack) и S3 Remote Backend
│   ├── vpc.tf                # VPC и подсети для ECS
│   ├── main.tf               # S3 бакет, ECR репозитории, ECS кластер, задачи и сервисы
│   ├── variables.tf          # Переменные проекта
│   └── outputs.tf            # Выходные значения
│
├── backend/                  # NestJS REST API
│   ├── src/                  # Исходный код контроллеров и сервисов
│   ├── Dockerfile            # Multi-stage сборка (development / production runner)
│   └── package.json
│
├── frontend/                 # React SPA
│   ├── src/                  # Исходный код дашборда
│   ├── Dockerfile            # Multi-stage сборка (development / Nginx runner)
│   ├── nginx.conf            # Reverse Proxy для /api/
│   └── package.json
│
├── docker-compose.yml        # Оркестрация для локальной разработки (HMR + Volumes)
├── docker-compose-proxy.yml  # Nginx Reverse Proxy для маршрутизации по доменам
├── .secrets                  # Мок-секреты для локального запуска CI/CD (act)
└── README.md
```

---

## ☁️ Инфраструктура AWS ECS (Terraform)

Инфраструктура полностью описана на Terraform и разворачивается в локальном AWS-окружении ([LocalStack](https://localstack.cloud/)):

- **S3 Bucket**: `docker-training-bucket-local` для статических файлов и бэкапов.
- **Terraform Remote State**: состояние хранится в бакете `terraform-state-bucket-local` с блокировками через DynamoDB `terraform-state-locks-local`.
- **ECR Repositories**:
  - `docker-training-frontend`
  - `docker-training-backend`
- **VPC & Subnets**: изолированная сеть `10.0.0.0/16` с подсетями в зонах `us-east-1a` и `us-east-1b`.
- **ECS Cluster**: `docker-training-cluster`.
- **Multi-Environment Tasks & Services**:
  - `dev` (ветка `dev` &rarr; `http://dev.localhost`)
  - `stage` (ветка `stage` &rarr; `http://stage.localhost`)
  - `prod` (ветка `main` &rarr; `http://localhost`)

### Развертывание инфраструктуры:
```bash
cd infrastructure
terraform init
terraform apply -auto-approve
```

---

## 🚀 CI/CD Пайплайн (.github/workflows/deploy.yml)

Пайплайн собирает образы `frontend` и `backend`, отправляет их в ECR и обновляет ECS сервисы с флагом `--force-new-deployment`.

### Локальный запуск CI/CD через `act`:
```bash
# Деплой окружения dev (эмуляция пуша в ветку dev):
act push -s AWS_ACCESS_KEY_ID=mock_access_key -s AWS_SECRET_ACCESS_KEY=mock_secret_key -b dev

# Деплой окружения stage:
act push -s AWS_ACCESS_KEY_ID=mock_access_key -s AWS_SECRET_ACCESS_KEY=mock_secret_key -b stage

# Деплой окружения prod:
act push -s AWS_ACCESS_KEY_ID=mock_access_key -s AWS_SECRET_ACCESS_KEY=mock_secret_key -b main
```

---

## 💻 Локальная разработка (Docker Compose с Hot Reload)

Для быстрой разработки без развертывания в ECS:
```bash
docker compose up -d
```
- **Frontend (Vite HMR)**: [http://localhost:3000](http://localhost:3000)
- **Backend API (Nest Watch)**: [http://localhost:3001](http://localhost:3001)
- **PostgreSQL**: `localhost:5433` (db: `docker_training`)
- **Redis**: `localhost:6380`
