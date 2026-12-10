package slots

import (
	"slices"
	"testing"
	"time"

	"github.com/AZRV17/bookflow/backend/internal/model"
)

func sampleSchedule() []model.DaySchedule {
	return []model.DaySchedule{
		{DayOfWeek: 1, IsWorking: true, StartTime: "10:00", EndTime: "14:00"},
		{DayOfWeek: 0, IsWorking: false, StartTime: "10:00", EndTime: "14:00"},
	}
}

func TestCalculate_ExcludesBusyBlockedAndRespectsDuration(t *testing.T) {
	// 2026-12-14 is Monday
	now := time.Date(2026, 12, 13, 12, 0, 0, 0, time.UTC)
	res := Calculate(Params{
		Date:            "2026-12-14",
		DurationMinutes: 60,
		WeeklySchedule:  sampleSchedule(),
		BlockedIntervals: []model.BlockedInterval{
			{Date: "2026-12-14", StartTime: "12:00", EndTime: "13:00"},
		},
		Bookings: []model.Booking{
			{ID: "b1", Date: "2026-12-14", StartTime: "10:00", EndTime: "11:00", Status: "confirmed"},
			{ID: "b2", Date: "2026-12-14", StartTime: "11:00", EndTime: "12:00", Status: "cancelled"},
		},
		ExcludePast: true,
		Now:         now,
	})

	expected := []string{"11:00", "13:00"}
	if !slices.Equal(res.Slots, expected) {
		t.Fatalf("expected slots %v, got %v", expected, res.Slots)
	}
}

func TestCalculate_ExcludesDayOffAndNonWorkingDay(t *testing.T) {
	now := time.Date(2026, 12, 10, 10, 0, 0, 0, time.UTC)

	resOff := Calculate(Params{
		Date:            "2026-12-14",
		DurationMinutes: 60,
		WeeklySchedule:  sampleSchedule(),
		DaysOff:         []model.DayOff{{Date: "2026-12-14", Reason: "Отпуск"}},
		ExcludePast:     true,
		Now:             now,
	})
	if resOff.UnavailableReason != "day_off" || len(resOff.Slots) != 0 {
		t.Fatalf("expected day_off, got %+v", resOff)
	}

	// 2026-12-13 is Sunday (non-working)
	resSun := Calculate(Params{
		Date:            "2026-12-13",
		DurationMinutes: 60,
		WeeklySchedule:  sampleSchedule(),
		ExcludePast:     true,
		Now:             now,
	})
	if resSun.UnavailableReason != "non_working_day" || len(resSun.Slots) != 0 {
		t.Fatalf("expected non_working_day, got %+v", resSun)
	}
}

func TestCalculate_ExcludesPastSlotsToday(t *testing.T) {
	// Monday 2026-12-14 at 11:45
	now := time.Date(2026, 12, 14, 11, 45, 0, 0, time.UTC)
	res := Calculate(Params{
		Date:            "2026-12-14",
		DurationMinutes: 60,
		WeeklySchedule:  sampleSchedule(),
		ExcludePast:     true,
		Now:             now,
	})

	expected := []string{"12:00", "12:30", "13:00"}
	if !slices.Equal(res.Slots, expected) {
		t.Fatalf("expected %v, got %v", expected, res.Slots)
	}
}

func TestCalculate_IgnoreBookingIDForReschedule(t *testing.T) {
	now := time.Date(2026, 12, 13, 10, 0, 0, 0, time.UTC)
	res := Calculate(Params{
		Date:            "2026-12-14",
		DurationMinutes: 60,
		WeeklySchedule:  sampleSchedule(),
		Bookings: []model.Booking{
			{ID: "b1", Date: "2026-12-14", StartTime: "10:00", EndTime: "11:00", Status: "confirmed"},
		},
		IgnoreBookingID: "b1",
		ExcludePast:     true,
		Now:             now,
	})

	if !slices.Contains(res.Slots, "10:00") {
		t.Fatalf("expected 10:00 to be available when ignoring booking b1, got %v", res.Slots)
	}
}
