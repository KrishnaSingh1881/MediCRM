# Design Document: Healthcare CRM

## Overview

MediCRM is a full-stack Healthcare CRM web application built on Next.js 15, React 19, TypeScript, and Supabase. It serves four distinct user roles — Admin, Doctor, Receptionist, and Patient — each with a tailored dashboard and strictly enforced access boundaries. The system manages the complete patient lifecycle: registration, appointment scheduling, medical records, prescriptions, billing, follow-ups, referrals, and multi-channel notifications. All sensitive operations are captured in an immutable audit trail via Postgres triggers.

The application is designed as a server-first Next.js App Router project. Initial page loads use React Server Components for performance; real-time updates (appointment lists, notification bells) use Supabase Realtime subscriptions on the client. PDF generation for prescriptions and invoices runs server-side via `@react-pdf/renderer`. Email delivery uses Resend with React Email templates; SMS delivery uses MSG91.

---

## 1. System Architecture

### High-Level Component Layers

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser / Client                         │
│  Next.js App Router (React 19 Server + Client Components)       │
│  Tailwind CSS + shadcn/ui  ·  Recharts  ·  Supabase Realtime   │
└────────────────────────┬────────────────────────────────────────┘
                         │ HTTPS
┌────────────────────────▼────────────────────────────────────────┐
│                    Next.js Server (Vercel)                       │
│  Route Handlers (app/api/**)                                    │
│  Server Actions / Server Components                             │
│  Middleware (JWT role check + route guard)                      │
│  lib/notifications.ts  ·  @react-pdf/renderer                  │
└──────┬──────────────────┬──────────────────┬────────────────────┘
       │                  │                  │
┌──────▼──────┐  ┌────────▼──────┐  ┌───────▼────────┐
│  Supabase   │  │    Resend     │  │     MSG91      │
│  PostgreSQL │  │  (Email API)  │  │  (SMS API)     │
│  Auth       │  └───────────────┘  └────────────────┘
│  Storage    │
│  Realtime   │
└─────────────┘
```

### Data Flow — Appointment Booking

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant MW as Middleware
    participant SC as Server Component
    participant RH as Route Handler
    participant SB as Supabase DB
    participant NS as notifyPatient()
    participant RS as Resend
    participant M91 as MSG91

    U->>MW: GET /dashboard/receptionist/appointments
    MW->>MW: Verify JWT, check role=receptionist
    MW->>SC: Render AppointmentListPage
    SC->>SB: SELECT appointments (RLS enforced)
    SB-->>SC: Appointment rows
    SC-->>U: Rendered HTML

    U->>RH: POST /api/appointments (BookAppointmentModal submit)
    RH->>SB: INSERT appointments
    RH->>SB: INSERT interactions (type=visit)
    RH->>NS: notifyPatient({ type: appointment_confirmation })
    NS->>SB: Fetch patient email + phone
    NS->>RS: Send AppointmentConfirmationEmail
    NS->>M91: POST /api/v5/flow/ (SMS)
    NS->>SB: INSERT notifications (email row + sms row)
    RH-->>U: { success: true, appointment }
```

### Architecture Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Rendering | Server Components + selective Client Components | SEO, initial load performance, RSC for data fetching |
| Auth | Supabase Auth + JWT custom claims | Role embedded in token, no extra DB round-trip per request |
| RLS | Row-Level Security on all tables | Data isolation enforced at DB layer, not just app layer |
| Audit | Postgres triggers | Zero app-layer overhead, tamper-resistant |
| PDF | Server-side `@react-pdf/renderer` | Consistent output, no client bundle cost |
| Realtime | Supabase Realtime (Postgres CDC) | Live appointment lists and notification bells without polling |

---

## 2. Folder Structure

```
medicrm/
├── app/
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx                  # Login page
│   ├── (dashboard)/
│   │   ├── layout.tsx                    # Shared dashboard shell (sidebar + topbar)
│   │   ├── admin/
│   │   │   ├── page.tsx                  # Admin dashboard
│   │   │   ├── patients/
│   │   │   │   ├── page.tsx              # Patient list
│   │   │   │   └── [id]/page.tsx         # Patient profile
│   │   │   ├── doctors/
│   │   │   │   ├── page.tsx              # Doctor list
│   │   │   │   └── [id]/page.tsx         # Doctor profile
│   │   │   ├── appointments/
│   │   │   │   └── page.tsx
│   │   │   ├── billing/
│   │   │   │   ├── page.tsx              # Billing list
│   │   │   │   └── [id]/page.tsx         # Bill detail
│   │   │   ├── feedback/
│   │   │   │   └── page.tsx
│   │   │   ├── audit-log/
│   │   │   │   └── page.tsx
│   │   │   ├── notifications/
│   │   │   │   └── page.tsx
│   │   │   └── analytics/
│   │   │       └── page.tsx
│   │   ├── doctor/
│   │   │   ├── page.tsx                  # Doctor dashboard
│   │   │   ├── patients/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── appointments/
│   │   │   │   └── page.tsx
│   │   │   ├── prescriptions/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── new/page.tsx          # Create prescription
│   │   │   │   └── [id]/page.tsx         # Prescription detail
│   │   │   ├── follow-ups/
│   │   │   │   └── page.tsx
│   │   │   └── referrals/
│   │   │       └── page.tsx
│   │   ├── receptionist/
│   │   │   ├── page.tsx                  # Receptionist dashboard
│   │   │   ├── patients/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── appointments/
│   │   │   │   └── page.tsx
│   │   │   └── billing/
│   │   │       ├── page.tsx
│   │   │       └── [id]/page.tsx
│   │   └── patient/
│   │       ├── page.tsx                  # Patient dashboard
│   │       ├── records/
│   │       │   └── page.tsx
│   │       ├── prescriptions/
│   │       │   └── page.tsx
│   │       ├── appointments/
│   │       │   └── page.tsx
│   │       └── billing/
│   │           └── page.tsx
│   ├── feedback/
│   │   └── [appointment_id]/
│   │       └── page.tsx                  # Public feedback form (no auth)
│   └── api/
│       ├── admin/
│       │   └── create-user/route.ts      # POST — create Supabase auth user
│       ├── appointments/
│       │   └── route.ts                  # POST — book appointment
│       ├── prescriptions/
│       │   ├── route.ts                  # POST — create prescription
│       │   └── [id]/pdf/route.ts         # GET — stream prescription PDF
│       ├── billing/
│       │   ├── route.ts                  # POST — create bill
│       │   ├── [id]/route.ts             # PATCH — update bill
│       │   └── [id]/pdf/route.ts         # GET — stream invoice PDF
│       ├── payments/
│       │   └── route.ts                  # POST — record payment
│       └── cron/
│           ├── follow-up-reminders/route.ts
│           └── appointment-reminders/route.ts
├── components/
│   ├── ui/                               # shadcn/ui generated components
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── sheet.tsx
│   │   ├── table.tsx
│   │   ├── tabs.tsx
│   │   ├── badge.tsx
│   │   ├── avatar.tsx
│   │   ├── toast.tsx
│   │   ├── popover.tsx
│   │   ├── calendar.tsx
│   │   ├── select.tsx
│   │   ├── textarea.tsx
│   │   └── separator.tsx
│   ├── shared/                           # Reusable custom components
│   │   ├── DashboardLayout.tsx           # Sidebar + topbar shell
│   │   ├── Sidebar.tsx                   # Role-aware nav links
│   │   ├── Topbar.tsx                    # Search + notification bell + avatar
│   │   ├── NotificationBell.tsx          # Realtime in-app notifications
│   │   ├── DataTable.tsx                 # Generic sortable/filterable table
│   │   ├── StatCard.tsx                  # Dashboard KPI card
│   │   ├── InteractionTimeline.tsx       # Vertical timeline component
│   │   ├── EmergencyBanner.tsx           # Allergy warning banner
│   │   ├── TagInput.tsx                  # Comma/enter tag input
│   │   ├── SlotPicker.tsx                # Time slot grid for booking
│   │   ├── DateRangePicker.tsx           # Date range filter
│   │   └── ConfirmDialog.tsx             # Generic confirm modal
│   └── modules/                          # Feature-specific components
│       ├── patients/
│       │   ├── RegisterPatientModal.tsx
│       │   ├── EmergencyProfileModal.tsx
│       │   └── PatientProfileTabs.tsx
│       ├── doctors/
│       │   ├── AddDoctorModal.tsx
│       │   ├── DoctorCard.tsx
│       │   └── ScheduleModal.tsx
│       ├── appointments/
│       │   ├── BookAppointmentModal.tsx
│       │   ├── AppointmentDetailSheet.tsx
│       │   ├── RescheduleModal.tsx
│       │   ├── WalkInModal.tsx
│       │   └── AppointmentCalendar.tsx
│       ├── medical-records/
│       │   └── AddRecordModal.tsx
│       ├── prescriptions/
│       │   ├── PrescriptionForm.tsx
│       │   ├── MedicineRow.tsx
│       │   └── PrescriptionPDF.tsx       # @react-pdf/renderer document
│       ├── follow-ups/
│       │   └── CreateFollowUpModal.tsx
│       ├── referrals/
│       │   └── CreateReferralModal.tsx
│       ├── billing/
│       │   ├── CreateBillModal.tsx
│       │   ├── BillItemRow.tsx
│       │   ├── RecordPaymentModal.tsx
│       │   └── InvoicePDF.tsx            # @react-pdf/renderer document
│       ├── feedback/
│       │   ├── FeedbackForm.tsx
│       │   └── StarRating.tsx
│       └── audit/
│           └── DiffModal.tsx
├── emails/                               # React Email templates
│   ├── AppointmentConfirmationEmail.tsx
│   ├── AppointmentReminderEmail.tsx
│   ├── PrescriptionIssuedEmail.tsx
│   ├── FollowUpReminderEmail.tsx
│   └── BillingAlertEmail.tsx
├── hooks/
│   ├── useUser.ts                        # Current user profile + session
│   ├── useRole.ts                        # isAdmin, isDoctor, isReceptionist, isPatient
│   └── useRealtimeTable.ts               # Generic Supabase Realtime hook
├── lib/
│   ├── supabase/
│   │   ├── client.ts                     # Browser Supabase client (singleton)
│   │   └── server.ts                     # Server Supabase client (cookies)
│   ├── notifications.ts                  # notifyPatient() orchestrator
│   ├── utils.ts                          # getDoctorAvailableSlots() + helpers
│   └── constants.ts                      # Enums, SMS templates, config
├── types/
│   ├── database.types.ts                 # Supabase CLI generated types
│   └── index.ts                          # App-level type aliases + interfaces
├── middleware.ts                         # JWT role check + route protection
├── vercel.json                           # Cron job schedules
└── globals.css                           # CSS variables + Tailwind base

---

## 3. Database Design

### Schema Overview

All tables live in the `public` schema. Row-Level Security is enabled on every table. The `auth.users` table is managed by Supabase Auth; `profiles` mirrors it with application-level fields.

### Table Definitions

#### profiles
```sql
CREATE TABLE profiles (
  id          uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   text NOT NULL,
  email       text NOT NULL UNIQUE,
  phone       text,
  role        user_role NOT NULL DEFAULT 'patient',  -- ENUM: admin, doctor, receptionist, patient
  avatar_url  text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
```
**RLS Policies:**
- `SELECT`: authenticated users can read their own row; admins can read all
- `UPDATE`: users can update their own row; admins can update all
- `INSERT`: only via Postgres trigger on `auth.users` INSERT

---

#### patients
```sql
CREATE TABLE patients (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id        uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date_of_birth     date,
  gender            gender_enum,                -- ENUM: male, female, other
  address           text,
  occupation        text,
  registration_date date NOT NULL DEFAULT CURRENT_DATE,
  status            patient_status NOT NULL DEFAULT 'active',  -- ENUM: active, inactive, deceased
  created_at        timestamptz NOT NULL DEFAULT now()
);
```
**RLS Policies:**
- Admin: full CRUD
- Doctor: SELECT patients assigned to them (via appointments join)
- Receptionist: SELECT + INSERT + UPDATE
- Patient: SELECT own row only

---

#### emergency_profiles
```sql
CREATE TABLE emergency_profiles (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id                  uuid NOT NULL UNIQUE REFERENCES patients(id) ON DELETE CASCADE,
  blood_group                 text,                    -- A+, A-, B+, B-, AB+, AB-, O+, O-
  allergies                   text[] NOT NULL DEFAULT '{}',
  critical_conditions         text[] NOT NULL DEFAULT '{}',
  emergency_contact_name      text,
  emergency_contact_phone     text,
  emergency_contact_relation  text,
  updated_at                  timestamptz NOT NULL DEFAULT now()
);
```
**RLS Policies:**
- Admin + Doctor: SELECT + INSERT + UPDATE
- Receptionist: SELECT only
- Patient: SELECT own row only

---

#### doctors
```sql
CREATE TABLE doctors (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id        uuid NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  specialization    text NOT NULL,
  qualification     text,
  experience_years  integer NOT NULL DEFAULT 0,
  consultation_fee  numeric(10,2) NOT NULL DEFAULT 0,
  bio               text,
  is_active         boolean NOT NULL DEFAULT true,
  created_at        timestamptz NOT NULL DEFAULT now()
);
```
**RLS Policies:**
- Admin: full CRUD
- Doctor: SELECT + UPDATE own row
- Receptionist + Patient: SELECT active doctors only

---

#### doctor_schedules
```sql
CREATE TABLE doctor_schedules (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id             uuid NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  day_of_week           integer NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),  -- 0=Sun
  start_time            time NOT NULL,
  end_time              time NOT NULL,
  slot_duration_minutes integer NOT NULL DEFAULT 20,
  buffer_minutes        integer NOT NULL DEFAULT 5,
  max_emergency_slots   integer NOT NULL DEFAULT 2,
  is_active             boolean NOT NULL DEFAULT true,
  UNIQUE (doctor_id, day_of_week)
);
```
**RLS Policies:**
- Admin: full CRUD
- Doctor: SELECT + UPDATE own schedules
- Receptionist + Patient: SELECT active schedules

---

#### appointments
```sql
CREATE TABLE appointments (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id   uuid NOT NULL REFERENCES patients(id),
  doctor_id    uuid NOT NULL REFERENCES doctors(id),
  scheduled_at timestamptz NOT NULL,
  end_at       timestamptz NOT NULL,
  type         appointment_type NOT NULL,    -- ENUM: scheduled, walk_in, emergency, follow_up
  status       appointment_status NOT NULL DEFAULT 'pending',  -- ENUM: pending, confirmed, completed, cancelled, no_show
  priority     appointment_priority NOT NULL DEFAULT 'normal', -- ENUM: normal, urgent, critical
  reason       text,
  notes        text,
  created_by   uuid NOT NULL REFERENCES profiles(id),
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_appointments_doctor_date ON appointments(doctor_id, scheduled_at);
CREATE INDEX idx_appointments_patient ON appointments(patient_id);
CREATE INDEX idx_appointments_status ON appointments(status);
```
**RLS Policies:**
- Admin + Receptionist: full CRUD on all appointments
- Doctor: SELECT + UPDATE appointments where `doctor_id = auth.uid()` (via profiles join)
- Patient: SELECT own appointments only

---

#### medical_records
```sql
CREATE TABLE medical_records (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id     uuid NOT NULL REFERENCES patients(id),
  doctor_id      uuid NOT NULL REFERENCES doctors(id),
  appointment_id uuid REFERENCES appointments(id),
  record_type    record_type_enum NOT NULL,  -- ENUM: diagnosis, lab_result, imaging, surgery, general
  title          text NOT NULL,
  description    text,
  file_url       text,                       -- Supabase Storage path
  created_at     timestamptz NOT NULL DEFAULT now()
);
```
**RLS Policies:**
- Admin: full CRUD
- Doctor: SELECT + INSERT for own patients
- Receptionist: NO ACCESS
- Patient: SELECT own records only

---

#### prescriptions
```sql
CREATE TABLE prescriptions (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id     uuid NOT NULL REFERENCES patients(id),
  doctor_id      uuid NOT NULL REFERENCES doctors(id),
  appointment_id uuid REFERENCES appointments(id),
  diagnosis      text NOT NULL,
  notes          text,
  valid_until    date,
  status         prescription_status NOT NULL DEFAULT 'active',  -- ENUM: active, expired, cancelled
  created_at     timestamptz NOT NULL DEFAULT now()
);
```

#### prescription_items
```sql
CREATE TABLE prescription_items (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id uuid NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
  medicine_name   text NOT NULL,
  dosage          text NOT NULL,
  frequency       text NOT NULL,
  duration        text NOT NULL,
  instructions    text
);
```
**RLS Policies (both tables):**
- Admin: full CRUD
- Doctor: SELECT + INSERT for own patients
- Receptionist: NO ACCESS
- Patient: SELECT own prescriptions only

---

#### follow_ups
```sql
CREATE TABLE follow_ups (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id     uuid NOT NULL REFERENCES patients(id),
  doctor_id      uuid NOT NULL REFERENCES doctors(id),
  appointment_id uuid REFERENCES appointments(id),
  scheduled_date date NOT NULL,
  reason         text,
  status         follow_up_status NOT NULL DEFAULT 'pending',  -- ENUM: pending, completed, missed, cancelled
  reminder_sent  boolean NOT NULL DEFAULT false,
  created_by     uuid NOT NULL REFERENCES profiles(id),
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_follow_ups_scheduled ON follow_ups(scheduled_date, status, reminder_sent);
```

---

#### referrals
```sql
CREATE TABLE referrals (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id            uuid NOT NULL REFERENCES patients(id),
  referring_doctor_id   uuid NOT NULL REFERENCES doctors(id),
  referred_to_doctor_id uuid NOT NULL REFERENCES doctors(id),
  reason                text NOT NULL,
  notes                 text,
  status                referral_status NOT NULL DEFAULT 'pending',  -- ENUM: pending, accepted, completed, rejected
  referred_at           timestamptz NOT NULL DEFAULT now(),
  resolved_at           timestamptz
);
```

---

#### interactions
```sql
CREATE TABLE interactions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id   uuid NOT NULL REFERENCES patients(id),
  type         interaction_type NOT NULL,  -- ENUM: visit, call, sms, email, reminder, prescription, feedback, billing, referral
  title        text NOT NULL,
  description  text,
  triggered_by uuid REFERENCES profiles(id),
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_interactions_patient ON interactions(patient_id, created_at DESC);
```

---

#### notifications
```sql
CREATE TABLE notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES patients(id),
  channel    notification_channel NOT NULL,  -- ENUM: email, sms, in_app
  type       notification_type NOT NULL,     -- ENUM: appointment_confirmation, appointment_reminder, prescription_issued, follow_up_reminder, billing_alert, general
  subject    text,
  body       text,
  status     notification_status NOT NULL DEFAULT 'pending',  -- ENUM: pending, sent, failed
  sent_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_notifications_patient ON notifications(patient_id, created_at DESC);
```

---

#### feedback
```sql
CREATE TABLE feedback (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id              uuid NOT NULL REFERENCES patients(id),
  doctor_id               uuid NOT NULL REFERENCES doctors(id),
  appointment_id          uuid NOT NULL UNIQUE REFERENCES appointments(id),
  rating                  integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment                 text,
  complaint               text,
  complaint_status        complaint_status NOT NULL DEFAULT 'none',  -- ENUM: none, open, resolved
  complaint_assigned_to   uuid REFERENCES profiles(id),
  created_at              timestamptz NOT NULL DEFAULT now()
);
```
**RLS Policies:**
- Admin: full CRUD
- Doctor: SELECT feedback for own patients
- Patient: INSERT + SELECT own feedback (no auth required for public feedback page — use service role)

---

#### bills
```sql
CREATE TABLE bills (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id     uuid NOT NULL REFERENCES patients(id),
  appointment_id uuid REFERENCES appointments(id),
  total_amount   numeric(10,2) NOT NULL,
  paid_amount    numeric(10,2) NOT NULL DEFAULT 0,
  status         bill_status NOT NULL DEFAULT 'pending',  -- ENUM: pending, partial, paid, overdue
  due_date       date NOT NULL,
  notes          text,
  created_at     timestamptz NOT NULL DEFAULT now()
);
```

#### bill_items
```sql
CREATE TABLE bill_items (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id     uuid NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  description text NOT NULL,
  quantity    integer NOT NULL DEFAULT 1,
  unit_price  numeric(10,2) NOT NULL,
  total       numeric(10,2) GENERATED ALWAYS AS (quantity * unit_price) STORED
);
```

#### payments
```sql
CREATE TABLE payments (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id          uuid NOT NULL REFERENCES bills(id),
  patient_id       uuid NOT NULL REFERENCES patients(id),
  amount           numeric(10,2) NOT NULL,
  method           payment_method NOT NULL,  -- ENUM: cash, card, upi, insurance, other
  reference_number text,
  paid_at          timestamptz NOT NULL DEFAULT now(),
  recorded_by      uuid NOT NULL REFERENCES profiles(id)
);
```
**RLS Policies (bills, bill_items, payments):**
- Admin + Receptionist: full CRUD
- Doctor: SELECT only
- Patient: SELECT own bills and payments only

---

#### audit_logs
```sql
CREATE TABLE audit_logs (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name   text NOT NULL,
  record_id    uuid NOT NULL,
  action       audit_action NOT NULL,  -- ENUM: INSERT, UPDATE, DELETE
  old_data     jsonb,
  new_data     jsonb,
  performed_by uuid REFERENCES profiles(id),
  performed_at timestamptz NOT NULL DEFAULT now(),
  ip_address   text
);
CREATE INDEX idx_audit_logs_table ON audit_logs(table_name, performed_at DESC);
CREATE INDEX idx_audit_logs_record ON audit_logs(record_id);
```
**RLS Policies:**
- Admin: SELECT only (read-only for everyone, including admin)
- No INSERT/UPDATE/DELETE via RLS — only the trigger function (SECURITY DEFINER) can write

---

### Audit Trigger Function

```sql
CREATE OR REPLACE FUNCTION audit_trigger_fn()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO audit_logs (table_name, record_id, action, old_data, new_data, performed_by)
  VALUES (
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    TG_OP::audit_action,
    CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END,
    CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END,
    auth.uid()
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Attach to audited tables
CREATE TRIGGER audit_patients        AFTER INSERT OR UPDATE OR DELETE ON patients        FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();
CREATE TRIGGER audit_medical_records AFTER INSERT OR UPDATE OR DELETE ON medical_records FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();
CREATE TRIGGER audit_prescriptions   AFTER INSERT OR UPDATE OR DELETE ON prescriptions   FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();
CREATE TRIGGER audit_bills           AFTER INSERT OR UPDATE OR DELETE ON bills           FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();
CREATE TRIGGER audit_payments        AFTER INSERT OR UPDATE OR DELETE ON payments        FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();
CREATE TRIGGER audit_appointments    AFTER INSERT OR UPDATE OR DELETE ON appointments    FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();
```

---

### get_patient_full_profile() RPC

```sql
CREATE OR REPLACE FUNCTION get_patient_full_profile(patient_uuid uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'patient',          to_jsonb(p),
    'profile',          to_jsonb(pr),
    'emergency',        to_jsonb(ep),
    'latest_appointment', (
      SELECT to_jsonb(a)
      FROM appointments a
      WHERE a.patient_id = patient_uuid
      ORDER BY a.scheduled_at DESC
      LIMIT 1
    ),
    'open_follow_ups',  (
      SELECT jsonb_agg(to_jsonb(f))
      FROM follow_ups f
      WHERE f.patient_id = patient_uuid
        AND f.status = 'pending'
    ),
    'outstanding_balance', (
      SELECT COALESCE(SUM(b.total_amount - b.paid_amount), 0)
      FROM bills b
      WHERE b.patient_id = patient_uuid
        AND b.status != 'paid'
    )
  )
  INTO result
  FROM patients p
  JOIN profiles pr ON pr.id = p.profile_id
  LEFT JOIN emergency_profiles ep ON ep.patient_id = p.id
  WHERE p.id = patient_uuid;

  RETURN result;
END;
$$;
```

---

### Profile Auto-Creation Trigger

```sql
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'patient')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

---

### JWT Custom Claims

```sql
-- Called by Supabase Auth hook to inject role into JWT
CREATE OR REPLACE FUNCTION custom_access_token_hook(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  claims jsonb;
  user_role text;
BEGIN
  SELECT role INTO user_role FROM public.profiles WHERE id = (event->>'userId')::uuid;
  claims := event->'claims';
  claims := jsonb_set(claims, '{user_role}', to_jsonb(user_role));
  RETURN jsonb_set(event, '{claims}', claims);
END;
$$;
```

---

### Entity Relationship Diagram

```mermaid
erDiagram
    profiles ||--o| patients : "profile_id"
    profiles ||--o| doctors : "profile_id"
    patients ||--o| emergency_profiles : "patient_id"
    doctors ||--o{ doctor_schedules : "doctor_id"
    patients ||--o{ appointments : "patient_id"
    doctors ||--o{ appointments : "doctor_id"
    appointments ||--o{ medical_records : "appointment_id"
    appointments ||--o{ prescriptions : "appointment_id"
    prescriptions ||--o{ prescription_items : "prescription_id"
    appointments ||--o{ follow_ups : "appointment_id"
    patients ||--o{ follow_ups : "patient_id"
    patients ||--o{ referrals : "patient_id"
    doctors ||--o{ referrals : "referring_doctor_id"
    doctors ||--o{ referrals : "referred_to_doctor_id"
    patients ||--o{ interactions : "patient_id"
    patients ||--o{ notifications : "patient_id"
    appointments ||--|| feedback : "appointment_id"
    patients ||--o{ bills : "patient_id"
    bills ||--o{ bill_items : "bill_id"
    bills ||--o{ payments : "bill_id"
```

---

## 4. API Design

All API routes live under `app/api/`. They use Next.js Route Handlers. Server-side Supabase client (with service role where elevated permissions are needed) is used inside route handlers.

### POST /api/admin/create-user

Creates a Supabase Auth user and sets role metadata. The `on_auth_user_created` trigger auto-populates `profiles`.

**Auth:** Admin only (verified via JWT `user_role` claim)

**Request:**
```typescript
{
  full_name: string
  email: string
  phone?: string
  role: 'admin' | 'doctor' | 'receptionist' | 'patient'
  password: string          // temporary password
}
```

**Response:**
```typescript
{
  user: { id: string; email: string }
  profile: Profile
}
```

**Errors:** `400` validation, `403` non-admin caller, `409` email already exists

---

### POST /api/appointments

Books a new appointment. Inserts into `appointments`, creates an `interactions` row, and calls `notifyPatient()`.

**Auth:** Admin, Doctor, Receptionist

**Request:**
```typescript
{
  patient_id: string
  doctor_id: string
  scheduled_at: string      // ISO 8601
  end_at: string
  type: AppointmentType
  priority: AppointmentPriority
  reason?: string
  notes?: string
}
```

**Response:**
```typescript
{
  appointment: Appointment
}
```

---

### PATCH /api/appointments/[id]

Updates appointment status, notes, or reschedule time.

**Auth:** Admin, Receptionist (all); Doctor (own appointments only)

**Request:**
```typescript
{
  status?: AppointmentStatus
  scheduled_at?: string
  end_at?: string
  notes?: string
}
```

---

### POST /api/prescriptions

Creates a prescription with items. Calls `notifyPatient({ type: 'prescription_issued' })`.

**Auth:** Doctor only

**Request:**
```typescript
{
  patient_id: string
  appointment_id?: string
  diagnosis: string
  notes?: string
  valid_until?: string       // ISO date
  items: Array<{
    medicine_name: string
    dosage: string
    frequency: string
    duration: string
    instructions?: string
  }>
}
```

**Response:**
```typescript
{
  prescription: Prescription & { items: PrescriptionItem[] }
}
```

---

### GET /api/prescriptions/[id]/pdf

Streams a PDF binary of the prescription using `@react-pdf/renderer`.

**Auth:** Doctor (own), Admin, Patient (own)

**Response:** `Content-Type: application/pdf` binary stream

---

### POST /api/billing

Creates a bill with items. Calls `notifyPatient({ type: 'billing_alert' })`.

**Auth:** Admin, Receptionist

**Request:**
```typescript
{
  patient_id: string
  appointment_id?: string
  items: Array<{
    description: string
    quantity: number
    unit_price: number
  }>
  due_date: string
  notes?: string
}
```

---

### POST /api/payments

Records a payment against a bill. Updates `bills.paid_amount` and recalculates `bills.status`.

**Auth:** Admin, Receptionist

**Request:**
```typescript
{
  bill_id: string
  amount: number
  method: PaymentMethod
  reference_number?: string
}
```

**Logic:**
```
new_paid = bill.paid_amount + amount
if new_paid >= bill.total_amount → status = 'paid'
else if new_paid > 0             → status = 'partial'
```

---

### GET /api/billing/[id]/pdf

Streams invoice PDF.

**Auth:** Admin, Receptionist, Patient (own)

---

### GET /api/cron/follow-up-reminders

Designed to be called by Vercel Cron at `0 9 * * *`.

**Auth:** Vercel Cron secret header (`CRON_SECRET`)

**Logic:**
```typescript
const tomorrow = addDays(new Date(), 1)
const followUps = await supabase
  .from('follow_ups')
  .select('*, patients(profile_id, profiles(email, phone))')
  .eq('scheduled_date', format(tomorrow, 'yyyy-MM-dd'))
  .eq('status', 'pending')
  .eq('reminder_sent', false)

for (const fu of followUps) {
  await notifyPatient({ patient_id: fu.patient_id, type: 'follow_up_reminder', data: fu })
  await supabase.from('follow_ups').update({ reminder_sent: true }).eq('id', fu.id)
}
```

**Response:** `{ processed: number }`

---

### GET /api/cron/appointment-reminders

Called by Vercel Cron at `0 9 * * *`.

**Logic:** Queries appointments where `scheduled_at` is between `now + 23h` and `now + 25h` and `status = 'confirmed'`. Calls `notifyPatient({ type: 'appointment_reminder' })` for each.

---

### vercel.json Cron Configuration

```json
{
  "crons": [
    {
      "path": "/api/cron/follow-up-reminders",
      "schedule": "0 9 * * *"
    },
    {
      "path": "/api/cron/appointment-reminders",
      "schedule": "0 9 * * *"
    }
  ]
}
```

---

## 5. Component Architecture

### Page → Component Hierarchy

#### Admin Dashboard (`/dashboard/admin`)

```
AdminDashboardPage (Server Component)
├── StatCard × 4 (Total Patients, Today's Appts, Revenue, Open Complaints)
├── PatientVisitsBarChart (Client — Recharts BarChart)
├── RevenueLineChart (Client — Recharts LineChart)
├── SatisfactionDonutChart (Client — Recharts PieChart)
├── TodaysAppointmentList (Client — Supabase Realtime subscription)
└── RecentInteractionsFeed (Server Component)
```

#### Patient List (`/dashboard/[role]/patients`)

```
PatientListPage (Server Component)
├── DataTable (Client Component)
│   ├── SearchInput (live ilike query)
│   ├── StatusFilterSelect
│   └── PatientRow × n → "View Profile" link
├── RegisterPatientModal (Client)
│   └── EmergencyProfileModal (opens after patient creation)
└── Pagination
```

#### Patient Profile (`/dashboard/[role]/patients/[id]`)

```
PatientProfilePage (Server Component — calls get_patient_full_profile RPC)
├── Left Column
│   ├── PatientInfoCard (avatar, name, age, gender, contact, status)
│   └── EmergencyProfileCard (blood group, allergies, critical conditions, emergency contact)
│       └── EmergencyProfileModal (edit trigger)
└── Right Column — Tabs (Client Component)
    ├── OverviewTab (stats: visits, last appt, follow-ups, balance)
    ├── AppointmentsTab (Server — appointments query)
    ├── MedicalRecordsTab (Server — hidden for Receptionist via useRole())
    │   └── AddRecordModal
    ├── PrescriptionsTab (Server — hidden for Receptionist)
    ├── BillingTab (Server — bills query)
    └── InteractionTimelineTab (Client — InteractionTimeline component)
```

#### Appointment List (`/dashboard/[role]/appointments`)

```
AppointmentListPage (Server Component)
├── FilterBar (status, doctor, date range, type) — Client
├── CalendarViewToggle — Client
│   └── AppointmentCalendar (monthly grid)
├── DataTable — Client
│   └── AppointmentRow × n
│       └── AppointmentDetailSheet (shadcn Sheet)
│           ├── EmergencyProfileSummary
│           ├── StatusUpdateButtons
│           └── RescheduleModal
├── BookAppointmentModal
│   └── SlotPicker (calls getDoctorAvailableSlots)
└── WalkInModal
```

#### Prescription Creation (`/dashboard/doctor/prescriptions/new`)

```
NewPrescriptionPage (Client Component)
├── EmergencyBanner (shown if patient has allergies)
├── PatientSearchCombobox
├── AppointmentSelect
├── DiagnosisInput
├── MedicineRow × n (dynamic — add/remove)
│   └── Fields: medicine_name, dosage, frequency, duration, instructions
├── ValidUntilDatePicker
├── NotesTextarea
└── SubmitButton → POST /api/prescriptions
```

#### Billing Detail (`/dashboard/[role]/billing/[id]`)

```
BillDetailPage (Server Component)
├── PatientInfoCard
├── ItemizedInvoiceTable (bill_items)
├── PaymentSummaryCard (total, paid, balance)
├── PaymentHistoryList
├── RecordPaymentModal (Client)
└── DownloadInvoiceButton → GET /api/billing/[id]/pdf
```

### Shared Components

| Component | Props | Description |
|---|---|---|
| `DataTable` | `columns`, `data`, `onSearch`, `filters` | Generic sortable table with search |
| `StatCard` | `title`, `value`, `icon`, `trend?` | KPI card with optional trend arrow |
| `InteractionTimeline` | `interactions: Interaction[]` | Vertical timeline with type icons |
| `EmergencyBanner` | `allergies: string[]` | Red warning banner for prescription page |
| `SlotPicker` | `doctorId`, `date`, `onSelect` | Grid of available/booked time slots |
| `TagInput` | `value`, `onChange` | Comma/enter-separated tag input |
| `NotificationBell` | — | Realtime unread count + dropdown |
| `DiffModal` | `oldData`, `newData` | Side-by-side JSON diff for audit log |

---

## 6. Authentication & Authorization Flow

### Login Flow

```mermaid
sequenceDiagram
    participant U as User
    participant LP as /login page
    participant SA as Supabase Auth
    participant MW as middleware.ts
    participant DB as profiles table

    U->>LP: Submit email + password
    LP->>SA: supabase.auth.signInWithPassword()
    SA-->>LP: Session + JWT (with user_role claim)
    LP->>MW: Redirect to /dashboard
    MW->>MW: Read user_role from JWT claims
    MW-->>U: Redirect to /dashboard/{role}
```

### JWT Custom Claims Structure

```typescript
// Decoded JWT payload
{
  sub: "uuid",                    // auth.users.id
  email: "user@example.com",
  user_role: "admin",             // injected by custom_access_token_hook
  iat: 1234567890,
  exp: 1234567890
}
```

### Middleware Logic (`middleware.ts`)

```typescript
import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Only protect /dashboard routes
  if (!pathname.startsWith('/dashboard')) {
    return NextResponse.next()
  }

  const supabase = createServerClient(/* cookies */)
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const role = session.user.user_metadata?.user_role
    ?? session.access_token /* decode JWT claim */

  const roleRouteMap: Record<string, string> = {
    admin:        '/dashboard/admin',
    doctor:       '/dashboard/doctor',
    receptionist: '/dashboard/receptionist',
    patient:      '/dashboard/patient',
  }

  const allowedPrefix = roleRouteMap[role]

  // Redirect to correct role dashboard if accessing wrong role path
  if (allowedPrefix && !pathname.startsWith(allowedPrefix)) {
    return NextResponse.redirect(new URL(allowedPrefix, request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*']
}
```

### useUser() Hook

```typescript
// hooks/useUser.ts
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/types'

export function useUser() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { setLoading(false); return }
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      setProfile(data)
      setLoading(false)
    })
  }, [])

  return { profile, loading }
}
```

### useRole() Hook

```typescript
// hooks/useRole.ts
'use client'
import { useUser } from './useUser'

