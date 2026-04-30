# Requirements: Healthcare CRM (MediCRM)

## 1. Introduction

MediCRM is a full-stack Healthcare CRM web application that manages the complete patient lifecycle — from registration through appointments, medical records, prescriptions, billing, follow-ups, and referrals. The system serves four distinct user roles (Admin, Doctor, Receptionist, Patient) with strictly enforced access boundaries at both the application and database layers.

**Tech Stack (fixed):** Next.js 15 + React 19 + TypeScript + Tailwind CSS + shadcn/ui + Supabase (Auth, DB, Storage, Realtime) + Resend + MSG91 + @react-pdf/renderer + Recharts

**Design System (fixed):** Twilight Blossom palette — `#030029` (deep-night) · `#162147` (navy) · `#F3F4D7` (cream) · `#E09E80` (peach) · `#C76668` (rose). Fonts: Playfair Display (headings), DM Sans (body).

---

## 2. Glossary

| Term | Definition |
|------|-----------|
| Patient | A registered individual receiving medical care |
| Doctor | A licensed medical professional with a profile and schedule |
| Receptionist | Staff member managing appointments and billing |
| Admin | System administrator with full access |
| Appointment | A scheduled or walk-in visit between a patient and doctor |
| Prescription | A doctor-issued medication plan linked to a patient |
| Follow-up | A scheduled return visit after treatment |
| Referral | A patient handoff from one doctor to another |
| Interaction | A chronological event in a patient's communication timeline |
| Notification | An email, SMS, or in-app message sent to a patient |
| Bill | An itemized invoice for services rendered |
| Emergency Profile | Critical medical info (blood group, allergies, emergency contact) |
| Audit Log | An immutable record of every sensitive data change |
| RLS | Row-Level Security — Postgres-enforced data isolation |
| JWT | JSON Web Token carrying the user's role as a custom claim |

---

## 3. Roles & Access

| Role | Access Summary |
|------|---------------|
| **Admin** | Full CRUD on all modules. Creates user accounts. Views audit logs and analytics. |
| **Doctor** | Own schedule, assigned patients, prescriptions, follow-ups, referrals. No billing write access. |
| **Receptionist** | Appointments + billing only. Cannot access medical records or prescriptions. |
| **Patient** | Self-service portal — own records, prescriptions, appointments, billing. Read-only except feedback. |

---

## 4. Functional Requirements

### 4.1 Authentication & RBAC

**REQ-AUTH-1:** The system SHALL use Supabase Auth for email/password login and logout.

**REQ-AUTH-2:** On new user creation, a Postgres trigger SHALL automatically insert a row into `profiles` with the user's id, email, and role.

**REQ-AUTH-3:** The user's role SHALL be injected into the Supabase JWT as a custom claim via `custom_access_token_hook`.

**REQ-AUTH-4:** Middleware SHALL protect all `/dashboard/**` routes, read the JWT role claim, and redirect to the correct role-specific dashboard.

**REQ-AUTH-5:** Unauthenticated requests to `/dashboard/**` SHALL redirect to `/login`.

**REQ-AUTH-6:** Only Admin SHALL be able to create new user accounts via `POST /api/admin/create-user` using the Supabase service role key.

**REQ-AUTH-7:** The login page SHALL display the hospital name "MediCRM" in Playfair Display, accept email + password, and show a toast on error.

**REQ-AUTH-8:** The system SHALL provide `useUser()` and `useRole()` hooks returning the current user's profile and boolean role helpers.

**User Story AUTH-1:** As an admin, I want to create accounts for doctors, receptionists, and patients, so that only authorised users can access the system.
- GIVEN I am logged in as admin, WHEN I submit the CreateUserModal with valid details, THEN a Supabase Auth user is created and a profile row is auto-populated.
- GIVEN the email already exists, WHEN I submit, THEN the system returns a 409 error and shows a toast.

**User Story AUTH-2:** As any user, I want to be redirected to my role-specific dashboard after login, so that I see only relevant modules.
- GIVEN I log in as a doctor, WHEN authentication succeeds, THEN middleware redirects me to `/dashboard/doctor`.

---

### 4.2 Patient Management

**REQ-PAT-1:** The system SHALL allow Admin and Receptionist to register new patients with: full_name, email, phone, date_of_birth, gender, address, occupation.

