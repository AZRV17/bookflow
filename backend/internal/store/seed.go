package store

import (
	"context"
	"log"
	"time"

	"github.com/AZRV17/bookflow/backend/internal/auth"
)

func (s *Store) SeedDemoIfEmpty(ctx context.Context) error {
	var count int
	if err := s.pool.QueryRow(ctx, `SELECT COUNT(*) FROM masters`).Scan(&count); err != nil {
		return err
	}
	if count > 0 {
		return nil
	}

	hash, err := auth.HashPassword("password123")
	if err != nil {
		return err
	}

	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	var masterID string
	err = tx.QueryRow(ctx, `
		INSERT INTO masters (email, password_hash, name, specialization, bio, phone, telegram, address, slug)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING id
	`,
		"dmitry.volkov@bookflow.ru",
		hash,
		"Дмитрий Волков",
		"Барбер · Мужские стрижки и уход за бородой",
		"Частный барбер с опытом 7 лет. Классические и современные мужские стрижки, точное оформление бороды и королевское бритье. Принимаю по предварительной записи в отдельной студии.",
		"+7 (916) 482-19-30",
		"@volkov_barber",
		"Москва, ул. Большая Никитская, 24, каб. 3",
		"dmitry-volkov",
	).Scan(&masterID)
	if err != nil {
		return err
	}

	for _, d := range DefaultWeeklySchedule() {
		if _, err := tx.Exec(ctx, `
			INSERT INTO weekly_schedules (master_id, day_of_week, is_working, start_time, end_time)
			VALUES ($1, $2, $3, $4, $5)
		`, masterID, d.DayOfWeek, d.IsWorking, d.StartTime, d.EndTime); err != nil {
			return err
		}
	}

	type seedService struct {
		name, desc string
		dur, price int
		visible    bool
	}
	seedServices := []seedService{
		{"Мужская стрижка", "Консультация, стрижка машинкой и ножницами, мытье головы и укладка.", 60, 2200, true},
		{"Стрижка + оформление бороды", "Комплексный уход: мужская стрижка, моделирование бороды и горячее полотенце.", 90, 3200, true},
		{"Оформление бороды и усов", "Создание четкого контура бритвой, стрижка длины, масло и бальзам.", 45, 1400, true},
		{"Королевское бритье", "Классическое бритье опасной бритвой с распариванием и уходом после бритья.", 45, 1800, true},
		{"Стрижка машинкой (1–2 насадки)", "Аккуратная короткая стрижка без ножниц, окантовка и мытье головы.", 30, 1300, true},
		{"Камуфляж седины", "Деликатное тонирование волос или бороды естественным оттенком.", 30, 1500, false},
	}

	serviceIDs := make([]string, len(seedServices))
	for i, srv := range seedServices {
		if err := tx.QueryRow(ctx, `
			INSERT INTO services (master_id, name, description, duration_minutes, price, visible)
			VALUES ($1, $2, $3, $4, $5, $6)
			RETURNING id
		`, masterID, srv.name, srv.desc, srv.dur, srv.price, srv.visible).Scan(&serviceIDs[i]); err != nil {
			return err
		}
	}

	today := time.Now()
	fmtDate := func(offset int) string {
		return today.AddDate(0, 0, offset).Format("2006-01-02")
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO days_off (master_id, date, reason) VALUES
		($1, $2::date, 'Профильный мастер-класс'),
		($1, $3::date, 'Личный выходной')
	`, masterID, fmtDate(9), fmtDate(18)); err != nil {
		return err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO blocked_intervals (master_id, date, start_time, end_time, reason) VALUES
		($1, $2::date, '13:00', '14:00', 'Обеденный перерыв'),
		($1, $3::date, '13:30', '14:30', 'Обед и закупка расходников')
	`, masterID, fmtDate(0), fmtDate(1)); err != nil {
		return err
	}

	type seedBooking struct {
		token      string
		srvIdx     int
		dayOffset  int
		start, end string
		client     string
		phone      string
		status     string
		createdBy  string
	}
	seedBookings := []seedBooking{
		{"bk-9104a2", 0, 0, "10:00", "11:00", "Алексей Смирнов", "+7 (903) 512-44-18", "completed", "client"},
		{"bk-4821c9", 1, 0, "11:30", "13:00", "Игорь Кузнецов", "+7 (926) 831-09-72", "confirmed", "client"},
		{"bk-7350e4", 2, 0, "14:30", "15:15", "Максим Орлов", "+7 (915) 204-87-61", "confirmed", "master"},
		{"bk-volkov-01", 0, 0, "16:00", "17:00", "Артем Белов", "+7 (985) 640-33-12", "pending", "client"},
		{"bk-2291f8", 3, 0, "17:00", "17:45", "Сергей Морозов", "+7 (910) 778-21-05", "cancelled", "client"},
		{"bk-6183d1", 1, 0, "18:00", "19:30", "Никита Захаров", "+7 (925) 390-14-88", "confirmed", "client"},
		{"bk-8842k3", 0, 1, "10:30", "11:30", "Денис Федоров", "+7 (916) 711-05-49", "confirmed", "client"},
		{"bk-3905m7", 2, 1, "12:30", "13:15", "Павел Егоров", "+7 (909) 452-88-20", "pending", "client"},
		{"bk-5519p2", 1, 1, "15:00", "16:30", "Роман Соловьев", "+7 (926) 118-63-04", "confirmed", "client"},
		{"bk-7012r6", 0, 2, "11:30", "12:30", "Кирилл Титов", "+7 (916) 334-79-11", "confirmed", "client"},
		{"bk-1940s4", 3, 2, "14:00", "14:45", "Егор Васильев", "+7 (903) 901-56-42", "pending", "client"},
		{"bk-6620t8", 1, -1, "11:00", "12:30", "Владимир Козлов", "+7 (925) 812-30-95", "completed", "client"},
		{"bk-4128v5", 0, -1, "15:30", "16:30", "Антон Григорьев", "+7 (915) 607-19-83", "completed", "master"},
	}

	for _, b := range seedBookings {
		srv := seedServices[b.srvIdx]
		if _, err := tx.Exec(ctx, `
			INSERT INTO bookings (
				master_id, token, service_id, service_name, duration_minutes, price,
				date, start_time, end_time, client_name, client_phone, status, created_by
			)
			VALUES ($1, $2, $3, $4, $5, $6, $7::date, $8, $9, $10, $11, $12, $13)
		`, masterID, b.token, serviceIDs[b.srvIdx], srv.name, srv.dur, srv.price,
			fmtDate(b.dayOffset), b.start, b.end, b.client, b.phone, b.status, b.createdBy); err != nil {
			return err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return err
	}
	log.Println("Seeded demo master: dmitry.volkov@bookflow.ru / password123 (/m/dmitry-volkov)")
	return nil
}
