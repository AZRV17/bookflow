package slots

import (
	"fmt"
	"strconv"
	"strings"
	"time"

	"github.com/AZRV17/bookflow/backend/internal/model"
)

type Params struct {
	Date             string
	DurationMinutes  int
	WeeklySchedule   []model.DaySchedule
	DaysOff          []model.DayOff
	BlockedIntervals []model.BlockedInterval
	Bookings         []model.Booking
	StepMinutes      int
	ExcludePast      bool
	IgnoreBookingID  string
	Now              time.Time
}

type Result struct {
	Slots             []string `json:"slots"`
	UnavailableReason string   `json:"unavailableReason,omitempty"`
	DayOffReason      string   `json:"dayOffReason,omitempty"`
}

func TimeToMinutes(t string) (int, error) {
	parts := strings.Split(t, ":")
	if len(parts) != 2 {
		return 0, fmt.Errorf("invalid time format: %s", t)
	}
	h, err := strconv.Atoi(parts[0])
	if err != nil || h < 0 || h > 23 {
		return 0, fmt.Errorf("invalid hour: %s", t)
	}
	m, err := strconv.Atoi(parts[1])
	if err != nil || m < 0 || m > 59 {
		return 0, fmt.Errorf("invalid minute: %s", t)
	}
	return h*60 + m, nil
}

func MinutesToTime(total int) string {
	return fmt.Sprintf("%02d:%02d", total/60, total%60)
}

func AddMinutes(t string, duration int) (string, error) {
	m, err := TimeToMinutes(t)
	if err != nil {
		return "", err
	}
	return MinutesToTime(m + duration), nil
}

func intervalsOverlap(aStart, aEnd, bStart, bEnd int) bool {
	return aStart < bEnd && bStart < aEnd
}

func Calculate(p Params) Result {
	step := p.StepMinutes
	if step <= 0 {
		step = 30
	}
	now := p.Now
	if now.IsZero() {
		now = time.Now()
	}
	today := now.Format("2006-01-02")

	if p.ExcludePast && p.Date < today {
		return Result{Slots: []string{}, UnavailableReason: "past_date"}
	}

	for _, d := range p.DaysOff {
		if d.Date == p.Date {
			reason := d.Reason
			if reason == "" {
				reason = "Выходной день"
			}
			return Result{Slots: []string{}, UnavailableReason: "day_off", DayOffReason: reason}
		}
	}

	parsedDate, err := time.Parse("2006-01-02", p.Date)
	if err != nil {
		return Result{Slots: []string{}, UnavailableReason: "invalid_date"}
	}
	dow := int(parsedDate.Weekday())

	var daySched *model.DaySchedule
	for i := range p.WeeklySchedule {
		if p.WeeklySchedule[i].DayOfWeek == dow {
			daySched = &p.WeeklySchedule[i]
			break
		}
	}
	if daySched == nil || !daySched.IsWorking {
		return Result{Slots: []string{}, UnavailableReason: "non_working_day"}
	}

	workStart, err1 := TimeToMinutes(daySched.StartTime)
	workEnd, err2 := TimeToMinutes(daySched.EndTime)
	if err1 != nil || err2 != nil || workEnd <= workStart {
		return Result{Slots: []string{}, UnavailableReason: "non_working_day"}
	}

	type interval struct{ start, end int }
	var busy []interval

	for _, b := range p.Bookings {
		if b.Date != p.Date {
			continue
		}
		if p.IgnoreBookingID != "" && b.ID == p.IgnoreBookingID {
			continue
		}
		if b.Status == "cancelled" {
			continue
		}
		s, e1 := TimeToMinutes(b.StartTime)
		e, e2 := TimeToMinutes(b.EndTime)
		if e1 == nil && e2 == nil {
			busy = append(busy, interval{start: s, end: e})
		}
	}

	for _, bl := range p.BlockedIntervals {
		if bl.Date != p.Date {
			continue
		}
		s, e1 := TimeToMinutes(bl.StartTime)
		e, e2 := TimeToMinutes(bl.EndTime)
		if e1 == nil && e2 == nil {
			busy = append(busy, interval{start: s, end: e})
		}
	}

	nowMinutes := now.Hour()*60 + now.Minute()
	isToday := p.Date == today

	available := make([]string, 0)
	for start := workStart; start+p.DurationMinutes <= workEnd; start += step {
		if p.ExcludePast && isToday && start <= nowMinutes {
			continue
		}
		end := start + p.DurationMinutes
		conflict := false
		for _, b := range busy {
			if intervalsOverlap(start, end, b.start, b.end) {
				conflict = true
				break
			}
		}
		if !conflict {
			available = append(available, MinutesToTime(start))
		}
	}

	if len(available) == 0 {
		return Result{Slots: []string{}, UnavailableReason: "no_slots"}
	}
	return Result{Slots: available}
}