**REQ-PAT-2:** On patient registration, the system SHALL immediately prompt for emergency profile creation (blood group, allergies, critical conditions, emergency contact).

**REQ-PAT-3:** The system SHALL display a searchable, filterable patient list with columns: ID, Name, Age, Gender, Phone, Status, Registration Date.

**REQ-PAT-4:** Each patient SHALL have a profile page with two columns: personal info + emergency profile (left), and tabbed detail (right): Overview, Appointments, Medical Records, Prescriptions, Billing, Interaction Timeline.

**REQ-PAT-5:** Patient status SHALL support: `active`, `inactive`, `deceased`. Deletion SHALL be soft (status change only).

**REQ-PAT-6:** Doctors SHALL only view profiles of patients assigned to them (enforced by RLS).

**REQ-PAT-7:** Receptionists SHALL see patient list and profile but the Medical Records and Prescriptions tabs SHALL be hidden.

**User Story PAT-1:** As a receptionist, I want to register a new patient, so that I can track their visits and billing.
- GIVEN I submit the RegisterPatientModal with valid data, THEN a patient record is created and the EmergencyProfileModal opens automatically.
- GIVEN I submit with a duplicate email, THEN the system shows a validation error.

**User Story PAT-2:** As a doctor, I want to view a patient's full profile including emergency info, so that I can make informed treatment decisions.
- GIVEN I open a patient profile, THEN I see blood group, allergies (red badges), and critical conditions (rose badges) in the left column.

---

### 4.3 Doctor Management

**REQ-DOC-1:** The system SHALL allow Admin to create doctor profiles with: full_name, email, phone, specialization, qualification, experience_years, consultation_fee, bio.

**REQ-DOC-2:** The doctor list SHALL display as a card grid showing: avatar, name, specialization, experience, fee, active/inactive badge.

**REQ-DOC-3:** Each doctor profile page SHALL have tabs: Schedule, Appointments, Patients, Referrals.

**REQ-DOC-4:** Admin SHALL be able to toggle a doctor's `is_active` status.

**REQ-DOC-5:** The system SHALL provide a `getDoctorAvailableSlots(doctor_id, date)` utility that returns available time slots after accounting for existing appointments and buffer time.

**User Story DOC-1:** As an admin, I want to add a new doctor, so that they can be assigned appointments.
- GIVEN I submit AddDoctorModal with valid data, THEN a Supabase Auth user is created with role=doctor and a doctors row is inserted.

---

### 4.4 Doctor Schedule Management

**REQ-SCH-1:** Each doctor SHALL have a weekly schedule defined per day of week (0–6) with: start_time, end_time, slot_duration_minutes (default 20), buffer_minutes (default 5), max_emergency_slots (default 2).

**REQ-SCH-2:** The ScheduleModal SHALL allow toggling each day available/unavailable and configuring slot parameters.

**REQ-SCH-3:** Schedule data SHALL be upserted (not duplicated) per doctor per day.

**REQ-SCH-4:** The appointment booking flow SHALL only show dates on which the selected doctor has an active schedule.

**REQ-SCH-5:** Available time slots SHALL exclude already-booked slots and buffer windows.

**User Story SCH-1:** As a doctor, I want to set my weekly availability, so that patients can only book during my working hours.
- GIVEN I configure Monday 9:00–17:00 with 20-min slots and 5-min buffer, THEN the slot picker shows slots at 9:00, 9:25, 9:50, etc.
- GIVEN a slot is already booked, THEN it appears greyed out in the slot picker.

---

### 4.5 Appointment Management

**REQ-APT-1:** The system SHALL allow booking appointments with: patient, doctor, date, time slot, type (scheduled/walk_in/emergency/follow_up), priority (normal/urgent/critical), reason, notes.

**REQ-APT-2:** On booking, the system SHALL insert an `interactions` row (type=visit) and call `notifyPatient({ type: 'appointment_confirmation' })`.

**REQ-APT-3:** The appointment list SHALL support filters: status, doctor, date range, type.

**REQ-APT-4:** Each appointment row SHALL have a "View Details" action opening an `AppointmentDetailSheet` showing all fields plus patient emergency profile summary.

