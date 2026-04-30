Here it is:

---

# prompts.md — Healthcare CRM (Kiro IDE)

---

## Prompt 1 — Project Setup

```
Initialize a new Next.js 15 project with the following configuration:

- TypeScript strict mode enabled
- Tailwind CSS configured
- shadcn/ui initialized with the following components pre-installed: button, input, label, card, dialog, dropdown-menu, select, table, tabs, badge, avatar, toast, sheet, popover, calendar, textarea, separator
- Supabase JS client installed and configured via environment variables
- @react-pdf/renderer installed
- Recharts installed
- Resend SDK installed
- react-hook-form + zod installed for form validation

Folder structure:
app/
  (auth)/login/
  (dashboard)/
    admin/
    doctor/
    receptionist/
    patient/
components/
  ui/         ← shadcn components
  shared/     ← reusable custom components
  modules/    ← feature-specific components
lib/
  supabase/
    client.ts
    server.ts
  utils.ts
  constants.ts
hooks/
types/
  database.types.ts
  index.ts

Environment variables needed:
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
RESEND_API_KEY
MSG91_API_KEY
MSG91_SENDER_ID

Design system — apply these CSS variables globally in globals.css:
--deep-night: #030029
--navy: #162147
--cream: #F3F4D7
--peach: #E09E80
--rose: #C76668

Default background: --deep-night
Default text: --cream
Primary accent: --peach
Danger/alert: --rose
Card/surface background: --navy

Font pairing:
- Display: 'Playfair Display' (headings)
- Body: 'DM Sans' (UI text)
Import both from Google Fonts in layout.tsx.

Apply the color system and fonts globally. All shadcn components should be themed to match — dark navy cards, cream text, peach accents, rose for destructive actions.
```

---

## Prompt 2 — Supabase Schema

