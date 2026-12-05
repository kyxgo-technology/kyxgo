export interface AttendanceRecord {
  memberEmail: string;
  dateIST: string;
  markedAt?: unknown;
}

export interface AttendanceStats {
  presentDays: number;
  missedDays: number;
  evaluatedDays: number;
  healthPercent: number;
  currentStreakDays: number;
  recentMissedDays: number;
  isAtRisk: boolean;
}

export type AttendanceDayStatus = "future" | "today-pending" | "present" | "missed";

function parseIsoDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return parsed.toISOString().slice(0, 10) === value ? parsed : null;
}

export function shiftIsoDate(value: string, days: number): string {
  const parsed = parseIsoDate(value);
  if (!parsed) throw new Error("Expected a valid YYYY-MM-DD attendance date.");
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

export function getAttendanceDayStatus(
  date: string,
  today: string,
  isPresent: boolean,
): AttendanceDayStatus {
  if (date > today) return "future";
  if (isPresent) return "present";
  if (date === today) return "today-pending";
  return "missed";
}

export function getAttendanceStats(
  memberEmail: string,
  records: readonly AttendanceRecord[],
  today: string,
  windowDays = 30,
): AttendanceStats {
  const normalizedEmail = memberEmail.trim().toLowerCase();
  const presentDates = new Set(
    records
      .filter((record) => record.memberEmail.trim().toLowerCase() === normalizedEmail)
      .map((record) => record.dateIST),
  );
  const start = shiftIsoDate(today, -(Math.max(1, windowDays) - 1));
  const dates: string[] = [];

  for (let date = start; date <= today; date = shiftIsoDate(date, 1)) {
    dates.push(date);
  }

  const completedDates = dates.filter((date) => date < today);
  const presentDays = dates.filter((date) => presentDates.has(date)).length;
  const missedDays = completedDates.filter((date) => !presentDates.has(date)).length;
  const presentToday = presentDates.has(today);
  const evaluatedDays = completedDates.length + Number(presentToday);
  const healthPercent = evaluatedDays === 0 ? 0 : Math.round((presentDays / evaluatedDays) * 100);
  const recentStart = shiftIsoDate(today, -7);
  const recentMissedDays = completedDates.filter(
    (date) => date >= recentStart && !presentDates.has(date),
  ).length;

  let currentStreakDays = 0;
  let streakDate = presentToday ? today : shiftIsoDate(today, -1);
  while (streakDate >= start && presentDates.has(streakDate)) {
    currentStreakDays += 1;
    streakDate = shiftIsoDate(streakDate, -1);
  }

  return {
    presentDays,
    missedDays,
    evaluatedDays,
    healthPercent,
    currentStreakDays,
    recentMissedDays,
    isAtRisk: recentMissedDays > 0,
  };
}

export function getMonthCalendarDates(month: string): Array<string | null> {
  const start = parseIsoDate(`${month}-01`);
  if (!start) throw new Error("Expected a valid YYYY-MM month.");
  const firstDayOffset = start.getUTCDay();
  const daysInMonth = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();
  const cellCount = Math.ceil((firstDayOffset + daysInMonth) / 7) * 7;

  return Array.from({ length: cellCount }, (_, index) => {
    const day = index - firstDayOffset + 1;
    if (day < 1 || day > daysInMonth) return null;
    return `${month}-${String(day).padStart(2, "0")}`;
  });
}