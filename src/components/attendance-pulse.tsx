import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flame,
  Mail,
  ShieldCheck,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getAttendanceDayStatus,
  getAttendanceStats,
  getMonthCalendarDates,
  shiftIsoDate,
  type AttendanceRecord,
  type AttendanceStats,
} from "@/lib/attendance-analytics";
import type { KyxgoMemberRecord } from "@/config/kyxgoConfig";

interface AttendancePulseProps {
  members: readonly KyxgoMemberRecord[];
  records: readonly AttendanceRecord[];
  today: string;
}

interface AttendanceDetailSelection {
  date: string;
  memberEmail?: string;
}

type MemberFilter = "all" | "at-risk" | "today-missing";

function formatDayLabel(date: string, options: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  }).format(new Date(`${date}T00:00:00.000Z`));
}

function formatMarkedAt(value: unknown): string {
  let date: Date | null = null;

  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "string" && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  } else if (typeof value === "object" && value !== null && "toDate" in value) {
    const timestamp = value as { toDate?: () => unknown };
    if (typeof timestamp.toDate === "function") {
      try {
        const parsed = timestamp.toDate();
        if (parsed instanceof Date && !Number.isNaN(parsed.getTime())) date = parsed;
      } catch {
        date = null;
      }
    }
  }

  if (!date || Number.isNaN(date.getTime())) return "Timestamp unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function escapeCsv(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

