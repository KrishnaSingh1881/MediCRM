# MediCRM — Testing Guide

> Run tests **layer by layer** (fastest first). Fix Layer 1 failures before testing upper layers.

---

## Table of Contents

1. [Environment Setup](#1-environment-setup)
2. [Testing Layers Overview](#2-testing-layers-overview)
3. [Property-Based Tests (Phase 13)](#3-property-based-tests-phase-13)
4. [API Route Tests](#4-api-route-tests)
5. [Notification System Tests](#5-notification-system-tests)
6. [Database / Migration Verification](#6-database--migration-verification)
7. [Auth & RLS Tests](#7-auth--rls-tests)
8. [Manual UI Smoke Tests](#8-manual-ui-smoke-tests)
9. [Cron Job Tests](#9-cron-job-tests)
10. [Common Failures & Fixes](#10-common-failures--fixes)

---

## 1. Environment Setup

### Start Mailpit (local email server)

```bash
docker compose up -d
# SMTP → localhost:1025
# UI   → http://localhost:8025
```

### Confirm `.env.local` has:

```env
NOTIFICATION_MODE=local
SMTP_HOST=localhost
SMTP_PORT=1025
CRON_SECRET=your_cron_secret_here
NEXT_PUBLIC_SUPABASE_URL=https://...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

### Push schema to Supabase (first time)

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

**Expected:** No errors. All ~18 tables, 8 enums, and RLS policies created.

---

## 2. Testing Layers Overview

```
Layer 4 │ Manual UI smoke tests (role walkthroughs)
Layer 3 │ Notification / email / cron tests
Layer 2 │ API route tests (curl / Postman)
Layer 1 │ Property-based tests — vitest + fast-check (no network)
```

---

## 3. Property-Based Tests (Phase 13)

No network or Supabase connection needed — pure logic.

### Run all

```bash
npx vitest run tests/properties/
```

### Expected output

```
✓ 13.2-no-double-booking      (6 tests)
✓ 13.3-bill-total-accuracy    (3 tests)
✓ 13.4-payment-constraint     (4 tests)
✓ 13.5-audit-completeness     (5 tests)
✓ 13.6-referral-integrity     (4 tests)
✓ 13.7-notification-delivery  (7 tests)
✓ 13.8-available-slots        (6 tests)
✓ 13.9-bill-status-consistency (5 tests)
✓ 13.10-appointment-status-progression (6 tests)

Test Files  9 passed | Tests  52 passed
```

### What each test covers

| File | Invariant tested |
|---|---|
| `13.2` | No two appointments for the same doctor can overlap |
| `13.3` | `total_amount = SUM(qty × unit_price)` always |
| `13.4` | `paid_amount` never exceeds `total_amount` |
| `13.5` | Every write on audited tables creates exactly 1 audit row |
| `13.6` | `referring_doctor_id ≠ referred_to_doctor_id` always |
| `13.7` | Failed notification never throws; `status=failed` recorded |
| `13.8` | `getAvailableSlots()` never returns past times or overlaps |
| `13.9` | `computeBillStatus()` returns valid enum for any amounts |
| `13.10` | Invalid appointment status transitions are rejected |

---

## 4. API Route Tests

Start the dev server first: `npm run dev`

Get a JWT token by logging in via the UI (copy from browser DevTools → Application → Cookies → `sb-*`) or:

```bash
export TOKEN="<paste_access_token_here>"
```

---

### POST /api/appointments

```bash
curl -X POST http://localhost:3000/api/appointments \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patient_id":   "<valid-patient-uuid>",
    "doctor_id":    "<valid-doctor-uuid>",
    "scheduled_at": "2026-05-15T10:00:00+05:30",
    "end_at":       "2026-05-15T10:30:00+05:30",
    "type":         "scheduled",
    "priority":     "normal",
    "reason":       "Routine checkup"
  }'
```

| Scenario | Expected |
|---|---|
| Valid request | `201 { ok: true, appointment_id: "..." }` |
| No JWT | `401 Unauthorized` |
| Overlapping time for same doctor | `409 Conflict` |
| Invalid UUID | `400 Validation failed` |
| Patient role tries to book | `403 Forbidden` |

**After success:** Check Mailpit for `appointment_confirmation` email.  
**Console log:** `[SMS:LOCAL] 📱 Would send SMS to +91...`

---

### POST /api/billing

```bash
curl -X POST http://localhost:3000/api/billing \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patient_id": "<uuid>",
    "due_date":   "2026-05-30",
    "items": [
      { "description": "Consultation", "quantity": 1, "unit_price": 500 },
      { "description": "Blood Test",   "quantity": 2, "unit_price": 250 }
    ]
  }'
```

**Expected:** `201 { ok: true, bill_id: "...", invoice_number: "INV-20260430-XXXX" }`  
**DB check:** `bills.total_amount = 1000`, `bills.invoice_number` populated.  
**Mailpit:** `billing_alert` email appears.

---

### POST /api/payments

```bash
curl -X POST http://localhost:3000/api/payments \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "bill_id":          "<bill-id>",
    "amount":           1000,
    "payment_method":   "upi",
    "reference_number": "UPI123456"
  }'
```

| Scenario | Expected |
|---|---|
| Full payment | `201 { new_status: "paid" }` |
| Partial (600 of 1000) | `201 { new_status: "partial" }` |
| Overpayment | `422 Amount exceeds remaining balance` |

---

### POST /api/prescriptions

```bash
curl -X POST http://localhost:3000/api/prescriptions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patient_id": "<uuid>",
    "doctor_id":  "<uuid>",
    "diagnosis":  "Hypertension",
    "items": [
      { "medicine_name": "Amlodipine", "dosage": "5mg",
        "frequency": "Once daily", "duration": "30 days" }
    ]
  }'
```

**Expected:** `201` + `prescription_issued` email in Mailpit.

---

## 5. Notification System Tests

### How it works

```
notifyPatient() → NOTIFICATION_MODE=local?
  YES → Email to Mailpit (SMTP localhost:1025)
        SMS   → console.log only
  NO  → Email via Resend
        SMS   via MSG91

In ALL modes:
  → 3 notification rows inserted (email + sms + in_app)
  → 1 interaction row inserted
  → status=sent or status=failed (never throws)
```

### Test A — Email in Mailpit

1. Trigger any API call above
2. Open http://localhost:8025
3. **Expect:** Email with correct subject, patient name, dynamic data (no `undefined`)

### Test B — SMS console log

Watch terminal during API call:

```
[MediCRM:Notify][INFO] [SMS:LOCAL] 📱 Would send SMS to +91XXXXXXXXXX
[MediCRM:Notify][INFO] [SMS:LOCAL]   type="appointment_confirmation" | patient_name="..."
```

### Test C — DB notification rows

```sql
SELECT channel, type, status, provider, error, sent_at, read_at
FROM public.notifications
WHERE patient_id = '<uuid>'
ORDER BY created_at DESC LIMIT 5;
```

**Expect:** 3 rows — `status=sent`, providers: `smtp_local`, `console`, `internal`.

### Test D — Failure handling

1. `docker compose stop mailpit`
2. Trigger a notification via API
3. **Expect:** API still returns `201` (no throw)
4. DB: email row `status=failed`, `error='connect ECONNREFUSED ...'`
5. `docker compose start mailpit`

### Test E — Notification Bell (UI)

1. Trigger a notification for a user
2. Log in as that user → bell badge shows unread count
3. Click bell → notification item visible
4. "Mark all read" → badge clears, `read_at` populated in DB

---

## 6. Database / Migration Verification

After `npx supabase db push`:

### Verify critical columns exist

In Supabase SQL editor:

```sql
-- bill_status includes 'cancelled'
SELECT enum_range(NULL::public.bill_status);
-- Expected: {pending,partial,paid,overdue,cancelled}

-- notifications has all 4 new columns
SELECT column_name FROM information_schema.columns
WHERE table_name = 'notifications' AND table_schema = 'public'
  AND column_name IN ('error','provider','read_at','profile_id');
-- Expected: 4 rows

-- bills has invoice_number and created_by
SELECT column_name FROM information_schema.columns
WHERE table_name = 'bills' AND table_schema = 'public'
  AND column_name IN ('invoice_number','created_by');
-- Expected: 2 rows

-- payments uses payment_method (not 'method')
SELECT column_name FROM information_schema.columns
WHERE table_name = 'payments' AND table_schema = 'public'
  AND column_name = 'payment_method';
-- Expected: 1 row

-- bill_items.total is NOT a generated column
SELECT is_generated FROM information_schema.columns
WHERE table_name = 'bill_items' AND column_name = 'total';
-- Expected: 'NEVER' (not 'ALWAYS')
```

### Test audit trigger

```sql
-- Insert any patient (triggers audit_trigger_fn)
INSERT INTO public.patients (profile_id, date_of_birth, gender, status)
VALUES ('<profile-id>', '1990-01-01', 'male', 'active');

-- Check audit row was created
SELECT action, new_data FROM public.audit_logs
WHERE table_name = 'patients' ORDER BY performed_at DESC LIMIT 1;
-- Expected: action='INSERT', new_data has the inserted values
```

---

## 7. Auth & RLS Tests

### Create test accounts

In Supabase dashboard → Authentication → Users:
- `admin@test.com` (role: admin)
- `doctor@test.com` (role: doctor)
- `receptionist@test.com` (role: receptionist)
- `patient@test.com` (role: patient)

### RLS access matrix

| Table | Admin | Doctor | Receptionist | Patient |
|---|---|---|---|---|
| `patients` | ALL | SELECT own-appt patients | SELECT + INSERT + UPDATE | Own row only |
| `medical_records` | ALL | SELECT + INSERT (own) | ❌ | Own records |
| `bills` | ALL | SELECT | ALL | Own bills |
| `payments` | ALL | SELECT | ALL | Own payments |
| `audit_logs` | SELECT only | ❌ | ❌ | ❌ |
| `notifications` | ALL | SELECT own (profile_id) | SELECT own | Own (patient_id) |

### Quick RLS check via SQL

```sql
-- As patient, they should only see their own record
SET LOCAL role authenticated;
SET LOCAL "request.jwt.claims" = '{"sub":"<patient-profile-id>","user_role":"patient"}';
SELECT count(*) FROM public.patients; -- should be 1

SELECT count(*) FROM public.audit_logs; -- should be 0 (blocked by RLS)
```

---

## 8. Manual UI Smoke Tests

Run `npm run dev` → open http://localhost:3000

### Admin

- [ ] Login → redirects to `/admin` dashboard
- [ ] 4 KPI stat cards visible (Active Patients, Today's Appointments, Revenue, Complaints)
- [ ] Patient list loads with search
- [ ] Audit log page shows diff viewer (click a row)
- [ ] Feedback page shows satisfaction chart
- [ ] All follow-ups visible with doctor filter

### Doctor

- [ ] Today's appointments listed on dashboard
- [ ] Open patient → Interaction Timeline tab shows history
- [ ] Create prescription → email appears in Mailpit
- [ ] Create follow-up → appears in `/doctor/follow-ups`
- [ ] "Mark Missed" → row highlighted in rose

### Receptionist

- [ ] Book appointment → confirmation email in Mailpit
- [ ] Register new patient
- [ ] Create bill with 2+ line items → grand total updates live
- [ ] Record payment → bill status updates (pending → partial → paid)
- [ ] Download invoice PDF

### Patient

- [ ] Next appointment card shown
- [ ] Outstanding balance visible
- [ ] `/feedback/<appointment_id>` — star rating works, submits successfully

---

## 9. Cron Job Tests

### follow-up-reminders

1. Seed a test follow-up due tomorrow:

```sql
INSERT INTO public.follow_ups
  (patient_id, doctor_id, scheduled_date, reason, status, reminder_sent, created_by)
VALUES
  ('<patient-id>', '<doctor-id>', CURRENT_DATE + 1, 'Test reminder', 'pending', false, '<profile-id>');
```

2. Call the cron endpoint:

```bash
curl http://localhost:3000/api/cron/follow-up-reminders \
  -H "x-cron-secret: your_cron_secret_here"
```

3. **Expect:**
   - Response: `{ processed: 1 }`
   - Mailpit: `FollowUpReminderEmail` appears
   - DB: `reminder_sent = true`

4. Call again → `{ processed: 0 }` (idempotent — won't re-trigger)

5. **Without secret:** `401 Unauthorized`

---

## 10. Common Failures & Fixes

| Error | Cause | Fix |
|---|---|---|
| `42P01: relation "..." does not exist` | Migration forward reference or not pushed | `npx supabase db push` |
| `ECONNREFUSED 127.0.0.1:1025` | Mailpit not running | `docker compose up -d` |
| `401 Unauthorized` | JWT expired | Re-login, copy fresh token |
| `403 Forbidden` | Wrong role for this action | Use correct role test account |
| `422 Amount exceeds balance` | Overpayment attempted | Correct — send `amount ≤ remaining` |
| `RESEND_API_KEY not set` in logs | Cloud mode without key | Set `NOTIFICATION_MODE=local` |
| Notification bell not updating | Realtime not enabled | Supabase dashboard → Realtime → enable `notifications` table |
| Property test: `Counterexample found` | Real logic bug discovered by fast-check | Read printed counterexample, fix the function in `lib/` |
| `duplicate key value violates unique constraint "bills_invoice_number_key"` | Race condition | Retry — invoice number is random 4-digit suffix |
| `column "method" does not exist` | Old schema cached | `npx supabase db push` to apply renamed column |

---

---

# 🧩 Feature-by-Feature Testing Guide

> **How to read this section:**
> Each feature block has:
> - **What it is** — a plain-English explanation of the feature
> - **How to test** — exact steps (URL, action, SQL, or curl)
> - **What to expect** — the exact outcome when it works correctly

Start `npm run dev` and log into each role as needed.

---

## Phase 3 — Auth & Role-Based Access

---

### F-3.1 Login Page

**What it is:** The entry point for all users. Authenticates via Supabase Auth and redirects to the correct role dashboard.

**How to test:**
1. Go to `http://localhost:3000`
2. You should be redirected to `/login`
3. Enter valid credentials for each role and submit

**What to expect:**

| Role | Redirect destination |
|---|---|
| admin | `/admin` |
| doctor | `/doctor` |
| receptionist | `/receptionist` |
| patient | `/patient` |

**Failure cases:**
- Wrong password → toast: `Invalid login credentials`
- Unknown email → same toast (Supabase does not reveal whether email exists)

---

### F-3.2 Middleware Route Protection

**What it is:** Every `/dashboard/**` route is protected. Unauthenticated users are kicked to `/login`. Authenticated users accessing the wrong role's dashboard are redirected to their own.

**How to test:**
1. Open an incognito window
2. Navigate to `http://localhost:3000/admin`

**What to expect:** Immediate redirect to `/login`

3. Log in as a `doctor` account
4. Navigate to `http://localhost:3000/admin`

**What to expect:** Redirect to `/doctor` (the doctor's own dashboard)

---

### F-3.3 Create Staff User (Admin only)

**What it is:** Admins can create doctor/receptionist accounts. This calls `supabase.auth.admin.createUser()` server-side with the service role key.

**How to test:**
1. Log in as admin
2. Go to `/admin/doctors` → click **Add Doctor**
3. Fill in full_name, email, phone, specialization, qualification, experience, fee
4. Submit

**What to expect:**
- New user appears in Supabase Auth dashboard
- `profiles` row created automatically (via `handle_new_user` trigger)
- `doctors` row created
- Doctor card visible in the grid on `/admin/doctors`

**Error case:** Using a duplicate email → `422: User already registered`

---

## Phase 4 — Patient Module

---

### F-4.1 Register New Patient

**What it is:** Admin or Receptionist creates a patient account. On success, the Emergency Profile modal opens automatically.

**How to test:**
1. Log in as **admin** or **receptionist**
2. Go to `/admin/patients` or `/receptionist/patients`
3. Click **Add Patient**
4. Fill: full_name, email, phone, date of birth, gender, address, occupation
5. Submit → Emergency Profile modal appears
6. Fill: blood group, allergies (press Enter to add each), critical conditions, emergency contact
7. Submit

**What to expect:**
- New patient row in the patients list
- `profiles` row created in Supabase
- `patients` row created
- `emergency_profiles` row created (linked)
- Supabase Auth: new user exists

---

### F-4.2 Patient Profile Page

**What it is:** A detailed two-column patient profile with tabs: Overview, Appointments, Medical Records, Prescriptions, Billing, Interaction Timeline.

**How to test:**
1. Go to `/admin/patients`
2. Click **View Profile** on any patient

**What to expect:**
- Left column: avatar, full name, DOB, gender, phone, address, emergency contact card
- Right column: tabbed content
  - **Overview** → data from `get_patient_full_profile()` RPC
  - **Appointments** → list of patient's appointments
  - **Medical Records** → files (doctor-created, not visible to receptionist)
  - **Prescriptions** → prescriptions list (not visible to receptionist)
  - **Billing** → bills and outstanding balance
  - **Interaction Timeline** → chronological log of all interactions

**Doctor view:** only sees patients assigned to them (RLS enforced — other patients are invisible)
**Receptionist view:** Medical Records and Prescriptions tabs are hidden

---

### F-4.3 Emergency Banner

**What it is:** A red warning banner shown wherever a patient with allergies is viewed, to alert clinical staff.

**How to test:**
1. Create a patient with at least one allergy in the Emergency Profile
2. Open their profile
3. Open a prescription or medical record form for them

**What to expect:** A rose/red banner appears: `⚠ Allergy Alert: Penicillin, Aspirin`

---

## Phase 5 — Doctor Module

---

### F-5.1 Doctor Schedule Setup

**What it is:** Each doctor defines their working hours per day of the week — start/end time, slot duration, buffer between appointments, and max emergency slots.

**How to test:**
1. Log in as admin
2. Go to `/admin/doctors/[id]` → **Schedule** tab
3. Toggle Monday on, set 09:00–13:00, slot duration 30 min, buffer 5 min
4. Save

**What to expect:**
- `doctor_schedules` row upserted for that doctor/day
- SlotPicker now shows slots: 09:00, 09:35, 10:10, 10:45, 11:20, 11:55, 12:30 (30-min slots with 5-min gap)

---

### F-5.2 Doctor Active Toggle

**What it is:** Admin can deactivate a doctor, hiding them from the booking flow.

**How to test:**
1. Go to `/admin/doctors/[id]`
2. Toggle `is_active` off
3. Go to Book Appointment modal

**What to expect:** The deactivated doctor does not appear in the doctor select dropdown

---

## Phase 6 — Appointment Module

---

### F-6.1 Book Appointment (Scheduled)

**What it is:** Books a future appointment. Checks availability, prevents double-booking, fires confirmation email.

**How to test:**
1. Log in as admin or receptionist
2. Go to `/admin/appointments` → **Book Appointment**
3. Search and select a patient
4. Select a doctor with a schedule set up
5. Pick an available date (only days with a schedule are selectable)
6. SlotPicker loads → select a slot
7. Fill priority, reason → Submit

**What to expect:**
- Appointment row in the list with status `pending`
- Mailpit: `Appointment Confirmed` email with correct date/time/doctor
- Terminal: `[SMS:LOCAL] 📱 Would send SMS`
- `interactions` row created with type `visit`

---

### F-6.2 Walk-in Appointment

**What it is:** Simplified modal for patients who arrive without a pre-booking. Status is immediately `confirmed`.

**How to test:**
1. `/admin/appointments` → **Walk-in**
2. Select patient and an available doctor
3. Submit

**What to expect:**
- New appointment with `type=walk_in`, `status=confirmed`
- Appears at the top of the appointment list

---

### F-6.3 Appointment Status Progression

**What it is:** Appointments can only move forward: `pending → confirmed → completed / no_show / cancelled`. Reverse transitions are rejected.

**How to test:**

*Forward — should work:*
1. Open an appointment (status: `pending`)
2. Click **Confirm** → status becomes `confirmed`
3. Click **Complete** → status becomes `completed`

*Reverse — should be rejected:*
4. Try to click **Confirm** again on a `completed` appointment

**What to expect:** `422 Invalid status transition`

**On `completed`:**
- A feedback request email is sent to the patient with a link to `/feedback/[appointment_id]`

---

### F-6.4 Reschedule Appointment

**What it is:** Changes the date/time of an existing appointment.

**How to test:**
1. Open an appointment detail sheet
2. Click **Reschedule**
3. Pick a new date and slot

**What to expect:**
- Appointment `scheduled_at` and `end_at` updated
- Notification sent (Mailpit shows `Appointment Rescheduled`)
- Old slot becomes available again

---

### F-6.5 Appointment Calendar View

**What it is:** Monthly grid view showing appointment count badges per day.

**How to test:**
1. Go to `/admin/appointments`
2. Click the calendar toggle icon

**What to expect:**
- Calendar grid with number badges on days that have appointments
- Clicking a day filters the table to that day's appointments

---

### F-6.6 Double-Booking Prevention

**What it is:** The same doctor cannot have two overlapping appointments.

**How to test:**
1. Book a doctor at 10:00–10:30
2. Try to book the same doctor at 10:15–10:45

**What to expect:** `409 Conflict: Doctor is not available at this time`

The SlotPicker will also grey out the 10:00 slot if it's already booked.

---

## Phase 7 — Medical Records & Prescriptions

---

### F-7.1 Add Medical Record

**What it is:** Doctors can upload files (PDF/image) linked to a patient, stored in Supabase Storage.

**How to test:**
1. Log in as doctor
2. Open a patient profile → Medical Records tab → **Add Record**
3. Select record type (e.g., Lab Result), add title, description, upload a PDF
4. Submit

**What to expect:**
- File uploaded to Supabase Storage at `/medical-records/[patient_id]/`
- `medical_records` row created
- `interactions` row created (type: record_added)
- File is downloadable from the records tab

**Receptionist:** Cannot see this tab at all (RLS + tab hidden)

---

### F-7.2 Issue Prescription

**What it is:** Doctors create prescriptions with a dynamic list of medicines. A PDF is generated and an email notification is sent.

**How to test:**
1. Log in as doctor → `/doctor/prescriptions/new`
2. Search for a patient
3. Add diagnosis text
4. Add 2–3 medicines with dosage, frequency, duration
5. If patient has allergies → EmergencyBanner appears at the top
6. Submit

**What to expect:**
- `prescriptions` + `prescription_items` rows created
- Mailpit: `Prescription Issued` email to patient
- `/doctor/prescriptions` list shows the new prescription

---

### F-7.3 Download Prescription PDF

**What it is:** Generates a styled PDF with clinic header, patient/doctor info, medicine table, and signature line.

**How to test:**
1. Go to `/doctor/prescriptions`
2. Click **Download PDF** on any prescription

**What to expect:**
- PDF downloads with correct data
- MediCRM header visible
- Medicine table shows all items
- Footer shows `Valid Until: [date]`

---

## Phase 8 — Follow-ups & Referrals

---

### F-8.1 Create Follow-up

**What it is:** Doctors schedule a future check-in date for a patient. Automated reminders are sent the day before.

**How to test:**
1. Log in as doctor → `/doctor/follow-ups` → **Create Follow-up**
2. Select patient, date (tomorrow), reason
3. Submit

**What to expect:**
- `follow_ups` row with `status=pending`, `reminder_sent=false`
- `interactions` row created
- Row visible in the follow-ups list

---

### F-8.2 Follow-up Status Actions

**What it is:** Doctors can mark follow-ups as completed or missed.

**How to test:**
1. Open `/doctor/follow-ups`
2. Click **Mark Complete** on a pending follow-up

**What to expect:** Status → `completed`, row is no longer highlighted

3. Click **Mark Missed** on another

**What to expect:** Status → `missed`, row highlighted in **rose/red**

---

### F-8.3 Automated Follow-up Reminder (Cron)

*(Already covered in Section 9 above — refer there for the full cron test)*

**Quick check:**

```sql
-- Seed a follow-up due tomorrow
INSERT INTO public.follow_ups (patient_id, doctor_id, scheduled_date, reason, status, reminder_sent, created_by)
VALUES ('<pid>', '<did>', CURRENT_DATE + 1, 'Review', 'pending', false, '<profile-id>');
```

```bash
curl http://localhost:3000/api/cron/follow-up-reminders \
  -H "x-cron-secret: your_cron_secret_here"
```

**Expect:** `{ processed: 1 }`, Mailpit shows `FollowUpReminderEmail`, `reminder_sent=true` in DB.

---

### F-8.4 Create Referral

**What it is:** A doctor refers a patient to another doctor of a different specialization. Self-referral is blocked by DB constraint.

**How to test:**
1. Log in as doctor → `/doctor/referrals` → **Create Referral**
2. Select a patient
3. Select a **different** doctor as referred-to
4. Enter reason → Submit

**What to expect:**
- `referrals` row with `status=pending`
- Visible in the **Sent** tab on the referring doctor's page
- Visible in the **Received** tab on the receiving doctor's page

**Self-referral test:**
- Select yourself as referred-to doctor
- **Expect:** Blocked (DB CHECK constraint or UI validation prevents it)

---

### F-8.5 Accept / Reject Referral

**How to test:**
1. Log in as the **receiving** doctor → `/doctor/referrals` → **Received** tab
2. Click **Accept**

**What to expect:** `status → accepted`

3. Click **Reject** on another

**What to expect:** `status → rejected`

---

## Phase 9 — Notifications & Interaction Hub

---

### F-9.1 NotificationBell (Real-time)

**What it is:** The bell icon in the Topbar shows unread notification count. It updates in real-time via Supabase Realtime without page refresh.

**How to test:**
1. Log in as a patient in one browser tab
2. In another tab (or via `curl`), book an appointment for that patient
3. Watch the bell icon in the first tab — **without refreshing**

**What to expect:**
- Bell badge count increases from 0 → 1
- Click bell → dropdown shows the notification
- Click **Mark all read** → badge disappears
- `read_at` is now populated in the `notifications` DB row

---

### F-9.2 Admin Notifications Log

**What it is:** Full searchable log of all notification rows — email, SMS, in-app — with status and delivery provider.

**How to test:**
1. Log in as admin → `/admin/notifications`

**What to expect:**
- Table with columns: Channel badge (email/sms/in_app), Type, Subject, Status badge (sent/failed/pending), Provider, Sent At
- Filter dropdowns for Channel and Status work
- `status=failed` rows show the error message (e.g., if Mailpit was stopped)

---

### F-9.3 Interaction Timeline

**What it is:** A chronological log of everything that happened to a patient (appointments booked, prescriptions issued, bills created, follow-ups, etc.).

**How to test:**
1. Open any patient's profile → **Interaction Timeline** tab
2. Perform a few actions (book appointment, create prescription)

**What to expect:**
- Each action adds a new entry at the top of the timeline
- Shows icon, title, description, who triggered it, relative time ("2 minutes ago")
- Older entries scroll below

---

## Phase 10 — Feedback & Audit Trail

---

### F-10.1 Patient Feedback Submission (Public Page)

**What it is:** After an appointment is completed, the patient receives an email link to `/feedback/[appointment_id]`. This page requires **no login**.

**How to test:**
1. Complete an appointment (status → `completed`)
2. Mailpit: open the `feedback_request` email → click the link
3. Page opens at `/feedback/[appointment_id]`
4. Give a 4-star rating, write a comment
5. If you add a complaint, write it in the complaint field
6. Submit

**What to expect:**
- `feedback` row created with rating, comment
- If complaint was filled: `complaint_status=open`, interaction row created
- Success message shown on screen

---

### F-10.2 Admin Feedback Dashboard

**How to test:**
1. Log in as admin → `/admin/feedback`

**What to expect:**
- Top stat: average satisfaction score (e.g., `4.2 / 5`)
- Recharts LineChart showing average rating per month (last 12 months)
- DataTable below with all feedback entries
- Open complaints have a **rose** left border
- **Assign** button → assigns complaint to a staff profile
- **Resolve** button → sets `complaint_status=resolved`

---

### F-10.3 Audit Log (Admin only)

**What it is:** Every INSERT/UPDATE/DELETE on core tables is captured by a Postgres trigger into `audit_logs`.

**How to test:**
1. Make a change to a patient record (e.g., update their phone number)
2. Log in as admin → `/admin/audit-log`

**What to expect:**
- New row: table_name=`patients`, action=`UPDATE` (cream badge), timestamp, performed_by
- Click **View Changes** → DiffModal opens
- Left panel shows `old_data` (the phone number before)
- Right panel shows `new_data` (the phone number after)
- Changed fields are highlighted

**Access control:** Only admins can see this page. Doctors, receptionists, patients → redirected or get empty results (RLS blocks all).

---

### F-10.4 Audit Trigger Coverage

The following tables are audited (trigger fires on INSERT/UPDATE/DELETE):

| Table | Verified by |
|---|---|
| `patients` | Edit a patient → check audit_log |
| `medical_records` | Add a record → check audit_log |
| `prescriptions` | Issue prescription → check audit_log |
| `bills` | Create bill → check audit_log |
| `payments` | Record payment → check audit_log |
| `appointments` | Update status → check audit_log |

---

## Phase 11 — Billing & Payments

---

### F-11.1 Create Bill

**What it is:** Creates an itemised bill for a patient, generates a unique invoice number, and sends a billing alert email.

**How to test:**
1. Log in as admin or receptionist → `/admin/billing` → **Create Bill**
2. Search and select a patient
3. Add 2+ bill items (description, quantity, unit price)
4. Watch grand total auto-calculate
5. Set due date → Submit

**What to expect:**
- `bills` row with `invoice_number=INV-YYYYMMDD-XXXX`, `status=pending`
- `bill_items` rows created with correct totals
- Mailpit: `Billing Alert` email with amount and due date
- Interaction row created

---

### F-11.2 Record Payment

**What it is:** Records a payment against a bill. Updates paid amount and recalculates status.

**How to test:**
1. Open a bill at `/admin/billing/[id]`
2. Click **Record Payment**
3. Enter an amount **less than** the total (e.g., 600 of 1000)
4. Select payment method (UPI), add reference number
5. Submit

**What to expect:**
- `payments` row created
- `bills.paid_amount` = 600
- `bills.status` = `partial`
- Payment shows in the payment history table

6. Record another payment for the remaining 400

**What to expect:**
- `bills.paid_amount` = 1000
- `bills.status` = `paid`
- Mailpit: payment confirmation email

**Overpayment test:** Enter 2000 for a 1000 bill → **Expect:** `422 Amount exceeds remaining balance`

---

### F-11.3 Download Invoice PDF

**What it is:** Generates a styled PDF invoice with itemised table, payment history, and outstanding balance.

**How to test:**
1. Go to `/admin/billing/[id]`
2. Click **Download Invoice PDF**

**What to expect:**
- PDF opens/downloads immediately
- Contains: MediCRM header, invoice number, patient name, itemised table with quantities + unit prices + totals
- Payment history section (if partial payments made)
- Balance due shown in **rose** if still outstanding, or in **green** if paid
- Footer with clinic info

---

### F-11.4 Overdue Bills

**What it is:** Bills past their `due_date` with `status ≠ paid` should be visually flagged.

**How to test:**

```sql
-- Manually set a bill's due_date to yesterday
UPDATE public.bills SET due_date = CURRENT_DATE - 1
WHERE status = 'pending' LIMIT 1;
```

1. Refresh `/admin/billing`

**What to expect:**
- That bill row has a **rose left border**
- Status badge shows `overdue`

---

### F-11.5 Bill Status Transition Logic

| `paid_amount` | `total_amount` | Expected `status` |
|---|---|---|
| 0 | 1000 | `pending` |
| 400 | 1000 | `partial` |
| 1000 | 1000 | `paid` |
| past due date, not paid | — | `overdue` |

---

## Phase 12 — Dashboards & Analytics

---

### F-12.1 Admin Dashboard

**How to test:** Log in as admin → `/admin`

**What to expect:**
- **4 KPI cards:** Active Patients, Today's Appointments, Revenue This Month, Open Complaints — all populated with real data
- **BarChart:** Patient visits per day (last 30 days)
- **LineChart:** Revenue per month (last 6 months)
- **PieChart (donut):** Satisfaction rating distribution
- **Today's Appointments list:** Updates in real-time (Supabase Realtime active)
- **Recent Interactions feed:** Last 5 interactions across all patients

**Realtime test:** Book a new appointment → Today's Appointments list updates without page refresh

---

### F-12.2 Doctor Dashboard

**How to test:** Log in as doctor → `/doctor`

**What to expect:**
- Today's appointments (own only)
- Pending follow-ups count + next 5 listed with dates
- Referrals awaiting action count
- Own satisfaction average (from feedback table)
- Quick action buttons: New Prescription, Create Follow-up, Create Referral

---

### F-12.3 Receptionist Dashboard

**How to test:** Log in as receptionist → `/receptionist`

**What to expect:**
- Today's full appointment list with **Check-in** action buttons
- Pending bills count
- Overdue bills count (rose badge if > 0)
- Quick actions: Book Appointment, Walk-in, Create Bill

---

### F-12.4 Patient Dashboard

**How to test:** Log in as patient → `/patient`

**What to expect:**
- **Next Appointment card:** date, time, doctor name (or "No upcoming appointments")
- **Active Prescriptions count**
- **Outstanding Balance** (sum of unpaid bills)
- **Interaction Timeline:** last 5 events
- Quick links: View Prescriptions, View Bills, View Health Records

---

### F-12.5 Analytics Dashboard (Admin only)

**How to test:** Log in as admin → `/admin/analytics`

**What to expect:**
- **Patient Retention Rate** stat (% who returned within 90 days)
- **Follow-up Completion Rate BarChart** (completed vs missed per month)
- **Churn Risk List:** patients with no visit in 90+ days, each with a **Book Appointment** button
- **Patient Engagement Score per Doctor** (horizontal bar chart)
- **Doctor Performance Table:** sortable by appointments, ratings, completion rate
- **Revenue Forecast LineChart:** 6 months solid line + 3 months dashed peach projection
- **Visit Trend stacked BarChart:** by appointment type (scheduled, walk_in, emergency)

---

## Feature Cross-Check: End-to-End Patient Journey

Run this full flow to verify everything works together:

```
1. Admin creates a patient (RegisterPatientModal + EmergencyProfileModal)
2. Receptionist books appointment → email fires (Mailpit) + interaction logged
3. Doctor logs in → sees appointment on their dashboard
4. Doctor opens patient profile → checks allergies via EmergencyBanner
5. Doctor issues prescription → email fires (Mailpit) + PDF downloadable
6. Doctor completes appointment → feedback request email fires (Mailpit)
7. Patient opens feedback link → submits 5-star rating
8. Receptionist creates a bill → billing_alert email fires (Mailpit)
9. Receptionist records full payment → bill status → paid
10. Admin checks audit log → sees all DB changes with diffs
11. Admin checks analytics → all charts populated with real data
12. Patient logs in → sees completed appointment, prescription, paid bill, interactions
```

**Everything working correctly = all 12 steps succeed without errors.**
