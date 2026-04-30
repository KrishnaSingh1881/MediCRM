-- ============================================================================
-- MediCRM Phase 2 — Complete Supabase Schema Migration
-- Tasks 2.1 through 2.20
-- Idempotent: safe to run multiple times on a fresh or existing project
-- ============================================================================

-- ============================================================================
-- SECTION 1: ENUM TYPES (Task 2.1)
-- ============================================================================

DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('admin', 'doctor', 'receptionist', 'patient');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.gender_enum AS ENUM ('male', 'female', 'other');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.patient_status AS ENUM ('active', 'inactive', 'deceased');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.appointment_type AS ENUM ('scheduled', 'walk_in', 'emergency', 'follow_up');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.appointment_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled', 'no_show');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.appointment_priority AS ENUM ('normal', 'urgent', 'critical');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.record_type_enum AS ENUM ('diagnosis', 'lab_result', 'imaging', 'surgery', 'general');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.prescription_status AS ENUM ('active', 'expired', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.follow_up_status AS ENUM ('pending', 'completed', 'missed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.referral_status AS ENUM ('pending', 'accepted', 'completed', 'rejected');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.interaction_type AS ENUM (
    'visit', 'call', 'sms', 'email', 'reminder',
    'prescription', 'feedback', 'billing', 'referral'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.notification_channel AS ENUM ('email', 'sms', 'in_app');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.notification_type AS ENUM (
    'appointment_confirmation', 'appointment_reminder',
    'prescription_issued', 'follow_up_reminder',
    'billing_alert', 'general'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.notification_status AS ENUM ('pending', 'sent', 'failed');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.complaint_status AS ENUM ('none', 'open', 'resolved');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.bill_status AS ENUM ('pending', 'partial', 'paid', 'overdue', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_method AS ENUM ('cash', 'card', 'upi', 'insurance', 'other');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.audit_action AS ENUM ('INSERT', 'UPDATE', 'DELETE');
EXCEPTION WHEN duplicate_object THEN null; END $$;


-- ============================================================================
-- SECTION 2: TABLES (Tasks 2.2 – 2.16)
-- ============================================================================

-- ============================================================================
-- Task 2.2 — profiles
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id          uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   text NOT NULL,
  email       text NOT NULL UNIQUE,
  phone       text,
  role        public.user_role NOT NULL DEFAULT 'patient',
  avatar_url  text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- profiles: SELECT own row
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- profiles: SELECT all (admin)
DROP POLICY IF EXISTS profiles_select_admin ON public.profiles;
CREATE POLICY profiles_select_admin ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- profiles: UPDATE own row
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- profiles: UPDATE all (admin)
DROP POLICY IF EXISTS profiles_update_admin ON public.profiles;
CREATE POLICY profiles_update_admin ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );


-- ============================================================================
-- Task 2.3 — patients
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.patients (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id        uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date_of_birth     date,
  gender            public.gender_enum,
  address           text,
  occupation        text,
  registration_date date NOT NULL DEFAULT CURRENT_DATE,
  status            public.patient_status NOT NULL DEFAULT 'active',
  created_at        timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;

-- patients: admin ALL
DROP POLICY IF EXISTS patients_admin_all ON public.patients;
CREATE POLICY patients_admin_all ON public.patients
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- patients: doctor SELECT assigned patients
-- NOTE: Defined AFTER the appointments table (see below) to avoid forward reference.
DROP POLICY IF EXISTS patients_doctor_select ON public.patients;

-- patients: receptionist SELECT + INSERT + UPDATE
DROP POLICY IF EXISTS patients_receptionist_select ON public.patients;
CREATE POLICY patients_receptionist_select ON public.patients
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  );

DROP POLICY IF EXISTS patients_receptionist_insert ON public.patients;
CREATE POLICY patients_receptionist_insert ON public.patients
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  );

DROP POLICY IF EXISTS patients_receptionist_update ON public.patients;
CREATE POLICY patients_receptionist_update ON public.patients
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  );

-- patients: patient SELECT own row
DROP POLICY IF EXISTS patients_patient_select_own ON public.patients;
CREATE POLICY patients_patient_select_own ON public.patients
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND profile_id = auth.uid()
  );


-- ============================================================================
-- Task 2.4 — emergency_profiles
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.emergency_profiles (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id                  uuid NOT NULL UNIQUE REFERENCES public.patients(id) ON DELETE CASCADE,
  blood_group                 text,
  allergies                   text[] NOT NULL DEFAULT '{}',
  critical_conditions         text[] NOT NULL DEFAULT '{}',
  emergency_contact_name      text,
  emergency_contact_phone     text,
  emergency_contact_relation  text,
  updated_at                  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.emergency_profiles ENABLE ROW LEVEL SECURITY;

-- emergency_profiles: admin SELECT + INSERT + UPDATE
DROP POLICY IF EXISTS emergency_profiles_admin_select ON public.emergency_profiles;
CREATE POLICY emergency_profiles_admin_select ON public.emergency_profiles
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

DROP POLICY IF EXISTS emergency_profiles_admin_insert ON public.emergency_profiles;
CREATE POLICY emergency_profiles_admin_insert ON public.emergency_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

DROP POLICY IF EXISTS emergency_profiles_admin_update ON public.emergency_profiles;
CREATE POLICY emergency_profiles_admin_update ON public.emergency_profiles
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- emergency_profiles: doctor SELECT + INSERT + UPDATE
DROP POLICY IF EXISTS emergency_profiles_doctor_select ON public.emergency_profiles;
CREATE POLICY emergency_profiles_doctor_select ON public.emergency_profiles
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
  );

DROP POLICY IF EXISTS emergency_profiles_doctor_insert ON public.emergency_profiles;
CREATE POLICY emergency_profiles_doctor_insert ON public.emergency_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
  );

DROP POLICY IF EXISTS emergency_profiles_doctor_update ON public.emergency_profiles;
CREATE POLICY emergency_profiles_doctor_update ON public.emergency_profiles
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
  );

-- emergency_profiles: receptionist SELECT only
DROP POLICY IF EXISTS emergency_profiles_receptionist_select ON public.emergency_profiles;
CREATE POLICY emergency_profiles_receptionist_select ON public.emergency_profiles
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  );

-- emergency_profiles: patient SELECT own row
DROP POLICY IF EXISTS emergency_profiles_patient_select_own ON public.emergency_profiles;
CREATE POLICY emergency_profiles_patient_select_own ON public.emergency_profiles
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND patient_id IN (
      SELECT id FROM public.patients WHERE profile_id = auth.uid()
    )
  );


