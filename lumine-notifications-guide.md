# Lumine DMS — How Notifications Work (everything except email)

Scope: web push ("pop-up like WhatsApp"), SMS, the `notifications` database log, and the in-app popups/prompts. Email is only mentioned where it shares the same pipeline.

Verified against `main` of both repos.

---

## 1. The big picture

Every notification in the system goes through ONE function: `notify()` in
`lumine-dms-backend-/src/modules/notifications/notification.service.js`.

For every call it does, in order:

1. **Writes a row** in the `notifications` table (always, first).
2. **Tries web push** to every device the user has subscribed (fire-and-forget; runs regardless of channel).
3. **Tries the primary channel** (email or SMS). If it succeeds it stamps `sent_at = now()` on the row.
4. **Swallows every failure** (only logs it). A failed notification NEVER breaks the order/payment/signup that triggered it.

So: push is *always attempted*, in addition to whichever primary channel is chosen. Today every event helper uses channel `"email"`, so SMS only happens through the fallback rule (section 4) or the password-reset flow (section 7).

```
event (order placed, payment, signup...) ──► notify()
                                              ├─ INSERT notifications row
                                              ├─ sendPushToUser()  → every subscribed device (no sent_at tracking)
                                              └─ email  OR  SMS (Termii) → sets sent_at on success
```

All call sites run **after the DB transaction commits** and are wrapped in `.catch(() => {})`, so they never delay or fail the user's request.

---

## 2. The `notifications` table (the log)

Migration `001_init.sql`:

| column | type | notes |
|---|---|---|
| id | UUID | PK |
| user_id | UUID | FK → users |
| type | VARCHAR(30) | e.g. `order_created`, `payment_success` |
| channel | VARCHAR(10) | CHECK in (`email`,`sms`) — push is NOT a channel here |
| message | TEXT | the body text |
| sent_at | timestamptz | set only when email/SMS actually succeeded; NULL = never delivered |
| created_at | timestamptz | |

Important details:
- **The title is not stored** (only used for the push pop-up/email subject).
- **Push delivery is not recorded** anywhere. `sent_at` says nothing about push.
- `sent_at IS NULL` means the email/SMS failed *or there was no usable channel*.
- `GET /api/notifications` returns the user's last 50 rows, but **no frontend screen calls it** — there is no in-app notification bell/inbox.

---

## 3. Web push (the WhatsApp-style pop-up)

### 3.1 Technology
- Standard Web Push with VAPID keys, using the `web-push` npm package (backend `providers/push.provider.js`).
- Env vars (Render backend): `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (default `mailto:support@lumine.app`).
- If the keys are missing the server logs `Push notifications disabled — VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY not configured.` and every push silently no-ops.
- `CLIENT_URL` is used to build deep links (fallback `http://localhost:5173`).

### 3.2 Subscription storage
Table `push_subscriptions` (migration 028):

| column | notes |
|---|---|
| id | UUID PK |
| user_id | FK users, `ON DELETE CASCADE` |
| endpoint | TEXT, **UNIQUE** — identifies one browser/device |
| p256dh, auth | encryption keys from the browser |
| user_agent | browser string |
| created_at | |

- One user can have many rows (phone + laptop + several browsers).
- Subscribing is an **upsert on `endpoint`**: if the same device logs in as a different user, the row is re-pointed (`user_id` updated) to the new user.
- Subscriptions are **never removed on logout** — the device keeps getting that account's pushes until a different user logs in on it (rebind) or the user presses the explicit opt-out.

### 3.3 Frontend: enabling push
Hook `usePushNotifications()` in `src/utils/pushNotifications.js`, used by the **Navbar** for every logged-in role.

- Navbar button: **"🔔 Enable"** → after success **"🔔 On"**.
- **"🔕 Blocked"** badge (with tooltip) if the browser permission is `denied` — the user must re-allow it in browser/site settings.
- `enable()` flow: `Notification.requestPermission()` → wait for the service worker → reuse or create a push subscription using the VAPID public key from `GET /api/notifications/push/vapid-public-key` → `POST /api/notifications/push/subscribe`.
- `syncStatus()` runs on page load / user change: reads the real browser subscription, and **silently re-posts it** so the device is bound to whoever is logged in now.
- `disable()` is the only thing that unsubscribes (browser + `POST /push/unsubscribe` deletes the row). It is an explicit opt-out.

