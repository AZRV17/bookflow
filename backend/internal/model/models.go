package model

import "time"

type MasterProfile struct {
	ID             string `json:"id"`
	Email          string `json:"email"`
	Name           string `json:"name"`
	Specialization string `json:"specialization"`
	Bio            string `json:"bio"`
	Phone          string `json:"phone"`
	Telegram       string `json:"telegram"`
	Address        string `json:"address"`
	Slug           string `json:"slug"`
}

type PublicMasterInfo struct {
	Name           string `json:"name"`
	Specialization string `json:"specialization"`
	Bio            string `json:"bio"`
	Phone          string `json:"phone"`
	Telegram       string `json:"telegram"`
	Address        string `json:"address"`
	Slug           string `json:"slug"`
}

type Service struct {
	ID              string `json:"id"`
	MasterID        string `json:"-"`
	Name            string `json:"name"`
	Description     string `json:"description"`
	DurationMinutes int    `json:"durationMinutes"`
	Price           int    `json:"price"`
	Visible         bool   `json:"visible"`
}

type DaySchedule struct {
	DayOfWeek int    `json:"dayOfWeek"`
	IsWorking bool   `json:"isWorking"`
	StartTime string `json:"startTime"`
	EndTime   string `json:"endTime"`
}

type DayOff struct {
	ID     string `json:"id"`
	Date   string `json:"date"`
	Reason string `json:"reason"`
}

type BlockedInterval struct {
	ID        string `json:"id"`
	Date      string `json:"date"`
	StartTime string `json:"startTime"`
	EndTime   string `json:"endTime"`
	Reason    string `json:"reason"`
}

type Booking struct {
	ID              string    `json:"id"`
	MasterID        string    `json:"-"`
	Token           string    `json:"token"`
	ServiceID       string    `json:"serviceId"`
	ServiceName     string    `json:"serviceName"`
	DurationMinutes int       `json:"durationMinutes"`
	Price           int       `json:"price"`
	Date            string    `json:"date"`
	StartTime       string    `json:"startTime"`
	EndTime         string    `json:"endTime"`
	ClientName      string    `json:"clientName"`
	ClientPhone     string    `json:"clientPhone"`
	Status          string    `json:"status"`
	CreatedBy       string    `json:"createdBy"`
	CreatedAt       time.Time `json:"createdAt"`
}

type ScheduleConfig struct {
	WeeklySchedule   []DaySchedule     `json:"weeklySchedule"`
	DaysOff          []DayOff          `json:"daysOff"`
	BlockedIntervals []BlockedInterval `json:"blockedIntervals"`
}

type PublicMasterResponse struct {
	Master         PublicMasterInfo `json:"master"`
	Services       []Service        `json:"services"`
	WeeklySchedule []DaySchedule    `json:"weeklySchedule"`
	DaysOff        []DayOff         `json:"daysOff"`
}

type ClientBookingResponse struct {
	Booking Booking          `json:"booking"`
	Master  PublicMasterInfo `json:"master"`
}