```
Create the complete Supabase schema for a Healthcare CRM. Run this as a SQL migration in Supabase.

Tables to create:

1. profiles
   - id (uuid, references auth.users, PK)
   - full_name (text)
   - email (text)
   - phone (text)
   - role (enum: admin, doctor, receptionist, patient)
   - avatar_url (text)
   - created_at (timestamptz)

2. patients
   - id (uuid, PK)
   - profile_id (uuid, references profiles)
   - date_of_birth (date)
   - gender (enum: male, female, other)
   - address (text)
   - occupation (text)
   - registration_date (date)
   - status (enum: active, inactive, deceased)
   - created_at (timestamptz)

3. emergency_profiles
   - id (uuid, PK)
   - patient_id (uuid, references patients)
   - blood_group (text)
   - allergies (text[])
   - critical_conditions (text[])
   - emergency_contact_name (text)
   - emergency_contact_phone (text)
   - emergency_contact_relation (text)
   - updated_at (timestamptz)

4. doctors
   - id (uuid, PK)
   - profile_id (uuid, references profiles)
   - specialization (text)
   - qualification (text)
   - experience_years (integer)
   - consultation_fee (numeric)
   - bio (text)
   - is_active (boolean)
   - created_at (timestamptz)

5. doctor_schedules
   - id (uuid, PK)
   - doctor_id (uuid, references doctors)
   - day_of_week (integer, 0–6)
   - start_time (time)
   - end_time (time)
   - slot_duration_minutes (integer, default 20)
   - buffer_minutes (integer, default 5)
   - max_emergency_slots (integer, default 2)
   - is_active (boolean)

6. appointments
   - id (uuid, PK)
   - patient_id (uuid, references patients)
   - doctor_id (uuid, references doctors)
   - scheduled_at (timestamptz)
   - end_at (timestamptz)
   - type (enum: scheduled, walk_in, emergency, follow_up)
   - status (enum: pending, confirmed, completed, cancelled, no_show)
   - priority (enum: normal, urgent, critical)
   - reason (text)
   - notes (text)
   - created_by (uuid, references profiles)
   - created_at (timestamptz)

7. medical_records
   - id (uuid, PK)
   - patient_id (uuid, references patients)
   - doctor_id (uuid, references doctors)
   - appointment_id (uuid, references appointments)
   - record_type (enum: diagnosis, lab_result, imaging, surgery, general)
   - title (text)
   - description (text)
   - file_url (text)
   - created_at (timestamptz)

8. prescriptions
   - id (uuid, PK)
   - patient_id (uuid, references patients)
   - doctor_id (uuid, references doctors)
   - appointment_id (uuid, references appointments)
   - diagnosis (text)
   - notes (text)
   - valid_until (date)
   - status (enum: active, expired, cancelled)
   - created_at (timestamptz)

9. prescription_items
   - id (uuid, PK)
   - prescription_id (uuid, references prescriptions)
   - medicine_name (text)
   - dosage (text)
   - frequency (text)
   - duration (text)
   - instructions (text)

10. follow_ups
    - id (uuid, PK)
    - patient_id (uuid, references patients)
    - doctor_id (uuid, references doctors)
    - appointment_id (uuid, references appointments)
    - scheduled_date (date)
    - reason (text)
    - status (enum: pending, completed, missed, cancelled)
    - reminder_sent (boolean, default false)
    - created_by (uuid, references profiles)
    - created_at (timestamptz)

11. referrals
    - id (uuid, PK)
    - patient_id (uuid, references patients)
    - referring_doctor_id (uuid, references doctors)
    - referred_to_doctor_id (uuid, references doctors)
    - reason (text)
    - notes (text)
    - status (enum: pending, accepted, completed, rejected)
    - referred_at (timestamptz)
    - resolved_at (timestamptz)

12. interactions
    - id (uuid, PK)
    - patient_id (uuid, references patients)
    - type (enum: visit, call, sms, email, reminder, prescription, feedback, billing, referral)
    - title (text)
    - description (text)
    - triggered_by (uuid, references profiles)
    - created_at (timestamptz)

13. notifications
    - id (uuid, PK)
    - patient_id (uuid, references patients)
    - channel (enum: email, sms, in_app)
    - type (enum: appointment_confirmation, appointment_reminder, prescription_issued, follow_up_reminder, billing_alert, general)
    - subject (text)
    - body (text)
    - status (enum: pending, sent, failed)
    - sent_at (timestamptz)
    - created_at (timestamptz)

14. feedback
    - id (uuid, PK)
    - patient_id (uuid, references patients)
    - doctor_id (uuid, references doctors)
    - appointment_id (uuid, references appointments)
    - rating (integer, 1–5)
    - comment (text)
    - complaint (text)
    - complaint_status (enum: none, open, resolved)
    - complaint_assigned_to (uuid, references profiles)
    - created_at (timestamptz)

15. bills
    - id (uuid, PK)
    - patient_id (uuid, references patients)
    - appointment_id (uuid, references appointments)
    - total_amount (numeric)
    - paid_amount (numeric, default 0)
    - status (enum: pending, partial, paid, overdue)
    - due_date (date)
    - notes (text)
    - created_at (timestamptz)

16. bill_items
    - id (uuid, PK)
    - bill_id (uuid, references bills)
    - description (text)
    - quantity (integer)
    - unit_price (numeric)
    - total (numeric)

17. payments
    - id (uuid, PK)
    - bill_id (uuid, references bills)
    - patient_id (uuid, references patients)
    - amount (numeric)
    - method (enum: cash, card, upi, insurance, other)
    - reference_number (text)
    - paid_at (timestamptz)
    - recorded_by (uuid, references profiles)

18. audit_logs
    - id (uuid, PK)
    - table_name (text)
    - record_id (uuid)
    - action (enum: INSERT, UPDATE, DELETE)
    - old_data (jsonb)
    - new_data (jsonb)
    - performed_by (uuid, references profiles)
    - performed_at (timestamptz)
    - ip_address (text)

After creating all tables:

1. Enable RLS on every single table.

2. Write RLS policies:
   - Admins can SELECT, INSERT, UPDATE, DELETE on all tables
   - Doctors can SELECT/UPDATE their own profile, SELECT/INSERT medical_records and prescriptions for their patients, SELECT appointments assigned to them
   - Receptionists can SELECT/INSERT/UPDATE appointments, bills, payments, patients. Cannot access medical_records or prescriptions.
   - Patients can SELECT only their own data across all tables. No INSERT/UPDATE except feedback.

3. Create a Postgres function audit_trigger_fn() that fires AFTER INSERT, UPDATE, DELETE on the following tables and inserts a row into audit_logs: patients, medical_records, prescriptions, bills, payments, appointments.

4. Attach that trigger to each of those tables.

5. Create a Postgres function get_patient_full_profile(patient_uuid uuid) that returns patient info joined with emergency_profile, latest appointment, and open follow_ups in one call.

Export all types from this schema into types/database.types.ts using the Supabase CLI: supabase gen types typescript --local
```