-- ============================================================================
-- Task 2.5 — doctors
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.doctors (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id        uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  specialization    text NOT NULL,
  qualification     text,
  experience_years  integer NOT NULL DEFAULT 0,
  consultation_fee  numeric(10,2) NOT NULL DEFAULT 0,
  bio               text,
  is_active         boolean NOT NULL DEFAULT true,
  created_at        timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;

-- doctors: admin ALL
DROP POLICY IF EXISTS doctors_admin_all ON public.doctors;
CREATE POLICY doctors_admin_all ON public.doctors
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- doctors: doctor SELECT + UPDATE own row
DROP POLICY IF EXISTS doctors_doctor_select ON public.doctors;
CREATE POLICY doctors_doctor_select ON public.doctors
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
  );

DROP POLICY IF EXISTS doctors_doctor_update_own ON public.doctors;
CREATE POLICY doctors_doctor_update_own ON public.doctors
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND profile_id = auth.uid()
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND profile_id = auth.uid()
  );

-- doctors: receptionist SELECT active doctors
DROP POLICY IF EXISTS doctors_receptionist_select ON public.doctors;
CREATE POLICY doctors_receptionist_select ON public.doctors
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
    AND is_active = true
  );

-- doctors: patient SELECT active doctors
DROP POLICY IF EXISTS doctors_patient_select ON public.doctors;
CREATE POLICY doctors_patient_select ON public.doctors
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND is_active = true
  );


-- ============================================================================
-- Task 2.6 — doctor_schedules
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.doctor_schedules (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id             uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  day_of_week           integer NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time            time NOT NULL,
  end_time              time NOT NULL,
  slot_duration_minutes integer NOT NULL DEFAULT 20,
  buffer_minutes        integer NOT NULL DEFAULT 5,
  max_emergency_slots   integer NOT NULL DEFAULT 2,
  is_active             boolean NOT NULL DEFAULT true,
  UNIQUE (doctor_id, day_of_week)
);

ALTER TABLE public.doctor_schedules ENABLE ROW LEVEL SECURITY;

-- doctor_schedules: admin ALL
DROP POLICY IF EXISTS doctor_schedules_admin_all ON public.doctor_schedules;
CREATE POLICY doctor_schedules_admin_all ON public.doctor_schedules
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- doctor_schedules: doctor SELECT own schedules
DROP POLICY IF EXISTS doctor_schedules_doctor_select ON public.doctor_schedules;
CREATE POLICY doctor_schedules_doctor_select ON public.doctor_schedules
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

-- doctor_schedules: doctor UPDATE own schedules
DROP POLICY IF EXISTS doctor_schedules_doctor_update ON public.doctor_schedules;
CREATE POLICY doctor_schedules_doctor_update ON public.doctor_schedules
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

-- doctor_schedules: doctor INSERT own schedules
DROP POLICY IF EXISTS doctor_schedules_doctor_insert ON public.doctor_schedules;
CREATE POLICY doctor_schedules_doctor_insert ON public.doctor_schedules
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

-- doctor_schedules: receptionist SELECT active schedules
DROP POLICY IF EXISTS doctor_schedules_receptionist_select ON public.doctor_schedules;
CREATE POLICY doctor_schedules_receptionist_select ON public.doctor_schedules
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
    AND is_active = true
  );

-- doctor_schedules: patient SELECT active schedules
DROP POLICY IF EXISTS doctor_schedules_patient_select ON public.doctor_schedules;
CREATE POLICY doctor_schedules_patient_select ON public.doctor_schedules
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND is_active = true
  );


-- ============================================================================
-- Task 2.7 — appointments
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.appointments (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id   uuid NOT NULL REFERENCES public.patients(id),
  doctor_id    uuid NOT NULL REFERENCES public.doctors(id),
  scheduled_at timestamptz NOT NULL,
  end_at       timestamptz NOT NULL,
  type         public.appointment_type NOT NULL,
  status       public.appointment_status NOT NULL DEFAULT 'pending',
  priority     public.appointment_priority NOT NULL DEFAULT 'normal',
  reason       text,
  notes        text,
  created_by   uuid NOT NULL REFERENCES public.profiles(id),
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_appointments_doctor_date ON public.appointments(doctor_id, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON public.appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON public.appointments(status);

-- Appointment status transition trigger function
CREATE OR REPLACE FUNCTION public.validate_appointment_status_transition()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Only validate when status is actually changing
  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;

  -- Valid transitions:
  --   pending    -> confirmed
  --   pending    -> cancelled
  --   confirmed  -> completed
  --   confirmed  -> no_show
  --   confirmed  -> cancelled
  IF (OLD.status = 'pending'   AND NEW.status = 'confirmed')  OR
     (OLD.status = 'pending'   AND NEW.status = 'cancelled')  OR
     (OLD.status = 'confirmed' AND NEW.status = 'completed')  OR
     (OLD.status = 'confirmed' AND NEW.status = 'no_show')    OR
     (OLD.status = 'confirmed' AND NEW.status = 'cancelled')
  THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Invalid appointment status transition from % to %',
    OLD.status, NEW.status
    USING ERRCODE = '22000';
END;
$$;

-- Drop and recreate the trigger for idempotency
DROP TRIGGER IF EXISTS trg_validate_appointment_status ON public.appointments;
CREATE TRIGGER trg_validate_appointment_status
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_appointment_status_transition();

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

-- appointments: admin ALL
DROP POLICY IF EXISTS appointments_admin_all ON public.appointments;
CREATE POLICY appointments_admin_all ON public.appointments
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- appointments: receptionist ALL
DROP POLICY IF EXISTS appointments_receptionist_all ON public.appointments;
CREATE POLICY appointments_receptionist_all ON public.appointments
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  );

-- appointments: doctor SELECT own
DROP POLICY IF EXISTS appointments_doctor_select ON public.appointments;
CREATE POLICY appointments_doctor_select ON public.appointments
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

-- appointments: doctor UPDATE own
DROP POLICY IF EXISTS appointments_doctor_update ON public.appointments;
CREATE POLICY appointments_doctor_update ON public.appointments
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

-- appointments: patient SELECT own
DROP POLICY IF EXISTS appointments_patient_select_own ON public.appointments;
CREATE POLICY appointments_patient_select_own ON public.appointments
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND patient_id IN (
      SELECT id FROM public.patients WHERE profile_id = auth.uid()
    )
  );