export function useRole() {
  const { profile } = useUser()
  return {
    role:           profile?.role ?? null,
    isAdmin:        profile?.role === 'admin',
    isDoctor:       profile?.role === 'doctor',
    isReceptionist: profile?.role === 'receptionist',
    isPatient:      profile?.role === 'patient',
  }
}
```

### Role-Based Sidebar Navigation

```typescript
// lib/constants.ts
export const SIDEBAR_LINKS: Record<UserRole, NavLink[]> = {
  admin: [
    { href: '/dashboard/admin',               label: 'Dashboard',    icon: 'LayoutDashboard' },
    { href: '/dashboard/admin/patients',      label: 'Patients',     icon: 'Users' },
    { href: '/dashboard/admin/doctors',       label: 'Doctors',      icon: 'Stethoscope' },
    { href: '/dashboard/admin/appointments',  label: 'Appointments', icon: 'Calendar' },
    { href: '/dashboard/admin/billing',       label: 'Billing',      icon: 'Receipt' },
    { href: '/dashboard/admin/feedback',      label: 'Feedback',     icon: 'Star' },
    { href: '/dashboard/admin/audit-log',     label: 'Audit Log',    icon: 'Shield' },
    { href: '/dashboard/admin/analytics',     label: 'Analytics',    icon: 'BarChart2' },
  ],
  doctor: [
    { href: '/dashboard/doctor',              label: 'Dashboard',    icon: 'LayoutDashboard' },
    { href: '/dashboard/doctor/patients',     label: 'My Patients',  icon: 'Users' },
    { href: '/dashboard/doctor/appointments', label: 'Appointments', icon: 'Calendar' },
    { href: '/dashboard/doctor/prescriptions',label: 'Prescriptions',icon: 'Pill' },
    { href: '/dashboard/doctor/follow-ups',   label: 'Follow-ups',   icon: 'ClipboardList' },
    { href: '/dashboard/doctor/referrals',    label: 'Referrals',    icon: 'ArrowRightLeft' },
  ],
  receptionist: [
    { href: '/dashboard/receptionist',              label: 'Dashboard',    icon: 'LayoutDashboard' },
    { href: '/dashboard/receptionist/patients',     label: 'Patients',     icon: 'Users' },
    { href: '/dashboard/receptionist/appointments', label: 'Appointments', icon: 'Calendar' },
    { href: '/dashboard/receptionist/billing',      label: 'Billing',      icon: 'Receipt' },
  ],
  patient: [
    { href: '/dashboard/patient',              label: 'Dashboard',    icon: 'LayoutDashboard' },
    { href: '/dashboard/patient/records',      label: 'My Records',   icon: 'FileText' },
    { href: '/dashboard/patient/prescriptions',label: 'Prescriptions',icon: 'Pill' },
    { href: '/dashboard/patient/appointments', label: 'Appointments', icon: 'Calendar' },
    { href: '/dashboard/patient/billing',      label: 'Billing',      icon: 'Receipt' },
  ],
}
```

---

## 7. Notification System Design

### notifyPatient() Function

```typescript
// lib/notifications.ts
import { Resend } from 'resend'
import { createClient } from '@/lib/supabase/server'
import { render } from '@react-email/render'
import {
  AppointmentConfirmationEmail,
  AppointmentReminderEmail,
  PrescriptionIssuedEmail,
  FollowUpReminderEmail,
  BillingAlertEmail,
} from '@/emails'