---

## Prompt 3 — Auth + RBAC

```
Build the complete authentication and role-based access control system.

Auth flow:
- Use Supabase Auth for login/logout
- On signup, a profile row is automatically created via a Postgres trigger on auth.users INSERT — the trigger inserts into public.profiles with the new user's id, email, and a default role of 'patient'
- Role is stored in the profiles table and also injected into the Supabase JWT as a custom claim using a Postgres function set_claim() — use the Supabase custom claims pattern

Middleware (middleware.ts):
- Protect all routes under /dashboard
- Read the user's role from the JWT custom claim
- Redirect to the correct dashboard based on role:
  admin → /dashboard/admin
  doctor → /dashboard/doctor
  receptionist → /dashboard/receptionist
  patient → /dashboard/patient
- If not logged in, redirect to /login

Login page (/app/(auth)/login):
- Clean, centered card layout
- Hospital name "MediCRM" as the heading in Playfair Display
- Email + Password fields
- Login button with peach (#E09E80) background
- Show toast on error
- On success, middleware handles redirect automatically
- No signup page needed — accounts are created by Admin only

Admin can create accounts:
- Build a CreateUserModal component (used in Prompt 4 and 5)
- Admin fills: full_name, email, phone, role, temporary password
- Uses Supabase Admin SDK (service role key) to create the user server-side via a Next.js API route POST /api/admin/create-user
- On creation, profile row is auto-populated via the trigger

Shared layout for all dashboard roles:
- Sidebar with role-specific navigation links
- Top bar with: search input, notification bell, user avatar + name + role
- Main content area
- Sidebar collapses to icon-only on smaller screens
- All colors follow Twilight Blossom palette

Role-specific sidebar links:
Admin: Dashboard, Patients, Doctors, Appointments, Billing, Feedback, Audit Log, Settings
Doctor: Dashboard, My Patients, Appointments, Prescriptions, Follow-ups, Referrals
Receptionist: Dashboard, Patients, Appointments, Billing
Patient: Dashboard, My Records, Prescriptions, Appointments, Billing

Create a useUser() hook that returns the current user's profile and role from Supabase session.
Create a useRole() hook that returns boolean helpers: isAdmin, isDoctor, isReceptionist, isPatient.
```

---

## Prompt 4 — Patient Module