**REQ-APT-5:** From the detail sheet, authorised users SHALL be able to: mark confirmed/completed/no_show/cancelled, reschedule, add notes.

**REQ-APT-6:** Rescheduling SHALL trigger a reschedule notification to the patient.

**REQ-APT-7:** A walk-in flow SHALL exist as a separate simplified modal setting type=walk_in and status=confirmed immediately.

**REQ-APT-8:** A calendar view toggle SHALL show a monthly grid with appointment counts per day; clicking a day filters the table.

**REQ-APT-9:** Doctors SHALL see only their own appointments. Receptionists and Admins see all.

**REQ-APT-10:** Priority SHALL be colour-coded: normal=default, urgent=peach, critical=rose.

**User Story APT-1:** As a receptionist, I want to book an appointment for a patient, so that the doctor's schedule is managed accurately.
- GIVEN I select a doctor and date, THEN only available slots are shown as active buttons.
- GIVEN I submit the booking, THEN an appointment_confirmation email and SMS are sent to the patient.
- GIVEN the selected slot is already taken, THEN the system prevents double-booking.

**User Story APT-2:** As a doctor, I want to mark an appointment as completed, so that follow-ups and feedback requests are triggered.
- GIVEN I mark an appointment completed, THEN a feedback request email is sent to the patient.

---

### 4.6 Medical Records Management

**REQ-MED-1:** Doctors SHALL be able to add medical records to a patient profile with: record_type (diagnosis/lab_result/imaging/surgery/general), title, description, file upload.

**REQ-MED-2:** Files SHALL be uploaded to Supabase Storage under `/medical-records/[patient_id]/`.

**REQ-MED-3:** On record creation, an `interactions` row SHALL be inserted (type=visit, title="Medical record added").

**REQ-MED-4:** Record type badges SHALL be colour-coded: diagnosis=peach, lab_result=rose, imaging=navy.

**REQ-MED-5:** Receptionists SHALL have NO access to medical records.

**REQ-MED-6:** Patients SHALL be able to view (but not add) their own records.

**User Story MED-1:** As a doctor, I want to attach a lab result to a patient's profile, so that the full medical history is in one place.
- GIVEN I upload a PDF file, THEN it is stored in Supabase Storage and a "View File" link appears in the Medical Records tab.

---

### 4.7 Prescription Management

**REQ-PRE-1:** Doctors SHALL be able to create prescriptions with: patient, linked appointment (optional), diagnosis, notes, valid_until date, and dynamic medicine items (medicine_name, dosage, frequency, duration, instructions).

**REQ-PRE-2:** On prescription creation, the system SHALL call `notifyPatient({ type: 'prescription_issued' })` and insert an `interactions` row (type=prescription).

**REQ-PRE-3:** If the selected patient has allergies in their emergency profile, a warning banner SHALL be displayed at the top of the prescription creation page.

**REQ-PRE-4:** Prescriptions SHALL be downloadable as PDF generated by `@react-pdf/renderer` with: MediCRM header, patient/doctor info, diagnosis, medicine table, notes, signature line, valid_until footer.

**REQ-PRE-5:** PDF SHALL be styled with Twilight Blossom colours: navy header, cream background, peach accents.

**REQ-PRE-6:** Receptionists SHALL have NO access to prescriptions.

**User Story PRE-1:** As a doctor, I want to issue a digital prescription, so that the patient receives it immediately and can download it.
- GIVEN I submit a prescription with 3 medicine items, THEN all items are saved and a prescription_issued notification is sent.
- GIVEN the patient has a penicillin allergy, THEN a red allergy banner is shown before I can submit.

**User Story PRE-2:** As a patient, I want to download my prescription as a PDF, so that I can take it to a pharmacy.
- GIVEN I click "Download PDF" on a prescription, THEN a formatted PDF is generated and downloaded.

---

### 4.8 Follow-up & Reminder System

**REQ-FOL-1:** Doctors and Admins SHALL be able to create follow-ups with: patient, doctor, linked appointment (optional), scheduled_date, reason.

**REQ-FOL-2:** On follow-up creation, an `interactions` row SHALL be inserted (type=reminder, title="Follow-up scheduled").