-- ============================================================================
-- Deferred policies: reference appointments (must come after Task 2.7)
-- ============================================================================

-- patients: doctor SELECT — only patients who have an appointment with this doctor
DROP POLICY IF EXISTS patients_doctor_select ON public.patients;
CREATE POLICY patients_doctor_select ON public.patients
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND EXISTS (
      SELECT 1 FROM public.appointments a
      WHERE a.patient_id = patients.id
        AND a.doctor_id IN (
          SELECT id FROM public.doctors WHERE profile_id = auth.uid()
        )
    )
  );


-- ============================================================================
-- Task 2.8 — medical_records
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.medical_records (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id     uuid NOT NULL REFERENCES public.patients(id),
  doctor_id      uuid NOT NULL REFERENCES public.doctors(id),
  appointment_id uuid REFERENCES public.appointments(id),
  record_type    public.record_type_enum NOT NULL,
  title          text NOT NULL,
  description    text,
  file_url       text,
  created_at     timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;

-- medical_records: admin ALL
DROP POLICY IF EXISTS medical_records_admin_all ON public.medical_records;
CREATE POLICY medical_records_admin_all ON public.medical_records
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- medical_records: doctor SELECT for own patients
DROP POLICY IF EXISTS medical_records_doctor_select ON public.medical_records;
CREATE POLICY medical_records_doctor_select ON public.medical_records
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

-- medical_records: doctor INSERT for own patients
DROP POLICY IF EXISTS medical_records_doctor_insert ON public.medical_records;
CREATE POLICY medical_records_doctor_insert ON public.medical_records
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

-- medical_records: patient SELECT own records
DROP POLICY IF EXISTS medical_records_patient_select_own ON public.medical_records;
CREATE POLICY medical_records_patient_select_own ON public.medical_records
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND patient_id IN (
      SELECT id FROM public.patients WHERE profile_id = auth.uid()
    )
  );

-- NOTE: Receptionist has NO access to medical_records (no policy = no access)


-- ============================================================================
-- Task 2.9 — prescriptions + prescription_items
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.prescriptions (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id     uuid NOT NULL REFERENCES public.patients(id),
  doctor_id      uuid NOT NULL REFERENCES public.doctors(id),
  appointment_id uuid REFERENCES public.appointments(id),
  diagnosis      text NOT NULL,
  notes          text,
  valid_until    date,
  status         public.prescription_status NOT NULL DEFAULT 'active',
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.prescription_items (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id uuid NOT NULL REFERENCES public.prescriptions(id) ON DELETE CASCADE,
  medicine_name   text NOT NULL,
  dosage          text NOT NULL,
  frequency       text NOT NULL,
  duration        text NOT NULL,
  instructions    text
);

ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescription_items ENABLE ROW LEVEL SECURITY;

-- prescriptions: admin ALL
DROP POLICY IF EXISTS prescriptions_admin_all ON public.prescriptions;
CREATE POLICY prescriptions_admin_all ON public.prescriptions
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- prescriptions: doctor SELECT own patients
DROP POLICY IF EXISTS prescriptions_doctor_select ON public.prescriptions;
CREATE POLICY prescriptions_doctor_select ON public.prescriptions
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

-- prescriptions: doctor INSERT own patients
DROP POLICY IF EXISTS prescriptions_doctor_insert ON public.prescriptions;
CREATE POLICY prescriptions_doctor_insert ON public.prescriptions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

-- prescriptions: patient SELECT own
DROP POLICY IF EXISTS prescriptions_patient_select_own ON public.prescriptions;
CREATE POLICY prescriptions_patient_select_own ON public.prescriptions
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND patient_id IN (
      SELECT id FROM public.patients WHERE profile_id = auth.uid()
    )
  );

-- NOTE: Receptionist has NO access to prescriptions

-- prescription_items: admin ALL
DROP POLICY IF EXISTS prescription_items_admin_all ON public.prescription_items;
CREATE POLICY prescription_items_admin_all ON public.prescription_items
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- prescription_items: doctor SELECT own
DROP POLICY IF EXISTS prescription_items_doctor_select ON public.prescription_items;
CREATE POLICY prescription_items_doctor_select ON public.prescription_items
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND prescription_id IN (
      SELECT id FROM public.prescriptions
      WHERE doctor_id IN (
        SELECT id FROM public.doctors WHERE profile_id = auth.uid()
      )
    )
  );

-- prescription_items: doctor INSERT own
DROP POLICY IF EXISTS prescription_items_doctor_insert ON public.prescription_items;
CREATE POLICY prescription_items_doctor_insert ON public.prescription_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND prescription_id IN (
      SELECT id FROM public.prescriptions
      WHERE doctor_id IN (
        SELECT id FROM public.doctors WHERE profile_id = auth.uid()
      )
    )
  );

-- prescription_items: patient SELECT own
DROP POLICY IF EXISTS prescription_items_patient_select_own ON public.prescription_items;
CREATE POLICY prescription_items_patient_select_own ON public.prescription_items
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND prescription_id IN (
      SELECT id FROM public.prescriptions
      WHERE patient_id IN (
        SELECT id FROM public.patients WHERE profile_id = auth.uid()
      )
    )
  );

-- NOTE: Receptionist has NO access to prescription_items


-- ============================================================================
-- Task 2.10 — follow_ups
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.follow_ups (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id     uuid NOT NULL REFERENCES public.patients(id),
  doctor_id      uuid NOT NULL REFERENCES public.doctors(id),
  appointment_id uuid REFERENCES public.appointments(id),
  scheduled_date date NOT NULL,
  reason         text,
  status         public.follow_up_status NOT NULL DEFAULT 'pending',
  reminder_sent  boolean NOT NULL DEFAULT false,
  created_by     uuid NOT NULL REFERENCES public.profiles(id),
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_follow_ups_scheduled ON public.follow_ups(scheduled_date, status, reminder_sent);

ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;

-- follow_ups: admin ALL
DROP POLICY IF EXISTS follow_ups_admin_all ON public.follow_ups;
CREATE POLICY follow_ups_admin_all ON public.follow_ups
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- follow_ups: doctor SELECT own
DROP POLICY IF EXISTS follow_ups_doctor_select ON public.follow_ups;
CREATE POLICY follow_ups_doctor_select ON public.follow_ups
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

-- follow_ups: doctor INSERT own
DROP POLICY IF EXISTS follow_ups_doctor_insert ON public.follow_ups;
CREATE POLICY follow_ups_doctor_insert ON public.follow_ups
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

-- follow_ups: doctor UPDATE own
DROP POLICY IF EXISTS follow_ups_doctor_update ON public.follow_ups;
CREATE POLICY follow_ups_doctor_update ON public.follow_ups
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

-- follow_ups: patient SELECT own
DROP POLICY IF EXISTS follow_ups_patient_select_own ON public.follow_ups;
CREATE POLICY follow_ups_patient_select_own ON public.follow_ups
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND patient_id IN (
      SELECT id FROM public.patients WHERE profile_id = auth.uid()
    )
  );