```
Build the complete Patient Management module.

Pages to create under /dashboard/admin/patients and /dashboard/receptionist/patients:

1. Patient List Page
   - Full-width data table with columns: ID, Name, Age, Gender, Phone, Status (active/inactive badge), Registration Date, Actions
   - Search bar filtering by name or phone in real time (Supabase ilike query)
   - Filter dropdown: All / Active / Inactive
   - "Add Patient" button → opens RegisterPatientModal
   - Each row has a "View Profile" link → navigates to /patients/[id]

2. RegisterPatientModal
   Fields: full_name, email, phone, date_of_birth, gender, address, occupation
   - On submit: creates auth user via /api/admin/create-user with role=patient, then inserts into patients table
   - After patient creation, immediately opens EmergencyProfileModal for that patient

3. EmergencyProfileModal
   Fields: blood_group (dropdown: A+, A-, B+, B-, AB+, AB-, O+, O-), allergies (tag input — user types and presses Enter to add), critical_conditions (tag input), emergency_contact_name, emergency_contact_phone, emergency_contact_relation
   - Inserts or upserts into emergency_profiles table
   - This modal can also be opened from the patient profile page to edit

4. Patient Profile Page (/dashboard/[role]/patients/[id])
   Layout: Two-column
   Left column:
     - Avatar, name, age, gender, contact info, status badge
     - Emergency Profile card — blood group, allergies (red badges), critical conditions (rose badges), emergency contact
     - "Edit Emergency Profile" button → EmergencyProfileModal
   Right column — Tabs:
     - Overview: registration date, total visits, last appointment, open follow-ups count, outstanding balance
     - Appointments: list of all appointments (date, doctor, type, status)
     - Medical Records: list of records (type badge, title, date, view file link)
     - Prescriptions: list of prescriptions (date, doctor, status badge, download button)
     - Billing: list of bills (amount, paid, status badge)
     - Interaction Timeline: chronological list of all interactions (from interactions table) — each entry shows type icon, title, description, timestamp

All data fetched via Supabase using get_patient_full_profile() RPC for the profile, and separate queries for each tab.

Doctors can view patient profiles for their assigned patients only (enforced by RLS).
Receptionists can view patient list and profile but tabs for Medical Records and Prescriptions are hidden.
```

---

## Prompt 5 — Doctor Module

```
Build the complete Doctor Management module.

Pages under /dashboard/admin/doctors:

1. Doctor List Page
   - Card grid layout (not table) — each card shows: avatar, name, specialization, experience, consultation fee, active/inactive badge, "View Profile" button
   - "Add Doctor" button → opens AddDoctorModal

2. AddDoctorModal
   Fields: full_name, email, phone, specialization, qualification, experience_years, consultation_fee, bio
   - Creates auth user via /api/admin/create-user with role=doctor
   - Inserts into doctors table linked to the new profile

3. Doctor Profile Page (/dashboard/admin/doctors/[id])
   Left column:
   - Avatar, name, specialization, qualification, experience, fee, bio
   - Toggle active/inactive

   Right column — Tabs:
   - Schedule: visual weekly grid showing availability — each day shows time slots. "Edit Schedule" button → opens ScheduleModal
   - Appointments: upcoming and past appointments for this doctor (date, patient name, type, status)
   - Patients: list of unique patients this doctor has seen
   - Referrals: referrals sent and received by this doctor

4. ScheduleModal
   For each day of the week (Mon–Sun):
   - Toggle: available / unavailable
   - If available: start_time, end_time, slot_duration_minutes (default 20), buffer_minutes (default 5), max_emergency_slots (default 2)
   - Upserts into doctor_schedules table

5. Doctor's own dashboard (/dashboard/doctor)
   - Today's appointment list with patient names, times, type badges
   - Quick stats: total patients this week, pending follow-ups, referrals awaiting action
   - Upcoming follow-ups list

Build a getDoctorAvailableSlots(doctor_id, date) utility function in lib/utils.ts:
- Queries doctor_schedules for that day of week
- Queries appointments for that date to find booked slots
- Returns array of available time slots (start_time strings) after accounting for buffer time and booked slots
- This function will be used in the Appointment module
```

---

## Prompt 6 — Appointment Module