**REQ-FOL-3:** Follow-up status SHALL support: pending, completed, missed, cancelled. Admin SHALL have a dedicated follow-ups list page at `/dashboard/admin/follow-ups` in addition to per-patient visibility in the patient profile Interaction Timeline tab.

**REQ-FOL-4:** Missed follow-ups SHALL be highlighted with a rose-coloured row.

**REQ-FOL-5:** A cron route `GET /api/cron/follow-up-reminders` SHALL run daily at 09:00, query follow-ups where scheduled_date = tomorrow AND status = pending AND reminder_sent = false, call `notifyPatient({ type: 'follow_up_reminder' })` for each, and set reminder_sent = true.

**REQ-FOL-6:** A cron route `GET /api/cron/appointment-reminders` SHALL run daily at 09:00, query appointments where scheduled_at is within the next 23–25 hours AND status = confirmed, and call `notifyPatient({ type: 'appointment_reminder' })` for each.

**REQ-FOL-7:** Both cron routes SHALL be configured in `vercel.json` with schedule `"0 9 * * *"`.

**User Story FOL-1:** As a doctor, I want to schedule a follow-up after treatment, so that the patient returns for a check-up.
- GIVEN I create a follow-up for next week, THEN the day before, the patient receives a follow_up_reminder email and SMS.
- GIVEN the follow-up date passes without completion, THEN the row is highlighted in rose.

---

### 4.9 Patient Interaction Hub & Notifications

**REQ-NOT-1:** The system SHALL provide a single `notifyPatient({ patient_id, type, data })` function in `lib/notifications.ts` that: fetches patient email + phone, sends email via Resend, sends SMS via MSG91, inserts notification rows (one per channel), and inserts an interaction row.

**REQ-NOT-2:** Notification types SHALL be: appointment_confirmation, appointment_reminder, prescription_issued, follow_up_reminder, billing_alert, general.

**REQ-NOT-3:** React Email templates SHALL exist for all 5 notification types, styled with Twilight Blossom: navy background, cream text, peach CTA buttons.

**REQ-NOT-4:** The Interaction Timeline tab on every patient profile SHALL display all `interactions` rows for that patient in reverse chronological order as a vertical timeline with type-coloured icons.

**REQ-NOT-5:** An Admin notification log page SHALL show all notifications with filters for channel, status, and date range.

**REQ-NOT-6:** The top bar SHALL include a notification bell showing unread in-app notification count, with a dropdown of the last 10 notifications and a "Mark all read" button.

**REQ-NOT-7:** The notification bell SHALL use a Supabase Realtime subscription on the `notifications` table.

**User Story NOT-1:** As a patient, I want to receive an email and SMS when my appointment is confirmed, so that I have the details.
- GIVEN an appointment is booked for me, THEN I receive an AppointmentConfirmationEmail and an SMS within 30 seconds.

**User Story NOT-2:** As an admin, I want to see all notification delivery statuses, so that I can identify failed communications.
- GIVEN I open the Notifications log, THEN I see each notification with channel badge, status (sent/failed/pending), and timestamp.

---

### 4.10 Patient Feedback & Satisfaction

**REQ-FBK-1:** When an appointment is marked completed, the system SHALL send a feedback request email with a link to `/feedback/[appointment_id]`.

**REQ-FBK-2:** The public feedback page SHALL require no login and display: doctor name, appointment date, 1–5 star rating, comment textarea, optional complaint textarea.

**REQ-FBK-3:** On feedback submission, if a complaint is provided, complaint_status SHALL be set to `open` and an interaction row inserted.

**REQ-FBK-4:** The Admin feedback list SHALL show: patient, doctor, rating (stars), comment preview, complaint status badge, date. Filters: rating range, complaint_status, doctor, date range.

**REQ-FBK-5:** Open complaints SHALL be highlighted in rose. Admin SHALL be able to assign complaints to an admin profile and mark them resolved.

**REQ-FBK-6:** A satisfaction trend line chart (Recharts) SHALL show average rating per month over the last 12 months on the feedback page.

**User Story FBK-1:** As a patient, I want to rate my visit, so that the clinic can improve its service.
- GIVEN I receive a feedback link after my appointment, WHEN I submit a 4-star rating with a comment, THEN a feedback row is created and an interaction is logged.

