package store

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"slices"
	"strings"
	"time"

	"github.com/AZRV17/bookflow/backend/internal/model"
	"github.com/AZRV17/bookflow/backend/internal/slots"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrNotFound     = errors.New("not found")
	ErrConflict     = errors.New("conflict")
	ErrSlotTaken    = errors.New("slot unavailable")
	ErrInvalidInput = errors.New("invalid input")
)

type Store struct {
	pool *pgxpool.Pool
}

func New(pool *pgxpool.Pool) *Store {
	return &Store{pool: pool}
}

func isUniqueViolation(err error) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "23505"
}

func generateToken(prefix string) string {
	b := make([]byte, 4)
	_, _ = rand.Read(b)
	return fmt.Sprintf("%s-%s", prefix, hex.EncodeToString(b))
}

func DefaultWeeklySchedule() []model.DaySchedule {
	return []model.DaySchedule{
		{DayOfWeek: 1, IsWorking: true, StartTime: "10:00", EndTime: "20:00"},
		{DayOfWeek: 2, IsWorking: true, StartTime: "10:00", EndTime: "20:00"},
		{DayOfWeek: 3, IsWorking: true, StartTime: "10:00", EndTime: "20:00"},
		{DayOfWeek: 4, IsWorking: true, StartTime: "10:00", EndTime: "20:00"},
		{DayOfWeek: 5, IsWorking: true, StartTime: "10:00", EndTime: "20:00"},
		{DayOfWeek: 6, IsWorking: true, StartTime: "11:00", EndTime: "18:00"},
		{DayOfWeek: 0, IsWorking: false, StartTime: "11:00", EndTime: "17:00"},
	}
}