```
Build the complete Appointment Management module.

Pages:

1. Appointment List Page (/dashboard/[role]/appointments)
   - Table: Patient, Doctor, Date & Time, Type (badge), Status (badge), Priority (badge), Actions
   - Filter bar: status filter, doctor filter, date range picker, type filter
   - "Book Appointment" button → BookAppointmentModal
   - Each row: "View Details" button → AppointmentDetailSheet (slide-in panel)
   - Color coded priority: normal=default, urgent=peach, critical=rose

2. BookAppointmentModal
   Fields:
   - Patient search (live search from patients table)
   - Doctor select (dropdown)
   - Type: scheduled / walk_in / emergency / follow_up
   - Date picker (only shows days doctor is available per doctor_schedules)
   - Time slot picker — calls getDoctorAvailableSlots() and shows available slots as buttons — booked slots are greyed out
   - Priority: normal / urgent / critical
   - Reason (textarea)
   - Notes (textarea)
   On submit:
   - Inserts into appointments table
   - Inserts an interaction row: type=visit, title="Appointment booked", description includes doctor name and time
   - Triggers notification (call notifyPatient() — implemented in Prompt 9)

3. AppointmentDetailSheet (shadcn Sheet component)
   Shows: all appointment fields, patient emergency profile summary (blood group + allergies), option to:
   - Mark as confirmed / completed / no_show / cancelled (status update)
   - Reschedule → opens RescheduleModal
   - Cancel with reason
   - Add notes

4. RescheduleModal
   - Same slot picker as booking
   - Updates appointment record
   - Triggers reschedule notification to patient

5. Calendar View toggle on Appointment List Page
   - Monthly calendar grid
   - Each day shows count of appointments as a badge
   - Clicking a day filters the table to that day

6. Walk-in flow:
   - "Walk-in" button separate from "Book Appointment"
   - Simpler modal: patient search, doctor select (only doctors available right now based on current time), reason
   - Sets type=walk_in, status=confirmed immediately

Doctors see only their own appointments. Receptionists and Admins see all.
```

---

## Prompt 7 — Medical Records + Prescriptions + Emergency Profile

```
Build the Medical Records and Prescription Management modules.

Medical Records:

1. Add Record (accessible from Patient Profile → Medical Records tab)
   - AddRecordModal: record_type (dropdown), title, description, file upload (PDF/image → Supabase Storage under /medical-records/[patient_id]/)
   - On upload: inserts into medical_records, inserts interaction row type=visit with title "Medical record added"
   - Doctors only can add records. Admin can view all. Receptionists cannot access.

2. Record display in Patient Profile tab:
   - Each record: type badge (color coded — diagnosis=peach, lab_result=rose, imaging=navy), title, date, doctor name, "View File" button (opens Supabase Storage URL in new tab)

Prescriptions:

1. Create Prescription Page (/dashboard/doctor/prescriptions/new)
   - Patient search
   - Linked appointment select (optional)
   - Diagnosis field
   - Dynamic prescription items — "Add Medicine" button adds a row with: medicine_name, dosage, frequency, duration, instructions. Rows can be deleted.
   - Valid until date
   - Notes
   - On submit: inserts into prescriptions + prescription_items tables
   - Automatically calls notifyPatient() with type=prescription_issued
   - Inserts interaction row: type=prescription, title="Prescription issued"

2. Prescription List (/dashboard/doctor/prescriptions)
   - Table: patient, diagnosis, date, valid_until, status badge, "View" and "Download PDF" buttons

3. Prescription Detail + PDF Download
   - View page showing all prescription details and items in a clean layout
   - "Download PDF" button — uses @react-pdf/renderer to generate a PDF with:
     Hospital name "MediCRM" as header
     Patient name, DOB, date
     Doctor name, specialization
     Diagnosis
     Table of medicines: name | dosage | frequency | duration | instructions
     Notes
     Doctor signature line
     Footer with "Valid until [date]"
   - PDF styled with Twilight Blossom colors — navy header, cream background, peach accents

4. Emergency Profile surfacing:
   - On the prescription creation page, show a compact emergency banner at the top if the selected patient has allergies — red badge list of allergies so the doctor is immediately warned before prescribing
```

---

## Prompt 8 — Follow-up + Referral System

