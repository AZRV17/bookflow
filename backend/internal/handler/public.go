package handler

import (
	"net/http"
	"strings"

	"github.com/AZRV17/bookflow/backend/internal/model"
	"github.com/AZRV17/bookflow/backend/internal/store"
	"github.com/go-chi/chi/v5"
)

func (h *Handler) GetPublicMaster(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	master, err := h.store.GetMasterBySlug(r.Context(), slug)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	services, err := h.store.ListServices(r.Context(), master.ID, true)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	weekly, err := h.store.GetWeeklySchedule(r.Context(), master.ID)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	daysOff, err := h.store.ListDaysOff(r.Context(), master.ID)
	if err != nil {
		handleStoreError(w, err)
		return
	}

	writeJSON(w, http.StatusOK, model.PublicMasterResponse{
		Master: model.PublicMasterInfo{
			Name:           master.Name,
			Specialization: master.Specialization,
			Bio:            master.Bio,
			Phone:          master.Phone,
			Telegram:       master.Telegram,
			Address:        master.Address,
			Slug:           master.Slug,
		},
		Services:       services,
		WeeklySchedule: weekly,
		DaysOff:        daysOff,
	})
}

func (h *Handler) GetPublicSlots(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	date := r.URL.Query().Get("date")
	serviceID := r.URL.Query().Get("serviceId")
	if date == "" || serviceID == "" {
		writeError(w, http.StatusBadRequest, "Укажите date и serviceId")
		return
	}

	master, err := h.store.GetMasterBySlug(r.Context(), slug)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	srv, err := h.store.GetService(r.Context(), master.ID, serviceID)
	if err != nil || !srv.Visible {
		writeError(w, http.StatusNotFound, "Услуга не найдена")
		return
	}

	res, err := h.store.GetAvailableSlots(r.Context(), master.ID, date, srv.DurationMinutes, true, "")
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, res)
}

func (h *Handler) CreatePublicBooking(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	master, err := h.store.GetMasterBySlug(r.Context(), slug)
	if err != nil {
		handleStoreError(w, err)
		return
	}

	var req createBookingRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Неверный формат запроса")
		return
	}
	if req.ServiceID == "" || req.Date == "" || req.StartTime == "" ||
		strings.TrimSpace(req.ClientName) == "" || strings.TrimSpace(req.ClientPhone) == "" {
		writeError(w, http.StatusBadRequest, "Заполните все обязательные поля")
		return
	}

	created, err := h.store.CreateBooking(r.Context(), store.CreateBookingInput{
		MasterID:    master.ID,
		ServiceID:   req.ServiceID,
		Date:        req.Date,
		StartTime:   req.StartTime,
		ClientName:  req.ClientName,
		ClientPhone: req.ClientPhone,
		CreatedBy:   "client",
	})
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (h *Handler) GetClientBooking(w http.ResponseWriter, r *http.Request) {
	token := chi.URLParam(r, "token")
	booking, master, err := h.store.GetBookingByToken(r.Context(), token)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, model.ClientBookingResponse{
		Booking: booking,
		Master:  master,
	})
}

func (h *Handler) CancelClientBooking(w http.ResponseWriter, r *http.Request) {
	token := chi.URLParam(r, "token")
	booking, master, err := h.store.CancelBookingByToken(r.Context(), token)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, model.ClientBookingResponse{
		Booking: booking,
		Master:  master,
	})
}