const resend = new Resend(process.env.RESEND_API_KEY)

export type NotificationType =
  | 'appointment_confirmation'
  | 'appointment_reminder'
  | 'prescription_issued'
  | 'follow_up_reminder'
  | 'billing_alert'
  | 'general'

interface NotifyPatientParams {
  patient_id: string
  type: NotificationType
  data: Record<string, unknown>
}

export async function notifyPatient({ patient_id, type, data }: NotifyPatientParams) {
  const supabase = createClient()

  // 1. Fetch patient contact info
  const { data: patient } = await supabase
    .from('patients')
    .select('profile_id, profiles(email, phone, full_name)')
    .eq('id', patient_id)
    .single()

  if (!patient?.profiles) return

  const { email, phone, full_name } = patient.profiles

  // 2. Resolve email template
  const emailTemplate = resolveEmailTemplate(type, { ...data, patient_name: full_name })
  const subject = EMAIL_SUBJECTS[type]

  // 3. Send email via Resend
  let emailStatus: 'sent' | 'failed' = 'failed'
  try {
    await resend.emails.send({
      from: 'MediCRM <noreply@medicrm.com>',
      to: email,
      subject,
      react: emailTemplate,
    })
    emailStatus = 'sent'
  } catch (err) {
    console.error('Email send failed:', err)
  }

  // 4. Send SMS via MSG91
  let smsStatus: 'sent' | 'failed' = 'failed'
  if (phone) {
    try {
      await fetch('https://api.msg91.com/api/v5/flow/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          authkey: process.env.MSG91_API_KEY!,
        },
        body: JSON.stringify({
          flow_id: SMS_FLOW_IDS[type],
          sender: process.env.MSG91_SENDER_ID,
          mobiles: phone.replace(/\D/g, ''),
          VAR1: full_name,
          ...resolveSmsVars(type, data),
        }),
      })
      smsStatus = 'sent'
    } catch (err) {
      console.error('SMS send failed:', err)
    }
  }

  // 5. Insert notification rows
  await supabase.from('notifications').insert([
    {
      patient_id,
      channel: 'email',
      type,
      subject,
      body: render(emailTemplate, { plainText: true }),
      status: emailStatus,
      sent_at: emailStatus === 'sent' ? new Date().toISOString() : null,
    },
    {
      patient_id,
      channel: 'sms',
      type,
      subject: SMS_SUBJECTS[type],
      body: resolveSmsBody(type, data),
      status: smsStatus,
      sent_at: smsStatus === 'sent' ? new Date().toISOString() : null,
    },
  ])

  // 6. Insert interaction row
  await supabase.from('interactions').insert({
    patient_id,
    type: NOTIFICATION_TO_INTERACTION_TYPE[type],
    title: INTERACTION_TITLES[type],
    description: resolveInteractionDescription(type, data),
  })
}
```

### Email Templates

All templates share a base layout: navy background (`#162147`), cream text (`#F3F4D7`), peach CTA buttons (`#E09E80`).