```
Build the Follow-up and Referral Tracking modules.

Follow-ups:

1. Follow-up List (/dashboard/doctor/follow-ups and /dashboard/admin/follow-ups)
   - Table: Patient, Doctor, Scheduled Date, Reason, Status badge, Reminder Sent badge, Actions
   - Filter: status (pending/completed/missed/cancelled), date range
   - "Create Follow-up" button → CreateFollowUpModal

2. CreateFollowUpModal
   - Patient search
   - Doctor select
   - Linked appointment select (optional)
   - Scheduled date
   - Reason
   - On submit: inserts into follow_ups table, inserts interaction row type=reminder with title "Follow-up scheduled"

3. Follow-up status management:
   - "Mark Complete" and "Mark Missed" action buttons on each row
   - Missed follow-ups display with a rose-colored row highlight

4. Automated reminder logic:
   - Create a Next.js API route GET /api/cron/follow-up-reminders
   - Queries follow_ups where scheduled_date = tomorrow AND status = pending AND reminder_sent = false
   - For each result: calls notifyPatient() with type=follow_up_reminder, updates reminder_sent=true
   - This route is designed to be called by a daily cron job (Vercel Cron or Supabase pg_cron)
   - Add vercel.json with cron config: { "crons": [{ "path": "/api/cron/follow-up-reminders", "schedule": "0 9 * * *" }] }

5. Appointment reminder cron:
   - Similarly create GET /api/cron/appointment-reminders
   - Queries appointments where scheduled_at is between now+23h and now+25h AND status = confirmed
   - Calls notifyPatient() for each with type=appointment_reminder

Referrals:

1. Referral List (/dashboard/doctor/referrals)
   - Two tabs: "Sent" and "Received"
   - Table: Patient, Referring Doctor, Referred To Doctor, Reason, Status badge, Date, Actions

2. CreateReferralModal (accessible from Patient Profile and Doctor Dashboard)
   - Patient (pre-filled if opened from patient profile)
   - Referred to Doctor select (shows all doctors with specialization)
   - Reason
   - Notes
   - On submit: inserts into referrals, inserts interaction row type=referral with title "Referred to Dr. [name]"

3. Referral status actions:
   - Receiving doctor can: Accept / Reject referral
   - Admin can: Mark as Completed
   - Status updates reflected in both Sent and Received tabs
```

---

## Prompt 9 — Patient Interaction Hub + Notifications

```
Build the unified Patient Interaction Hub and the full Notification system.

Notification Service (lib/notifications.ts):

Create a single notifyPatient() function with this signature:
notifyPatient({ patient_id, type, data })

Where type is one of: appointment_confirmation, appointment_reminder, prescription_issued, follow_up_reminder, billing_alert, general

The function:
1. Fetches patient profile (email + phone) from Supabase using service role client
2. Sends email via Resend SDK to the patient's email
3. Sends SMS via MSG91 API to the patient's phone (POST to https://api.msg91.com/api/v5/flow/)
4. Inserts a row into notifications table with channel=email status and channel=sms status separately
5. Inserts an interaction row for the patient with the appropriate type and description

Email templates using React Email (in emails/ folder):
Create these templates:
- AppointmentConfirmationEmail.tsx — appointment date, time, doctor name, reason
- AppointmentReminderEmail.tsx — reminder 24 hours before
- PrescriptionIssuedEmail.tsx — doctor name, diagnosis, download link
- FollowUpReminderEmail.tsx — scheduled date, doctor name, reason
- BillingAlertEmail.tsx — amount due, due date, bill reference

All templates styled with Twilight Blossom: navy background (#162147), cream text (#F3F4D7), peach CTA buttons (#E09E80).

MSG91 SMS templates:
- Short message strings for each notification type
- Configurable via constants.ts

Interaction Hub UI:

1. On every Patient Profile page, the "Interaction Timeline" tab shows all rows from the interactions table for that patient, ordered by created_at DESC.

Each interaction entry displays as a vertical timeline:
- Left: colored icon based on type (visit=peach, prescription=rose, reminder=navy, billing=cream, referral=peach, feedback=rose)
- Right: title (bold), description, triggered_by name, relative timestamp ("2 hours ago", "3 days ago")

2. Notification Log (/dashboard/admin/notifications)
   - Table of all notifications: patient name, channel badge (email/sms/in_app), type, subject, status badge (sent/failed/pending), sent_at
   - Filter by channel, status, date range

3. In-app notification bell (top bar):
   - Shows count of unread in_app notifications for the current user
   - Dropdown shows last 10 notifications with title, type, time
   - "Mark all read" button
   - Uses Supabase Realtime subscription on notifications table filtered by patient_id or triggered_by
```

