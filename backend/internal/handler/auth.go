package handler

import (
	"errors"
	"net/http"
	"strings"

	"github.com/AZRV17/bookflow/backend/internal/auth"
	"github.com/AZRV17/bookflow/backend/internal/store"
)

type registerRequest struct {
	Email          string `json:"email"`
	Password       string `json:"password"`
	Name           string `json:"name"`
	Specialization string `json:"specialization"`
}

type loginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type authResponse struct {
	Token   string `json:"token"`
	Profile any    `json:"profile"`
}

func (h *Handler) Register(w http.ResponseWriter, r *http.Request) {
	var req registerRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Неверный формат запроса")
		return
	}
	req.Email = strings.TrimSpace(req.Email)
	req.Name = strings.TrimSpace(req.Name)
	req.Specialization = strings.TrimSpace(req.Specialization)

	if req.Email == "" || req.Name == "" || req.Specialization == "" {
		writeError(w, http.StatusBadRequest, "Заполните все обязательные поля")
		return
	}
	if len(req.Password) < 6 {
		writeError(w, http.StatusBadRequest, "Пароль должен содержать не менее 6 символов")
		return
	}

	hash, err := auth.HashPassword(req.Password)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Не удалось обработать пароль")
		return
	}

	profile, err := h.store.CreateMaster(r.Context(), req.Email, hash, req.Name, req.Specialization, slugify(req.Name))
	if err != nil {
		if errors.Is(err, store.ErrConflict) {
			writeError(w, http.StatusConflict, "Пользователь с такой электронной почтой уже зарегистрирован")
			return
		}
		handleStoreError(w, err)
		return
	}

	token, err := h.auth.GenerateToken(profile.ID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Не удалось создать токен")
		return
	}

	writeJSON(w, http.StatusCreated, authResponse{Token: token, Profile: profile})
}

func (h *Handler) Login(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Неверный формат запроса")
		return
	}
	if strings.TrimSpace(req.Email) == "" || req.Password == "" {
		writeError(w, http.StatusBadRequest, "Укажите электронную почту и пароль")
		return
	}

	profile, hash, err := h.store.GetMasterByEmail(r.Context(), req.Email)
	if err != nil || !auth.VerifyPassword(hash, req.Password) {
		writeError(w, http.StatusUnauthorized, "Неверная электронная почта или пароль")
		return
	}

	token, err := h.auth.GenerateToken(profile.ID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Не удалось создать токен")
		return
	}

	writeJSON(w, http.StatusOK, authResponse{Token: token, Profile: profile})
}

func (h *Handler) Me(w http.ResponseWriter, r *http.Request) {
	masterID := auth.MasterIDFromContext(r.Context())
	profile, err := h.store.GetMasterByID(r.Context(), masterID)
	if err != nil {
		handleStoreError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, profile)
}