### 3.4 Service worker (`src/sw.js`)
- `push` event: parses JSON `{title, body, url, tag}` (falls back to plain text) and calls `showNotification(title, { body, icon: /pwa-192x192.png, badge, tag, data:{url} })`.
- `notificationclick`: closes the pop-up, focuses an already-open Lumine window and navigates it to `url`, or opens a new window.
- `install` → `skipWaiting()`; `activate` → `clients.claim()` (updates take over immediately). PWA is `registerType: autoUpdate`.
- Because it's a service worker, the pop-up shows **even when the site/app is closed** (browser must be allowed to run in the background; iOS needs the app installed to Home Screen).

### 3.5 Payload & the "tag" behaviour (important)
Payload sent: `{ title, body, url, tag }`.
- `title`: the title passed by the event helper, otherwise a humanised version of `type`.
- `body`: the same message text stored in the DB.
- `url`: the call-to-action link (deep link to the order, etc.), default `/`.
- `tag`: defaults to the notification **type**. On a device, a new push with the **same tag replaces** the previous one instead of stacking. So two `payment_success` pushes close together show as one. (The one-time history replay used unique `replay-<kind>-<id>` tags to avoid this.)

### 3.6 Failure handling
- Sends go to all of a user's subscriptions in parallel.
- Push service answers **404 / 410** (device uninstalled/expired) → that subscription row is **deleted**.
- Any other error → logged `Push send failed for subscription <id>: ...`, row kept.
- If `notify()` itself can't start the push, it logs `Push notification failed for user ...`.
- If the user has no subscriptions: nothing happens (no error).

### 3.7 Routes (`/api/notifications`)
| route | auth | purpose |
|---|---|---|
| `GET /` | user | last 50 notification rows (unused by UI) |
| `GET /push/vapid-public-key` | public | key for the browser |
| `POST /push/subscribe` | user | save/rebind a device |
| `POST /push/unsubscribe` | user | explicit opt-out |
| `GET /push/status` | user | is this user subscribed |
| `POST /push/replay-admin-history` | admin | one-time resend of all history as push (dormant — UI removed) |
| `POST /email/replay-support-history` | admin | one-time email replay to support inbox (dormant) |

---

## 4. SMS (Termii)

- Provider: Termii, `POST https://api.ng.termii.com/api/sms/send` (`providers/sms.provider.js`), body `{api_key, to, from, sms, type:"plain", channel:"generic"}`.
- Env vars: `TERMII_API_KEY` (required — throws `TERMII_API_KEY is not configured` if absent), `TERMII_SENDER_ID` (default `Lumine`).
- Errors are rewritten to `Termii SMS send failed: <reason from response body>`.

### When SMS is used
1. **Fallback rule** in `notify()`: if the event's channel is `email` **and the user has no email but has a phone**, the channel flips to SMS. This is how phone-only customers (e.g. created by a sales rep) get messages.
2. **Password reset**: if the user has a phone, an SMS with the code is sent in addition to the email (see section 7).
3. If a user has neither usable email nor phone → the row is kept, nothing is sent, `sent_at` stays NULL.

### ⚠️ Current status
**All SMS notifications ever recorded have `sent_at = NULL`.** Termii returns an empty-body **401** → the `TERMII_API_KEY` on Render is invalid/revoked/wrong. Until it is replaced, SMS never delivers; phone-only users only get **push** (if they enabled it). Fix: put a valid key in Render → backend → Environment → `TERMII_API_KEY` (also confirm the sender ID is approved and the account has balance).

---

## 5. Event → who gets notified (complete list)

All helpers live in `notification.service.js`. Channel is `email` for all (with auto-SMS fallback); **push is also attempted for each**.

| Type | Push title | Recipient | Triggered by |
|---|---|---|---|
| `welcome` | welcome copy per role | the new user | signup (auth.service) |
| `admin_new_signup` | "👤 New Customer / Distributor / Sales Rep signup" | **every admin** | signup (includes "onboarded by X" and "no approval needed" / "awaiting your approval") |
| `order_created` | "📦 Order received" | the buyer | order placed |
| `admin_order_placed` | "📦 New order placed" | every admin | order placed |
| `new_assignment` | "New order assigned" | the assigned distributor/sales-rep user | order placed with a distributor |
| `payment_success` | "✅ Payment received" | the customer (shows % paid / balance) | Paystack confirmation **or** admin manually logging a payment |
| `admin_payment_received` | "✅ Payment received" | every admin | Paystack confirmation only |
| `out_for_delivery` | "🚚 Out for delivery" | customer | status → out_for_delivery |
| `delivered` | "🎉 Order delivered" | customer | delivery marked delivered |
| `order_cancelled` | cancel notice | customer | order cancelled |
| `order_edited` | "✏️ Order updated" | customer | admin edits items |
| `shortfall_recorded` | "Order total adjusted" | customer | shortfall recorded |
| `distributor_approved` | "🎉 You're approved!" | the distributor/rep | admin approves |
| `distributor_rejected` | rejection | the distributor/rep | admin rejects |
| `payment_reminder` | reminder | the customer | (a) first "received" confirmation when the customer is under 65% paid (or a rep self-order under 100%) — also sets `payment_due_at` = now + 14 days; (b) a sales rep pressing **Ping** on a customer |
| `password_reset` | reset code | the user | Forgot password |