func (s *Store) CreateMaster(ctx context.Context, email, passwordHash, name, specialization, slug string) (model.MasterProfile, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return model.MasterProfile{}, err
	}
	defer tx.Rollback(ctx)

	finalSlug := slug
	for attempt := 0; attempt < 5; attempt++ {
		var exists bool
		if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM masters WHERE slug = $1)`, finalSlug).Scan(&exists); err != nil {
			return model.MasterProfile{}, err
		}
		if !exists {
			break
		}
		finalSlug = fmt.Sprintf("%s-%s", slug, generateToken("")[1:5])
	}

	var p model.MasterProfile
	err = tx.QueryRow(ctx, `
		INSERT INTO masters (email, password_hash, name, specialization, slug)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id, email, name, specialization, bio, phone, telegram, address, slug
	`, strings.ToLower(strings.TrimSpace(email)), passwordHash, name, specialization, finalSlug).Scan(
		&p.ID, &p.Email, &p.Name, &p.Specialization, &p.Bio, &p.Phone, &p.Telegram, &p.Address, &p.Slug,
	)
	if err != nil {
		if isUniqueViolation(err) {
			return model.MasterProfile{}, ErrConflict
		}
		return model.MasterProfile{}, err
	}

	for _, d := range DefaultWeeklySchedule() {
		_, err = tx.Exec(ctx, `
			INSERT INTO weekly_schedules (master_id, day_of_week, is_working, start_time, end_time)
			VALUES ($1, $2, $3, $4, $5)
		`, p.ID, d.DayOfWeek, d.IsWorking, d.StartTime, d.EndTime)
		if err != nil {
			return model.MasterProfile{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return model.MasterProfile{}, err
	}
	return p, nil
}

func (s *Store) GetMasterByEmail(ctx context.Context, email string) (model.MasterProfile, string, error) {
	var p model.MasterProfile
	var hash string
	err := s.pool.QueryRow(ctx, `
		SELECT id, email, password_hash, name, specialization, bio, phone, telegram, address, slug
		FROM masters WHERE email = $1
	`, strings.ToLower(strings.TrimSpace(email))).Scan(
		&p.ID, &p.Email, &hash, &p.Name, &p.Specialization, &p.Bio, &p.Phone, &p.Telegram, &p.Address, &p.Slug,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return model.MasterProfile{}, "", ErrNotFound
	}
	return p, hash, err
}

func (s *Store) GetMasterByID(ctx context.Context, id string) (model.MasterProfile, error) {
	var p model.MasterProfile
	err := s.pool.QueryRow(ctx, `
		SELECT id, email, name, specialization, bio, phone, telegram, address, slug
		FROM masters WHERE id = $1
	`, id).Scan(
		&p.ID, &p.Email, &p.Name, &p.Specialization, &p.Bio, &p.Phone, &p.Telegram, &p.Address, &p.Slug,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return model.MasterProfile{}, ErrNotFound
	}
	return p, err
}

func (s *Store) GetMasterBySlug(ctx context.Context, slug string) (model.MasterProfile, error) {
	var p model.MasterProfile
	err := s.pool.QueryRow(ctx, `
		SELECT id, email, name, specialization, bio, phone, telegram, address, slug
		FROM masters WHERE slug = $1
	`, strings.TrimSpace(slug)).Scan(
		&p.ID, &p.Email, &p.Name, &p.Specialization, &p.Bio, &p.Phone, &p.Telegram, &p.Address, &p.Slug,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return model.MasterProfile{}, ErrNotFound
	}
	return p, err
}

func (s *Store) UpdateMasterProfile(ctx context.Context, masterID string, p model.MasterProfile) (model.MasterProfile, error) {
	var updated model.MasterProfile
	err := s.pool.QueryRow(ctx, `
		UPDATE masters
		SET name = $2, specialization = $3, bio = $4, phone = $5, telegram = $6, address = $7, slug = $8
		WHERE id = $1
		RETURNING id, email, name, specialization, bio, phone, telegram, address, slug
	`, masterID, p.Name, p.Specialization, p.Bio, p.Phone, p.Telegram, p.Address, p.Slug).Scan(
		&updated.ID, &updated.Email, &updated.Name, &updated.Specialization,
		&updated.Bio, &updated.Phone, &updated.Telegram, &updated.Address, &updated.Slug,
	)
	if err != nil {
		if isUniqueViolation(err) {
			return model.MasterProfile{}, ErrConflict
		}
		if errors.Is(err, pgx.ErrNoRows) {
			return model.MasterProfile{}, ErrNotFound
		}
		return model.MasterProfile{}, err
	}
	return updated, nil
}

// --- Services ---

func (s *Store) ListServices(ctx context.Context, masterID string, onlyVisible bool) ([]model.Service, error) {
	query := `
		SELECT id, master_id, name, description, duration_minutes, price, visible
		FROM services
		WHERE master_id = $1
	`
	if onlyVisible {
		query += ` AND visible = TRUE`
	}
	query += ` ORDER BY created_at ASC`

	rows, err := s.pool.Query(ctx, query, masterID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	res := make([]model.Service, 0)
	for rows.Next() {
		var item model.Service
		if err := rows.Scan(&item.ID, &item.MasterID, &item.Name, &item.Description, &item.DurationMinutes, &item.Price, &item.Visible); err != nil {
			return nil, err
		}
		res = append(res, item)
	}
	return res, rows.Err()
}

func (s *Store) GetService(ctx context.Context, masterID, serviceID string) (model.Service, error) {
	var item model.Service
	err := s.pool.QueryRow(ctx, `
		SELECT id, master_id, name, description, duration_minutes, price, visible
		FROM services
		WHERE id = $1 AND master_id = $2
	`, serviceID, masterID).Scan(&item.ID, &item.MasterID, &item.Name, &item.Description, &item.DurationMinutes, &item.Price, &item.Visible)
	if errors.Is(err, pgx.ErrNoRows) {
		return model.Service{}, ErrNotFound
	}
	return item, err
}

func (s *Store) CreateService(ctx context.Context, masterID string, srv model.Service) (model.Service, error) {
	var created model.Service
	err := s.pool.QueryRow(ctx, `
		INSERT INTO services (master_id, name, description, duration_minutes, price, visible)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id, master_id, name, description, duration_minutes, price, visible
	`, masterID, srv.Name, srv.Description, srv.DurationMinutes, srv.Price, srv.Visible).Scan(
		&created.ID, &created.MasterID, &created.Name, &created.Description, &created.DurationMinutes, &created.Price, &created.Visible,
	)
	return created, err
}

func (s *Store) UpdateService(ctx context.Context, masterID, serviceID string, srv model.Service) (model.Service, error) {
	var updated model.Service
	err := s.pool.QueryRow(ctx, `
		UPDATE services
		SET name = $3, description = $4, duration_minutes = $5, price = $6, visible = $7
		WHERE id = $1 AND master_id = $2
		RETURNING id, master_id, name, description, duration_minutes, price, visible
	`, serviceID, masterID, srv.Name, srv.Description, srv.DurationMinutes, srv.Price, srv.Visible).Scan(
		&updated.ID, &updated.MasterID, &updated.Name, &updated.Description, &updated.DurationMinutes, &updated.Price, &updated.Visible,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return model.Service{}, ErrNotFound
	}
	return updated, err
}

func (s *Store) ToggleServiceVisibility(ctx context.Context, masterID, serviceID string) (model.Service, error) {
	var updated model.Service
	err := s.pool.QueryRow(ctx, `
		UPDATE services
		SET visible = NOT visible
		WHERE id = $1 AND master_id = $2
		RETURNING id, master_id, name, description, duration_minutes, price, visible
	`, serviceID, masterID).Scan(
		&updated.ID, &updated.MasterID, &updated.Name, &updated.Description, &updated.DurationMinutes, &updated.Price, &updated.Visible,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return model.Service{}, ErrNotFound
	}
	return updated, err
}

func (s *Store) DeleteService(ctx context.Context, masterID, serviceID string) error {
	ct, err := s.pool.Exec(ctx, `DELETE FROM services WHERE id = $1 AND master_id = $2`, serviceID, masterID)
	if err != nil {
		return err
	}
	if ct.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

// --- Schedule config ---

func (s *Store) GetWeeklySchedule(ctx context.Context, masterID string) ([]model.DaySchedule, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT day_of_week, is_working, start_time, end_time
		FROM weekly_schedules
		WHERE master_id = $1
		ORDER BY day_of_week ASC
	`, masterID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	res := make([]model.DaySchedule, 0, 7)
	for rows.Next() {
		var d model.DaySchedule
		if err := rows.Scan(&d.DayOfWeek, &d.IsWorking, &d.StartTime, &d.EndTime); err != nil {
			return nil, err
		}
		res = append(res, d)
	}
	if len(res) == 0 {
		return DefaultWeeklySchedule(), rows.Err()
	}
	return res, rows.Err()
}