-- ============================================================================
-- Task 2.11 — referrals
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.referrals (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id            uuid NOT NULL REFERENCES public.patients(id),
  referring_doctor_id   uuid NOT NULL REFERENCES public.doctors(id),
  referred_to_doctor_id uuid NOT NULL REFERENCES public.doctors(id),
  reason                text NOT NULL,
  notes                 text,
  status                public.referral_status NOT NULL DEFAULT 'pending',
  referred_at           timestamptz NOT NULL DEFAULT now(),
  resolved_at           timestamptz,
  CONSTRAINT referral_different_doctors CHECK (referring_doctor_id <> referred_to_doctor_id)
);

ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

-- referrals: admin ALL
DROP POLICY IF EXISTS referrals_admin_all ON public.referrals;
CREATE POLICY referrals_admin_all ON public.referrals
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- referrals: doctor CRUD (referring or referred-to)
DROP POLICY IF EXISTS referrals_doctor_select ON public.referrals;
CREATE POLICY referrals_doctor_select ON public.referrals
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND (
      referring_doctor_id IN (SELECT id FROM public.doctors WHERE profile_id = auth.uid())
      OR referred_to_doctor_id IN (SELECT id FROM public.doctors WHERE profile_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS referrals_doctor_insert ON public.referrals;
CREATE POLICY referrals_doctor_insert ON public.referrals
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND referring_doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS referrals_doctor_update ON public.referrals;
CREATE POLICY referrals_doctor_update ON public.referrals
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND (
      referring_doctor_id IN (SELECT id FROM public.doctors WHERE profile_id = auth.uid())
      OR referred_to_doctor_id IN (SELECT id FROM public.doctors WHERE profile_id = auth.uid())
    )
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND (
      referring_doctor_id IN (SELECT id FROM public.doctors WHERE profile_id = auth.uid())
      OR referred_to_doctor_id IN (SELECT id FROM public.doctors WHERE profile_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS referrals_doctor_delete ON public.referrals;
CREATE POLICY referrals_doctor_delete ON public.referrals
  FOR DELETE
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND referring_doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

-- referrals: patient SELECT own
DROP POLICY IF EXISTS referrals_patient_select_own ON public.referrals;
CREATE POLICY referrals_patient_select_own ON public.referrals
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND patient_id IN (
      SELECT id FROM public.patients WHERE profile_id = auth.uid()
    )
  );


-- ============================================================================
-- Task 2.12 — interactions
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.interactions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id   uuid NOT NULL REFERENCES public.patients(id),
  type         public.interaction_type NOT NULL,
  title        text NOT NULL,
  description  text,
  triggered_by uuid REFERENCES public.profiles(id),
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_interactions_patient ON public.interactions(patient_id, created_at DESC);

ALTER TABLE public.interactions ENABLE ROW LEVEL SECURITY;

-- interactions: admin ALL
DROP POLICY IF EXISTS interactions_admin_all ON public.interactions;
CREATE POLICY interactions_admin_all ON public.interactions
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- interactions: doctor SELECT own patients
DROP POLICY IF EXISTS interactions_doctor_select ON public.interactions;
CREATE POLICY interactions_doctor_select ON public.interactions
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND patient_id IN (
      SELECT DISTINCT a.patient_id FROM public.appointments a
      WHERE a.doctor_id IN (
        SELECT id FROM public.doctors WHERE profile_id = auth.uid()
      )
    )
  );

-- interactions: doctor INSERT
DROP POLICY IF EXISTS interactions_doctor_insert ON public.interactions;
CREATE POLICY interactions_doctor_insert ON public.interactions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
  );

-- interactions: receptionist SELECT
DROP POLICY IF EXISTS interactions_receptionist_select ON public.interactions;
CREATE POLICY interactions_receptionist_select ON public.interactions
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  );

-- interactions: receptionist INSERT
DROP POLICY IF EXISTS interactions_receptionist_insert ON public.interactions;
CREATE POLICY interactions_receptionist_insert ON public.interactions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  );

-- interactions: patient SELECT own
DROP POLICY IF EXISTS interactions_patient_select_own ON public.interactions;
CREATE POLICY interactions_patient_select_own ON public.interactions
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND patient_id IN (
      SELECT id FROM public.patients WHERE profile_id = auth.uid()
    )
  );