#### AppointmentConfirmationEmail.tsx
```typescript
// emails/AppointmentConfirmationEmail.tsx
interface Props {
  patient_name: string
  doctor_name: string
  appointment_date: string   // "Monday, 15 January 2025"
  appointment_time: string   // "10:30 AM"
  reason?: string
}
// Sections: Header (MediCRM logo text), greeting, appointment details card,
// CTA button "View Appointment", footer
```

#### AppointmentReminderEmail.tsx
```typescript
interface Props {
  patient_name: string
  doctor_name: string
  appointment_date: string
  appointment_time: string
  location?: string
}
// Reminder tone: "Your appointment is tomorrow"
```

#### PrescriptionIssuedEmail.tsx
```typescript
interface Props {
  patient_name: string
  doctor_name: string
  diagnosis: string
  prescription_id: string    // for download link
  valid_until?: string
}
// CTA: "Download Prescription PDF" → /api/prescriptions/{id}/pdf
```

#### FollowUpReminderEmail.tsx
```typescript
interface Props {
  patient_name: string
  doctor_name: string
  follow_up_date: string
  reason?: string
}
```

#### BillingAlertEmail.tsx
```typescript
interface Props {
  patient_name: string
  bill_id: string
  total_amount: number
  paid_amount: number
  due_date: string
  status: 'pending' | 'partial' | 'overdue'
}
// CTA: "View Invoice" → /dashboard/patient/billing/{bill_id}
// Balance due highlighted in rose (#C76668) if overdue
```

