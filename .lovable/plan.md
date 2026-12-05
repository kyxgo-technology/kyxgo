# Attendance Pulse & Red-Alert Radar

## User-facing changes
- Add a super-admin attendance view with 30-day attendance totals, active streaks, missed-day counts, and health percentages.
- Add a month calendar that marks past unrecorded dates in red and a recent-risk list for members with broken streaks.
- Let admins open a date or member detail panel with check-in timestamps, a reminder email draft, and a downloadable CSV summary.
- Keep today pending until the local attendance day is complete; use existing Firestore attendance records without changing access rules.

## Technical approach
- Retain complete attendance records from the existing Firestore sync and calculate stats in a browser-safe utility module.
- Add focused tests for the 30-day health calculation, missed-day rule, and consecutive-day streak behavior.
- Embed the attendance experience in the existing super-admin dashboard, use current design tokens, and add responsive/reduced-motion styling.
- Update the project roadmap and record the new module boundary in `AGENTS.md`.

## Not included
- No automatic message delivery, backend changes, or changes to Firebase security rules.