-- ============================================================================
-- Task 2.13 — notifications
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.notifications (
  id         uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid    NOT NULL REFERENCES public.patients(id),
  -- profile_id for staff (doctor/receptionist/admin) notifications
  -- NULL for patient-targeted notifications
  profile_id uuid    REFERENCES public.profiles(id),
  channel    public.notification_channel NOT NULL,
  type       public.notification_type    NOT NULL,
  subject    text,
  body       text,
  status     public.notification_status  NOT NULL DEFAULT 'pending',
  -- error: failure reason when status='failed'
  error      text,
  -- provider: which backend handled delivery (resend/smtp_local/msg91/console/skipped)
  provider   text,
  sent_at    timestamptz,
  -- read_at: NULL = unread; set when user opens NotificationBell
  read_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_patient   ON public.notifications(patient_id,  created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_profile   ON public.notifications(profile_id,  created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_status    ON public.notifications(status, provider, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- notifications: admin ALL
DROP POLICY IF EXISTS notifications_admin_all ON public.notifications;
CREATE POLICY notifications_admin_all ON public.notifications
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- notifications: patient SELECT own
DROP POLICY IF EXISTS notifications_patient_select_own ON public.notifications;
CREATE POLICY notifications_patient_select_own ON public.notifications
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND patient_id IN (
      SELECT id FROM public.patients WHERE profile_id = auth.uid()
    )
  );

-- notifications: staff SELECT own (by profile_id)
DROP POLICY IF EXISTS notifications_staff_select_own ON public.notifications;
CREATE POLICY notifications_staff_select_own ON public.notifications
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) IN (
      'doctor'::public.user_role,
      'receptionist'::public.user_role
    )
    AND profile_id = auth.uid()
  );

-- notifications: staff UPDATE own (mark as read)
DROP POLICY IF EXISTS notifications_staff_update_own ON public.notifications;
CREATE POLICY notifications_staff_update_own ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

-- notifications: patient UPDATE own (mark as read)
DROP POLICY IF EXISTS notifications_patient_update_own ON public.notifications;
CREATE POLICY notifications_patient_update_own ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (
    patient_id IN (SELECT id FROM public.patients WHERE profile_id = auth.uid())
  )
  WITH CHECK (
    patient_id IN (SELECT id FROM public.patients WHERE profile_id = auth.uid())
  );


-- ============================================================================
-- Task 2.14 — feedback
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.feedback (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id              uuid NOT NULL REFERENCES public.patients(id),
  doctor_id               uuid NOT NULL REFERENCES public.doctors(id),
  appointment_id          uuid NOT NULL UNIQUE REFERENCES public.appointments(id),
  rating                  integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment                 text,
  complaint               text,
  complaint_status        public.complaint_status NOT NULL DEFAULT 'none',
  complaint_assigned_to   uuid REFERENCES public.profiles(id),
  created_at              timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- feedback: admin ALL
DROP POLICY IF EXISTS feedback_admin_all ON public.feedback;
CREATE POLICY feedback_admin_all ON public.feedback
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- feedback: doctor SELECT own patients
DROP POLICY IF EXISTS feedback_doctor_select ON public.feedback;
CREATE POLICY feedback_doctor_select ON public.feedback
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
    AND doctor_id IN (
      SELECT id FROM public.doctors WHERE profile_id = auth.uid()
    )
  );

-- feedback: patient INSERT own
DROP POLICY IF EXISTS feedback_patient_insert ON public.feedback;
CREATE POLICY feedback_patient_insert ON public.feedback
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND patient_id IN (
      SELECT id FROM public.patients WHERE profile_id = auth.uid()
    )
  );

-- feedback: patient SELECT own
DROP POLICY IF EXISTS feedback_patient_select_own ON public.feedback;
CREATE POLICY feedback_patient_select_own ON public.feedback
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND patient_id IN (
      SELECT id FROM public.patients WHERE profile_id = auth.uid()
    )
  );


-- ============================================================================
-- Task 2.15 — bills + bill_items + payments
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.bills (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id     uuid NOT NULL REFERENCES public.patients(id),
  appointment_id uuid REFERENCES public.appointments(id),
  -- invoice_number: human-readable ref e.g. INV-20240101-1234
  invoice_number text UNIQUE,
  total_amount   numeric(10,2) NOT NULL,
  paid_amount    numeric(10,2) NOT NULL DEFAULT 0,
  status         public.bill_status NOT NULL DEFAULT 'pending',
  due_date       date NOT NULL,
  notes          text,
  created_by     uuid REFERENCES public.profiles(id),
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bill_items (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id     uuid NOT NULL REFERENCES public.bills(id) ON DELETE CASCADE,
  description text NOT NULL,
  quantity    integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price  numeric(10,2) NOT NULL CHECK (unit_price >= 0),
  -- total is stored explicitly (not GENERATED) so the API can insert it directly
  total       numeric(10,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.payments (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id          uuid NOT NULL REFERENCES public.bills(id),
  -- patient_id is nullable: derived from bills when needed, not required on insert
  patient_id       uuid REFERENCES public.patients(id),
  amount           numeric(10,2) NOT NULL CHECK (amount > 0),
  -- payment_method matches the code column name (not 'method')
  payment_method   public.payment_method NOT NULL,
  reference_number text,
  paid_at          timestamptz NOT NULL DEFAULT now(),
  recorded_by      uuid NOT NULL REFERENCES public.profiles(id)
);

ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- bills: admin ALL
DROP POLICY IF EXISTS bills_admin_all ON public.bills;
CREATE POLICY bills_admin_all ON public.bills
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- bills: receptionist ALL
DROP POLICY IF EXISTS bills_receptionist_all ON public.bills;
CREATE POLICY bills_receptionist_all ON public.bills
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  );

-- bills: doctor SELECT
DROP POLICY IF EXISTS bills_doctor_select ON public.bills;
CREATE POLICY bills_doctor_select ON public.bills
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
  );

-- bills: patient SELECT own
DROP POLICY IF EXISTS bills_patient_select_own ON public.bills;
CREATE POLICY bills_patient_select_own ON public.bills
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND patient_id IN (
      SELECT id FROM public.patients WHERE profile_id = auth.uid()
    )
  );

-- bill_items: admin ALL
DROP POLICY IF EXISTS bill_items_admin_all ON public.bill_items;
CREATE POLICY bill_items_admin_all ON public.bill_items
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- bill_items: receptionist ALL
DROP POLICY IF EXISTS bill_items_receptionist_all ON public.bill_items;
CREATE POLICY bill_items_receptionist_all ON public.bill_items
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  );

-- bill_items: doctor SELECT
DROP POLICY IF EXISTS bill_items_doctor_select ON public.bill_items;
CREATE POLICY bill_items_doctor_select ON public.bill_items
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
  );

-- bill_items: patient SELECT own
DROP POLICY IF EXISTS bill_items_patient_select_own ON public.bill_items;
CREATE POLICY bill_items_patient_select_own ON public.bill_items
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND bill_id IN (
      SELECT id FROM public.bills
      WHERE patient_id IN (
        SELECT id FROM public.patients WHERE profile_id = auth.uid()
      )
    )
  );

-- payments: admin ALL
DROP POLICY IF EXISTS payments_admin_all ON public.payments;
CREATE POLICY payments_admin_all ON public.payments
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- payments: receptionist ALL
DROP POLICY IF EXISTS payments_receptionist_all ON public.payments;
CREATE POLICY payments_receptionist_all ON public.payments
  FOR ALL
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  )
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'receptionist'::public.user_role
  );

-- payments: doctor SELECT
DROP POLICY IF EXISTS payments_doctor_select ON public.payments;
CREATE POLICY payments_doctor_select ON public.payments
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
  );