---

## Prompt 10 — Feedback + Audit Trail

```
Build the Patient Feedback module and the Audit Trail viewer.

Feedback Module:

1. Post-visit feedback flow:
   - After an appointment is marked as completed, the system automatically sends a feedback request email to the patient via notifyPatient() with type=general and a link to /feedback/[appointment_id]
   - Public feedback page (/feedback/[appointment_id]) — no login required for patients:
     - Shows doctor name and appointment date
     - Star rating (1–5) — large interactive stars
     - Comment textarea: "Tell us about your experience"
     - Complaint textarea (optional): "Do you have a complaint to raise?"
     - Submit button
     - On submit: inserts into feedback table, if complaint is non-empty sets complaint_status=open and inserts an interaction row type=feedback

2. Feedback List (/dashboard/admin/feedback)
   - Table: Patient, Doctor, Rating (stars), Comment preview, Complaint Status badge, Date, Actions
   - Filter: rating range, complaint_status, doctor, date range
   - Average satisfaction score shown at top as a large stat

3. Complaint Management:
   - Complaints with status=open shown highlighted in rose
   - "Assign to" dropdown → assigns complaint_assigned_to to an admin profile
   - Assigned admin can mark as resolved
   - On resolution: complaint_status=resolved, interaction row inserted type=feedback title="Complaint resolved"

4. Satisfaction Trend Chart:
   - Line chart (Recharts) on /dashboard/admin/feedback showing average rating per month over last 12 months
   - Displayed above the complaints table

Audit Trail:

1. Audit Log Viewer (/dashboard/admin/audit-log)
   - Table: Timestamp, Table Name, Action badge (INSERT=peach, UPDATE=cream, DELETE=rose), Record ID, Performed By, Old Data, New Data
   - "View Changes" button on UPDATE rows → opens a diff modal showing old_data vs new_data side by side as JSON
   - Filter: table_name, action, date range, performed_by

2. The audit_trigger_fn() Postgres function (created in Prompt 2) automatically populates this. No app-layer code needed for insertion. Just the viewer here.

3. Audit log is read-only — no edit or delete actions available to anyone including admin.
```

---

## Prompt 11 — Billing + Payments

```
Build the complete Billing and Payment Management module.

Pages:

1. Billing List (/dashboard/admin/billing and /dashboard/receptionist/billing)
   - Table: Bill ID, Patient, Appointment Date, Total Amount, Paid Amount, Balance Due, Status badge (paid=green, partial=peach, pending=cream, overdue=rose), Due Date, Actions
   - Filter: status, date range, patient search
   - Overdue bills (due_date < today AND status != paid) highlighted with rose left border
   - "Create Bill" button → CreateBillModal
   - Summary stats at top: Total Revenue, Pending Amount, Overdue Amount, Paid Today

2. CreateBillModal
   - Patient search
   - Linked appointment select (optional)
   - Dynamic bill items: "Add Item" button adds row with description, quantity, unit_price — total auto-calculated
   - Due date picker
   - Notes
   - On submit: inserts into bills + bill_items, inserts interaction row type=billing title="Bill generated: ₹[amount]"
   - Calls notifyPatient() with type=billing_alert

3. Bill Detail Page (/dashboard/[role]/billing/[id])
   - Left: Patient info card, appointment reference
   - Center: Itemized invoice table (description, qty, unit price, total)
   - Right: Payment summary — total, paid, balance
   - Payment History: list of payments made (amount, method, date, recorded by)
   - "Record Payment" button → RecordPaymentModal
   - "Download Invoice PDF" button

4. RecordPaymentModal
   - Amount (cannot exceed remaining balance — validated)
   - Payment method: cash / card / upi / insurance / other
   - Reference number (optional, for card/upi)
   - On submit: inserts into payments, updates bills.paid_amount and recalculates status:
     if paid_amount >= total_amount → status=paid
     if paid_amount > 0 → status=partial
   - Inserts interaction row type=billing title="Payment received: ₹[amount]"
   - If status becomes paid: sends billing_alert notification confirming payment

5. Invoice PDF (using @react-pdf/renderer):
   - Header: MediCRM logo text, hospital address
   - Invoice number, date, due date
   - Patient details
   - Itemized table with totals
   - Payment history section
   - Balance due (highlighted in rose if outstanding)
   - Footer: "Thank you for choosing MediCRM"

6. Patient billing view (/dashboard/patient/billing):
   - Patient sees only their own bills
   - Same table but read-only, no "Create Bill" or "Record Payment"
   - Download invoice available
```

