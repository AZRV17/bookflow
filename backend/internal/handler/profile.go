package handler

import (
	"net/http"
	"strings"

	"github.com/AZRV17/bookflow/backend/internal/auth"
	"github.com/AZRV17/bookflow/backend/internal/model"
)

type updateProfileRequest struct {
	Name           string `json:"name"`
	Specialization string `json:"specialization"`
	Bio            string `json:"bio"`
	Phone          string `json:"phone"`
	Telegram       string `json:"telegram"`
	Address        string `json:"address"`
	Slug           string `json:"slug"`
}

func (h *Handler) UpdateProfile(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	var req updateProfileRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Неверный формат запроса")
		return
	}
	if strings.TrimSpace(req.Name) == "" {
		writeError(w, http.StatusBadRequest, "Имя мастера не может быть пустым")
		return
	}

	slug := slugify(req.Slug)
	if strings.TrimSpace(req.Slug) == "" {
		slug = slugify(req.Name)
	}

	updated, err := h.store.UpdateMasterProfile(r.Context(), masterID, model.MasterProfile{
		Name:           strings.TrimSpace(req.Name),
		Specialization: strings.TrimSpace(req.Specialization),
		Bio:            strings.TrimSpace(req.Bio),
		Phone:          strings.TrimSpace(req.Phone),
		Telegram:       strings.TrimSpace(req.Telegram),
		Address:        strings.TrimSpace(req.Address),
		Slug:           slug,
	})
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}
