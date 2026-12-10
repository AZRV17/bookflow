package handler

import (
	"net/http"
	"strings"

	"github.com/AZRV17/bookflow/backend/internal/auth"
	"github.com/AZRV17/bookflow/backend/internal/store"
	"github.com/go-chi/chi/v5"
)

func (h *Handler) ListBookings(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	from := r.URL.Query().Get("from")
	to := r.URL.Query().Get("to")
	items, err := h.store.ListBookings(r.Context(), masterID, from, to)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, items)
}

type createBookingRequest struct {
	ServiceID   string `json:"serviceId"`
	Date        string `json:"date"`
	StartTime   string `json:"startTime"`
	ClientName  string `json:"clientName"`
	ClientPhone string `json:"clientPhone"`
}

func (h *Handler) CreateManualBooking(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	var req createBookingRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Неверный формат запроса")
		return
	}
	if req.ServiceID == "" || req.Date == "" || req.StartTime == "" ||
		strings.TrimSpace(req.ClientName) == "" || strings.TrimSpace(req.ClientPhone) == "" {
		writeError(w, http.StatusBadRequest, "Заполните все поля записи")
		return
	}

	created, err := h.store.CreateBooking(r.Context(), store.CreateBookingInput{
		MasterID:    masterID,
		ServiceID:   req.ServiceID,
		Date:        req.Date,
		StartTime:   req.StartTime,
		ClientName:  req.ClientName,
		ClientPhone: req.ClientPhone,
		CreatedBy:   "master",
	})
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

type updateStatusRequest struct {
	Status string `json:"status"`
}

func (h *Handler) UpdateBookingStatus(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	bookingID := chi.URLParam(r, "id")
	var req updateStatusRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Неверный формат запроса")
		return
	}
	switch req.Status {
	case "pending", "confirmed", "cancelled", "completed":
	default:
		writeError(w, http.StatusBadRequest, "Некорректный статус записи")
		return
	}

	updated, err := h.store.UpdateBookingStatus(r.Context(), masterID, bookingID, req.Status)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

type rescheduleRequest struct {
	Date      string `json:"date"`
	StartTime string `json:"startTime"`
}

func (h *Handler) RescheduleBooking(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	bookingID := chi.URLParam(r, "id")
	var req rescheduleRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Неверный формат запроса")
		return
	}
	if req.Date == "" || req.StartTime == "" {
		writeError(w, http.StatusBadRequest, "Укажите новую дату и время")
		return
	}

	updated, err := h.store.RescheduleBooking(r.Context(), masterID, bookingID, req.Date, req.StartTime)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}
