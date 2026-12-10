package config

import (
	"os"
	"strings"
)

type Config struct {
	Port        string
	DatabaseURL string
	JWTSecret   string
	CORSOrigin  string
	SeedDemo    bool
}

func Load() Config {
	return Config{
		Port:        getEnv("PORT", "8080"),
		DatabaseURL: getEnv("DATABASE_URL", "postgres://bookflow:bookflow@localhost:5432/bookflow?sslmode=disable"),
		JWTSecret:   getEnv("JWT_SECRET", "bookflow-dev-secret-change-in-prod"),
		CORSOrigin:  getEnv("CORS_ORIGIN", "http://localhost:5173"),
		SeedDemo:    strings.EqualFold(getEnv("SEED_DEMO", "true"), "true"),
	}
}

func getEnv(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}