---

## Prompt 12 — Dashboard + Analytics

```
Build the main dashboards for each role and the full Analytics module.

Admin Dashboard (/dashboard/admin):

Top stat cards (4 in a row):
- Total Active Patients (count from patients where status=active)
- Today's Appointments (count from appointments where date=today)
- Revenue This Month (sum of payments.amount this month)
- Open Complaints (count from feedback where complaint_status=open)

Second row — 3 charts side by side:
1. Patient Visits Bar Chart (Recharts BarChart)
   - X axis: last 6 months
   - Bars: appointments count per month
   - Color: peach bars on navy background

2. Revenue Line Chart (Recharts LineChart)
   - X axis: last 6 months
   - Line: total payments per month
   - Color: rose line, cream dots

3. Satisfaction Donut Chart (Recharts PieChart)
   - Segments: 5★ / 4★ / 3★ / 2★ / 1★ from feedback table
   - Colors: peach gradient shades, rose for 1★
   - Center text: average rating

Third row — 2 panels:
1. Today's Appointment List — table with patient name, doctor, time, type badge, status badge (live via Supabase Realtime)
2. Recent Interactions Feed — last 10 interaction rows across all patients, chronological

Analytics Page (/dashboard/admin/analytics):

CRM Metrics section:
1. Patient Retention Rate
   - Patients who had more than 1 appointment in the last 6 months / total patients × 100
   - Display as a large percentage with a trend arrow vs previous 6 months

2. Follow-up Completion Rate
   - follow_ups where status=completed / total follow_ups in date range × 100
   - Bar chart by month

3. Churn Risk List
   - Patients whose last appointment was more than 90 days ago and have no upcoming appointments
   - Table: patient name, last visit date, days since last visit, "Book Appointment" quick action button
   - Sorted by days since last visit descending

4. Patient Engagement Score per Doctor
   - For each doctor: average follow-up completion rate + average satisfaction rating combined into a score
   - Horizontal bar chart sorted by score

5. Doctor Performance Table
   - Columns: Doctor, Total Patients, Avg Satisfaction, Appointments This Month, Follow-up Completion Rate, Referrals Sent
   - Sortable columns

6. Revenue Forecast
   - Simple linear projection based on last 6 months of revenue data
   - Line chart extending 3 months into the future with a dashed projection line in peach

7. Visit Trend by Appointment Type
   - Stacked bar chart: scheduled vs walk_in vs emergency vs follow_up per month

Doctor Dashboard (/dashboard/doctor):
- Today's appointments list (patient name, time, type, priority badge)
- Pending follow-ups count + list of next 5 due
- Referrals awaiting action (status=pending in received tab)
- My patient satisfaction average (from feedback for this doctor)
- Quick actions: New Prescription, Create Follow-up, Create Referral

Receptionist Dashboard (/dashboard/receptionist):
- Today's appointments (full list with check-in actions)
- Pending bills count + overdue count
- Quick actions: Book Appointment, Walk-in, Create Bill

Patient Dashboard (/dashboard/patient):
- Next upcoming appointment card (date, doctor, time, type)
- Active prescriptions count
- Outstanding balance
- Recent interaction timeline (last 5 entries)
- Quick links: Book Appointment, View Prescriptions, Pay Bill

All dashboards use Supabase Realtime subscriptions on appointments table so today's list updates live without refresh.
All charts use Recharts with Twilight Blossom colors.
All data fetched server-side where possible using Next.js 15 server components for initial load, client-side Realtime for live updates.
```

---