-- payments: patient SELECT own
DROP POLICY IF EXISTS payments_patient_select_own ON public.payments;
CREATE POLICY payments_patient_select_own ON public.payments
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND patient_id IN (
      SELECT id FROM public.patients WHERE profile_id = auth.uid()
    )
  );


-- ============================================================================
-- Task 2.16 — audit_logs
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name   text NOT NULL,
  record_id    uuid NOT NULL,
  action       public.audit_action NOT NULL,
  old_data     jsonb,
  new_data     jsonb,
  performed_by uuid REFERENCES public.profiles(id),
  performed_at timestamptz NOT NULL DEFAULT now(),
  ip_address   text
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_table ON public.audit_logs(table_name, performed_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_record ON public.audit_logs(record_id);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- audit_logs: admin SELECT only (read-only for everyone including admin)
DROP POLICY IF EXISTS audit_logs_admin_select ON public.audit_logs;
CREATE POLICY audit_logs_admin_select ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'::public.user_role
  );

-- NOTE: No INSERT/UPDATE/DELETE policy for any role.
-- Only the SECURITY DEFINER audit_trigger_fn() can write to this table.


-- ============================================================================
-- SECTION 3: FUNCTIONS & TRIGGERS (Tasks 2.17 – 2.20)
-- ============================================================================

-- ============================================================================
-- Task 2.17 — audit_trigger_fn() + attach to audited tables
-- ============================================================================

CREATE OR REPLACE FUNCTION public.audit_trigger_fn()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.audit_logs (table_name, record_id, action, old_data, new_data, performed_by)
  VALUES (
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    TG_OP::public.audit_action,
    CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END,
    CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END,
    auth.uid()
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Attach audit trigger to patients
DROP TRIGGER IF EXISTS audit_patients ON public.patients;
CREATE TRIGGER audit_patients
  AFTER INSERT OR UPDATE OR DELETE ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();

-- Attach audit trigger to medical_records
DROP TRIGGER IF EXISTS audit_medical_records ON public.medical_records;
CREATE TRIGGER audit_medical_records
  AFTER INSERT OR UPDATE OR DELETE ON public.medical_records
  FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();

-- Attach audit trigger to prescriptions
DROP TRIGGER IF EXISTS audit_prescriptions ON public.prescriptions;
CREATE TRIGGER audit_prescriptions
  AFTER INSERT OR UPDATE OR DELETE ON public.prescriptions
  FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();

-- Attach audit trigger to bills
DROP TRIGGER IF EXISTS audit_bills ON public.bills;
CREATE TRIGGER audit_bills
  AFTER INSERT OR UPDATE OR DELETE ON public.bills
  FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();

-- Attach audit trigger to payments
DROP TRIGGER IF EXISTS audit_payments ON public.payments;
CREATE TRIGGER audit_payments
  AFTER INSERT OR UPDATE OR DELETE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();

-- Attach audit trigger to appointments
DROP TRIGGER IF EXISTS audit_appointments ON public.appointments;
CREATE TRIGGER audit_appointments
  AFTER INSERT OR UPDATE OR DELETE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();


-- ============================================================================
-- Task 2.18 — handle_new_user() trigger on auth.users INSERT
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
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
    COALESCE((NEW.raw_user_meta_data->>'role')::public.user_role, 'patient')
  );
  RETURN NEW;
END;
$$;

-- Attach to auth.users INSERT
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ============================================================================
-- Task 2.19 — custom_access_token_hook() — inject user_role into JWT claims
-- ============================================================================

-- This function must be registered in Supabase Auth hooks via the dashboard
-- (Authentication > Hooks > Custom Access Token Hook) pointing to
-- public.custom_access_token_hook after running this migration.

CREATE OR REPLACE FUNCTION public.custom_access_token_hook(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  claims    jsonb;
  user_role text;
BEGIN
  -- Fetch the role for this user from profiles
  SELECT role::text
    INTO user_role
    FROM public.profiles
   WHERE id = (event->>'userId')::uuid;

  -- Inject user_role into the JWT claims object
  claims := event->'claims';
  claims := jsonb_set(claims, '{user_role}', to_jsonb(user_role));

  RETURN jsonb_set(event, '{claims}', claims);
END;
$$;

-- Grant execute permission to the supabase_auth_admin role so Supabase Auth
-- can call this hook function.
GRANT EXECUTE ON FUNCTION public.custom_access_token_hook(jsonb)
  TO supabase_auth_admin;

REVOKE EXECUTE ON FUNCTION public.custom_access_token_hook(jsonb)
  FROM authenticated, anon, public;


-- ============================================================================
-- Task 2.20 — get_patient_full_profile(patient_uuid) RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_patient_full_profile(patient_uuid uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'patient',             to_jsonb(p),
    'profile',             to_jsonb(pr),
    'emergency',           to_jsonb(ep),
    'latest_appointment',  (
      SELECT to_jsonb(a)
        FROM public.appointments a
       WHERE a.patient_id = patient_uuid
       ORDER BY a.scheduled_at DESC
       LIMIT 1
    ),
    'open_follow_ups',     (
      SELECT jsonb_agg(to_jsonb(f))
        FROM public.follow_ups f
       WHERE f.patient_id = patient_uuid
         AND f.status = 'pending'
    ),
    'outstanding_balance', (
      SELECT COALESCE(SUM(b.total_amount - b.paid_amount), 0)
        FROM public.bills b
       WHERE b.patient_id = patient_uuid
         AND b.status != 'paid'
    )
  )
  INTO result
  FROM public.patients p
  JOIN public.profiles pr ON pr.id = p.profile_id
  LEFT JOIN public.emergency_profiles ep ON ep.patient_id = p.id
  WHERE p.id = patient_uuid;

  RETURN result;
END;
$$;

-- Grant execute to authenticated users (RLS on underlying tables still applies
-- for non-SECURITY DEFINER callers, but this function bypasses RLS internally)
GRANT EXECUTE ON FUNCTION public.get_patient_full_profile(uuid)
  TO authenticated;


-- ============================================================================
-- SECTION 4: STORAGE BUCKETS
-- ============================================================================

-- Create storage buckets (private — no public access)
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('medical-records', 'medical-records', false),
  ('prescriptions',   'prescriptions',   false),
  ('invoices',        'invoices',        false)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- Storage RLS Policies — medical-records bucket
-- ============================================================================

-- Doctors can upload to medical-records
DROP POLICY IF EXISTS "medical_records_doctor_upload" ON storage.objects;
CREATE POLICY "medical_records_doctor_upload" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'medical-records'
    AND (SELECT role FROM public.profiles WHERE id = auth.uid()) IN (
      'doctor'::public.user_role, 'admin'::public.user_role
    )
  );

