# Hotel Management System — Frontend

Angular 22 single-page app for the Hotel Management System mini project (Software Engineering & Project Management, ITM Skills University).

Backend: see the `hotel-backend` repository.

## Pages

| Role | Pages |
|---|---|
| Everyone | Search rooms, login, register |
| Guest | Confirm booking, payment, my bookings (with notifications), invoice |
| Receptionist | Dashboard, front desk (arrivals, in-house, departures, walk-ins), housekeeping |
| Housekeeping | Housekeeping tasks and room status |
| Admin | Everything above, plus rooms, staff and reports (with CSV export and audit trail) |

## Run locally

Start the backend first (http://localhost:8080), then:

```bash
npm install
npm start
```

Open http://localhost:4200. Demo logins (password `Hotel@123`): admin@hotel.com, reception@hotel.com, housekeeping@hotel.com, guest@hotel.com.

## Tests

```bash
npm test
```

## Deploy (Vercel or Netlify)

1. Set `apiUrl` in `src/environments/environment.ts` to the deployed backend, e.g. `https://<your-backend>.onrender.com/api`.
2. Import the repository in Vercel (`vercel.json`) or Netlify (`netlify.toml`); both build with `npm run build` and serve `dist/hotel-frontend/browser` with a fallback to `index.html`.
3. Add the frontend URL to the backend's `CORS_ORIGINS`.