func (s *Store) UpdateWeeklySchedule(ctx context.Context, masterID string, days []model.DaySchedule) ([]model.DaySchedule, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	for _, d := range days {
		_, err := tx.Exec(ctx, `
			INSERT INTO weekly_schedules (master_id, day_of_week, is_working, start_time, end_time)
			VALUES ($1, $2, $3, $4, $5)
			ON CONFLICT (master_id, day_of_week)
			DO UPDATE SET is_working = EXCLUDED.is_working, start_time = EXCLUDED.start_time, end_time = EXCLUDED.end_time
		`, masterID, d.DayOfWeek, d.IsWorking, d.StartTime, d.EndTime)
		if err != nil {
			return nil, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}
	return s.GetWeeklySchedule(ctx, masterID)
}

func (s *Store) ListDaysOff(ctx context.Context, masterID string) ([]model.DayOff, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, TO_CHAR(date, 'YYYY-MM-DD'), reason
		FROM days_off
		WHERE master_id = $1
		ORDER BY date ASC
	`, masterID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	res := make([]model.DayOff, 0)
	for rows.Next() {
		var d model.DayOff
		if err := rows.Scan(&d.ID, &d.Date, &d.Reason); err != nil {
			return nil, err
		}
		res = append(res, d)
	}
	return res, rows.Err()
}

func (s *Store) AddDayOff(ctx context.Context, masterID, date, reason string) (model.DayOff, error) {
	if strings.TrimSpace(reason) == "" {
		reason = "Выходной день"
	}
	var item model.DayOff
	err := s.pool.QueryRow(ctx, `
		INSERT INTO days_off (master_id, date, reason)
		VALUES ($1, $2::date, $3)
		ON CONFLICT (master_id, date) DO UPDATE SET reason = EXCLUDED.reason
		RETURNING id, TO_CHAR(date, 'YYYY-MM-DD'), reason
	`, masterID, date, reason).Scan(&item.ID, &item.Date, &item.Reason)
	return item, err
}

func (s *Store) RemoveDayOff(ctx context.Context, masterID, id string) error {
	ct, err := s.pool.Exec(ctx, `DELETE FROM days_off WHERE id = $1 AND master_id = $2`, id, masterID)
	if err != nil {
		return err
	}
	if ct.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *Store) ListBlockedIntervals(ctx context.Context, masterID string) ([]model.BlockedInterval, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, TO_CHAR(date, 'YYYY-MM-DD'), start_time, end_time, reason
		FROM blocked_intervals
		WHERE master_id = $1
		ORDER BY date ASC, start_time ASC
	`, masterID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	res := make([]model.BlockedInterval, 0)
	for rows.Next() {
		var b model.BlockedInterval
		if err := rows.Scan(&b.ID, &b.Date, &b.StartTime, &b.EndTime, &b.Reason); err != nil {
			return nil, err
		}
		res = append(res, b)
	}
	return res, rows.Err()
}

func (s *Store) AddBlockedInterval(ctx context.Context, masterID string, b model.BlockedInterval) (model.BlockedInterval, error) {
	if strings.TrimSpace(b.Reason) == "" {
		b.Reason = "Заблокированное время"
	}
	var created model.BlockedInterval
	err := s.pool.QueryRow(ctx, `
		INSERT INTO blocked_intervals (master_id, date, start_time, end_time, reason)
		VALUES ($1, $2::date, $3, $4, $5)
		RETURNING id, TO_CHAR(date, 'YYYY-MM-DD'), start_time, end_time, reason
	`, masterID, b.Date, b.StartTime, b.EndTime, b.Reason).Scan(
		&created.ID, &created.Date, &created.StartTime, &created.EndTime, &created.Reason,
	)
	return created, err
}

func (s *Store) UpdateBlockedInterval(ctx context.Context, masterID, id string, b model.BlockedInterval) (model.BlockedInterval, error) {
	if strings.TrimSpace(b.Reason) == "" {
		b.Reason = "Заблокированное время"
	}
	var updated model.BlockedInterval
	err := s.pool.QueryRow(ctx, `
		UPDATE blocked_intervals
		SET date = $3::date, start_time = $4, end_time = $5, reason = $6
		WHERE id = $1 AND master_id = $2
		RETURNING id, TO_CHAR(date, 'YYYY-MM-DD'), start_time, end_time, reason
	`, id, masterID, b.Date, b.StartTime, b.EndTime, b.Reason).Scan(
		&updated.ID, &updated.Date, &updated.StartTime, &updated.EndTime, &updated.Reason,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return model.BlockedInterval{}, ErrNotFound
	}
	return updated, err
}

func (s *Store) RemoveBlockedInterval(ctx context.Context, masterID, id string) error {
	ct, err := s.pool.Exec(ctx, `DELETE FROM blocked_intervals WHERE id = $1 AND master_id = $2`, id, masterID)
	if err != nil {
		return err
	}
	if ct.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *Store) GetScheduleConfig(ctx context.Context, masterID string) (model.ScheduleConfig, error) {
	weekly, err := s.GetWeeklySchedule(ctx, masterID)
	if err != nil {
		return model.ScheduleConfig{}, err
	}
	daysOff, err := s.ListDaysOff(ctx, masterID)
	if err != nil {
		return model.ScheduleConfig{}, err
	}
	blocked, err := s.ListBlockedIntervals(ctx, masterID)
	if err != nil {
		return model.ScheduleConfig{}, err
	}
	return model.ScheduleConfig{
		WeeklySchedule:   weekly,
		DaysOff:          daysOff,
		BlockedIntervals: blocked,
	}, nil
}

// --- Bookings ---

func (s *Store) ListBookings(ctx context.Context, masterID, fromDate, toDate string) ([]model.Booking, error) {
	query := `
		SELECT id, master_id, token, COALESCE(service_id::text, ''), service_name,
		       duration_minutes, price, TO_CHAR(date, 'YYYY-MM-DD'), start_time, end_time,
		       client_name, client_phone, status, created_by, created_at
		FROM bookings
		WHERE master_id = $1
	`
	args := []any{masterID}
	if fromDate != "" {
		args = append(args, fromDate)
		query += fmt.Sprintf(` AND date >= $%d::date`, len(args))
	}
	if toDate != "" {
		args = append(args, toDate)
		query += fmt.Sprintf(` AND date <= $%d::date`, len(args))
	}
	query += ` ORDER BY date ASC, start_time ASC`

	rows, err := s.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	res := make([]model.Booking, 0)
	for rows.Next() {
		var b model.Booking
		if err := rows.Scan(
			&b.ID, &b.MasterID, &b.Token, &b.ServiceID, &b.ServiceName,
			&b.DurationMinutes, &b.Price, &b.Date, &b.StartTime, &b.EndTime,
			&b.ClientName, &b.ClientPhone, &b.Status, &b.CreatedBy, &b.CreatedAt,
		); err != nil {
			return nil, err
		}
		res = append(res, b)
	}
	return res, rows.Err()
}

func (s *Store) GetAvailableSlots(ctx context.Context, masterID, date string, durationMinutes int, excludePast bool, ignoreBookingID string) (slots.Result, error) {
	cfg, err := s.GetScheduleConfig(ctx, masterID)
	if err != nil {
		return slots.Result{}, err
	}
	dayBookings, err := s.ListBookings(ctx, masterID, date, date)
	if err != nil {
		return slots.Result{}, err
	}
	return slots.Calculate(slots.Params{
		Date:             date,
		DurationMinutes:  durationMinutes,
		WeeklySchedule:   cfg.WeeklySchedule,
		DaysOff:          cfg.DaysOff,
		BlockedIntervals: cfg.BlockedIntervals,
		Bookings:         dayBookings,
		ExcludePast:      excludePast,
		IgnoreBookingID:  ignoreBookingID,
		Now:              time.Now(),
	}), nil
}

type CreateBookingInput struct {
	MasterID    string
	ServiceID   string
	Date        string
	StartTime   string
	ClientName  string
	ClientPhone string
	CreatedBy   string
}

func (s *Store) CreateBooking(ctx context.Context, in CreateBookingInput) (model.Booking, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return model.Booking{}, err
	}
	defer tx.Rollback(ctx)

	// Serialize booking creation per master to prevent double-booking race conditions
	var lockedID string
	if err := tx.QueryRow(ctx, `SELECT id FROM masters WHERE id = $1 FOR UPDATE`, in.MasterID).Scan(&lockedID); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return model.Booking{}, ErrNotFound
		}
		return model.Booking{}, err
	}

	var srv model.Service
	err = tx.QueryRow(ctx, `
		SELECT id, master_id, name, description, duration_minutes, price, visible
		FROM services WHERE id = $1 AND master_id = $2
	`, in.ServiceID, in.MasterID).Scan(&srv.ID, &srv.MasterID, &srv.Name, &srv.Description, &srv.DurationMinutes, &srv.Price, &srv.Visible)
	if errors.Is(err, pgx.ErrNoRows) {
		return model.Booking{}, ErrNotFound
	}
	if err != nil {
		return model.Booking{}, err
	}
	if in.CreatedBy == "client" && !srv.Visible {
		return model.Booking{}, ErrNotFound
	}

	res, err := s.calculateSlotsInTx(ctx, tx, in.MasterID, in.Date, srv.DurationMinutes, in.CreatedBy == "client", "")
	if err != nil {
		return model.Booking{}, err
	}
	if !slices.Contains(res.Slots, in.StartTime) {
		return model.Booking{}, ErrSlotTaken
	}

	endTime, err := slots.AddMinutes(in.StartTime, srv.DurationMinutes)
	if err != nil {
		return model.Booking{}, ErrInvalidInput
	}

	status := "pending"
	if in.CreatedBy == "master" {
		status = "confirmed"
	}

	token := generateToken("bk")
	var created model.Booking
	err = tx.QueryRow(ctx, `
		INSERT INTO bookings (
			master_id, token, service_id, service_name, duration_minutes, price,
			date, start_time, end_time, client_name, client_phone, status, created_by
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7::date, $8, $9, $10, $11, $12, $13)
		RETURNING id, master_id, token, COALESCE(service_id::text, ''), service_name,
		          duration_minutes, price, TO_CHAR(date, 'YYYY-MM-DD'), start_time, end_time,
		          client_name, client_phone, status, created_by, created_at
	`, in.MasterID, token, srv.ID, srv.Name, srv.DurationMinutes, srv.Price,
		in.Date, in.StartTime, endTime, strings.TrimSpace(in.ClientName), strings.TrimSpace(in.ClientPhone),
		status, in.CreatedBy).Scan(
		&created.ID, &created.MasterID, &created.Token, &created.ServiceID, &created.ServiceName,
		&created.DurationMinutes, &created.Price, &created.Date, &created.StartTime, &created.EndTime,
		&created.ClientName, &created.ClientPhone, &created.Status, &created.CreatedBy, &created.CreatedAt,
	)
	if err != nil {
		return model.Booking{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return model.Booking{}, err
	}
	return created, nil
}

