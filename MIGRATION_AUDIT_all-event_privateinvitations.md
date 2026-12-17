# Migration audit: `/dashboard/all-event` & `/dashboard/privateinvitations`

Old app: `D:\Free\mazoom` (Vite/React JSX, `useGet`/`usePost`, generic `AddPage`/`EditPage`).
New app: `D:\Free\new-mazoom` (Next.js 16 + TS, React Query, axios `api`).

Status legend: ✅ fixed in this pass · ⚠️ difference kept on purpose / needs a decision · 🐞 legacy bug (not reproduced)

Verification done: `npx tsc --noEmit -p .` is clean apart from the pre-existing `admin.service.ts` unused-type error and stale `.next/types` files. `eslint` over the touched folders shows 0 errors (only the existing `<img>` warnings). **Nothing has been run in a browser against the real API yet**; see §6.

---

## 1. `/dashboard/all-event` list (`components/events/EventListView.tsx`)

| # | Old behaviour (AllEvent.jsx) | New before | Status |
|---|---|---|---|
| 1.1 | Tabs: now / upcoming / finished / **support** (`/admin/events/support_events`) / deleted | no support tab | ✅ added `support` (`EVENT_TABS`, `resolveEventsEndpoint`) |
| 1.2 | Active tab persisted in `localStorage["eventKuwaitActiveTab"]` | reset on every visit | ✅ `usePersistentState` (same key) |
| 1.3 | Deleted tab: no info link, no title link, no country filter, `country_id` not sent | links + filter shown | ✅ |
| 1.4 | Support tab behaves like "upcoming" (bulk delete, move to current) | n/a | ✅ `isUpcomingLike` covers support |

## 2. `/dashboard/all-event/add` & `/edit/[id]` (`components/events/EventFormView.tsx`, rewritten)

| # | Issue | Status |
|---|---|---|
| 2.1 | User picker read `users` from `/admin/phone_setting/lists` (it is the **countries** endpoint) → always empty | ✅ async search on `/admin/events/users_lists` (`UserSearchSelect`), label preloaded via `/admin/users/:id` |
| 2.2 | ~15 fields missing: `send_date`, `showing_qr`, `enable_resend_again`, `have_reminder`, `can_replay_messages`, `name_qr`, `number_qr`, `resend_qr`, `send_type`, `gender`, `scan_gender`, `color`, `text_color`, `employee_support_id`, `video` | ✅ all ported |
| 2.3 | QR stamp size sent as `qr_image_width/height` | ✅ `image_width` / `image_height` |
| 2.4 | Edit didn't send `deleted_file/image/video/pdf` → files could not be removed | ✅ `RemoveExistingFile` toggles + flags |
| 2.5 | `sending_type = not_available` only valid on edit | ✅ |
| 2.6 | Employee role must not see `assistant_id` | ✅ hidden |
| 2.7 | `lat/long` always sent (0,0 when map untouched) | ✅ sent only if map touched or event already has coords |
| 2.8 | Add requires PDF | ✅ |
| 🐞 | Old `show_data_pdf` checkbox sent the string `"no"` (truthy) | sends `1/0` |

## 3. `/dashboard/all-event/info/[id]` workspace (`components/events/EventWorkspaceView.tsx`)

Shared with `events/Info/[id]` and `events/[id]`, as the old `EventKuwait/Info/Info.jsx` served both routes.

