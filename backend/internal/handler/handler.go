package handler

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"unicode"

	"github.com/AZRV17/bookflow/backend/internal/auth"
	"github.com/AZRV17/bookflow/backend/internal/store"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
)

type Handler struct {
	store *store.Store
	auth  *auth.Manager
}

func New(st *store.Store, authMgr *auth.Manager) *Handler {
	return &Handler{store: st, auth: authMgr}
}

func (h *Handler) Router(corsOrigin string) http.Handler {
	r := chi.NewRouter()

	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)

	origins := strings.Split(corsOrigin, ",")
	for i := range origins {
		origins[i] = strings.TrimSpace(origins[i])
	}
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   origins,
		AllowedMethods:   []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	r.Get("/api/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})

	r.Route("/api", func(r chi.Router) {
		r.Post("/auth/register", h.Register)
		r.Post("/auth/login", h.Login)

		r.Route("/public", func(r chi.Router) {
			r.Get("/masters/{slug}", h.GetPublicMaster)
			r.Get("/masters/{slug}/slots", h.GetPublicSlots)
			r.Post("/masters/{slug}/bookings", h.CreatePublicBooking)
			r.Get("/bookings/{token}", h.GetClientBooking)
			r.Post("/bookings/{token}/cancel", h.CancelClientBooking)
		})

		r.Group(func(r chi.Router) {
			r.Use(h.auth.Middleware)

			r.Get("/auth/me", h.Me)
			r.Put("/profile", h.UpdateProfile)

			r.Get("/services", h.ListServices)
			r.Post("/services", h.CreateService)
			r.Put("/services/{id}", h.UpdateService)
			r.Patch("/services/{id}/visibility", h.ToggleServiceVisibility)
			r.Delete("/services/{id}", h.DeleteService)

			r.Get("/schedule", h.GetScheduleConfig)
			r.Put("/schedule/weekly", h.UpdateWeeklySchedule)
			r.Post("/schedule/days-off", h.AddDayOff)
			r.Delete("/schedule/days-off/{id}", h.RemoveDayOff)
			r.Post("/schedule/blocked", h.AddBlockedInterval)
			r.Put("/schedule/blocked/{id}", h.UpdateBlockedInterval)
			r.Delete("/schedule/blocked/{id}", h.RemoveBlockedInterval)

			r.Get("/bookings", h.ListBookings)
			r.Post("/bookings", h.CreateManualBooking)
			r.Patch("/bookings/{id}/status", h.UpdateBookingStatus)
			r.Patch("/bookings/{id}/reschedule", h.RescheduleBooking)
		})
	})

	return r
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if payload != nil {
		_ = json.NewEncoder(w).Encode(payload)
	}
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func decodeJSON(r *http.Request, dst any) error {
	dec := json.NewDecoder(r.Body)
	return dec.Decode(dst)
}

func handleStoreError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, store.ErrNotFound):
		writeError(w, http.StatusNotFound, "Запись не найдена")
	case errors.Is(err, store.ErrConflict):
		writeError(w, http.StatusConflict, "Конфликт данных (возможно, такой email или адрес страницы уже занят)")
	case errors.Is(err, store.ErrSlotTaken):
		writeError(w, http.StatusConflict, "Выбранное время уже занято или недоступно")
	case errors.Is(err, store.ErrInvalidInput):
		writeError(w, http.StatusBadRequest, "Некорректные входные данные")
	default:
		writeError(w, http.StatusInternalServerError, "Внутренняя ошибка сервера")
	}
}

func slugify(s string) string {
	translit := map[rune]string{
		'а': "a", 'б': "b", 'в': "v", 'г': "g", 'д': "d", 'е': "e", 'ё': "e", 'ж': "zh", 'з': "z",
		'и': "i", 'й': "y", 'к': "k", 'л': "l", 'м': "m", 'н': "n", 'о': "o", 'п': "p", 'р': "r",
		'с': "s", 'т': "t", 'у': "u", 'ф': "f", 'х': "h", 'ц': "ts", 'ч': "ch", 'ш': "sh", 'щ': "sch",
		'ъ': "", 'ы': "y", 'ь': "", 'э': "e", 'ю': "yu", 'я': "ya",
	}
	var b strings.Builder
	prevDash := false
	for _, r := range strings.ToLower(strings.TrimSpace(s)) {
		if repl, ok := translit[r]; ok {
			b.WriteString(repl)
			prevDash = false
		} else if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
			prevDash = false
		} else if unicode.IsSpace(r) || r == '-' || r == '_' {
			if !prevDash && b.Len() > 0 {
				b.WriteByte('-')
				prevDash = true
			}
		}
	}
	res := strings.Trim(b.String(), "-")
	if res == "" {
		return "master"
	}
	return res
}
