# Tasks: Healthcare CRM (MediCRM)

## Phase 1 — Project Setup & Design System

- [x] 1.1 Initialise Next.js 15 project with TypeScript strict mode, Tailwind CSS, and App Router
- [x] 1.2 Install and configure all dependencies: shadcn/ui, @supabase/ssr, @supabase/supabase-js, @react-pdf/renderer, recharts, resend, react-hook-form, zod, react-email
- [x] 1.3 Initialise shadcn/ui and add components: button, input, label, card, dialog, dropdown-menu, select, table, tabs, badge, avatar, toast, sheet, popover, calendar, textarea, separator
- [x] 1.4 Create the full folder structure: app/(auth), app/(dashboard)/admin|doctor|receptionist|patient, components/ui|shared|modules, lib/supabase, hooks, types, emails
- [x] 1.5 Configure globals.css with Twilight Blossom CSS variables: --deep-night #030029, --navy #162147, --cream #F3F4D7, --peach #E09E80, --rose #C76668
- [x] 1.6 Import Playfair Display and DM Sans from Google Fonts in app/layout.tsx and apply globally
- [x] 1.7 Theme all shadcn/ui components to match Twilight Blossom: navy cards, cream text, peach accents, rose destructive
- [x] 1.8 Create .env.local template with all required variables: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, MSG91_API_KEY, MSG91_SENDER_ID, CRON_SECRET
- [x] 1.9 Create lib/supabase/client.ts (browser singleton) and lib/supabase/server.ts (cookie-based server client)
- [x] 1.10 Create lib/constants.ts with enums, SMS message templates, and app-wide config values
- [x] 1.11 Create types/index.ts with app-level type aliases and interfaces

---

## Phase 2 — Supabase Schema & Database

- [x] 2.1 Create all ENUM types: user_role, gender_enum, patient_status, appointment_type, appointment_status, appointment_priority, record_type_enum, prescription_status, follow_up_status, referral_status, interaction_type, notification_channel, notification_type, notification_status, complaint_status, bill_status, payment_method, audit_action
- [x] 2.2 Create profiles table with RLS policies (SELECT own + admin all, UPDATE own + admin all, INSERT via trigger only)
- [x] 2.3 Create patients table with RLS policies (admin CRUD, doctor SELECT assigned, receptionist CRU, patient SELECT self)
- [x] 2.4 Create emergency_profiles table with RLS policies
- [x] 2.5 Create doctors table with RLS policies
- [x] 2.6 Create doctor_schedules table with UNIQUE(doctor_id, day_of_week) constraint and RLS policies
- [x] 2.7 Create appointments table with indexes on (doctor_id, scheduled_at), (patient_id), (status) and RLS policies; add Postgres CHECK constraint enforcing valid status transitions: pending→confirmed→completed/no_show/cancelled only (no reverse transitions)
- [x] 2.8 Create medical_records table with RLS policies (no receptionist access)
- [x] 2.9 Create prescriptions and prescription_items tables with RLS policies (no receptionist access)
- [x] 2.10 Create follow_ups table with index on (scheduled_date, status, reminder_sent) and RLS policies
- [x] 2.11 Create referrals table with RLS policies
- [x] 2.12 Create interactions table with index on (patient_id, created_at DESC) and RLS policies
- [x] 2.13 Create notifications table with index on (patient_id, created_at DESC) and RLS policies
- [x] 2.14 Create feedback table with UNIQUE(appointment_id) constraint and RLS policies
- [x] 2.15 Create bills, bill_items (with GENERATED total column), and payments tables with RLS policies
- [x] 2.16 Create audit_logs table with indexes and RLS (SELECT admin only, no write via RLS)
- [x] 2.17 Create audit_trigger_fn() SECURITY DEFINER function and attach triggers to: patients, medical_records, prescriptions, bills, payments, appointments
- [x] 2.18 Create handle_new_user() trigger function and attach to auth.users INSERT to auto-create profiles row
- [x] 2.19 Create custom_access_token_hook() function to inject user_role into JWT claims and register it in Supabase Auth hooks
- [x] 2.20 Create get_patient_full_profile(patient_uuid) RPC function returning patient + profile + emergency + latest appointment + open follow-ups + outstanding balance
- [ ] 2.21 Generate TypeScript types via Supabase CLI: `supabase gen types typescript --local > types/database.types.ts`