**User Story FBK-2:** As an admin, I want to manage complaints, so that patient issues are resolved promptly.
- GIVEN a complaint is submitted, THEN it appears highlighted in rose with status=open. WHEN I assign it to myself and mark it resolved, THEN complaint_status becomes resolved.

---

### 4.11 Billing & Payment Management

**REQ-BIL-1:** Admin and Receptionist SHALL be able to create bills with: patient, linked appointment (optional), dynamic line items (description, quantity, unit_price), due date, notes. Total SHALL be auto-calculated.

**REQ-BIL-2:** On bill creation, an `interactions` row SHALL be inserted and `notifyPatient({ type: 'billing_alert' })` SHALL be called.

**REQ-BIL-3:** Bill status SHALL be: pending, partial, paid, overdue. Overdue = due_date < today AND status ≠ paid.

**REQ-BIL-4:** Overdue bills SHALL be highlighted with a rose left border in the list.

**REQ-BIL-5:** The billing list SHALL show summary stats: Total Revenue, Pending Amount, Overdue Amount, Paid Today.

**REQ-BIL-6:** The bill detail page SHALL show: patient info, itemised invoice table, payment summary (total/paid/balance), payment history list.

**REQ-BIL-7:** Recording a payment SHALL: insert into `payments`, update `bills.paid_amount`, recalculate status (paid if paid_amount ≥ total_amount, partial if paid_amount > 0), insert an interaction row.

**REQ-BIL-8:** Payment amount SHALL be validated to not exceed the remaining balance.

**REQ-BIL-9:** Invoices SHALL be downloadable as PDF via `@react-pdf/renderer` with: MediCRM header, invoice number, patient details, itemised table, payment history, balance due, footer.

**REQ-BIL-10:** Patients SHALL see their own bills read-only with download capability.

**User Story BIL-1:** As a receptionist, I want to create a bill after a consultation, so that the patient knows what they owe.
- GIVEN I add 3 line items, THEN the total is auto-calculated. WHEN I submit, THEN a billing_alert notification is sent to the patient.

**User Story BIL-2:** As a receptionist, I want to record a partial payment, so that the bill status reflects what has been paid.
- GIVEN a bill of ₹1000 with ₹0 paid, WHEN I record ₹500, THEN paid_amount = 500 and status = partial.
- GIVEN I try to record ₹600 more (total would exceed ₹1000), THEN the system shows a validation error.

---

### 4.12 Inter-Doctor Referral Tracking

**REQ-REF-1:** Doctors and Admins SHALL be able to create referrals with: patient, referring doctor, referred-to doctor, reason, notes.

**REQ-REF-2:** A referral SHALL NOT allow referring_doctor_id = referred_to_doctor_id.

**REQ-REF-3:** On referral creation, an `interactions` row SHALL be inserted (type=referral, title="Referred to Dr. [name]").

**REQ-REF-4:** The referral list SHALL have two tabs: Sent and Received.

**REQ-REF-5:** The receiving doctor SHALL be able to Accept or Reject a referral. Admin SHALL be able to mark it Completed.

**REQ-REF-6:** Referral chain SHALL be visible on the patient profile.

**User Story REF-1:** As a doctor, I want to refer a patient to a specialist, so that the handoff is tracked.
- GIVEN I create a referral to Dr. Smith, THEN it appears in my Sent tab and Dr. Smith's Received tab with status=pending.
- WHEN Dr. Smith accepts, THEN status becomes accepted in both tabs.

---

### 4.13 Emergency Patient Profile

**REQ-EMG-1:** Every patient SHALL have an emergency profile with: blood_group, allergies (array), critical_conditions (array), emergency_contact_name, emergency_contact_phone, emergency_contact_relation.

**REQ-EMG-2:** Allergies SHALL be displayed as red badges; critical conditions as rose badges on the patient profile.

**REQ-EMG-3:** On the prescription creation page, if the patient has allergies, a compact emergency banner SHALL be shown at the top.

**REQ-EMG-4:** The emergency profile SHALL be editable via EmergencyProfileModal from the patient profile page.

---

### 4.14 Audit Trail

**REQ-AUD-1:** A Postgres trigger `audit_trigger_fn()` (SECURITY DEFINER) SHALL fire AFTER INSERT, UPDATE, DELETE on: patients, medical_records, prescriptions, bills, payments, appointments — and insert a row into `audit_logs`.