func (s *Store) UpdateBookingStatus(ctx context.Context, masterID, bookingID, status string) (model.Booking, error) {
	var updated model.Booking
	err := s.pool.QueryRow(ctx, `
		UPDATE bookings
		SET status = $3
		WHERE id = $1 AND master_id = $2
		RETURNING id, master_id, token, COALESCE(service_id::text, ''), service_name,
		          duration_minutes, price, TO_CHAR(date, 'YYYY-MM-DD'), start_time, end_time,
		          client_name, client_phone, status, created_by, created_at
	`, bookingID, masterID, status).Scan(
		&updated.ID, &updated.MasterID, &updated.Token, &updated.ServiceID, &updated.ServiceName,
		&updated.DurationMinutes, &updated.Price, &updated.Date, &updated.StartTime, &updated.EndTime,
		&updated.ClientName, &updated.ClientPhone, &updated.Status, &updated.CreatedBy, &updated.CreatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return model.Booking{}, ErrNotFound
	}
	return updated, err
}

func (s *Store) RescheduleBooking(ctx context.Context, masterID, bookingID, newDate, newStartTime string) (model.Booking, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return model.Booking{}, err
	}
	defer tx.Rollback(ctx)

	var lockedID string
	if err := tx.QueryRow(ctx, `SELECT id FROM masters WHERE id = $1 FOR UPDATE`, masterID).Scan(&lockedID); err != nil {
		return model.Booking{}, err
	}

	var duration int
	err = tx.QueryRow(ctx, `
		SELECT duration_minutes FROM bookings WHERE id = $1 AND master_id = $2
	`, bookingID, masterID).Scan(&duration)
	if errors.Is(err, pgx.ErrNoRows) {
		return model.Booking{}, ErrNotFound
	}
	if err != nil {
		return model.Booking{}, err
	}

	res, err := s.calculateSlotsInTx(ctx, tx, masterID, newDate, duration, false, bookingID)
	if err != nil {
		return model.Booking{}, err
	}
	if !slices.Contains(res.Slots, newStartTime) {
		return model.Booking{}, ErrSlotTaken
	}

	newEndTime, err := slots.AddMinutes(newStartTime, duration)
	if err != nil {
		return model.Booking{}, ErrInvalidInput
	}

	var updated model.Booking
	err = tx.QueryRow(ctx, `
		UPDATE bookings
		SET date = $3::date, start_time = $4, end_time = $5
		WHERE id = $1 AND master_id = $2
		RETURNING id, master_id, token, COALESCE(service_id::text, ''), service_name,
		          duration_minutes, price, TO_CHAR(date, 'YYYY-MM-DD'), start_time, end_time,
		          client_name, client_phone, status, created_by, created_at
	`, bookingID, masterID, newDate, newStartTime, newEndTime).Scan(
		&updated.ID, &updated.MasterID, &updated.Token, &updated.ServiceID, &updated.ServiceName,
		&updated.DurationMinutes, &updated.Price, &updated.Date, &updated.StartTime, &updated.EndTime,
		&updated.ClientName, &updated.ClientPhone, &updated.Status, &updated.CreatedBy, &updated.CreatedAt,
	)
	if err != nil {
		return model.Booking{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return model.Booking{}, err
	}
	return updated, nil
}