---

## Phase 3 — Authentication & RBAC

- [x] 3.1 Create app/(auth)/login/page.tsx: centered card, "MediCRM" heading in Playfair Display, email + password fields, peach login button, toast on error
- [x] 3.2 Create middleware.ts: protect /dashboard/**, decode JWT using jwtDecode() from the `jose` library (NOT session.access_token string parsing) to read user_role custom claim, redirect to correct role dashboard (admin→/dashboard/admin, doctor→/dashboard/doctor, receptionist→/dashboard/receptionist, patient→/dashboard/patient), redirect unauthenticated to /login
- [x] 3.3 Create POST /api/admin/create-user route handler: validate admin JWT claim, use supabase.auth.admin.createUser() with service role key, return created user + profile
- [x] 3.4 Create shared dashboard layout app/(dashboard)/layout.tsx: Sidebar + Topbar shell, role-aware nav links, collapsible sidebar
- [x] 3.5 Create components/shared/Sidebar.tsx with role-specific navigation links for all 4 roles
- [x] 3.6 Create components/shared/Topbar.tsx with search input, notification bell placeholder, user avatar + name + role
- [x] 3.7 Create hooks/useUser.ts returning current user profile and session from Supabase
- [x] 3.8 Create hooks/useRole.ts returning boolean helpers: isAdmin, isDoctor, isReceptionist, isPatient

---

## Phase 4 — Patient Module

- [x] 4.1 Create components/shared/DataTable.tsx: generic sortable/filterable table component
- [x] 4.2 Create components/shared/TagInput.tsx: tag input with Enter-to-add behaviour
- [x] 4.3 Create components/modules/patients/RegisterPatientModal.tsx: fields full_name, email, phone, DOB, gender, address, occupation; on submit calls /api/admin/create-user then inserts into patients; opens EmergencyProfileModal on success
- [x] 4.4 Create components/modules/patients/EmergencyProfileModal.tsx: blood_group dropdown, allergies TagInput, critical_conditions TagInput, emergency contact fields; upserts into emergency_profiles
- [x] 4.5 Create app/(dashboard)/admin/patients/page.tsx: DataTable with search + status filter, "Add Patient" button, "View Profile" row links
- [x] 4.6 Create app/(dashboard)/receptionist/patients/page.tsx: same as admin patients list
- [x] 4.7 Create components/shared/InteractionTimeline.tsx: vertical timeline with type-coloured icons, title, description, triggered_by, relative timestamp
- [x] 4.8 Create components/modules/patients/PatientProfileTabs.tsx: Overview, Appointments, Medical Records, Prescriptions, Billing, Interaction Timeline tabs; hide Medical Records + Prescriptions for receptionist role
- [x] 4.9 Create app/(dashboard)/admin/patients/[id]/page.tsx: two-column layout, left = avatar + info + emergency profile card + edit button, right = PatientProfileTabs; fetch via get_patient_full_profile() RPC
- [x] 4.10 Create app/(dashboard)/receptionist/patients/[id]/page.tsx: same profile page with restricted tabs
- [x] 4.11 Create app/(dashboard)/doctor/patients/page.tsx and [id]/page.tsx: doctor sees only assigned patients (RLS enforced)

---

## Phase 5 — Doctor Module

- [x] 5.1 Create components/modules/doctors/DoctorCard.tsx: avatar, name, specialization, experience, fee, active/inactive badge, "View Profile" button
- [x] 5.2 Create components/modules/doctors/AddDoctorModal.tsx: fields full_name, email, phone, specialization, qualification, experience_years, consultation_fee, bio; calls /api/admin/create-user with role=doctor then inserts into doctors
- [x] 5.3 Create components/modules/doctors/ScheduleModal.tsx: Mon–Sun toggles, start_time, end_time, slot_duration_minutes, buffer_minutes, max_emergency_slots per day; upserts into doctor_schedules
- [x] 5.4 Create lib/utils.ts with getDoctorAvailableSlots(doctor_id, date): queries doctor_schedules for day_of_week, queries appointments for booked slots, returns array of available start_time strings accounting for buffer
- [x] 5.5 Create app/(dashboard)/admin/doctors/page.tsx: card grid layout, "Add Doctor" button
- [x] 5.6 Create app/(dashboard)/admin/doctors/[id]/page.tsx: left column (avatar, info, active toggle), right column tabs (Schedule weekly grid, Appointments, Patients, Referrals)
- [x] 5.7 Create app/(dashboard)/doctor/page.tsx: today's appointments list, quick stats (patients this week, pending follow-ups, referrals awaiting), upcoming follow-ups list

---

## Phase 6 — Appointment Module

- [x] 6.1 Create components/shared/SlotPicker.tsx: grid of time slot buttons, booked slots greyed out, calls getDoctorAvailableSlots()
- [x] 6.2 Create components/shared/DateRangePicker.tsx: date range filter component
- [x] 6.3 Create components/modules/appointments/BookAppointmentModal.tsx: patient live search, doctor select, type, date picker (only available days), SlotPicker, priority, reason, notes; on submit POST /api/appointments
- [x] 6.4 Create components/modules/appointments/WalkInModal.tsx: simplified modal, patient search, doctor select (available now), reason; sets type=walk_in status=confirmed
- [x] 6.5 Create components/modules/appointments/AppointmentDetailSheet.tsx: shadcn Sheet, all appointment fields, patient emergency profile summary, status update actions, reschedule button, cancel with reason, add notes
- [x] 6.6 Create components/modules/appointments/RescheduleModal.tsx: same SlotPicker, updates appointment, triggers reschedule notification
- [x] 6.7 Create components/modules/appointments/AppointmentCalendar.tsx: monthly calendar grid, appointment count badges per day, click to filter table
- [x] 6.8 Create POST /api/appointments route handler: validate JWT, insert appointment, insert interaction row (type=visit), call notifyPatient(appointment_confirmation)
- [x] 6.9 Create PATCH /api/appointments/[id] route handler: validate JWT + role, enforce valid status transitions (pending→confirmed→completed/no_show/cancelled only — reject reverse transitions with 422); if status=completed, send feedback request email via notifyPatient(general) with link to public route /feedback/[appointment_id] (not a dashboard route — no auth required)
- [x] 6.10 Create app/(dashboard)/admin/appointments/page.tsx: DataTable with filter bar, "Book Appointment" + "Walk-in" buttons, calendar view toggle, priority colour coding
- [x] 6.11 Create app/(dashboard)/receptionist/appointments/page.tsx: same as admin appointments
- [x] 6.12 Create app/(dashboard)/doctor/appointments/page.tsx: filtered to own appointments only

---

## Phase 7 — Medical Records & Prescriptions

- [x] 7.1 Create components/modules/medical-records/AddRecordModal.tsx: record_type dropdown, title, description, file upload (PDF/image); uploads to Supabase Storage /medical-records/[patient_id]/; inserts medical_records row + interaction row
- [x] 7.2 Create components/shared/EmergencyBanner.tsx: compact allergy warning banner shown when patient has allergies
- [x] 7.3 Create components/modules/prescriptions/MedicineRow.tsx: single medicine item row with medicine_name, dosage, frequency, duration, instructions fields and delete button
- [x] 7.4 Create components/modules/prescriptions/PrescriptionForm.tsx: patient search, appointment select, diagnosis, EmergencyBanner (if allergies), dynamic MedicineRow list with "Add Medicine" button, valid_until, notes
- [x] 7.5 Create components/modules/prescriptions/PrescriptionPDF.tsx: @react-pdf/renderer Document with MediCRM header, patient/doctor info, diagnosis, medicine table, notes, signature line, valid_until footer; Twilight Blossom styled
- [x] 7.6 Create POST /api/prescriptions route handler: validate doctor JWT, insert prescriptions + prescription_items, call notifyPatient(prescription_issued), insert interaction row
- [x] 7.7 Create GET /api/prescriptions/[id]/pdf route handler: fetch prescription + items + patient + doctor, render PrescriptionPDF, stream as application/pdf
- [x] 7.8 Create app/(dashboard)/doctor/prescriptions/new/page.tsx: PrescriptionForm page
- [x] 7.9 Create app/(dashboard)/doctor/prescriptions/page.tsx: table with patient, diagnosis, date, valid_until, status badge, View + Download PDF buttons
- [x] 7.10 Create app/(dashboard)/doctor/prescriptions/[id]/page.tsx: prescription detail view with Download PDF button
- [x] 7.11 Create app/(dashboard)/patient/prescriptions/page.tsx: patient's own prescriptions, read-only with download

---

## Phase 8 — Follow-ups & Referrals

- [x] 8.1 Create components/modules/follow-ups/CreateFollowUpModal.tsx: patient search, doctor select, appointment select (optional), scheduled_date, reason; inserts follow_ups row + interaction row
- [x] 8.2 Create app/(dashboard)/doctor/follow-ups/page.tsx: DataTable with status + date range filters, "Create Follow-up" button, "Mark Complete" + "Mark Missed" row actions, rose highlight for missed rows
- [x] 8.3 Create app/(dashboard)/admin/follow-ups/page.tsx: standalone admin follow-ups list page (separate from patient profile) with full access — same DataTable as doctor follow-ups plus doctor filter column; note: follow-ups are also visible per-patient in the patient profile Interaction Timeline tab
- [x] 8.4 Create GET /api/cron/follow-up-reminders route handler: validate CRON_SECRET header, query follow_ups where scheduled_date = tomorrow AND status=pending AND reminder_sent=false, call notifyPatient(follow_up_reminder) for each, set reminder_sent=true
- [x] 8.5 Create GET /api/cron/appointment-reminders route handler: validate CRON_SECRET header, query appointments where scheduled_at between now+23h and now+25h AND status=confirmed, call notifyPatient(appointment_reminder) for each
- [x] 8.6 Create vercel.json with cron config: both routes at schedule "0 9 * * *"
- [x] 8.7 Create components/modules/referrals/CreateReferralModal.tsx: patient (pre-fillable), referred-to doctor select with specialization shown, reason, notes; inserts referrals row + interaction row; validates referring ≠ referred-to
- [x] 8.8 Create app/(dashboard)/doctor/referrals/page.tsx: Sent + Received tabs, Accept/Reject actions for received referrals
- [x] 8.9 Create app/(dashboard)/admin/referrals/page.tsx (or integrate into patient profile): Mark Completed action for admin

---

## Phase 9 — Notifications & Interaction Hub

- [x] 9.1 Create emails/AppointmentConfirmationEmail.tsx: React Email template with appointment date, time, doctor name, reason; Twilight Blossom styled
- [x] 9.2 Create emails/AppointmentReminderEmail.tsx: 24-hour reminder template
- [x] 9.3 Create emails/PrescriptionIssuedEmail.tsx: doctor name, diagnosis, download link
- [x] 9.4 Create emails/FollowUpReminderEmail.tsx: scheduled date, doctor name, reason
- [x] 9.5 Create emails/BillingAlertEmail.tsx: amount due, due date, bill reference
- [x] 9.6 Create lib/notifications.ts with notifyPatient({ patient_id, type, data }): fetch patient email + phone via service role client, send email via Resend SDK, send SMS via MSG91 POST /api/v5/flow/, insert notification rows (email + sms channels), insert interaction row; handle failures gracefully (status=failed, no throw)
- [x] 9.7 Create hooks/useRealtimeTable.ts: generic Supabase Realtime subscription hook with filter support and auto-reconnect
- [x] 9.8 Create components/shared/NotificationBell.tsx: unread count badge, dropdown of last 10 in-app notifications, "Mark all read" button; query strategy — for patient role filter notifications by patient_id (from patients table where profile_id = auth.uid()); for staff roles (admin/doctor/receptionist) filter by triggered_by = auth.uid() on interactions or use a dedicated in_app notifications query scoped to the profile id; use useRealtimeTable with the correct filter per role to avoid patient_id/profile_id mismatch
- [x] 9.9 Update components/shared/Topbar.tsx to include NotificationBell
- [x] 9.10 Create app/(dashboard)/admin/notifications/page.tsx: DataTable of all notifications with channel badge, type, subject, status badge, sent_at; filters for channel, status, date range

---

## Phase 10 — Feedback & Audit Trail

- [x] 10.1 Create components/modules/feedback/StarRating.tsx: interactive 1–5 star rating component
- [x] 10.2 Create components/modules/feedback/FeedbackForm.tsx: doctor name + appointment date display, StarRating, comment textarea, optional complaint textarea, submit button
- [x] 10.3 Create app/feedback/[appointment_id]/page.tsx: public page (no auth), renders FeedbackForm; on submit inserts feedback row via service role; if complaint non-empty sets complaint_status=open and inserts interaction row
- [x] 10.4 Create app/(dashboard)/admin/feedback/page.tsx: satisfaction score stat at top, Recharts LineChart (avg rating per month, last 12 months), DataTable with filters, rose highlight for open complaints, assign + resolve complaint actions
- [x] 10.5 Create components/modules/audit/DiffModal.tsx: side-by-side JSON diff viewer for old_data vs new_data
- [x] 10.6 Create app/(dashboard)/admin/audit-log/page.tsx: DataTable with timestamp, table name, action badge (INSERT=peach, UPDATE=cream, DELETE=rose), record ID, performed by; "View Changes" button on UPDATE rows opens DiffModal; filters for table_name, action, date range, performed_by

---

## Phase 11 — Billing & Payments

- [x] 11.1 Create components/modules/billing/BillItemRow.tsx: description, quantity, unit_price fields with auto-calculated total display and delete button
- [x] 11.2 Create components/modules/billing/CreateBillModal.tsx: patient search, appointment select (optional), dynamic BillItemRow list, auto-calculated grand total, due date picker, notes; on submit POST /api/billing, inserts interaction row, calls notifyPatient(billing_alert)
- [x] 11.3 Create components/modules/billing/RecordPaymentModal.tsx: amount field (validated ≤ remaining balance), payment method select, reference number (optional); on submit POST /api/payments
- [x] 11.4 Create components/modules/billing/InvoicePDF.tsx: @react-pdf/renderer Document with MediCRM header, invoice number, patient details, itemised table, payment history, balance due (rose if outstanding), footer
- [x] 11.5 Create POST /api/billing route handler: validate admin/receptionist JWT, insert bills + bill_items, insert interaction row, call notifyPatient(billing_alert)
- [x] 11.6 Create PATCH /api/billing/[id] route handler: update bill fields
- [x] 11.7 Create GET /api/billing/[id]/pdf route handler: fetch bill + items + payments + patient, render InvoicePDF, stream as application/pdf
- [x] 11.8 Create POST /api/payments route handler: validate JWT, insert payment row, update bills.paid_amount, recalculate bill status (paid/partial/pending), insert interaction row; if status=paid call notifyPatient(billing_alert) confirming payment; use transaction for atomicity
- [x] 11.9 Create app/(dashboard)/admin/billing/page.tsx: summary stats row (Total Revenue, Pending, Overdue, Paid Today), DataTable with status filter + date range + patient search, rose left border for overdue, "Create Bill" button
- [x] 11.10 Create app/(dashboard)/receptionist/billing/page.tsx: same as admin billing
- [x] 11.11 Create app/(dashboard)/admin/billing/[id]/page.tsx: patient info card, itemised invoice table, payment summary, payment history list, "Record Payment" button, "Download Invoice PDF" button
- [x] 11.12 Create app/(dashboard)/receptionist/billing/[id]/page.tsx: same as admin bill detail
- [x] 11.13 Create app/(dashboard)/patient/billing/page.tsx: read-only bills list with download invoice button

---

## Phase 12 — Dashboards & Analytics

- [x] 12.1 Create components/shared/StatCard.tsx: KPI card with label, value, optional trend indicator
- [x] 12.2 Create app/(dashboard)/admin/page.tsx: 4 StatCards (Active Patients, Today's Appointments, Revenue This Month, Open Complaints), 3 Recharts charts (BarChart patient visits, LineChart revenue, PieChart satisfaction donut), Today's Appointment list with Realtime subscription, Recent Interactions feed
- [x] 12.3 Create app/(dashboard)/doctor/page.tsx: today's appointments, pending follow-ups count + next 5, referrals awaiting action, own satisfaction average, quick action buttons
- [x] 12.4 Create app/(dashboard)/receptionist/page.tsx: today's full appointment list with check-in actions, pending + overdue bill counts, quick action buttons
- [x] 12.5 Create app/(dashboard)/patient/page.tsx: next appointment card, active prescriptions count, outstanding balance, recent interaction timeline (last 5), quick links
- [x] 12.6 Wire Supabase Realtime on appointments table in all dashboard pages for live updates
- [x] 12.7 Create app/(dashboard)/admin/analytics/page.tsx: Patient Retention Rate stat, Follow-up Completion Rate BarChart by month, Churn Risk List (90+ days no visit) with "Book Appointment" action, Patient Engagement Score per Doctor horizontal BarChart, Doctor Performance Table (sortable), Revenue Forecast LineChart (6 months solid + 3 months dashed peach projection), Visit Trend stacked BarChart by appointment type

---

## Phase 13 — Property-Based Testing

- [x] 13.1 Set up property-based testing framework (fast-check) and configure test runner
- [x] 13.2 Write property test: No double-booking — for any doctor, date, and time slot, two appointments with overlapping (scheduled_at, end_at) windows cannot both exist
- [x] 13.3 Write property test: Bill total accuracy — total_amount always equals SUM(quantity × unit_price) across all bill_items for a given bill
- [x] 13.4 Write property test: Payment constraint — paid_amount on any bill never exceeds total_amount after any sequence of payment recordings
- [x] 13.5 Write property test: Audit completeness — every INSERT/UPDATE/DELETE on audited tables produces exactly one audit_logs row with correct action, old_data, and new_data
- [x] 13.6 Write property test: Referral integrity — referring_doctor_id ≠ referred_to_doctor_id for all referrals; both doctor IDs must exist in the doctors table
- [x] 13.7 Write property test: Notification delivery attempt — every call to notifyPatient() results in exactly 2 notification rows inserted (one email, one sms) regardless of delivery success/failure
- [x] 13.8 Write property test: getDoctorAvailableSlots — returned slots never overlap with existing appointments when accounting for slot_duration + buffer_minutes
- [x] 13.9 Write property test: Bill status consistency — status is always paid when paid_amount ≥ total_amount, partial when 0 < paid_amount < total_amount, pending when paid_amount = 0
- [x] 13.10 Write property test: Appointment status progression — for any appointment, status transitions only move forward (pending→confirmed→completed/no_show/cancelled); the PATCH handler rejects any reverse transition with a 422 response

---

## Correctness Properties Summary

| Property | Requirement | Test Type |
|----------|-------------|-----------|
| No double-booking | REQ-APT-1, REQ-SCH-5 | Property-based |
| Bill total = sum of items | REQ-BIL-1 | Property-based |
| paid_amount ≤ total_amount | REQ-BIL-8 | Property-based |
| Audit row per sensitive action | REQ-AUD-1, REQ-AUD-2 | Property-based |
| Referral doctor IDs distinct | REQ-REF-2 | Property-based |
| notifyPatient inserts 2 rows | REQ-NOT-1 | Property-based |
| Available slots exclude booked | REQ-SCH-5, REQ-DOC-5 | Property-based |
| Bill status matches paid_amount | REQ-BIL-3, REQ-BIL-7 | Property-based |
| Appointment status progression | REQ-APT-5, P9 | Property-based |
