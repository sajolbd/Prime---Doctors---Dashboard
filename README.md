# PrimeDoctors — Dashboard

Admin/staff dashboard for the PrimeDoctors platform: patients share their problem, we counsel them, pick the best-fit BMDC-verified doctor, and take the serial/appointment on their behalf. This app is the operator side — doctors, appointments, serial numbers, CMS content, messages, staff and commissions.

## Stack

- Next.js 15 (App Router, TypeScript) on port **3001**
- Tailwind CSS 4 + lucide-react + sonner
- Same-origin API: every `/api/*` call is rewritten to the Express backend (default `http://localhost:4000`), so cookies stay first-party — no CORS or cross-site cookie issues.

## Setup

```bash
npm install
npm run dev            # http://localhost:3001 (backend must run on :4000)
npm run typecheck
```

Optional environment variable (`.env.local`):

| Key | Purpose |
|---|---|
| `API_ORIGIN` | Express backend origin (default `http://localhost:4000`) |

## Pages

- Dashboard overview (today's stats)
- Doctors — list, add, edit, toggle active
- Appointments — view, confirm/cancel, set serial number
- Messages — patient chat threads
- CMS — website hero/about/how-it-works/footer/contact content
- Specialities, Symptoms, Staff, Commissions

Auth: `/api/admin/me` gate on every page; login sets an httpOnly `pd_admin_token` cookie through the backend.

## Related apps

- Backend API: `Prime Doctors - Backend` (Express + MongoDB, port 4000)
- Public website: `Prime Doctors - Website` (Next.js, port 3000)