-- Doctors and admins can read medical-records
DROP POLICY IF EXISTS "medical_records_doctor_admin_read" ON storage.objects;
CREATE POLICY "medical_records_doctor_admin_read" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'medical-records'
    AND (SELECT role FROM public.profiles WHERE id = auth.uid()) IN (
      'doctor'::public.user_role, 'admin'::public.user_role
    )
  );

-- Patients can read their own medical-records
-- Files are stored under medical-records/[patient_id]/...
-- We check that the path starts with the patient's own patient id
DROP POLICY IF EXISTS "medical_records_patient_read_own" ON storage.objects;
CREATE POLICY "medical_records_patient_read_own" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'medical-records'
    AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.patients WHERE profile_id = auth.uid()
    )
  );

-- ============================================================================
-- Storage RLS Policies — prescriptions bucket
-- ============================================================================

-- Doctors can upload prescriptions
DROP POLICY IF EXISTS "prescriptions_doctor_upload" ON storage.objects;
CREATE POLICY "prescriptions_doctor_upload" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'prescriptions'
    AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
  );

-- Patients can read prescriptions
DROP POLICY IF EXISTS "prescriptions_patient_read" ON storage.objects;
CREATE POLICY "prescriptions_patient_read" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'prescriptions'
    AND (SELECT role FROM public.profiles WHERE id = auth.uid()) IN (
      'patient'::public.user_role, 'admin'::public.user_role
    )
  );

-- Doctors can read prescriptions they uploaded
DROP POLICY IF EXISTS "prescriptions_doctor_read" ON storage.objects;
CREATE POLICY "prescriptions_doctor_read" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'prescriptions'
    AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'doctor'::public.user_role
  );

-- ============================================================================
-- Storage RLS Policies — invoices bucket
-- ============================================================================

-- Admins and receptionists can upload invoices
DROP POLICY IF EXISTS "invoices_admin_receptionist_upload" ON storage.objects;
CREATE POLICY "invoices_admin_receptionist_upload" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'invoices'
    AND (SELECT role FROM public.profiles WHERE id = auth.uid()) IN (
      'admin'::public.user_role, 'receptionist'::public.user_role
    )
  );

-- Admins and receptionists can read all invoices
DROP POLICY IF EXISTS "invoices_admin_receptionist_read" ON storage.objects;
CREATE POLICY "invoices_admin_receptionist_read" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'invoices'
    AND (SELECT role FROM public.profiles WHERE id = auth.uid()) IN (
      'admin'::public.user_role, 'receptionist'::public.user_role
    )
  );

-- Patients can read their own invoices
-- Files stored under invoices/[patient_id]/...
DROP POLICY IF EXISTS "invoices_patient_read_own" ON storage.objects;
CREATE POLICY "invoices_patient_read_own" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'invoices'
    AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'patient'::public.user_role
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.patients WHERE profile_id = auth.uid()
    )
  );

-- ============================================================================
-- END OF MIGRATION
-- ============================================================================
-- Allow unauthenticated users to sign up (self-register as patients).
-- This is needed so the Supabase Auth signUp() call works from the public /signup page.
-- The handle_new_user trigger will auto-create their profile row with role='patient'.

-- 1. Make sure email confirmations are disabled for local dev
-- (Do this in Dashboard: Authentication > Settings > "Enable email confirmations" = OFF)
-- OR run this if using the local Supabase CLI:
-- supabase db remote set auth.email.enable_confirmations=false

-- 2. Ensure the profiles RLS allows the handle_new_user trigger to INSERT
--    (SECURITY DEFINER on the function already handles this — no extra policy needed)

-- 3. Allow patients to read their OWN profile (already exists, but verify):
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND policyname = 'profiles_own_select'
  ) THEN
    CREATE POLICY profiles_own_select ON public.profiles
      FOR SELECT USING (auth.uid() = id);
  END IF;
END $$;






UPDATE public.profiles
SET 
  role = 'admin',
  full_name = 'Eshika'
WHERE email = 'eshika@gmail.com';

SELECT id, email, full_name, role 
FROM public.profiles 
WHERE email = 'eshika@gmail.com';


-- Check: does a profile exist?
SELECT id, email, full_name, role FROM public.profiles WHERE email = 'eshika@gmail.com';

-- Fix: manually create the profile for the existing auth user
INSERT INTO public.profiles (id, email, full_name, role)
SELECT 
  u.id,
  u.email,
  COALESCE(u.raw_user_meta_data->>'full_name', 'Eshika'),
  'admin'::public.user_role
FROM auth.users u
WHERE u.email = 'eshika@gmail.com'
ON CONFLICT (id) DO UPDATE 
  SET role = 'admin', full_name = COALESCE(EXCLUDED.full_name, 'Eshika');

-- Verify
SELECT id, email, full_name, role FROM public.profiles WHERE email = 'eshika@gmail.com';





-- Fix: RLS infinite recursion on profiles table
-- The admin policy was querying profiles FROM WITHIN a profiles policy → infinite loop.
-- Replace it with a JWT-based check which doesn't touch the table at all.

DROP POLICY IF EXISTS profiles_select_admin ON public.profiles;
CREATE POLICY profiles_select_admin ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() ->> 'user_role') = 'admin'
  );

DROP POLICY IF EXISTS profiles_update_admin ON public.profiles;
CREATE POLICY profiles_update_admin ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt() ->> 'user_role') = 'admin'
  )
  WITH CHECK (
    (auth.jwt() ->> 'user_role') = 'admin'
  );

-- Fix: profiles_select_admin caused infinite recursion
-- (policy queried profiles FROM WITHIN a profiles policy)
DROP POLICY IF EXISTS profiles_select_admin ON public.profiles;
CREATE POLICY profiles_select_admin ON public.profiles
  FOR SELECT TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin');

DROP POLICY IF EXISTS profiles_update_admin ON public.profiles;
CREATE POLICY profiles_update_admin ON public.profiles
  FOR UPDATE TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin')
  WITH CHECK ((auth.jwt() ->> 'user_role') = 'admin');



  -- Ensure eshika@gmail.com has an admin profile row