### SMS Integration (MSG91)

```typescript
// lib/constants.ts
export const SMS_FLOW_IDS: Record<NotificationType, string> = {
  appointment_confirmation: process.env.MSG91_FLOW_APPT_CONFIRM!,
  appointment_reminder:     process.env.MSG91_FLOW_APPT_REMINDER!,
  prescription_issued:      process.env.MSG91_FLOW_PRESCRIPTION!,
  follow_up_reminder:       process.env.MSG91_FLOW_FOLLOWUP!,
  billing_alert:            process.env.MSG91_FLOW_BILLING!,
  general:                  process.env.MSG91_FLOW_GENERAL!,
}

// SMS message bodies (short, under 160 chars)
export const SMS_TEMPLATES: Record<NotificationType, string> = {
  appointment_confirmation: 'Hi {VAR1}, your appointment with {VAR2} is confirmed for {VAR3} at {VAR4}. - MediCRM',
  appointment_reminder:     'Reminder: Your appointment with {VAR2} is tomorrow at {VAR4}. - MediCRM',
  prescription_issued:      'Hi {VAR1}, Dr. {VAR2} has issued a new prescription. Login to MediCRM to view. - MediCRM',
  follow_up_reminder:       'Hi {VAR1}, your follow-up with Dr. {VAR2} is scheduled for {VAR3}. - MediCRM',
  billing_alert:            'Hi {VAR1}, a bill of Rs.{VAR2} is due on {VAR3}. Login to MediCRM to pay. - MediCRM',
  general:                  'Hi {VAR1}, you have a new notification from MediCRM.',
}
```

### In-App Notification Bell

```typescript
// components/shared/NotificationBell.tsx
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'

export function NotificationBell() {
  const { profile } = useUser()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const supabase = createClient()

  useEffect(() => {
    if (!profile) return

    // Initial fetch
    supabase
      .from('notifications')
      .select('*')
      .eq('patient_id', profile.id)   // for patient role
      .eq('channel', 'in_app')
      .order('created_at', { ascending: false })
      .limit(10)
      .then(({ data }) => setNotifications(data ?? []))

    // Realtime subscription
    const channel = supabase
      .channel('notifications')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `patient_id=eq.${profile.id}`,
      }, (payload) => {
        setNotifications(prev => [payload.new as Notification, ...prev.slice(0, 9)])
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [profile])

  const unreadCount = notifications.filter(n => n.status === 'pending').length

  return (
    // Bell icon with badge + dropdown popover
    <Popover>
      <PopoverTrigger>
        <BellIcon />
        {unreadCount > 0 && <Badge>{unreadCount}</Badge>}
      </PopoverTrigger>
      <PopoverContent>
        {notifications.map(n => <NotificationItem key={n.id} notification={n} />)}
      </PopoverContent>
    </Popover>
  )
}
```

