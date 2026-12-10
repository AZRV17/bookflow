# BookFlow Backend

REST API серверной части системы онлайн-записи BookFlow на Go (`chi`, `pgx/v5`, `goose`, JWT).

## Переменные окружения

| Переменная | По умолчанию | Описание |
|---|---|---|
| `PORT` | `8080` | Порт HTTP-сервера |
| `DATABASE_URL` | `postgres://bookflow:bookflow@localhost:5432/bookflow?sslmode=disable` | Строка подключения к PostgreSQL |
| `JWT_SECRET` | `bookflow-dev-secret-change-in-prod` | Секрет подписи JWT |
| `CORS_ORIGIN` | `http://localhost:5173` | Разрешенные origin (через запятую) |
| `SEED_DEMO` | `true` | Заполнять демо-данными, если БД пуста |

## Тестирование и запуск

```bash
go test -v ./...
go run ./cmd/server
```

SQL-миграции `goose` встроены в бинарник (`migrations/00001_init.sql`) и применяются автоматически при старте сервера.
