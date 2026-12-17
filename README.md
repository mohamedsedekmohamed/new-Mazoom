# Mazoom — Frontend

Admin dashboard, public landing site and guest invitation pages for **Mazoom (معزوم)** electronic invitations.
Built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4** and **TanStack Query**.
All data comes from the Mazoom Laravel API (`https://mazoom.online`).

## Getting started

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build (also type-checks) |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type-check only |
| `npm test` | Unit tests (Vitest + jsdom): selection across pages, logout cleanup, Excel export, helpers |

## Environment variables

Set these in `.env.local` locally and in **Vercel → Project → Settings → Environment Variables** for deployments.
All of them are public (bundled into the browser), so never store secrets here.

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | No | Defaults to `https://mazoom.online` |
| `NEXT_PUBLIC_SITE_URL` | No | Public address of this site, for canonical URLs, `sitemap.xml` and link previews. Defaults to `https://www.mazoominvitations.com` |
| `NEXT_PUBLIC_PUSHER_*` | No | Realtime chat/calls (Laravel websockets on mazoom.online). Defaults are built in; the Pusher app key is public. |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Yes (for maps) | Needs **Maps JavaScript API** and **Places API** enabled. Restrict it in Google Cloud Console to your domains (HTTP referrers) and to those APIs only. Without it the location pickers will not load. |
| `NEXT_PUBLIC_ENABLE_ENGLISH_UI` | No | `true` shows the AR/EN switchers. Keep it off until the UI text is translated: most screens still have Arabic text written in the components. |

## Project structure

```
src/
  app/
    (landing)/        Public site: home, about, services, designs, pricing, contact
    (auth)/           Login
    (dashboard)/      Admin dashboard (/dashboard/...)
    (public-events)/  Guest pages: event-login, event-login-custom, chat, custom-chat,
                      memories, custom-memories
  components/
    dashboard/        Layout, sidebar, RoleGuard, generic CRUD list/form pages
    events/           Event workspace tabs, reports, hosts, private invitations
    guest/            Guest invitation, chat, memories and voice components
    landing/          Landing sections (hero, features, designs, pricing, ...)
    chat/             Host chat window + voice/video calls (Echo realtime, Agora RTC)
    ui/               Shared UI kit (Button, Modal, DataTable, Badge, ...)
  services/           API calls, one file per area (admin, events, guests, media, ...)
  types/              API response and form types
  constants/          Env config, navigation (sidebar + roles), i18n, form field definitions
  context/            Auth, locale and theme providers
  hooks/ lib/ utils/  Shared hooks, axios + query client, helpers
```

Conventions:
- Pages stay thin; data fetching lives in `services/*` and is used through TanStack Query.
- All HTTP goes through `src/lib/axios.ts`, which adds the Bearer token and logs the user out on `401`.
- New dashboard pages: add the route under `src/app/(dashboard)/dashboard/`, wrap it in `<RoleGuard allowedRoles={[...]}>`,
  and add a sidebar entry (with roles) in `src/constants/navigation.ts`.
- Links built from API data must go through `safeExternalUrl()` (`src/utils/helpers.ts`).

## Roles

| Role | Access |
| --- | --- |
| `admin` | Everything, including edit/delete actions such as wallet charges |
| `employee` | Events, private invitations, customers and most settings |
| `scan_employee` | Event pages and QR scanning / check-in only |

The dashboard hides screens by role, but **the Laravel API is what enforces permissions** — every admin endpoint must check the role on the backend.

## Security notes

- Security headers (`X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS) are set in `next.config.ts`.
  `Permissions-Policy` allows camera (QR scanning), microphone (voice greetings) and geolocation only on this site.
- The auth token is kept in `localStorage` ("remember me") or `sessionStorage`. Avoid rendering raw HTML from the API.
- `xlsx` is used only to **write** Excel exports. It has known advisories for **parsing** untrusted files, so do not use it to read uploads.

## Deployment

Deployed on Vercel. Push to the connected branch, and make sure the environment variables above are set for Production and Preview.
