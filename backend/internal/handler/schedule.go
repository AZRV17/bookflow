package handler

import (
	"net/http"
	"strings"

	"github.com/AZRV17/bookflow/backend/internal/auth"
	"github.com/AZRV17/bookflow/backend/internal/model"
	"github.com/go-chi/chi/v5"
)

func (h *Handler) GetScheduleConfig(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	cfg, err := h.store.GetScheduleConfig(r.Context(), masterID)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, cfg)
}

func (h *Handler) UpdateWeeklySchedule(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	var days []model.DaySchedule
	if err := decodeJSON(r, &days); err != nil {
		writeError(w, http.StatusBadRequest, "Неверный формат графика")
		return
	}
	if len(days) == 0 {
		writeError(w, http.StatusBadRequest, "График не может быть пустым")
		return
	}
	for _, d := range days {
		if d.DayOfWeek < 0 || d.DayOfWeek > 6 {
			writeError(w, http.StatusBadRequest, "Некорректный день недели")
			return
		}
		if d.IsWorking && d.EndTime <= d.StartTime {
			writeError(w, http.StatusBadRequest, "Время окончания должно быть позже времени начала")
			return
		}
	}

	updated, err := h.store.UpdateWeeklySchedule(r.Context(), masterID, days)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

type dayOffRequest struct {
	Date   string `json:"date"`
	Reason string `json:"reason"`
}

func (h *Handler) AddDayOff(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	var req dayOffRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Неверный формат запроса")
		return
	}
	if strings.TrimSpace(req.Date) == "" {
		writeError(w, http.StatusBadRequest, "Укажите дату")
		return
	}
	created, err := h.store.AddDayOff(r.Context(), masterID, req.Date, req.Reason)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (h *Handler) RemoveDayOff(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	id := chi.URLParam(r, "id")
	if err := h.store.RemoveDayOff(r.Context(), masterID, id); err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"deleted": true})
}

type blockedIntervalRequest struct {
	Date      string `json:"date"`
	StartTime string `json:"startTime"`
	EndTime   string `json:"endTime"`
	Reason    string `json:"reason"`
}

func (h *Handler) AddBlockedInterval(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	var req blockedIntervalRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Неверный формат запроса")
		return
	}
	if req.Date == "" || req.EndTime <= req.StartTime {
		writeError(w, http.StatusBadRequest, "Время окончания должно быть позже времени начала")
		return
	}
	created, err := h.store.AddBlockedInterval(r.Context(), masterID, model.BlockedInterval{
		Date:      req.Date,
		StartTime: req.StartTime,
		EndTime:   req.EndTime,
		Reason:    req.Reason,
	})
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (h *Handler) UpdateBlockedInterval(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	id := chi.URLParam(r, "id")
	var req blockedIntervalRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Неверный формат запроса")
		return
	}
	if req.Date == "" || req.EndTime <= req.StartTime {
		writeError(w, http.StatusBadRequest, "Время окончания должно быть позже времени начала")
		return
	}
	updated, err := h.store.UpdateBlockedInterval(r.Context(), masterID, id, model.BlockedInterval{
		Date:      req.Date,
		StartTime: req.StartTime,
		EndTime:   req.EndTime,
		Reason:    req.Reason,
	})
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (h *Handler) RemoveBlockedInterval(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	id := chi.URLParam(r, "id")
	if err := h.store.RemoveBlockedInterval(r.Context(), masterID, id); err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"deleted": true})
}