func (s *Store) GetBookingByToken(ctx context.Context, token string) (model.Booking, model.PublicMasterInfo, error) {
	var b model.Booking
	var m model.PublicMasterInfo
	err := s.pool.QueryRow(ctx, `
		SELECT b.id, b.master_id, b.token, COALESCE(b.service_id::text, ''), b.service_name,
		       b.duration_minutes, b.price, TO_CHAR(b.date, 'YYYY-MM-DD'), b.start_time, b.end_time,
		       b.client_name, b.client_phone, b.status, b.created_by, b.created_at,
		       m.name, m.specialization, m.bio, m.phone, m.telegram, m.address, m.slug
		FROM bookings b
		JOIN masters m ON m.id = b.master_id
		WHERE b.token = $1
	`, token).Scan(
		&b.ID, &b.MasterID, &b.Token, &b.ServiceID, &b.ServiceName,
		&b.DurationMinutes, &b.Price, &b.Date, &b.StartTime, &b.EndTime,
		&b.ClientName, &b.ClientPhone, &b.Status, &b.CreatedBy, &b.CreatedAt,
		&m.Name, &m.Specialization, &m.Bio, &m.Phone, &m.Telegram, &m.Address, &m.Slug,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return model.Booking{}, model.PublicMasterInfo{}, ErrNotFound
	}
	return b, m, err
}