Admin fan-out: `notifyAdmins` sends one `notify()` per admin (`role='admin'` and not deleted), so each admin's devices each get a pop-up.

Notable gaps/quirks:
- **Admin manually logging a payment** notifies the customer only — no admin notification.
- Status steps other than `out_for_delivery`/`delivered` (e.g. confirmed, processing) send nothing.
- The distributor/sales rep is not told when their customer pays (only admins and the customer).

---

## 6. Payment reconciliation job (feeds notifications indirectly)

`server.js` runs every **3 minutes** (first run 15 s after boot): re-checks Paystack payments still `pending` from the last 48 h (batch of 25) and logs `Payment reconciliation: re-checked N pending payment(s).` When one is confirmed successful, the normal success path runs → `payment_success` + `admin_payment_received`. Payments already marked `failed` are **not** re-checked.

On Render's free tier the service sleeps when idle, so the job only runs while the service is awake; pushes created while it's waking up can be delayed.

---

## 7. Password reset code — security note

`forgotPassword` generates a 6-digit code (valid 10 min, max 5 attempts) and calls `notify()` (email) and, if the user has a phone, `notify()` (SMS). Because `notify()` **always also sends push**, the **reset code appears in the push pop-up / lock screen** on any device that is subscribed for that user (and twice, as two notifications share the tag). Also the code text is stored in `notifications.message`. If you want, this can be changed so reset codes skip push and aren't stored — recommended.

---

## 8. In-app popups and prompts (not push)

These are on-screen dialogs mounted in `App.jsx`; they involve no server notifications.

| Component | Who sees it | Behaviour |
|---|---|---|
| **SiteVisitRemindersPopup** ("Heads up") | any logged-in user | On every site load/login: shows worst unpaid order (customers & distributors; not sales reps) and the soonest expiring batch (admin, customer, distributor/rep). Data from `GET orders` + `GET orders/expiring`. Dismiss or "Pay Now". Not remembered — returns next visit. |
| **AddressPromptPopup** | distributors/sales reps with no address | Dismissible address form (`needsAddressPrompt`). |
| **LocationConsentGate** | accounts without a saved location | Asks for GPS permission (mandatory gate). |
| **CookieConsentPopup** | everyone, first visit | Allow/Deny analytics cookies; choice saved in localStorage `lumine_cookie_consent`. |
| **InstallPromptPopup** | installable browsers, after cookie choice | "Install Lumine" (iOS shows Add-to-Home-Screen steps); choice saved in `lumine_install_prompt`. |
| **Checkout payment notice** | customers who haven't acknowledged | Must accept the payment notice (`POST /auth/acknowledge-payment-notice`, saved as `customer_profiles.acknowledged_payment_notice`) before ordering. |
| Navbar 🔔 button | all logged-in users | Push on/off/blocked state (section 3.3). |

---

## 9. What does NOT exist

- No in-app notification centre/bell/unread count (the `GET /notifications` endpoint has no UI).
- No per-user notification preferences (can't mute individual types).
- No delivery tracking for push.
- SMS currently delivers nothing (Termii key).
- No push-specific retries; one attempt per event.

---

## 10. Checklist: why "I didn't get a pop-up"

1. Is the user logged in on that device and showing **🔔 On** (not Enable/Blocked)?
2. Browser/OS permission for the site must be **Allow**; on iPhone the app must be added to the Home Screen.
3. Was the device last logged in as someone else? Open the site while logged in as the right user once (it rebinds automatically).
4. Do two events share a type? Same-tag pushes replace each other.
5. Backend env has `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` (check Render logs for "Push notifications disabled").
6. Render logs for `Push send failed` or `Push notification failed for user`.
7. Row in `notifications` exists? (If not, the event never fired.)
8. Stale PWA cache: hard refresh / reopen the installed app so the latest service worker is active.

## 11. Environment variables summary

| Var | Where | Purpose |
|---|---|---|
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | backend | Web push signing |
| `VAPID_SUBJECT` | backend | Contact for push services |
| `CLIENT_URL` | backend | Deep-link base URL |
| `TERMII_API_KEY`, `TERMII_SENDER_ID` | backend | SMS |
| `BREVO_*` | backend | Email (out of scope) |
| `PAYMENTS_UNDER_MAINTENANCE` | backend | Payments switch (currently `false`) |