INSERT INTO public.profiles (id, email, full_name, role)
SELECT 
  u.id,
  u.email,
  COALESCE(u.raw_user_meta_data->>'full_name', 'Eshika'),
  'admin'::public.user_role
FROM auth.users u
WHERE u.email = 'eshika@gmail.com'
ON CONFLICT (id) DO UPDATE 
  SET role = 'admin'::public.user_role,
      full_name = COALESCE(EXCLUDED.full_name, 'Eshika');

-- Verify
SELECT id, email, full_name, role FROM public.profiles WHERE email = 'eshika@gmail.com';










-- ── STEP 1: Fix profiles RLS (kills the infinite recursion) ──────────────────

DROP POLICY IF EXISTS profiles_select_admin ON public.profiles;
CREATE POLICY profiles_select_admin ON public.profiles
  FOR SELECT TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin' OR auth.uid() = id);

DROP POLICY IF EXISTS profiles_update_admin ON public.profiles;
CREATE POLICY profiles_update_admin ON public.profiles
  FOR UPDATE TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin' OR auth.uid() = id)
  WITH CHECK ((auth.jwt() ->> 'user_role') = 'admin' OR auth.uid() = id);

-- ── STEP 2: Give admin SELECT access to all other tables via JWT ─────────────
-- (These currently query profiles, causing the cascade 500s)

-- appointments
DROP POLICY IF EXISTS appointments_admin_all ON public.appointments;
CREATE POLICY appointments_admin_all ON public.appointments
  FOR ALL TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin')
  WITH CHECK ((auth.jwt() ->> 'user_role') = 'admin');

-- feedback
DROP POLICY IF EXISTS feedback_admin_all ON public.feedback;
CREATE POLICY feedback_admin_all ON public.feedback
  FOR ALL TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin')
  WITH CHECK ((auth.jwt() ->> 'user_role') = 'admin');

-- interactions
DROP POLICY IF EXISTS interactions_admin_all ON public.interactions;
CREATE POLICY interactions_admin_all ON public.interactions
  FOR ALL TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin')
  WITH CHECK ((auth.jwt() ->> 'user_role') = 'admin');

-- patients
DROP POLICY IF EXISTS patients_admin_all ON public.patients;
CREATE POLICY patients_admin_all ON public.patients
  FOR ALL TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin')
  WITH CHECK ((auth.jwt() ->> 'user_role') = 'admin');

-- bills
DROP POLICY IF EXISTS bills_admin_all ON public.bills;
CREATE POLICY bills_admin_all ON public.bills
  FOR ALL TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin')
  WITH CHECK ((auth.jwt() ->> 'user_role') = 'admin');

-- doctors
DROP POLICY IF EXISTS doctors_admin_all ON public.doctors;
CREATE POLICY doctors_admin_all ON public.doctors
  FOR ALL TO authenticated
  USING ((auth.jwt() ->> 'user_role') = 'admin')
  WITH CHECK ((auth.jwt() ->> 'user_role') = 'admin');

-- ── STEP 3: Ensure eshika's profile has role = admin ────────────────────────
INSERT INTO public.profiles (id, email, full_name, role)
SELECT u.id, u.email, COALESCE(u.raw_user_meta_data->>'full_name', 'Eshika'), 'admin'::public.user_role
FROM auth.users u WHERE u.email = 'eshika@gmail.com'
ON CONFLICT (id) DO UPDATE SET role = 'admin'::public.user_role;











-- DISABLE RLS on all tables (dev/demo only)
ALTER TABLE public.profiles         DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients         DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors          DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments     DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback         DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.interactions     DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills            DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_items       DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments         DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions    DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records  DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_ups       DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals        DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications    DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs       DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_profiles DISABLE ROW LEVEL SECURITY;

-- Also fix eshika as admin (one-time)
INSERT INTO public.profiles (id, email, full_name, role)
SELECT u.id, u.email, 'Eshika', 'admin'::public.user_role
FROM auth.users u WHERE u.email = 'eshika@gmail.com'
ON CONFLICT (id) DO UPDATE SET role = 'admin'::public.user_role;









-- ── Foreign key indexes (Supabase doesn't auto-index FKs) ────────────────────
CREATE INDEX IF NOT EXISTS idx_patients_profile_id       ON public.patients(profile_id);
CREATE INDEX IF NOT EXISTS idx_doctors_profile_id        ON public.doctors(profile_id);
CREATE INDEX IF NOT EXISTS idx_appointments_patient_id   ON public.appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor_id    ON public.appointments(doctor_id);
CREATE INDEX IF NOT EXISTS idx_appointments_scheduled_at ON public.appointments(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_appointments_status       ON public.appointments(status);
CREATE INDEX IF NOT EXISTS idx_bills_patient_id          ON public.bills(patient_id);
CREATE INDEX IF NOT EXISTS idx_bills_status              ON public.bills(status);
CREATE INDEX IF NOT EXISTS idx_bills_created_at          ON public.bills(created_at);
CREATE INDEX IF NOT EXISTS idx_feedback_patient_id       ON public.feedback(patient_id);
CREATE INDEX IF NOT EXISTS idx_feedback_doctor_id        ON public.feedback(doctor_id);
CREATE INDEX IF NOT EXISTS idx_feedback_complaint_status ON public.feedback(complaint_status);
CREATE INDEX IF NOT EXISTS idx_interactions_patient_id   ON public.interactions(patient_id);
CREATE INDEX IF NOT EXISTS idx_interactions_created_at   ON public.interactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient_id  ON public.prescriptions(patient_id);
CREATE INDEX IF NOT EXISTS idx_follow_ups_patient_id     ON public.follow_ups(patient_id);
CREATE INDEX IF NOT EXISTS idx_follow_ups_doctor_id      ON public.follow_ups(doctor_id);
CREATE INDEX IF NOT EXISTS idx_follow_ups_status         ON public.follow_ups(status);
CREATE INDEX IF NOT EXISTS idx_referrals_patient_id      ON public.referrals(patient_id);
CREATE INDEX IF NOT EXISTS idx_notifications_profile_id  ON public.notifications(profile_id);


-- ── Composite indexes for common query patterns ───────────────────────────────
CREATE INDEX IF NOT EXISTS idx_appts_date_status 
  ON public.appointments(scheduled_at, status);

CREATE INDEX IF NOT EXISTS idx_bills_status_created 
  ON public.bills(status, created_at);
