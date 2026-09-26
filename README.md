# 🐳 Docker Training: React + NestJS + PostgreSQL + Redis + Docker Compose

Учебный проект со стеком **React (Frontend)**, **NestJS (Backend)**, базой данных **PostgreSQL 16** и in-memory кэшем **Redis 7**, контейнеризированными через Docker и объединенными в общую сеть через **Docker Compose** с персистентными томами.

Репозиторий управляется через **Git**.

---

## 📁 Структура проекта

```text
docker-training/
├── .git/                     # Git репозиторий (ветка main)
├── .gitignore                # Исключения (node_modules, dist, .env, .DS_Store)
│
├── backend/                  # NestJS REST API
│   ├── src/
│   │   ├── app.controller.ts # Контроллер (эндпоинты /api/*, query ?skipCache=true)
│   │   ├── app.service.ts    # Подключение к PostgreSQL и Redis (кэширование, TTL, счетчик)
│   │   ├── app.module.ts     # Корневой модуль NestJS
│   │   └── main.ts           # Точка входа (CORS, 0.0.0.0, порт 3001)
│   ├── Dockerfile            # Multi-stage сборка NestJS (Node 20 Alpine)
│   ├── .dockerignore
│   └── package.json
│
├── frontend/                 # React SPA (Vite)
│   ├── src/
│   │   ├── App.jsx           # Дашборд: 4 сервиса, индикатор Cache HIT / MISS, работа с DB и Redis
│   │   ├── App.css           # Стили дашборда и компонентов кэша
│   │   ├── index.css
│   │   └── main.jsx
│   ├── nginx.conf            # Reverse Proxy для /api/ и раздача статики
│   ├── Dockerfile            # Multi-stage сборка (Node 20 Alpine -> Nginx Alpine)
│   ├── .dockerignore
│   └── package.json
│
├── docker-compose.yml        # Оркестрация: frontend, backend, postgres, redis, volumes, network
└── README.md
```

---

## 🌐 Архитектура и сервисы

```
[ Браузер ]
    │
    ├─► http://localhost:3000 ────────┐
    │   (React SPA через Nginx)      ▼
    │                     ┌───────────────────────────┐
    │                     │ docker_training_frontend   │
    │                     │ (Nginx :80)               │
    │                     └─────────────┬─────────────┘
    │                                   │ proxy_pass /api/*
    │                                   │ (сеть docker: app-network)
    │                                   ▼
    ├─► http://localhost:3001 ────────►┌───────────────────────────┐
    │   (Прямой доступ к API)          │ docker_training_backend   │
    │                                  │ (NestJS :3001)            │
    │                                  └──────┬─────────────┬──────┘
    │                                         │             │
    │                        SELECT/INSERT    │             │ redis.get / set / incr
    │                   (postgres:5432)       │             │ (redis:6379)
    │                                         ▼             ▼
    ├─► localhost:5433 ────────────────►┌──────────┐  ┌──────────────┐
    │   (Внешний порт PostgreSQL)       │ postgres │  │    redis     │
    │                                   │   :5432  │  │    :6379     │
    │                                   └────┬─────┘  └──────┬───────┘
    │                                        ▼               ▼
    └─► localhost:6380 ──────────────────────┴───────────────┴─► [Тома postgres_data / redis_data]
        (Внешний порт Redis)
```

1. **Frontend (React + Nginx)**:
   - Раздаётся через Nginx на порту `3000`.
   - Запросы `/api/*` автоматически проксируются на бэкенд.
   - Визуальный индикатор **⚡ CACHE HIT** (данные отданы из Redis за ~1 мс) и **🐘 CACHE MISS** (данные запрошены из Postgres и сохранены в Redis на 60 сек).

2. **Backend (NestJS)**:
   - Подключается к `postgres:5432` и `redis:6379`.
   - При запросе списка заметок проверяет кэш `cache:notes` в Redis.
   - При добавлении новой заметки сохраняет её в PostgreSQL и сбрасывает кэш в Redis (`cache invalidation`).
   - Ведёт глобальный счетчик обращений `metrics:hits` в Redis через `INCR`.

3. **Database (PostgreSQL 16)**:
   - Образ `postgres:16-alpine`.
   - Порт на хосте: `5433` (внутри сети Docker: `5432`).
   - Персистентный том: `postgres_data`.

4. **Cache (Redis 7)**:
   - Образ `redis:7-alpine` с флагом `--appendonly yes`.
   - Порт на хосте: `6380` (внутри сети Docker: `6379`).
   - Персистентный том: `redis_data`.

---

## 🔑 Реквизиты и порты доступа

| Сервис | Порт хоста | Внутренний порт | Реквизиты / Команда |
|---|---|---|---|
| **Frontend** | `3000` | `80` | [http://localhost:3000](http://localhost:3000) |
| **Backend API** | `3001` | `3001` | [http://localhost:3001](http://localhost:3001) |
| **PostgreSQL** | `5433` | `5432` | user: `postgres`, pass: `postgres_password`, db: `docker_training` |
| **Redis** | `6380` | `6379` | `redis-cli -p 6380` (хост) |

---

## 🚀 Запуск и управление

### 1. Запуск через Docker Compose
```bash
docker compose up -d --build
```

### 2. Проверка статуса контейнеров
```bash
docker compose ps
```

### 3. Интерактивная консоль Redis (CLI)
```bash
# Вход в redis-cli внутри контейнера
docker compose exec redis redis-cli

# Примеры команд внутри redis-cli:
# PING
# KEYS *
# GET metrics:hits
# GET cache:notes
# TTL cache:notes
```

### 4. Интерактивная консоль PostgreSQL (psql)
```bash
docker compose exec postgres psql -U postgres -d docker_training
```

### 5. Остановка
```bash
docker compose down

# Для остановки с полным сбросом данных из томов:
docker compose down -v
```

---

## 🌿 Git

Репозиторий инициализирован на ветке `main`.
```bash
# Просмотр истории коммитов
git log --oneline

# Просмотр статуса файлов
git status
```