func (s *Store) CancelBookingByToken(ctx context.Context, token string) (model.Booking, model.PublicMasterInfo, error) {
	ct, err := s.pool.Exec(ctx, `
		UPDATE bookings
		SET status = 'cancelled'
		WHERE token = $1 AND status IN ('pending', 'confirmed')
	`, token)
	if err != nil {
		return model.Booking{}, model.PublicMasterInfo{}, err
	}
	if ct.RowsAffected() == 0 {
		b, m, err := s.GetBookingByToken(ctx, token)
		if err != nil {
			return model.Booking{}, model.PublicMasterInfo{}, err
		}
		return b, m, nil
	}
	return s.GetBookingByToken(ctx, token)
}

func (s *Store) calculateSlotsInTx(ctx context.Context, tx pgx.Tx, masterID, date string, durationMinutes int, excludePast bool, ignoreBookingID string) (slots.Result, error) {
	wRows, err := tx.Query(ctx, `
		SELECT day_of_week, is_working, start_time, end_time
		FROM weekly_schedules WHERE master_id = $1
	`, masterID)
	if err != nil {
		return slots.Result{}, err
	}
	var weekly []model.DaySchedule
	for wRows.Next() {
		var d model.DaySchedule
		if err := wRows.Scan(&d.DayOfWeek, &d.IsWorking, &d.StartTime, &d.EndTime); err != nil {
			wRows.Close()
			return slots.Result{}, err
		}
		weekly = append(weekly, d)
	}
	wRows.Close()

	offRows, err := tx.Query(ctx, `
		SELECT id, TO_CHAR(date, 'YYYY-MM-DD'), reason
		FROM days_off WHERE master_id = $1 AND date = $2::date
	`, masterID, date)
	if err != nil {
		return slots.Result{}, err
	}
	var daysOff []model.DayOff
	for offRows.Next() {
		var d model.DayOff
		if err := offRows.Scan(&d.ID, &d.Date, &d.Reason); err != nil {
			offRows.Close()
			return slots.Result{}, err
		}
		daysOff = append(daysOff, d)
	}
	offRows.Close()

	blkRows, err := tx.Query(ctx, `
		SELECT id, TO_CHAR(date, 'YYYY-MM-DD'), start_time, end_time, reason
		FROM blocked_intervals WHERE master_id = $1 AND date = $2::date
	`, masterID, date)
	if err != nil {
		return slots.Result{}, err
	}
	var blocked []model.BlockedInterval
	for blkRows.Next() {
		var b model.BlockedInterval
		if err := blkRows.Scan(&b.ID, &b.Date, &b.StartTime, &b.EndTime, &b.Reason); err != nil {
			blkRows.Close()
			return slots.Result{}, err
		}
		blocked = append(blocked, b)
	}
	blkRows.Close()

	bRows, err := tx.Query(ctx, `
		SELECT id, TO_CHAR(date, 'YYYY-MM-DD'), start_time, end_time, status
		FROM bookings WHERE master_id = $1 AND date = $2::date
	`, masterID, date)
	if err != nil {
		return slots.Result{}, err
	}
	var dayBookings []model.Booking
	for bRows.Next() {
		var b model.Booking
		if err := bRows.Scan(&b.ID, &b.Date, &b.StartTime, &b.EndTime, &b.Status); err != nil {
			bRows.Close()
			return slots.Result{}, err
		}
		dayBookings = append(dayBookings, b)
	}
	bRows.Close()

	return slots.Calculate(slots.Params{
		Date:             date,
		DurationMinutes:  durationMinutes,
		WeeklySchedule:   weekly,
		DaysOff:          daysOff,
		BlockedIntervals: blocked,
		Bookings:         dayBookings,
		ExcludePast:      excludePast,
		IgnoreBookingID:  ignoreBookingID,
		Now:              time.Now(),
	}), nil
}
