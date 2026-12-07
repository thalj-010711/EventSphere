# EventSphere

EventSphere is a warm, editorial event-operations demo for planning events and managing guests, venues, inventory, vendors, budgets and reporting. The React/TypeScript client talks to an Express REST API backed by a persistent SQLite database.

## Requirements

- Node.js 20 or newer
- npm

## Run locally

```sh
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The API runs on port `3001`; Vite proxies `/api` requests to it. For a production build, run `npm run build` and then `npm start`; Express serves the built client and API from port `3001`.

The SQLite database is created and seeded at `data/eventsphere.sqlite` on the first API start. It remains on disk between restarts. To select a different database file, set `EVENTSPHERE_DB_PATH`.

## Demo roles

Use the role selector in the top bar to switch between Organizer, Admin, Vendor and Attendee views. The selected role is saved in browser local storage. Demo write access is role-gated by the API using the `X-Demo-Role` header: organizers and admins manage operations, attendees register and check in, and vendors update their assigned service status and notes. This role switcher is a demo convenience, not production authentication; add identity, server-side sessions and CSRF protections before deployment.

## Included workflows

- Event CRUD, venue-capacity validation, overlapping venue booking checks and calendar view.
- Resource CRUD, inventory allocation and release, and concurrent availability validation.
- Attendee registration with event-scoped email/phone duplicate prevention, sequential digital ticket IDs, QR verification, cancellation and timestamped attendance.
- Vendor onboarding, expiring contracts, budget-aware event assignments, service progress, notifications and message logs.
- Expense logging and approval decisions, sponsor records and live budget summaries.
- Notification feed, registration confirmations, three-day event reminders and test reminders.
- Analytics, filterable event/attendee/budget/vendor reports, downloadable CSV/PDF, optimization suggestions and forecasts.
- API inspector, test/QA demo runner, architecture, API and deployment documentation.

## API

The API is rooted at `/api`. Useful routes include:

| Area | Routes |
| --- | --- |
| Events | `GET/POST /api/events`, `PUT/DELETE /api/events/:id` |
| Venues & resources | `/api/venues`, `/api/resources`, `/api/allocations` |
| Scheduling | `GET /api/schedule/check?date=YYYY-MM-DD&startTime=10:00&endTime=12:00&venueId=...` |
| Attendees & tickets | `/api/attendees`, `/api/tickets`, `/api/tickets/verify`, `/api/attendees/:id/cancel` |
| Attendance | `/api/attendance/checkin`, `/api/attendance/records` |
| Vendors | `/api/vendors`, `/api/vendors/contracts`, `/api/vendors/assign`, `/api/vendors/:id/messages` |
| Budget & sponsors | `/api/budgets`, `/api/expenses`, `/api/sponsorships` |
| Insights | `/api/analytics`, `/api/reports`, `/api/reports/data`, `/api/forecast` |
| Notifications & QA | `/api/notifications`, `/api/notifications/templates`, `/api/system/tests` |

`npm test` runs isolated API integration checks using a temporary SQLite database. `npm run build` type-checks and bundles the client.