export function AttendancePulse({ members, records, today }: AttendancePulseProps) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const [filter, setFilter] = useState<MemberFilter>("at-risk");
  const [selection, setSelection] = useState<AttendanceDetailSelection | null>(null);

  const authorizedMembers = useMemo(() => members.filter((member) => member.isAuthorized), [members]);
  const attendanceByDay = useMemo(() => {
    const index = new Map<string, AttendanceRecord>();
    records.forEach((record) => {
      index.set(`${record.memberEmail.trim().toLowerCase()}|${record.dateIST}`, record);
    });
    return index;
  }, [records]);
  const statsByEmail = useMemo(() => {
    const index = new Map<string, AttendanceStats>();
    authorizedMembers.forEach((member) => {
      index.set(
        member.email.trim().toLowerCase(),
        getAttendanceStats(member.email, records, today),
      );
    });
    return index;
  }, [authorizedMembers, records, today]);
  const monthDates = useMemo(() => getMonthCalendarDates(month), [month]);
  const monthIsCurrent = month === today.slice(0, 7);
  const presentTodayCount = authorizedMembers.filter((member) =>
    attendanceByDay.has(`${member.email.trim().toLowerCase()}|${today}`),
  ).length;
  const membersAtRisk = authorizedMembers.filter((member) =>
    statsByEmail.get(member.email.trim().toLowerCase())?.isAtRisk,
  );
  const averageHealth = authorizedMembers.length
    ? Math.round(
        authorizedMembers.reduce(
          (sum, member) => sum + (statsByEmail.get(member.email.trim().toLowerCase())?.healthPercent ?? 0),
          0,
        ) / authorizedMembers.length,
      )
    : 0;
  const currentStreakCount = authorizedMembers.filter(
    (member) => (statsByEmail.get(member.email.trim().toLowerCase())?.currentStreakDays ?? 0) > 0,
  ).length;

  const visibleMembers = authorizedMembers.filter((member) => {
    const email = member.email.trim().toLowerCase();
    const stats = statsByEmail.get(email);
    if (filter === "at-risk") return stats?.isAtRisk ?? false;
    if (filter === "today-missing") return !attendanceByDay.has(`${email}|${today}`);
    return true;
  });

  const selectedMember = selection?.memberEmail
    ? authorizedMembers.find(
        (member) => member.email.trim().toLowerCase() === selection.memberEmail?.trim().toLowerCase(),
      ) ?? null
    : null;

  function getRecord(email: string, date: string) {
    return attendanceByDay.get(`${email.trim().toLowerCase()}|${date}`);
  }

  function openMember(member: KyxgoMemberRecord, date = today) {
    setSelection({ date, memberEmail: member.email });
  }

  function shiftMonth(amount: number) {
    setMonth(shiftIsoDate(`${month}-01`, amount * 28).slice(0, 7) === month
      ? shiftIsoDate(`${month}-01`, amount * 31).slice(0, 7)
      : shiftIsoDate(`${month}-01`, amount > 0 ? 31 : -1).slice(0, 7));
  }

  function exportSummary() {
    if (!selection || typeof document === "undefined") return;
    const start = shiftIsoDate(today, -29);
    const dates = selection.memberEmail
      ? Array.from({ length: 30 }, (_, index) => shiftIsoDate(start, index))
      : [selection.date];
    const rows = dates.flatMap((date) => {
      const selectedMembers = selectedMember
        ? [selectedMember]
        : authorizedMembers;
      return selectedMembers.map((member) => {
        const record = getRecord(member.email, date);
        const status = record ? "Present" : date < today ? "Missed" : "Pending";
        return [member.name, member.email, date, status, record ? formatMarkedAt(record.markedAt) : ""];
      });
    });
    const csv = [
      ["Name", "Email", "Date (IST)", "Status", "Marked at (IST)"],
      ...rows,
    ]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kyxgo-attendance-${selectedMember ? "member" : selection.date}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const detailDates = selection?.memberEmail
    ? Array.from({ length: 30 }, (_, index) => shiftIsoDate(today, -29 + index)).reverse()
    : [];
  const selectedDateMembers = selection && !selection.memberEmail
    ? authorizedMembers
    : [];
  const selectedDatePresentCount = selection && !selection.memberEmail
    ? selectedDateMembers.filter((member) => getRecord(member.email, selection.date)).length
    : 0;
  const reminderLink = selectedMember
    ? `mailto:${encodeURIComponent(selectedMember.email)}?${new URLSearchParams({
        subject: "Kyxgo attendance check-in",
        body: `Hi ${selectedMember.name},\n\nThis is a friendly reminder to mark your Kyxgo attendance for ${today} (IST).\n\nThank you,\nKyxgo Technology`,
      }).toString()}`
    : null;

  return (
    <section className="attendance-pulse" aria-labelledby="attendance-pulse-title">
      <header className="attendance-pulse-header">
        <div>
          <p className="eyebrow"><span className="signal-dot" /> Live team signal · {today} IST</p>
          <h2 id="attendance-pulse-title">Attendance Pulse</h2>
          <p className="attendance-pulse-subtitle">30-day rhythm, today’s check-ins, and the gaps that need attention.</p>
        </div>
        <div className="attendance-window-label"><Activity aria-hidden="true" /> LAST 30 DAYS</div>
      </header>

      <div className="attendance-kpi-grid" aria-label="Attendance overview">
        <article className="attendance-kpi attendance-kpi-present">
          <span className="attendance-kpi-icon"><CheckCircle2 aria-hidden="true" /></span>
          <span className="attendance-kpi-label">Present today</span>
          <strong>{presentTodayCount}<small> / {authorizedMembers.length}</small></strong>
        </article>
        <article className="attendance-kpi attendance-kpi-streak">
          <span className="attendance-kpi-icon"><Flame aria-hidden="true" /></span>
          <span className="attendance-kpi-label">Active streaks</span>
          <strong>{currentStreakCount}<small> people</small></strong>
        </article>
        <article className="attendance-kpi attendance-kpi-health">
          <span className="attendance-kpi-icon"><Activity aria-hidden="true" /></span>
          <span className="attendance-kpi-label">Average health</span>
          <strong>{averageHealth}<small>%</small></strong>
        </article>
        <article className="attendance-kpi attendance-kpi-risk">
          <span className="attendance-kpi-icon"><AlertTriangle aria-hidden="true" /></span>
          <span className="attendance-kpi-label">Recent alerts</span>
          <strong>{membersAtRisk.length}<small> people</small></strong>
        </article>
      </div>

      <div className="attendance-main-grid">
        <section className="attendance-panel attendance-calendar-panel" aria-labelledby="attendance-calendar-title">
          <div className="attendance-panel-heading">
            <div>
              <span className="attendance-section-kicker"><CalendarDays aria-hidden="true" /> DATE RADAR</span>
              <h3 id="attendance-calendar-title">{formatDayLabel(`${month}-01`, { month: "long", year: "numeric" })}</h3>
            </div>
            <div className="attendance-month-controls">
              <Button variant="ghost" size="icon" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Next month" onClick={() => shiftMonth(1)} disabled={monthIsCurrent}>
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
          <div className="attendance-calendar-grid" role="grid" aria-label={`Attendance calendar for ${month}`}>
            {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
              <span className="attendance-weekday" key={`${day}-${index}`} aria-hidden="true">{day}</span>
            ))}
            {monthDates.map((date, index) => {
              if (!date) return <span className="attendance-calendar-empty" key={`empty-${index}`} aria-hidden="true" />;
              const present = authorizedMembers.filter((member) => getRecord(member.email, date)).length;
              const missing = Math.max(0, authorizedMembers.length - present);
              const status = date > today
                ? "future"
                : date === today
                  ? "today"
                  : missing > 0
                    ? "missed"
                    : "present";
              const statusLabel = status === "missed"
                ? `${missing} missed`
                : status === "today"
                  ? `${present} present today`
                  : status === "present"
                    ? "All present"
                    : "Upcoming";
              return (
                <Button
                  key={date}
                  type="button"
                  variant="ghost"
                  className={`attendance-day attendance-day-${status}`}
                  role="gridcell"
                  aria-label={`${formatDayLabel(date)}, ${present} present, ${statusLabel}`}
                  onClick={() => setSelection({ date })}
                >
                  <span>{Number(date.slice(-2))}</span>
                  {status === "missed" && <small>{missing}</small>}
                  {status === "today" && <i aria-hidden="true" />}
                </Button>
              );
            })}
          </div>
          <div className="attendance-calendar-legend" aria-label="Calendar status legend">
            <span><i className="legend-dot legend-present" /> All present</span>
            <span><i className="legend-dot legend-missed" /> Missed</span>
            <span><i className="legend-dot legend-today" /> Today</span>
          </div>
          <p className="attendance-calendar-note">Past gaps are marked red. Today remains pending until midnight IST.</p>
        </section>

        <section className="attendance-panel attendance-radar-panel" aria-labelledby="attendance-radar-title">
          <div className="attendance-panel-heading attendance-radar-heading">
            <div>
              <span className="attendance-section-kicker"><AlertTriangle aria-hidden="true" /> RED-ALERT RADAR</span>
              <h3 id="attendance-radar-title">Missed / At-risk</h3>
            </div>
            <span className="attendance-alert-count">{membersAtRisk.length}</span>
          </div>
          <p className="attendance-radar-copy">Members with a missed day in the last seven completed days.</p>
          {membersAtRisk.length ? (
            <div className="attendance-risk-list">
              {membersAtRisk.slice(0, 5).map((member) => {
                const stats = statsByEmail.get(member.email.trim().toLowerCase());
                return (
                  <Button
                    variant="ghost"
                    className="attendance-risk-person"
                    key={member.email}
                    onClick={() => openMember(member)}
                  >
                    <span className="attendance-risk-mark"><AlertTriangle aria-hidden="true" /></span>
                    <span className="attendance-risk-copy">
                      <strong>{member.name}</strong>
                      <small>{stats?.recentMissedDays ?? 0} missed · {stats?.currentStreakDays ?? 0} day streak</small>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </Button>
                );
              })}
              {membersAtRisk.length > 5 && (
                <p className="attendance-risk-overflow">+{membersAtRisk.length - 5} more in the member list</p>
              )}
            </div>
          ) : (
            <div className="attendance-all-clear"><ShieldCheck aria-hidden="true" /><span>Clear radar. No recent missed days.</span></div>
          )}
          <div className="attendance-radar-foot"><span className="attendance-pulse-dot" /> Updated from saved check-ins</div>
        </section>
      </div>

      <section className="attendance-panel attendance-members-panel" aria-labelledby="attendance-members-title">
        <div className="attendance-panel-heading attendance-members-heading">
          <div>
            <span className="attendance-section-kicker"><Users aria-hidden="true" /> TEAM BREAKDOWN</span>
            <h3 id="attendance-members-title">Member pulse</h3>
          </div>
          <div className="attendance-filters" role="group" aria-label="Filter members">
            {([
              ["at-risk", "At risk"],
              ["today-missing", "Today pending"],
              ["all", "Everyone"],
            ] as const).map(([id, label]) => (
              <Button
                type="button"
                variant="ghost"
                className={filter === id ? "attendance-filter attendance-filter-active" : "attendance-filter"}
                aria-pressed={filter === id}
                key={id}
                onClick={() => setFilter(id)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>

        <div className="attendance-member-list">
          {visibleMembers.length ? visibleMembers.map((member) => {
            const email = member.email.trim().toLowerCase();
            const stats = statsByEmail.get(email) ?? getAttendanceStats(email, records, today);
            return (
              <Button
                type="button"
                variant="ghost"
                className="attendance-member-row"
                key={member.email}
                onClick={() => openMember(member)}
              >
                <span className="attendance-member-avatar" aria-hidden="true">{initials(member.name)}</span>
                <span className="attendance-member-identity">
                  <strong>{member.name}</strong>
                  <small>{member.email}</small>
                </span>
                <span className="attendance-member-metric">
                  <strong>{stats.currentStreakDays}<small>d</small></strong>
                  <small>streak</small>
                </span>
                <span className="attendance-member-metric">
                  <strong>{stats.presentDays}</strong>
                  <small>present</small>
                </span>
                <span className="attendance-member-metric attendance-member-missed">
                  <strong>{stats.missedDays}</strong>
                  <small>missed</small>
                </span>
                <span className="attendance-health-cell">
                  <span className="attendance-health-heading"><strong>{stats.healthPercent}%</strong><small>health</small></span>
                  <span className="attendance-health-track" role="meter" aria-label={`${member.name} attendance health`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={stats.healthPercent}>
                    <i style={{ width: `${stats.healthPercent}%` }} />
                  </span>
                </span>
                <ChevronRight className="attendance-row-arrow" aria-hidden="true" />
              </Button>
            );
          }) : (
            <div className="attendance-empty-state">
              <CheckCircle2 aria-hidden="true" />
              <span>{filter === "today-missing" ? "Everyone has checked in today." : "No members match this filter."}</span>
            </div>
          )}
        </div>
        <p className="attendance-data-note">Health, present, and missed counts use a rolling 30-day window; today counts only after check-in.</p>
      </section>

      <Dialog open={Boolean(selection)} onOpenChange={(open) => { if (!open) setSelection(null); }}>
        <DialogContent className="site-dialog attendance-detail-dialog">
          <DialogHeader>
            <p className="eyebrow"><span className="signal-dot" /> ATTENDANCE DETAIL</p>
            <DialogTitle>{selectedMember?.name ?? (selection ? formatDayLabel(selection.date, { weekday: "long" }) : "Attendance detail")}</DialogTitle>
            <DialogDescription>
              {selectedMember
                ? `${selectedMember.email} · 30-day history`
                : selection
                  ? `${formatDayLabel(selection.date, { dateStyle: "long" })} · ${selectedDatePresentCount} of ${selectedDateMembers.length} present`
                  : "Check-in status and timestamps."}
            </DialogDescription>
          </DialogHeader>

          {selectedMember ? (
            <div className="attendance-detail-body">
              <div className="attendance-detail-summary">
                <div><Flame aria-hidden="true" /><strong>{statsByEmail.get(selectedMember.email.trim().toLowerCase())?.currentStreakDays ?? 0}</strong><span>active streak</span></div>
                <div><CheckCircle2 aria-hidden="true" /><strong>{statsByEmail.get(selectedMember.email.trim().toLowerCase())?.presentDays ?? 0}</strong><span>present / 30d</span></div>
                <div><Activity aria-hidden="true" /><strong>{statsByEmail.get(selectedMember.email.trim().toLowerCase())?.healthPercent ?? 0}%</strong><span>health score</span></div>
              </div>
              <div className="attendance-history-list" aria-label="30-day attendance history">
                {detailDates.map((date) => {
                  const record = getRecord(selectedMember.email, date);
                  const status = getAttendanceDayStatus(date, today, Boolean(record));
                  return (
                    <div className={`attendance-history-row attendance-history-${status}`} key={date}>
                      <span className="attendance-history-state" aria-hidden="true" />
                      <span className="attendance-history-date">{formatDayLabel(date, { weekday: "short", day: "2-digit", month: "short" })}</span>
                      <span className="attendance-history-status">{status === "present" ? "Present" : status === "missed" ? "Missed" : "Pending"}</span>
                      {record && <span className="attendance-history-time"><Clock3 aria-hidden="true" /> {formatMarkedAt(record.markedAt)}</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : selection ? (
            <div className="attendance-detail-body">
              <div className="attendance-day-summary">
                <span><CheckCircle2 aria-hidden="true" /> {selectedDatePresentCount} present</span>
                <span><AlertTriangle aria-hidden="true" /> {Math.max(0, selectedDateMembers.length - selectedDatePresentCount)} missing</span>
              </div>
              <div className="attendance-history-list attendance-day-members">
                {selectedDateMembers.map((member) => {
                  const record = getRecord(member.email, selection.date);
                  const status = getAttendanceDayStatus(selection.date, today, Boolean(record));
                  return (
                    <Button type="button" variant="ghost" className={`attendance-date-member attendance-history-${status}`} key={member.email} onClick={() => openMember(member, selection.date)}>
                      <span className="attendance-history-state" aria-hidden="true" />
                      <span className="attendance-date-member-name"><strong>{member.name}</strong><small>{member.email}</small></span>
                      <span className="attendance-history-status">{status === "present" ? "Present" : status === "missed" ? "Missed" : "Pending"}</span>
                      {record && <span className="attendance-history-time"><Clock3 aria-hidden="true" /> {formatMarkedAt(record.markedAt)}</span>}
                    </Button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="attendance-detail-actions">
            {reminderLink && (
              <Button asChild variant="outline">
                <a href={reminderLink}><Mail aria-hidden="true" /> Draft reminder</a>
              </Button>
            )}
            <Button type="button" variant="outline" onClick={exportSummary} disabled={!selection}>
              <ArrowDownToLine aria-hidden="true" /> Export CSV
            </Button>
          </div>
          <p className="attendance-detail-footnote">Reminders open in your email app; no message is sent automatically.</p>
        </DialogContent>
      </Dialog>
    </section>
  );
}