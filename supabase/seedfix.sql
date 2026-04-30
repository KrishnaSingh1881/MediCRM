-- ============================================================
-- After manually creating users in Auth dashboard,
-- paste their UUIDs below and run this.
-- ============================================================

-- ⚠️  REPLACE THESE with the real UUIDs from Auth → Users dashboard
DO $$
DECLARE
  doctor_uid  uuid := 'PASTE-DOCTOR-UUID-HERE';
  patient_uid uuid := 'PASTE-PATIENT-UUID-HERE';
BEGIN

  -- ── Doctor profile ────────────────────────────────────────
  INSERT INTO public.profiles (id, email, full_name, role, phone, created_at, updated_at)
  VALUES (
    doctor_uid,
    'demo.doctor@medicrm.in',
    'Dr. Demo Doctor',
    'doctor',
    '+91-9000000099',
    now(), now()
  ) ON CONFLICT (id) DO UPDATE SET role = 'doctor';

  -- ── Doctor record (so the doctor dashboard works) ─────────
  INSERT INTO public.doctors (
    profile_id, specialization, qualification,
    experience_years, consultation_fee, bio, is_active, created_at
  ) VALUES (
    doctor_uid,
    'General Physician',
    'MBBS, MD',
    5,
    500.00,
    'Demo doctor for showcase purposes.',
    true, now()
  ) ON CONFLICT (profile_id) DO NOTHING;

  -- ── Patient profile ───────────────────────────────────────
  INSERT INTO public.profiles (id, email, full_name, role, phone, created_at, updated_at)
  VALUES (
    patient_uid,
    'demo.patient@medicrm.in',
    'Demo Patient',
    'patient',
    '+91-9000000098',
    now(), now()
  ) ON CONFLICT (id) DO UPDATE SET role = 'patient';

  -- ── Patient record ────────────────────────────────────────
  INSERT INTO public.patients (
    profile_id, date_of_birth, gender,
    blood_group, emergency_contact_name,
    emergency_contact_phone, address,
    medical_history, allergies, created_at
  ) VALUES (
    patient_uid,
    '1990-06-15',
    'male',
    'O+',
    'Emergency Contact',
    '+91-9000000097',
    '123 Demo Street, Mumbai',
    'Demo patient for showcase.',
    'None',
    now()
  ) ON CONFLICT (profile_id) DO NOTHING;

  RAISE NOTICE 'Done! Doctor: % | Patient: %', doctor_uid, patient_uid;
END $$;

-- Verify
SELECT id, email, role FROM public.profiles
WHERE email IN ('demo.doctor@medicrm.in', 'demo.patient@medicrm.in');