---

## 8. PDF Generation Design

Both PDFs are generated server-side in Next.js Route Handlers using `@react-pdf/renderer`. The handler renders the React PDF component to a buffer and streams it with `Content-Type: application/pdf`.

### Prescription PDF (`components/modules/prescriptions/PrescriptionPDF.tsx`)

```typescript
import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer'

const styles = StyleSheet.create({
  page:       { backgroundColor: '#F3F4D7', padding: 40, fontFamily: 'DM Sans' },
  header:     { backgroundColor: '#162147', padding: 20, marginBottom: 20 },
  headerText: { color: '#F3F4D7', fontSize: 24, fontFamily: 'Playfair Display' },
  section:    { marginBottom: 16 },
  label:      { fontSize: 10, color: '#C76668', marginBottom: 4 },
  value:      { fontSize: 12, color: '#030029' },
  table:      { border: '1pt solid #162147', marginTop: 12 },
  tableHead:  { backgroundColor: '#162147', flexDirection: 'row', padding: 8 },
  tableHeadCell: { color: '#F3F4D7', fontSize: 10, flex: 1 },
  tableRow:   { flexDirection: 'row', padding: 8, borderBottom: '0.5pt solid #E09E80' },
  tableCell:  { fontSize: 10, color: '#030029', flex: 1 },
  footer:     { marginTop: 'auto', borderTop: '1pt solid #E09E80', paddingTop: 12 },
  footerText: { fontSize: 9, color: '#162147', textAlign: 'center' },
})

interface PrescriptionPDFProps {
  prescription: Prescription & { items: PrescriptionItem[] }
  patient: Profile & { patients: Patient }
  doctor: Profile & { doctors: Doctor }
}

export function PrescriptionPDF({ prescription, patient, doctor }: PrescriptionPDFProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header: MediCRM + hospital info */}
        <View style={styles.header}>
          <Text style={styles.headerText}>MediCRM</Text>
          <Text style={{ color: '#E09E80', fontSize: 10 }}>Healthcare Management System</Text>
        </View>

        {/* Patient + Doctor info row */}
        <View style={{ flexDirection: 'row', marginBottom: 20 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>PATIENT</Text>
            <Text style={styles.value}>{patient.full_name}</Text>
            <Text style={styles.value}>DOB: {patient.patients.date_of_birth}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>PRESCRIBED BY</Text>
            <Text style={styles.value}>Dr. {doctor.full_name}</Text>
            <Text style={styles.value}>{doctor.doctors.specialization}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>DATE</Text>
            <Text style={styles.value}>{format(prescription.created_at, 'dd MMM yyyy')}</Text>
          </View>
        </View>

        {/* Diagnosis */}
        <View style={styles.section}>
          <Text style={styles.label}>DIAGNOSIS</Text>
          <Text style={styles.value}>{prescription.diagnosis}</Text>
        </View>

        {/* Medicines table */}
        <View style={styles.table}>
          <View style={styles.tableHead}>
            {['Medicine', 'Dosage', 'Frequency', 'Duration', 'Instructions'].map(h => (
              <Text key={h} style={styles.tableHeadCell}>{h}</Text>
            ))}
          </View>
          {prescription.items.map(item => (
            <View key={item.id} style={styles.tableRow}>
              <Text style={styles.tableCell}>{item.medicine_name}</Text>
              <Text style={styles.tableCell}>{item.dosage}</Text>
              <Text style={styles.tableCell}>{item.frequency}</Text>
              <Text style={styles.tableCell}>{item.duration}</Text>
              <Text style={styles.tableCell}>{item.instructions ?? '—'}</Text>
            </View>
          ))}
        </View>

        {/* Notes + signature */}
        {prescription.notes && (
          <View style={[styles.section, { marginTop: 16 }]}>
            <Text style={styles.label}>NOTES</Text>
            <Text style={styles.value}>{prescription.notes}</Text>
          </View>
        )}

        <View style={{ marginTop: 40, alignItems: 'flex-end' }}>
          <View style={{ borderTop: '1pt solid #030029', width: 160, paddingTop: 8 }}>
            <Text style={{ fontSize: 10, color: '#030029' }}>Dr. {doctor.full_name}</Text>
            <Text style={{ fontSize: 9, color: '#162147' }}>{doctor.doctors.qualification}</Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Valid until {prescription.valid_until ?? 'N/A'} · Generated by MediCRM
          </Text>
        </View>
      </Page>
    </Document>
  )
}
```

### Invoice PDF (`components/modules/billing/InvoicePDF.tsx`)

Structure mirrors the prescription PDF with:
- Header: MediCRM + "INVOICE" label + invoice number
- Patient details + bill date + due date
- Itemized table: Description | Qty | Unit Price | Total
- Payment history section
- Summary: Subtotal, Total, Paid, **Balance Due** (rose if outstanding)
- Footer: "Thank you for choosing MediCRM"

### PDF Route Handler Pattern

```typescript
// app/api/prescriptions/[id]/pdf/route.ts
import { renderToBuffer } from '@react-pdf/renderer'
import { PrescriptionPDF } from '@/components/modules/prescriptions/PrescriptionPDF'

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const supabase = createClient()

  // Auth check
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return new Response('Unauthorized', { status: 401 })

  // Fetch data
  const { data: prescription } = await supabase
    .from('prescriptions')
    .select('*, prescription_items(*), patients(profile_id, profiles(*), patients(*)), doctors(profile_id, profiles(*), doctors(*))')
    .eq('id', params.id)
    .single()

  if (!prescription) return new Response('Not Found', { status: 404 })

  // Generate PDF
  const buffer = await renderToBuffer(
    <PrescriptionPDF prescription={prescription} patient={prescription.patients} doctor={prescription.doctors} />
  )

  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="prescription-${params.id}.pdf"`,
    },
  })
}
```

---

## 9. Realtime Subscriptions

Supabase Realtime uses Postgres logical replication (CDC). Client components subscribe to table changes via `supabase.channel()`.

### Subscription Map

| Component | Table | Filter | Event | Purpose |
|---|---|---|---|---|
| `TodaysAppointmentList` | `appointments` | `scheduled_at::date = today` | `INSERT, UPDATE` | Live appointment status updates on dashboards |
| `NotificationBell` | `notifications` | `patient_id = current_user_id` | `INSERT` | Real-time notification count + dropdown |
| `AppointmentListPage` | `appointments` | role-based | `INSERT, UPDATE, DELETE` | Refresh table without page reload |

### Generic Realtime Hook

```typescript
// hooks/useRealtimeTable.ts
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'

interface UseRealtimeTableOptions<T> {
  table: string
  filter?: string           // e.g. "patient_id=eq.uuid"
  initialData: T[]
  onInsert?: (row: T) => void
  onUpdate?: (row: T) => void
  onDelete?: (row: T) => void
}

