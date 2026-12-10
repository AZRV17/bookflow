# BookFlow

Информационная система для онлайн-записи клиентов к частным мастерам сферы услуг.

## Технологический стек

- **Backend:** Go, HTTP-роутер `chi`, PostgreSQL (`pgx/v5`), миграции `goose`, JWT + `bcrypt`
- **Frontend:** React, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS
- **Инфраструктура:** Docker, Docker Compose, GitHub Actions CI

## Структура репозитория

```text
bookflow/
├── backend/                # Серверная часть (Go + chi + PostgreSQL + goose)
│   ├── cmd/server/         # Точка входа HTTP-сервера
│   ├── internal/           # auth, config, handler, model, slots, store
│   ├── migrations/         # SQL-миграции goose
│   └── Dockerfile
├── frontend/               # Клиентское SPA (React + TypeScript + TanStack Query)
│   ├── src/api/            # HTTP-клиент и хуки TanStack Query
│   ├── src/pages/          # Экраны кабинета мастера и клиентской записи
│   ├── nginx.conf          # Проксирование /api на backend и SPA fallback
│   └── Dockerfile
├── .github/workflows/      # CI-пайплайн (тесты Go + сборка Frontend)
├── docker-compose.yml      # Запуск PostgreSQL + Backend + Frontend
└── .env.example
```

## Быстрый запуск через Docker Compose

```bash
docker compose up --build
```

После запуска:
- Веб-приложение: `http://localhost:3000`
- REST API: `http://localhost:8080/api/health`
- Демо-аккаунт мастера (создается автоматически при пустой БД, `SEED_DEMO=true`):
  - **Email:** `dmitry.volkov@bookflow.ru`
  - **Пароль:** `password123`
  - **Публичная страница записи:** `http://localhost:3000/m/dmitry-volkov`

## Локальный запуск для разработки

1. Запустите PostgreSQL (например, `docker compose up -d postgres`).
2. Запустите backend:
   ```bash
   cd backend
   go run ./cmd/server
   ```
3. Запустите frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Фронтенд доступен на `http://localhost:5173` и проксирует `/api` на `http://localhost:8080`.

## Основные маршруты

### Клиентский интерфейс (без регистрации)
- `/m/:slug` — публичная страница мастера и пошаговая онлайн-запись
- `/booking/:token` — персональная страница записи клиента с возможностью отмены

### Личный кабинет мастера (JWT-авторизация)
- `/register`, `/login` — регистрация и вход
- `/dashboard/schedule` — расписание визитов («День» / «Неделя»), управление статусами, перенос, ручная запись
- `/dashboard/services` — управление услугами (добавление, редактирование, скрытие, удаление)
- `/dashboard/schedule-settings` — часы работы по дням недели, нерабочие даты и блокировки интервалов
- `/dashboard/profile` — данные профиля и персональная ссылка мастера