| # | Old tab | Status |
|---|---|---|
| 3.1 | **دخول المناسبة** (index, `KwEventUsers`): `/admin/events/:id/event-users`, scan history popup, memories `POST /admin/event_user_memory` | ✅ `EventEntryUsersTab`, now the default tab |
| 3.2 | **واتساب لينك** (`KwChat`): `/admin/events/:id/chat-list` timeline | ✅ `WhatsappLinkChatTab` (was mapped to the generic user-chat page) |
| 3.3 | `chats` route (`KwChats`, URL-only): visitors + `POST /admin/event_user_chat` + memories | ✅ `GuestChatsTab` ("محادثات المدعوين") |
| 3.4 | Back link hard-coded to all-event | ✅ `backHref` prop (default unchanged) |
| ⚠️ 3.5 | Old: scan_employee lost only **الباقة**. New also hides whatsapp meta, memories, chats | kept stricter (a looser permission was not re-opened). **Decide.** |
| ⚠️ 3.6 | New-only tab "المحادثات" (`EventChatAndCallTab`, `/api/admin/user_chat/*`) | kept: it is a new feature, not a regression |
| 3.7 | الدعوات (`KwSend`) | ✅ `SendBroadcastTab` rewritten as an events-only port (details in §3.8) |

### 3.8 Send tab (`SendBroadcastTab` + `services/sendEvents.service.ts`) vs `KwSend.jsx`
| # | Old behaviour | New before | Status |
|---|---|---|---|
| a | Bulk actions need a selection | sent to **every row on the page** when nothing was selected | ✅ selection required, like the old page |
| b | Bulk congratulations send `sending_type` (old/new picker) + `phone_setting_id` | sent neither | ✅ |
| c | List filters: status (11 values), `qr_sent`, search | only paging | ✅ |
| d | Excel export (`/admin/events/:id/all_send_events`) | missing | ✅ |
| e | Old / new design (`/admin/new-send-event-invitation`, `new_design`, image/video/pdf) | missing | ✅ |
| f | Meta (`/admin/send_event_users`) and link invitation with a type picker | fixed to one global type | ✅ type picked per send |
| g | Custom message with old/new `sending_type` | always `old_send` | ✅ |
| h | "دعوة رسمية" `/admin/send-custom-media-message` (PNG/MP4/PDF, param1–5 required) | missing | ✅ same validation |
| i | Extra templates: new congratulation, apology reply, flow (with count) | missing | ✅ |
| j | Verify QR (`qr-is-send`), QR download, copy login link (`/event-login/{code}`), send details, wedding per row | partly missing | ✅ |
| k | Edit name/mobile/count (`/admin/update-user-mobile`) | missing | ✅ |
| l | Accept / login: pick a count up to the available number; blocked at 0 | always sent `users_count` | ✅ |
| m | Status columns (scan, delivered, read, accepted, refused, QR, Meta, Link, remember) and the coloured `status` label | missing | ✅ |
| n | scan_employee: row actions only QR basic + login; bulk only congratulation + wedding; no delete | everything shown | ✅ |
| o | Bulk reminder (`remember-users-to-event`) | was a button | ⚠️ old button was commented out; kept in the service (`sendReminder`, now with `sending_type2`, `message2`, `date`, `time`, `file2`) but not shown |
| p | Row "التاريخ" → `/dashboard/event-user-history/:id` | — | ⚠️ **not ported**: the new app has no such page |
| q | "تم الإرسال" (`is-send-event`) row action | present | kept (commented out in the old page, harmless) |

