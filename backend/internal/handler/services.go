package handler

import (
	"net/http"
	"strings"

	"github.com/AZRV17/bookflow/backend/internal/auth"
	"github.com/AZRV17/bookflow/backend/internal/model"
	"github.com/go-chi/chi/v5"
)

type serviceRequest struct {
	Name            string `json:"name"`
	Description     string `json:"description"`
	DurationMinutes int    `json:"durationMinutes"`
	Price           int    `json:"price"`
	Visible         bool   `json:"visible"`
}

func (h *Handler) ListServices(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	items, err := h.store.ListServices(r.Context(), masterID, false)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, items)
}

func (h *Handler) CreateService(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	var req serviceRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Неверный формат запроса")
		return
	}
	if strings.TrimSpace(req.Name) == "" {
		writeError(w, http.StatusBadRequest, "Укажите название услуги")
		return
	}
	if req.DurationMinutes < 15 || req.DurationMinutes > 480 {
		writeError(w, http.StatusBadRequest, "Длительность должна быть от 15 до 480 минут")
		return
	}
	if req.Price < 0 {
		writeError(w, http.StatusBadRequest, "Стоимость не может быть отрицательной")
		return
	}

	created, err := h.store.CreateService(r.Context(), masterID, model.Service{
		Name:            strings.TrimSpace(req.Name),
		Description:     strings.TrimSpace(req.Description),
		DurationMinutes: req.DurationMinutes,
		Price:           req.Price,
		Visible:         req.Visible,
	})
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (h *Handler) UpdateService(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	serviceID := chi.URLParam(r, "id")
	var req serviceRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Неверный формат запроса")
		return
	}
	if strings.TrimSpace(req.Name) == "" {
		writeError(w, http.StatusBadRequest, "Укажите название услуги")
		return
	}
	if req.DurationMinutes < 15 || req.DurationMinutes > 480 {
		writeError(w, http.StatusBadRequest, "Длительность должна быть от 15 до 480 минут")
		return
	}
	if req.Price < 0 {
		writeError(w, http.StatusBadRequest, "Стоимость не может быть отрицательной")
		return
	}

	updated, err := h.store.UpdateService(r.Context(), masterID, serviceID, model.Service{
		Name:            strings.TrimSpace(req.Name),
		Description:     strings.TrimSpace(req.Description),
		DurationMinutes: req.DurationMinutes,
		Price:           req.Price,
		Visible:         req.Visible,
	})
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (h *Handler) ToggleServiceVisibility(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	serviceID := chi.URLParam(r, "id")
	updated, err := h.store.ToggleServiceVisibility(r.Context(), masterID, serviceID)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (h *Handler) DeleteService(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	serviceID := chi.URLParam(r, "id")
	if err := h.store.DeleteService(r.Context(), masterID, serviceID); err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"deleted": true})
}