**REQ-AUD-2:** Each audit log row SHALL capture: table_name, record_id, action (INSERT/UPDATE/DELETE), old_data (jsonb), new_data (jsonb), performed_by, performed_at.

**REQ-AUD-3:** The audit log viewer SHALL be accessible to Admin only and display: timestamp, table name, action badge, record ID, performed by, old/new data.

**REQ-AUD-4:** UPDATE rows SHALL have a "View Changes" button opening a diff modal showing old_data vs new_data side by side as JSON.

**REQ-AUD-5:** The audit log SHALL be read-only — no INSERT, UPDATE, or DELETE via RLS for any role including Admin.

**User Story AUD-1:** As an admin, I want to see who changed a patient record and what changed, so that I can investigate suspicious activity.
- GIVEN a doctor updates a prescription, THEN an audit_logs row is created with action=UPDATE, old_data, and new_data.
- GIVEN I click "View Changes", THEN I see a side-by-side JSON diff.

---

### 4.15 Dashboard & Reports

**REQ-DSH-1 (Admin):** The admin dashboard SHALL show: 4 KPI stat cards (Total Active Patients, Today's Appointments, Revenue This Month, Open Complaints), 3 charts (Patient Visits bar chart, Revenue line chart, Satisfaction donut chart), Today's Appointment list (live via Realtime), Recent Interactions feed.

**REQ-DSH-2 (Doctor):** The doctor dashboard SHALL show: today's appointments, pending follow-ups count + next 5 due, referrals awaiting action, own satisfaction average, quick actions (New Prescription, Create Follow-up, Create Referral).

**REQ-DSH-3 (Receptionist):** The receptionist dashboard SHALL show: today's full appointment list with check-in actions, pending + overdue bill counts, quick actions (Book Appointment, Walk-in, Create Bill).

**REQ-DSH-4 (Patient):** The patient dashboard SHALL show: next upcoming appointment card, active prescriptions count, outstanding balance, recent interaction timeline (last 5), quick links (Book Appointment, View Prescriptions, Pay Bill).

**REQ-DSH-5:** All dashboards SHALL use Supabase Realtime on the `appointments` table for live updates.

**REQ-DSH-6:** All charts SHALL use Recharts with Twilight Blossom colours.

---

### 4.16 Advanced Analytics

**REQ-ANL-1:** The analytics page (`/dashboard/admin/analytics`) SHALL show: Patient Retention Rate, Follow-up Completion Rate (bar chart by month), Churn Risk List (patients with no visit in 90+ days), Patient Engagement Score per Doctor (horizontal bar chart), Doctor Performance Table, Revenue Forecast (line chart with 3-month projection), Visit Trend by Appointment Type (stacked bar chart).

**REQ-ANL-2:** The Churn Risk List SHALL include a "Book Appointment" quick action per patient.

**REQ-ANL-3:** The Doctor Performance Table SHALL be sortable by all columns.

**REQ-ANL-4:** Revenue Forecast SHALL use a simple linear projection from the last 6 months of payment data, shown as a dashed peach line.

---

### 4.17 Patient Self-Service Portal

**REQ-PSP-1:** Patients SHALL be able to independently book appointments by selecting a doctor, date, and available time slot.

**REQ-PSP-2:** Patients SHALL be able to view their medical records, prescriptions, appointments, and bills — all read-only.

**REQ-PSP-3:** Patients SHALL be able to download prescriptions and invoices as PDFs.

**REQ-PSP-4:** All patient data access SHALL be enforced by RLS (patient sees only their own rows).

---

## 5. Non-Functional Requirements

### 5.1 Performance

**REQ-PERF-1:** Dashboard page initial load SHALL complete within 2 seconds on a standard broadband connection.

**REQ-PERF-2:** API route handlers SHALL respond within 200ms for standard CRUD operations.

**REQ-PERF-3:** Realtime updates (appointment list, notification bell) SHALL reflect changes within 1 second.

**REQ-PERF-4:** PDF generation (prescription, invoice) SHALL complete within 3 seconds server-side.

**REQ-PERF-5:** Patient search (ilike query) SHALL return results within 500ms for a dataset of 10,000+ patients.

### 5.2 Security

**REQ-SEC-1:** RLS policies SHALL be enabled on every table and enforced at the database layer independently of application logic.

**REQ-SEC-2:** Every API route handler SHALL verify the JWT `user_role` claim before processing the request.

**REQ-SEC-3:** The `audit_logs` table SHALL be write-protected via RLS — only the SECURITY DEFINER trigger function can insert rows.

**REQ-SEC-4:** The Supabase service role key SHALL only be used server-side (API routes, server components) and never exposed to the client.

**REQ-SEC-5:** Cron routes SHALL validate a secret header to prevent unauthorised triggering.

**REQ-SEC-6:** File uploads SHALL be restricted to PDF and image MIME types only.

### 5.3 Accessibility

**REQ-ACC-1:** All UI components SHALL meet WCAG 2.2 AA contrast requirements (minimum 4.5:1 for normal text).

**REQ-ACC-2:** All interactive elements SHALL be keyboard-navigable (Tab, Enter, Escape, Arrow keys).

**REQ-ACC-3:** All form inputs SHALL have associated labels. All images SHALL have alt text.

**REQ-ACC-4:** The `prefers-reduced-motion` media query SHALL be respected for animations.

**REQ-ACC-5:** Focus indicators SHALL be visible on all interactive elements.

### 5.4 Scalability

**REQ-SCALE-1:** The system SHALL support 10,000+ patient records without degradation.

**REQ-SCALE-2:** Database indexes SHALL exist on: `appointments(doctor_id, scheduled_at)`, `appointments(patient_id)`, `appointments(status)`, `interactions(patient_id, created_at DESC)`, `notifications(patient_id, created_at DESC)`, `follow_ups(scheduled_date, status, reminder_sent)`, `audit_logs(table_name, performed_at DESC)`.

**REQ-SCALE-3:** Supabase Storage SHALL be used for all file uploads with no size limit enforced at the application layer.

### 5.5 Reliability

**REQ-REL-1:** The system SHALL handle Supabase connection errors gracefully and display user-friendly error messages.

**REQ-REL-2:** `notifyPatient()` SHALL insert a notification row with status=failed if email or SMS delivery fails, rather than throwing an unhandled error.

**REQ-REL-3:** Bill payment recording SHALL use a database transaction to ensure `payments` insert and `bills` update are atomic.

**REQ-REL-4:** Foreign key constraints with appropriate ON DELETE behaviour SHALL enforce referential integrity across all tables.

---

## 6. Role-Based Access Matrix

| Module | Admin | Doctor | Receptionist | Patient |
|--------|-------|--------|--------------|---------|
| Patients | CRUD | R (assigned only) | CRU | R (self) |
| Doctors | CRUD | R+U (self) | R | R |
| Appointments | CRUD | CRU (own) | CRUD | R (self) |
| Medical Records | CRUD | CI (own patients) | — | R (self) |
| Prescriptions | CRUD | CI (own patients) | — | R (self) |
| Follow-ups | CRUD | CRU | — | R (self) |
| Referrals | CRUD | CRUD | — | R (self) |
| Billing | CRUD | R | CRUD | R (self) |
| Feedback | CRUD | R (own) | — | C (self) |
| Audit Log | R | — | — | — |
| Notifications | CRUD | — | — | R (self) |
| Analytics | R | R (own metrics) | — | — |

*C=Create, R=Read, U=Update, D=Delete*

---

## 7. Data Validation Rules

| Field | Rule |
|-------|------|
| email | RFC 5322 format, unique in profiles |
| phone | 10-digit numeric |
| date_of_birth | Must be a past date |
| consultation_fee | Numeric ≥ 0, max 2 decimal places |
| slot_duration_minutes | Integer, 15–60 |
| buffer_minutes | Integer, 0–30 |
| day_of_week | Integer, 0–6 |
| rating | Integer, 1–5 |
| bill total_amount | Numeric > 0, max 2 decimal places |
| payment amount | Numeric > 0, ≤ remaining balance |
| blood_group | One of: A+, A-, B+, B-, AB+, AB-, O+, O- |
| appointment scheduled_at | Must be a future timestamp |
| referral | referring_doctor_id ≠ referred_to_doctor_id |

---

## 8. Integration Requirements

### 8.1 Supabase Auth
- Email/password authentication with session management
- Custom JWT claims via `custom_access_token_hook` Postgres function
- Automatic profile creation via `on_auth_user_created` trigger
- Admin user creation via `supabase.auth.admin.createUser()` (service role)

### 8.2 Supabase Database
- PostgreSQL with RLS enabled on all tables
- Postgres triggers for audit logging (SECURITY DEFINER)
- RPC function `get_patient_full_profile(patient_uuid)` for efficient profile fetching
- Connection via `@supabase/ssr
` for server components and `@supabase/supabase-js` for client components

### 8.3 Supabase Storage
- Bucket `/medical-records/[patient_id]/` for uploaded files (PDF, images)
- Bucket `/prescriptions/[prescription_id]/` for generated prescription PDFs
- Bucket `/invoices/[bill_id]/` for generated invoice PDFs
- File upload restricted to PDF and image MIME types only

### 8.4 Supabase Realtime
- Postgres CDC subscriptions on: appointments, notifications, interactions
- Subscription filters by patient_id, doctor_id, or status as appropriate
- Used for: live appointment lists on dashboards, notification bell unread count

### 8.5 Resend
- React Email templates for all 5 notification types
- From address: noreply@medicrm.com
- Failures caught and logged as notification rows with status=failed

### 8.6 MSG91
- Flow-based SMS delivery via POST https://api.msg91.com/api/v5/flow/
- Sender ID: configured via MSG91_SENDER_ID env variable
- Short message strings per notification type defined in lib/constants.ts
- Failures caught and logged as notification rows with status=failed

### 8.7 Vercel Cron
- Follow-up reminders: `0 9 * * *` → GET /api/cron/follow-up-reminders
- Appointment reminders: `0 9 * * *` → GET /api/cron/appointment-reminders
- Both routes validate CRON_SECRET header before processing

---

## 9. Correctness Properties

These properties are designed for property-based testing with fast-check (100+ iterations each).

**P1 — No Double-Booking**
For any doctor, date, and time slot: no two appointments with overlapping (scheduled_at, end_at) windows shall exist in the database.
*Validates: REQ-APT-1, REQ-SCH-5*

**P2 — Bill Total Accuracy**
For any bill: total_amount shall always equal SUM(quantity × unit_price) across all associated bill_items.
*Validates: REQ-BIL-1*

**P3 — Payment Amount Constraint**
For any bill after any sequence of payment recordings: paid_amount shall never exceed total_amount.
*Validates: REQ-BIL-8*

**P4 — Audit Completeness**
For any INSERT, UPDATE, or DELETE on audited tables (patients, medical_records, prescriptions, bills, payments, appointments): exactly one audit_logs row shall be created with correct action, old_data, new_data, and performed_by.
*Validates: REQ-AUD-1, REQ-AUD-2*

**P5 — Referral Integrity**
For any referral: referring_doctor_id ≠ referred_to_doctor_id, and both IDs must exist in the doctors table.
*Validates: REQ-REF-2*

**P6 — Notification Delivery Attempt**
For any call to notifyPatient(): exactly 2 notification rows shall be inserted (one email, one sms), regardless of whether delivery succeeds or fails.
*Validates: REQ-NOT-1*

**P7 — Available Slots Exclude Booked**
For any output of getDoctorAvailableSlots(doctor_id, date): no returned slot shall overlap with an existing appointment when accounting for slot_duration_minutes + buffer_minutes.
*Validates: REQ-SCH-5, REQ-DOC-5*

**P8 — Bill Status Consistency**
For any bill: status shall be `paid` when paid_amount ≥ total_amount, `partial` when 0 < paid_amount < total_amount, and `pending` when paid_amount = 0.
*Validates: REQ-BIL-3, REQ-BIL-7*

**P9 — Appointment Status Progression**
For any appointment: status transitions shall only move forward (pending → confirmed → completed/no_show/cancelled). No reverse transitions shall be permitted.
*Validates: REQ-APT-5*

**P10 — Emergency Profile Completeness**
For any emergency profile creation: blood_group and emergency_contact_phone shall be required fields; allergies and critical_conditions shall default to empty arrays, never null.
*Validates: REQ-EMG-1*