### 3.9 Private send tab: `CustomSendTab` vs `Privateinvitations/Event/Send.jsx`
The private workspace used the **events** send tab with `isCustom`, so private guests were sent through events endpoints (`send_event_users`, `send-qr`, …) that don`t know custom-event ids. ✅ Replaced by `CustomSendTab`, using the custom-event endpoints (`sendPageApi.js` equivalents in `eventsService`):
- list `/admin/custom_events/:id/send-events` with search and paging; columns name, mobile, seat, counts, attendance
- row menu: memories, QR view/download, invite PDF, congratulation, custom message (image/pdf/video), copy link (`/event-login-custom/{uu_id}`), resend QR, location, status (confirm/apologize + count), reminder, personal message, host voice messages
- bulk: reminder, personal message (one request per guest, as before), congratulation, custom message, resend QR, invite PDF

### 3.10 Report cards (تقارير) vs `EventKuwait/Info/Events/CradRouteItems/*.jsx`

Old: every card opened its own page with a checkbox table, its own list endpoint, its own Excel export and its own set of bulk buttons (all hidden for scan_employee). New before: one generic read-only table for every card, with no selection, no actions and an export built from the visible page only.

Now: `EventReportUsersView` is driven by a per-card config (`EVENT_REPORT_KINDS` in `services/eventReports.service.ts`). Send actions reuse `sendEventsService`.

| Card | List (`/admin/…/:id`) | Excel (`/admin/…/:id`) | Bulk actions | Edit mobile |
|---|---|---|---|---|
| ضيوف المناسبة | all-invited-users | excel-all-invited-users | design old/new, Meta, custom, congratulation, delete | ✅ |
| Qrcode | event-qr-details | excel-event-qr-details | custom, congratulation, delete | ✅ |
| تأكيد الحضور | confirmed-event-details | excel-confirmed-event-details | design old/new, reminder, delete | ✅ |
| الاعتذار | not-attend-event-details | excel-not-attend-event-details | delete | ✅ |
| بانتظار الإرسال | hold-event-details | excel-hold-event-details | design old/new, Meta, custom (new_send), wedding, delete | ✅ |
| لم يتم التأكيد | failed-event-details | excel-failed-event-details | design old/new, Meta, custom, congratulation, delete | ✅ |
| Send QR | qr-sent-event-details | excel-qr-sent-event-details | delete | ✅ |
| تذكير / عدم التذكير | is_remember / not_remeber_users | excel_is_remember / excel_not_remember_users | design old/new, reminder, **reminder time** (`set_remeber_at`), delete | – |
| عدم الحضور | non-attendance-event-details | excel-non-attendance-event-details | delete | ✅ |
| تأكيد الويب | confirmed-users-web-chat | excel-confirmed-users-web-chat | design old/new, reminder, delete | – |
| فشل الإرسال | faild_users | – | failure template, wedding; per row: resend (`send_invite_utility_msg`), failure template, wedding; error text from the WhatsApp log | – |
| رسائل التهنئة / الاعتذار | congratulations-event-messages-details / event-messages | – | select all + delete (`GET delete-event-messages/:id/{congratulation\|event_message}`) | – |
| تهنئة صوتية | events/voice_msgs | – | delete per voice (`DELETE events/voice_msgs/delete/:id`) | – |

Edit mobile = `POST update_event_users`. Reminder = `POST remember-users-to-event` (message, date, time, old/new, event file as `file2`).

### 3.11 أصحاب الحدث (event hosts) vs `CradRouteItems/EventHost*.jsx` + `Iconroute/*EventHost*`

The card used to open the generic list. It now links to its own pages under `all-event/info/[id]/event_host` (`services/eventHosts.service.ts`, `components/events/hosts/*`):

| Route | Old page | APIs |
|---|---|---|
| `event_host` | EventHost.jsx | list `GET event_host/:id` (Item, page, search) · delete `DELETE event_host/:hostId` · Excel import `POST import_users` · chat `/api/admin/user_chat/messages\|send_message\|read_all` · voice call `/api/admin/user_chat/call/start\|end` |
| `event_host/[hostId]` | EventHostUsers.jsx (and the report modal in EventHost.jsx) | `POST event_host/report` cards that filter `POST event_host/users` (type, page, search) · Excel `POST event_host/excel_users` · bulk: Meta, old/new design, custom, congratulation, delete · row: QR basic/new/download, location, accept/login (count), refuse, congratulation, apology, copy link |
| `event_host/add` | AddEventHostItem.jsx | `POST event_host` (name, mobile_code, mobile, custom_invetaion, password, event_id) |
| `event_host/[hostId]/edit` | EditEventHostItem.jsx | `PUT event_host/:hostId` (name, mobile, password optional) |
| `event_host/[hostId]/info` | EventHostItem.jsx | `GET event_host/item/:hostId` |
| `event_host/[hostId]/add-member` (admin, employee) | AddVistoreFromHost.jsx | `POST user_save_event_users`, one request per row |
| `event_host/[hostId]/voices` | Congratulationvoice.jsx?user_id | `GET event_host/voice_msgs/:id?user_id` |

✅ Update: calls now join the Agora audio/video with the session's `app_id`/`token` (`components/chat/useHostCalls.tsx` + `lib/agora.ts`). The note that only the API session was started is no longer true.

**Rule applied:** pages that were commented out or not routed in the old `AppRoute.jsx` are not ported: `EditVistoreFromHost.jsx`, `Reminders.jsx` (card commented out), the send tab's "إرسال دعوة / تم الإرسال" row action (commented out, now removed) and its bulk reminder button.

### 3.12 Workspace tabs re-check (QR scanner, WhatsApp Meta, others)

| Tab | Finding | Fix |
|---|---|---|
| ماسح QR | No camera: only a USB barcode reader or typed code worked. (The old Scanner.jsx was the same, but users expect the camera.) | New `CameraQrScanner` (back camera + browser BarcodeDetector) feeds the same `scan_data` → `scan_qr` flow. Shows family name and mobile like the old page. Camera needs https and Chrome/Edge/Android; Safari/Firefox show a message and keep the reader/manual input. |
| واتساب ميتا | Reply box missing (`POST /admin/send_message`). Messages used a `direction` field the API does not send, so everything looked incoming; `template_name` was ignored. Guest list stuck on page 1, no search. | Added the send box, `is_sent_by_me` sides, template label, search and paging. |
| قائمة المدعوين, دخول المناسبة, الموقع, الباقة, الذكريات | Same endpoints as KwVistore / KwEnterEvent / Kwlocation / KwPackage / Kwmemories. | — |


### 3.13 Roles (admin / employee / scan_employee) vs old `AppRoute.jsx` + `getRole()` checks

A = admin, E = employee, S = scan_employee.

| Page / feature | Old | New |
|---|---|---|
| all-event list, info/:id, privateinvitations list, information/:id | A, E, S | A, E, S ✓ |
| all-event add/edit, privateinvitations add/edit | A, E | A, E ✓ |
| Event lists: add, edit, delete, restore, bulk delete, employee/scan-employee info | hidden for S (employee info: A only) | same ✓ |
| Add/edit forms: assistant field | hidden for E | same ✓ |
| Event tabs hidden for S: الباقة, واتساب لينك, محادثات المدعوين, الذكريات, واتساب ميتا | hidden | same ✓ |
| Private invitation tabs | no role filter | no role filter ✓ |
| الموقع: update button | hidden for S | same ✓ |
| إرسال الدعوات (events) for S | bulk buttons hidden; columns: control (QR basic, login), edit, Link, QR, refused, accepted, read, delivered, Meta sent, status, attendance count, seat, sent-from, mobile, name | **fixed:** الحالة and Meta-sent columns were hidden for S |
| Report card "فشل الإرسال" (failed-sent-messages) | A, E | **fixed:** card not clickable for S |
| Other report drill-downs (checkbox tables, messages, voices) | no role checks | **fixed:** bulk/delete were hidden for S |
| أصحاب الحدث: list, guests, add, edit, info | A, E, S | A, E, S ✓ |
| أصحاب الحدث: add-member | A, E | A, E ✓ (link hidden for S) |
| Host guests page bulk actions | no role checks | **fixed:** were hidden for S |
| Private event_host add / edit / info | A, E | A, E ✓ |
## 4. `/dashboard/privateinvitations`

### 4.1 List (`privateinvitations/page.tsx`)
| # | Issue | Status |
|---|---|---|
| a | Support tab missing (`/admin/custom_events/support_custom_events`) | ✅ added. 🐞 old tab fetched but rendered nothing |
| b | Tab labels | ✅ "المناسبات" / "أحداث الدعم" / "المناسبات المحذوفة" |
| c | Restore had no confirmation | ✅ confirm modal + "تم استرجاع الدعوة بنجاح" |
| ⚠️ d | Bulk delete on deleted tab: old = soft delete, new = `force_destroy` | **verify with backend** (§6) |

### 4.2 Add / edit (`components/events/PrivateInvitationFormView.tsx`, new, shared by both pages)
| # | Issue | Status |
|---|---|---|
| a | QR image sent as `file` | ✅ `image` + `qr_*` + `image_width/height` |
| b | Coordinates key | ✅ `lat` + **`lng`** (private API differs from events' `long`) |
| c | Missing fields: `scan_gender`, `color` (required), `text_color`, `language`, `send_type`, `scan_assistant_id`, `name_qr`, `number_qr`, `employee_support_id` (required), `show_data_pdf`, `congratulation_msg`, `is_reply_voice`, `user_id` search | ✅ |
| d | PDF + bottom PDF (`PdfBottomEditor`), required on add | ✅ |
| 🐞 e | Old edit always sent `show_data_pdf=0` and re-sent file URL strings | new sends real value and only `File` objects |

### 4.3 Workspace (`privateinvitations/[id]/page.tsx`): tabs now mirror old `Privateinvitations/Information.jsx`
| Tab | Status |
|---|---|
| المدعوين | existing; ✅ **edit now posts `/admin/update_custom_event_users`** (was the regular-events endpoint) |
| دخول المناسبة | ✅ new `CustomUserListTab` (`/admin/custom_events/:id/event-users`, export `all_event_users`, button only when rows exist like the old one) |
| تقارير (default tab, as old index) | ✅ cards now link to drill-down pages; added "اللغة المفعلة", "توقيت المناسبة" |
| الباقة | ✅ endpoint `/admin/custom_events/my_package/:id`, **read-only** like old |
| الرسائل الصوتية | ✅ new (`custom_voice_msgs`) |
| Scanner | ✅ uses `/admin/custom_events/scan_data` + `scan_qr` (was events endpoints) |
| الدردشة | ✅ `GuestChatsTab isCustom` (`/api/user/chat/custom_msgs/:id`), replaced a stub |
| واتساب ميتا | removed: not a tab in the old private workspace |

### 4.4 Drill-down routes (all new, under `privateinvitations/[id]/`)
| Route | Old page | Endpoints |
|---|---|---|
| `confirmation_count` | ConfirmationCount | `confirm_count/:id`, `excel_confirm_count/:id`, per-row + bulk reminder |
| `apologize_count` | ApologizeCount | `apologize_count/:id`, `excel_apologize_count/:id` |
| `qr_user` | QrUser | `qr_count/:id`, `excel_qr_count/:id` |
| `congratulations`, `apologize` | Congratulations / Apologize | `{kind}_msg/:id`, `DELETE delete_{kind}_msg`. 🐞 old bulk delete didn't await (race) |
| `congratulationvoice[?user_id=]` | CongratulatioVoice | `custom_voice_msgs` / `custom_host_voice_msgs`, delete `/admin/events/voice_msgs/delete/:id` |
| `event_host` | HostCustomEvent | hosts list, add guest, Excel import, report modal, delete |
| `event_host/add` | AddEventHost (admin, employee) | `POST /admin/event_host` |
| `event_host/[userId]/edit` | EditEventHost (admin, employee) | `PUT /admin/event_host/:id` (password) |
| `event_host/[userId]/info` | InfoEventHost (admin, employee) | `/admin/event_host/item/:id` |
| `event_host/[userId]/details` | Report/Details | `event_host_report` + `excel_event_host_*` tabs, invite / congratulation / custom message / resend QR / reminder / location / status / memories |

⚠️ Not ported: `memory` drill-down (the memories tab already covers it). No redirects from the old `/privateinvitations/information/:id/*` URLs.

---

## 5. Shared files

**Created**
- `services/customEvents.service.ts`: all private-invitation-only endpoints + `CUSTOM_EVENTS_KEYS`, `HOST_DETAILS_TABS`
- `hooks/usePersistentState.ts`: localStorage-backed state (`useSyncExternalStore`, SSR-safe)
- `utils/eventForm.ts`: `appendFields`, `isOn`, `formatSendDate`, `toDateTimeLocal`, option constants
- `components/events/form/UserSearchSelect.tsx`, `ToggleField.tsx`, `RemoveExistingFile.tsx`: used by both forms
- `components/events/PrivateInvitationFormView.tsx`
- `services/sendEvents.service.ts`: every events send-tab endpoint + `SEND_STATUS_FILTERS`, `validateCustomMediaFile`
- `components/events/private/useCustomSendActions.tsx`: private send actions + modals, shared by `CustomSendTab` and `HostDetailsView`
- `components/events/private/`: `CustomSendTab`, `PrivateSubPage`, `CustomCountListView`, `CustomGuestMessagesView`, `CustomVoiceMessagesView`, `CustomReminderModal`, `CustomUserListTab`, `EventHostViews`, `HostDetailsView`
- `components/events/workspace/`: `EventEntryUsersTab`, `WhatsappLinkChatTab`, `GuestChatsTab` (events + private via `isCustom`)

**Updated**
- `services/events.service.ts`: support endpoints, `getEventFormLists` (countries/phones/employees fixed), `searchUsers`, `getUserById`, `getEventChatList`, `getGuestChat(id, isCustom)`, private package endpoint, new types
- `services/guests.service.ts`: `fetchScanData` / `scanQrCode` with `isCustom`, `updateCustomEventUser`
- `types/event.ts`: `support` tab, missing `EventItem` / `PrivateEventItem` fields
- `eventsService.getSendEventsList`: optional `search`
- `SendBroadcastTab` (rewritten, events only), `HostDetailsView` (now on `useCustomSendActions`)
- `EventListView`, `EventFormView`, `EventWorkspaceView`, `EventPackageTab`, `QrScannerTab`, `ReportsTab`, `GuestsVisitorsTab`
- Pages: `privateinvitations/page.tsx`, `add`, `edit/[id]`, `[id]/page.tsx`

---

## 6. Manual verification checklist
- [ ] Roles (§3.13): sign in as scan_employee and check hidden tabs, the send table columns, and that report drill-downs allow bulk actions
- [ ] QR tab: camera scan on a phone over https, then confirm entry (§3.12)
- [ ] WhatsApp Meta tab: send a reply, check sides and template labels (§3.12)
- [ ] Event hosts (§3.11): list, search, import Excel, delete, chat, add/edit host, add guests, and the host guests page with report-card filters, Excel and send actions
- [ ] Report cards (§3.10): each card loads, its checkboxes and bulk buttons match the table, Excel downloads, editing a mobile saves, reminder time saves in `YYYY-MM-DD HH:mm:ss`, and scan_employee sees no bulk buttons
- [ ] Event add/edit: user search finds users; a saved event re-opens with the user label filled
- [ ] Event edit: removing an image/video/PDF actually clears it (`deleted_*` flags); keeping it doesn't
- [ ] Event without a map pin is not saved at (0,0)
- [ ] QR stamp position and size match on the generated invitation (`image_width/height`)
- [ ] All-event tab persists across reload; support tab lists events and allows bulk delete / to-current
- [ ] Private add: `lng` is stored and the map opens on the right spot on edit
- [ ] Private deleted tab: bulk delete is **permanent** (`force_destroy`): confirm this is wanted
- [ ] Private scanner accepts a private-invitation QR and rejects an event QR
- [ ] Private visitor edit saves (`update_custom_event_users`, includes `suit_num`)
- [ ] Report drill-downs: response keys (`user_events`, `custom_event_users`, `messages`) match the real API
- [ ] Event host details: each bulk action with 1 and with many selected rows; reminder date/time format
- [ ] `/api/user/chat/custom_msgs/:id` and `POST /admin/event_user_chat`: confirm the `messages` vs `chat` key and the `user_sent` side
- [ ] scan_employee: confirm which tabs they should see (§3.5)
- [ ] Event send tab: a bulk action with nothing selected shows "لم يتم اختيار أي مستخدم" and sends nothing
- [ ] Event send tab: congratulations reach the guest with the chosen old/new sending and phone number
- [ ] Event send tab: each status filter and the QR filter return the expected rows; Excel export downloads
- [ ] Event send tab: old/new design, Meta and link invitation for image, video and PDF
- [ ] Event send tab: "دعوة رسمية" rejects non-PNG/MP4/PDF files and empty params, and sends otherwise
- [ ] Event send tab: new congratulation, apology reply and flow templates; verify QR; edit name/mobile/count
- [ ] Event send tab: accept / login count picker stops at the available number
- [ ] Event send tab as scan_employee: only QR basic and login per row; only congratulation and wedding in bulk
- [ ] Private send tab: invitations, QR resend and location reach private guests (custom endpoints)
- [ ] Private send tab: copy link opens `event-login-custom/{uu_id}`; host voice messages load by `user_id`
- [ ] Decide whether the event-user history page (old `/dashboard/event-user-history/:id`) is needed
- [x] `mediaService.sendInvitationBroadcast` had no callers: removed, with the other unused service methods

### 3.14 Public guest pages `(public-events)` — API parity

| Route | Old file | Endpoints | Status |
|---|---|---|---|
| `/event-login/:code` | Eventlogin.jsx | GET `/event-login/:code`, POST `/new-save-event-user-action`, POST `/event_voice` (event_user_id, sender_name, voice) | Matched |
| `/event-login-custom/:code` | Eventlogincustom.jsx | GET `/custom_event_login/:code`, POST `/custom_event_confirm_count/:id` `{confirm_count}`, `/custom_event_applogize_count/:id` `{apologize}`, `/custom_event_apologize_msg/:id` `{msg}`, `/custom_event_congratulation_msg/:id` `{msg}`, POST `/custom_event_voice` (custom_event_user_id, voice) | **Fixed**: the page reused the regular-event view (expected `event_user`, posted to `/new-save-event-user-action`). Now `CustomGuestPortalView.tsx`; service payload names corrected (`confirm_count`, `apologize` instead of `count`) |
| `/chat/:id` | EventChat.jsx | GET `/api/user/chat/event_code_msgs/:id`, POST `event_user_send_event_msg` (event_user_id, msg) | **Fixed**: no longer sends a `file` field the old page never sent |
| `/custom-chat/:id` | CustomEventChat.jsx | GET `/api/user/chat/custom_msgs/:id`, POST `event_user_send_custom_msg` (custom_user_id = URL id, msg, image) | **Fixed**: was sending `event_user_id` and `file` |
| `/memories/:id` | memories.jsx | GET `/api/user/memories/event_code_memory/:id`, POST `send_memories` (images[], event_user_id, text) | Matched |
| `/custom-memories/:id` | CustomMemories.jsx | GET `/api/user/memories/custom_memories/:id`, POST `send_custom_memories` (images[i], custom_user_id from GET) | **Fixed**: was sending `event_user_id` and `images[]` |

Not verified against a real invitation code (none available); old memories page allowed several photos per upload, the new one sends one at a time.

## 7. Follow-up fixes (after the audit)

- Bulk actions in the send tab, report drill-downs and host guests page sent only the rows of the current page while the counter showed every selected row (selection survives paging). They now send every selected row (`hooks/useCrossPageSelection.ts`).
- Logout, an expired token or a logout in another tab now clear the React Query cache and close the realtime socket, so the next user on the same browser never sees the previous user's data (`context/AuthContext.tsx`). A 401 on a guest page without a session no longer redirects to the admin login (`lib/axios.ts`).
- Send-tab, report and host-guest lists refresh every 30s while visible and on tab focus, so delivery/read statuses update without a reload (`LIVE_STATUS_QUERY` in `lib/queryClient.ts`).
- Still open (need a decision): §3.5 scan_employee tabs, the event-user history page (§3.8 p), and permanent bulk delete on the private deleted tab (§4.1 d).