export function useRealtimeTable<T extends { id: string }>({
  table, filter, initialData, onInsert, onUpdate, onDelete
}: UseRealtimeTableOptions<T>) {
  const [data, setData] = useState<T[]>(initialData)
  const supabase = createClient()

  useEffect(() => {
    const channel = supabase
      .channel(`realtime:${table}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table,
        filter,
      }, (payload: RealtimePostgresChangesPayload<T>) => {
        if (payload.eventType === 'INSERT') {
          setData(prev => [payload.new, ...prev])
          onInsert?.(payload.new)
        } else if (payload.eventType === 'UPDATE') {
          setData(prev => prev.map(r => r.id === payload.new.id ? payload.new : r))
          onUpdate?.(payload.new)
        } else if (payload.eventType === 'DELETE') {
          setData(prev => prev.filter(r => r.id !== payload.old.id))
          onDelete?.(payload.old as T)
        }
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [table, filter])

  return data
}
```

### Usage in TodaysAppointmentList

```typescript
// Realtime subscription for today's appointments
const appointments = useRealtimeTable({
  table: 'appointments',
  filter: `scheduled_at=gte.${todayStart}&scheduled_at=lte.${todayEnd}`,
  initialData: serverFetchedAppointments,
})
```

---

## 10. Cron Jobs

### Schedule

| Route | Schedule | Trigger |
|---|---|---|
| `/api/cron/follow-up-reminders` | `0 9 * * *` (9 AM daily) | Vercel Cron |
| `/api/cron/appointment-reminders` | `0 9 * * *` (9 AM daily) | Vercel Cron |

### Follow-up Reminders Logic

```typescript
// app/api/cron/follow-up-reminders/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { notifyPatient } from '@/lib/notifications'
import { addDays, format } from 'date-fns'

export async function GET(req: Request) {
  // Verify cron secret
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const supabase = createClient()
  const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd')

  const { data: followUps } = await supabase
    .from('follow_ups')
    .select(`
      *,
      patients(id, profiles(full_name)),
      doctors(profiles(full_name))
    `)
    .eq('scheduled_date', tomorrow)
    .eq('status', 'pending')
    .eq('reminder_sent', false)

  let processed = 0
  for (const fu of followUps ?? []) {
    await notifyPatient({
      patient_id: fu.patient_id,
      type: 'follow_up_reminder',
      data: {
        doctor_name: fu.doctors.profiles.full_name,
        follow_up_date: fu.scheduled_date,
        reason: fu.reason,
      },
    })
    await supabase
      .from('follow_ups')
      .update({ reminder_sent: true })
      .eq('id', fu.id)
    processed++
  }

  return NextResponse.json({ processed })
}
```

### Appointment Reminders Logic

```typescript
// app/api/cron/appointment-reminders/route.ts
// Queries appointments where scheduled_at is 23–25 hours from now
// and status = 'confirmed'
const now = new Date()
const windowStart = addHours(now, 23).toISOString()
const windowEnd   = addHours(now, 25).toISOString()

const { data: appointments } = await supabase
  .from('appointments')
  .select('*, patients(id), doctors(profiles(full_name))')
  .gte('scheduled_at', windowStart)
  .lte('scheduled_at', windowEnd)
  .eq('status', 'confirmed')

for (const appt of appointments ?? []) {
  await notifyPatient({
    patient_id: appt.patient_id,
    type: 'appointment_reminder',
    data: {
      doctor_name: appt.doctors.profiles.full_name,
      appointment_date: format(new Date(appt.scheduled_at), 'EEEE, dd MMMM yyyy'),
      appointment_time: format(new Date(appt.scheduled_at), 'hh:mm a'),
    },
  })
}
```

---

## 11. Design System

### Color Palette — Twilight Blossom

| Token | Hex | CSS Variable | Usage |
|---|---|---|---|
| Deep Night | `#030029` | `--deep-night` | Default page background |
| Navy | `#162147` | `--navy` | Card/surface background, PDF headers |
| Cream | `#F3F4D7` | `--cream` | Default text, PDF background |
| Peach | `#E09E80` | `--peach` | Primary accent, CTA buttons, chart bars |
| Rose | `#C76668` | `--rose` | Danger/destructive, overdue alerts, 1★ ratings |

### globals.css

```css
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --deep-night: #030029;
  --navy:       #162147;
  --cream:      #F3F4D7;
  --peach:      #E09E80;
  --rose:       #C76668;

  /* shadcn/ui CSS variable mapping */
  --background:       var(--deep-night);
  --foreground:       var(--cream);
  --card:             var(--navy);
  --card-foreground:  var(--cream);
  --primary:          var(--peach);
  --primary-foreground: var(--deep-night);
  --destructive:      var(--rose);
  --destructive-foreground: var(--cream);
  --border:           rgba(243, 244, 215, 0.15);  /* cream at 15% opacity */
  --input:            rgba(243, 244, 215, 0.1);
  --ring:             var(--peach);
  --muted:            rgba(22, 33, 71, 0.8);
  --muted-foreground: rgba(243, 244, 215, 0.6);
  --accent:           var(--peach);
  --accent-foreground: var(--deep-night);
}

body {
  background-color: var(--deep-night);
  color: var(--cream);
  font-family: 'DM Sans', sans-serif;
}

h1, h2, h3, h4, h5, h6 {
  font-family: 'Playfair Display', serif;
}
```

### Tailwind Config Extension

```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'deep-night': '#030029',
        navy:         '#162147',
        cream:        '#F3F4D7',
        peach:        '#E09E80',
        rose:         '#C76668',
      },
      fontFamily: {
        display: ['Playfair Display', 'serif'],
        body:    ['DM Sans', 'sans-serif'],
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}
export default config
```

### shadcn/ui Component Theming

All shadcn components inherit from CSS variables. Key overrides:

| Component | Customization |
|---|---|
| `Button` (default) | `bg-peach text-deep-night hover:bg-peach/90` |
| `Button` (destructive) | `bg-rose text-cream` |
| `Button` (outline) | `border-cream/20 text-cream hover:bg-navy` |
| `Card` | `bg-navy border-cream/10` |
| `Badge` (default) | `bg-peach/20 text-peach border-peach/30` |
| `Badge` (destructive) | `bg-rose/20 text-rose border-rose/30` |
| `Input` | `bg-cream/10 border-cream/20 text-cream placeholder:text-cream/40` |
| `Table` | `bg-navy` with `hover:bg-cream/5` on rows |
| `Dialog` | `bg-navy border-cream/10` |
| `Sheet` | `bg-navy` |
| `Tabs` | Active tab: `bg-peach text-deep-night` |

### Typography Scale

| Element | Font | Size | Weight | Color |
|---|---|---|---|---|
| Page title (h1) | Playfair Display | 2rem | 700 | cream |
| Section heading (h2) | Playfair Display | 1.5rem | 600 | cream |
| Card heading (h3) | Playfair Display | 1.25rem | 600 | cream |
| Body text | DM Sans | 0.875rem | 400 | cream |
| Label / caption | DM Sans | 0.75rem | 500 | cream/60 |
| Stat card value | DM Sans | 2rem | 600 | peach |
| Badge text | DM Sans | 0.75rem | 500 | varies |

### Status Badge Color Mapping

```typescript
// lib/constants.ts
export const APPOINTMENT_STATUS_COLORS: Record<AppointmentStatus, string> = {
  pending:   'bg-cream/20 text-cream',
  confirmed: 'bg-peach/20 text-peach',
  completed: 'bg-green-500/20 text-green-400',
  cancelled: 'bg-rose/20 text-rose',
  no_show:   'bg-gray-500/20 text-gray-400',
}

export const PRIORITY_COLORS: Record<AppointmentPriority, string> = {
  normal:   'bg-cream/10 text-cream/70',
  urgent:   'bg-peach/20 text-peach',
  critical: 'bg-rose/20 text-rose',
}

export const BILL_STATUS_COLORS: Record<BillStatus, string> = {
  pending:  'bg-cream/20 text-cream',
  partial:  'bg-peach/20 text-peach',
  paid:     'bg-green-500/20 text-green-400',
  overdue:  'bg-rose/20 text-rose',
}

export const RECORD_TYPE_COLORS: Record<RecordType, string> = {
  diagnosis:  'bg-peach/20 text-peach',
  lab_result: 'bg-rose/20 text-rose',
  imaging:    'bg-navy text-cream border border-cream/20',
  surgery:    'bg-purple-500/20 text-purple-400',
  general:    'bg-cream/10 text-cream/70',
}
```

### Recharts Color Tokens

```typescript
// lib/constants.ts
export const CHART_COLORS = {
  primary:    '#E09E80',  // peach — main bars/lines
  secondary:  '#C76668',  // rose — secondary lines
  tertiary:   '#F3F4D7',  // cream — dots/labels
  background: '#162147',  // navy — chart background
  grid:       'rgba(243, 244, 215, 0.1)',  // cream at 10%
  tooltip:    '#162147',
}
```

---

## 12. Key Utility Functions

### getDoctorAvailableSlots()

```typescript
// lib/utils.ts
import { createClient } from '@/lib/supabase/server'
import { format, addMinutes, parseISO, isBefore, isAfter } from 'date-fns'

interface TimeSlot {
  start: string    // "09:00"
  end: string      // "09:20"
  available: boolean
}

/**
 * Returns all time slots for a doctor on a given date,
 * marking each as available or booked.
 *
 * Preconditions:
 *   - doctor_id is a valid UUID referencing doctors table
 *   - date is a valid ISO date string (YYYY-MM-DD)
 *
 * Postconditions:
 *   - Returns array of TimeSlot objects covering the doctor's working hours
 *   - Slots overlapping with existing confirmed/pending appointments are marked available=false
 *   - Emergency slots (up to max_emergency_slots) are reserved and marked available=false
 *   - Buffer time between slots is accounted for
 */
export async function getDoctorAvailableSlots(
  doctor_id: string,
  date: string
): Promise<TimeSlot[]> {
  const supabase = createClient()
  const dayOfWeek = new Date(date).getDay()  // 0=Sun, 6=Sat

  // 1. Fetch schedule for this day
  const { data: schedule } = await supabase
    .from('doctor_schedules')
    .select('*')
    .eq('doctor_id', doctor_id)
    .eq('day_of_week', dayOfWeek)
    .eq('is_active', true)
    .single()

  if (!schedule) return []

  // 2. Fetch existing appointments for this date
  const { data: existingAppts } = await supabase
    .from('appointments')
    .select('scheduled_at, end_at')
    .eq('doctor_id', doctor_id)
    .gte('scheduled_at', `${date}T00:00:00`)
    .lte('scheduled_at', `${date}T23:59:59`)
    .in('status', ['pending', 'confirmed'])

  // 3. Generate all slots
  const slots: TimeSlot[] = []
  const slotDuration = schedule.slot_duration_minutes
  const buffer = schedule.buffer_minutes
  const totalSlotTime = slotDuration + buffer

  let current = parseISO(`${date}T${schedule.start_time}`)
  const end = parseISO(`${date}T${schedule.end_time}`)

  // Reserve last N slots for emergencies
  const totalSlots = Math.floor(
    (end.getTime() - current.getTime()) / (totalSlotTime * 60 * 1000)
  )
  const emergencyReservedFrom = totalSlots - schedule.max_emergency_slots

  let slotIndex = 0
  while (isBefore(current, end)) {
    const slotEnd = addMinutes(current, slotDuration)
    if (isAfter(slotEnd, end)) break

    // Check if this slot overlaps with any existing appointment
    const isBooked = (existingAppts ?? []).some(appt => {
      const apptStart = parseISO(appt.scheduled_at)
      const apptEnd = parseISO(appt.end_at)
      return isBefore(current, apptEnd) && isAfter(slotEnd, apptStart)
    })

    // Check if reserved for emergency
    const isEmergencyReserved = slotIndex >= emergencyReservedFrom

    slots.push({
      start: format(current, 'HH:mm'),
      end: format(slotEnd, 'HH:mm'),
      available: !isBooked && !isEmergencyReserved,
    })

    current = addMinutes(current, totalSlotTime)
    slotIndex++
  }

  return slots
}
```

### Supabase Client Factories

```typescript
// lib/supabase/client.ts — Browser singleton
import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/types/database.types'

let client: ReturnType<typeof createBrowserClient<Database>> | null = null

export function createClient() {
  if (!client) {
    client = createBrowserClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  }
  return client
}
```

```typescript
// lib/supabase/server.ts — Server (cookies-based)
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/types/database.types'

export function createClient() {
  const cookieStore = cookies()
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        },
      },
    }
  )
}

// Service role client — for admin operations and cron jobs
export function createServiceClient() {
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { cookies: { getAll: () => [], setAll: () => {} } }
  )
}
```

### Type Definitions

```typescript
// types/index.ts
import type { Database } from './database.types'

export type Profile = Database['public']['Tables']['profiles']['Row']
export type Patient = Database['public']['Tables']['patients']['Row']
export type Doctor = Database['public']['Tables']['doctors']['Row']
export type DoctorSchedule = Database['public']['Tables']['doctor_schedules']['Row']
export type Appointment = Database['public']['Tables']['appointments']['Row']
export type MedicalRecord = Database['public']['Tables']['medical_records']['Row']
export type Prescription = Database['public']['Tables']['prescriptions']['Row']
export type PrescriptionItem = Database['public']['Tables']['prescription_items']['Row']
export type FollowUp = Database['public']['Tables']['follow_ups']['Row']
export type Referral = Database['public']['Tables']['referrals']['Row']
export type Interaction = Database['public']['Tables']['interactions']['Row']
export type Notification = Database['public']['Tables']['notifications']['Row']
export type Feedback = Database['public']['Tables']['feedback']['Row']
export type Bill = Database['public']['Tables']['bills']['Row']
export type BillItem = Database['public']['Tables']['bill_items']['Row']
export type Payment = Database['public']['Tables']['payments']['Row']
export type AuditLog = Database['public']['Tables']['audit_logs']['Row']
export type EmergencyProfile = Database['public']['Tables']['emergency_profiles']['Row']

export type UserRole = 'admin' | 'doctor' | 'receptionist' | 'patient'
export type AppointmentType = 'scheduled' | 'walk_in' | 'emergency' | 'follow_up'
export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show'
export type AppointmentPriority = 'normal' | 'urgent' | 'critical'
export type BillStatus = 'pending' | 'partial' | 'paid' | 'overdue'
export type PaymentMethod = 'cash' | 'card' | 'upi' | 'insurance' | 'other'
export type NotificationType =
  | 'appointment_confirmation'
  | 'appointment_reminder'
  | 'prescription_issued'
  | 'follow_up_reminder'
  | 'billing_alert'
  | 'general'

export interface NavLink {
  href: string
  label: string
  icon: string
}

export interface PatientFullProfile {
  patient: Patient
  profile: Profile
  emergency: EmergencyProfile | null
  latest_appointment: Appointment | null
  open_follow_ups: FollowUp[] | null
  outstanding_balance: number
}
```

---

## 13. Analytics Module Design

### Admin Analytics Page (`/dashboard/admin/analytics`)

All analytics queries run server-side as Server Components for initial load. Charts are Client Components receiving pre-fetched data as props.

#### Patient Retention Rate

```typescript
// Patients with > 1 appointment in last 6 months / total active patients
const retentionQuery = `
  SELECT
    COUNT(DISTINCT patient_id) FILTER (
      WHERE appointment_count > 1
    )::float / NULLIF(COUNT(DISTINCT patient_id), 0) * 100 AS retention_rate
  FROM (
    SELECT patient_id, COUNT(*) AS appointment_count
    FROM appointments
    WHERE scheduled_at >= NOW() - INTERVAL '6 months'
      AND status = 'completed'
    GROUP BY patient_id
  ) sub
`
```

#### Churn Risk List

```typescript
// Patients whose last appointment was > 90 days ago with no upcoming appointments
const churnQuery = `
  SELECT
    p.id,
    pr.full_name,
    pr.phone,
    MAX(a.scheduled_at) AS last_visit,
    EXTRACT(DAY FROM NOW() - MAX(a.scheduled_at)) AS days_since_last_visit
  FROM patients p
  JOIN profiles pr ON pr.id = p.profile_id
  JOIN appointments a ON a.patient_id = p.id AND a.status = 'completed'
  WHERE p.status = 'active'
  GROUP BY p.id, pr.full_name, pr.phone
  HAVING
    MAX(a.scheduled_at) < NOW() - INTERVAL '90 days'
    AND NOT EXISTS (
      SELECT 1 FROM appointments a2
      WHERE a2.patient_id = p.id
        AND a2.scheduled_at > NOW()
        AND a2.status IN ('pending', 'confirmed')
    )
  ORDER BY days_since_last_visit DESC
`
```

#### Revenue Forecast

Linear projection using last 6 months of revenue data, extended 3 months forward. Displayed as a Recharts `LineChart` with a solid line for historical data and a dashed `ReferenceLine` style for the projected portion.

```typescript
// Simple linear regression on monthly revenue
function linearForecast(historicalData: { month: string; revenue: number }[]) {
  const n = historicalData.length
  const xMean = (n - 1) / 2
  const yMean = historicalData.reduce((s, d) => s + d.revenue, 0) / n

  let numerator = 0, denominator = 0
  historicalData.forEach((d, i) => {
    numerator += (i - xMean) * (d.revenue - yMean)
    denominator += (i - xMean) ** 2
  })

  const slope = numerator / denominator
  const intercept = yMean - slope * xMean

  // Project 3 months forward
  return [1, 2, 3].map(offset => ({
    month: addMonths(new Date(), offset),
    revenue: Math.max(0, intercept + slope * (n + offset - 1)),
    projected: true,
  }))
}
```

---

## 14. Error Handling Strategy

### API Route Error Pattern

```typescript
// Standard error response shape
interface ApiError {
  error: string
  code?: string
  details?: unknown
}

// Wrapper for route handlers
export function withErrorHandler(
  handler: (req: Request, ctx: unknown) => Promise<Response>
) {
  return async (req: Request, ctx: unknown) => {
    try {
      return await handler(req, ctx)
    } catch (err) {
      console.error('[API Error]', err)
      if (err instanceof ZodError) {
        return Response.json({ error: 'Validation failed', details: err.errors }, { status: 400 })
      }
      return Response.json({ error: 'Internal server error' }, { status: 500 })
    }
  }
}
```

### Form Validation

All forms use `react-hook-form` + `zod`. Schemas are defined in `lib/validations/` and shared between client forms and server route handlers.

```typescript
// lib/validations/appointment.ts
import { z } from 'zod'

export const bookAppointmentSchema = z.object({
  patient_id:   z.string().uuid(),
  doctor_id:    z.string().uuid(),
  scheduled_at: z.string().datetime(),
  end_at:       z.string().datetime(),
  type:         z.enum(['scheduled', 'walk_in', 'emergency', 'follow_up']),
  priority:     z.enum(['normal', 'urgent', 'critical']).default('normal'),
  reason:       z.string().max(500).optional(),
  notes:        z.string().max(1000).optional(),
})

export type BookAppointmentInput = z.infer<typeof bookAppointmentSchema>
```

### RLS Error Handling

Supabase RLS violations return `{ code: 'PGRST301', message: 'Row level security violation' }`. The app catches these and shows a generic "Access denied" toast rather than exposing the underlying error.

---

## 15. Environment Variables

```bash
# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://[project].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=noreply@medicrm.com

MSG91_API_KEY=...
MSG91_SENDER_ID=MEDICRM
MSG91_FLOW_APPT_CONFIRM=...
MSG91_FLOW_APPT_REMINDER=...
MSG91_FLOW_PRESCRIPTION=...
MSG91_FLOW_FOLLOWUP=...
MSG91_FLOW_BILLING=...
MSG91_FLOW_GENERAL=...

CRON_SECRET=...   # Random secret for cron route auth
```

---

## 16. Phase Delivery Map

| Phase | Scope | Key Deliverables |
|---|---|---|
| 1 | Project Setup | Next.js 15, Tailwind, shadcn/ui, folder structure, design tokens |
| 2 | Supabase Schema | 18 tables, RLS, audit trigger, get_patient_full_profile RPC |
| 3 | Auth + RBAC | Login page, middleware, JWT claims, useUser/useRole hooks, dashboard shell |
| 4 | Patient Module | Patient list, profile page, RegisterPatientModal, EmergencyProfileModal |
| 5 | Doctor Module | Doctor list/profile, ScheduleModal, getDoctorAvailableSlots utility |
| 6 | Appointment Module | Booking, calendar view, walk-in flow, AppointmentDetailSheet |
| 7 | Medical Records + Prescriptions | AddRecordModal, prescription creation, PDF download, emergency banner |
| 8 | Follow-up + Referral | Follow-up list/creation, referral tracking, cron routes |
| 9 | Notifications + Interaction Hub | notifyPatient(), email templates, SMS, interaction timeline, notification bell |
| 10 | Feedback + Audit Trail | Public feedback page, satisfaction chart, audit log viewer |
| 11 | Billing + Payments | Bill creation, payment recording, invoice PDF |
| 12 | Dashboards + Analytics | Role dashboards, analytics page, Recharts charts, Realtime subscriptions |
