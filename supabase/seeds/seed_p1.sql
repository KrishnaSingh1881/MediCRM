-- ============================================================================
-- PART 1 / 4 — Profiles, Doctors, Patients, Emergency Profiles, Schedules
-- UUIDs: a=6d16f85c  b=e5351321  c=9bfb9335  x=b063e5fc  y=3a91197a
-- ============================================================================

DO $$
DECLARE
  d1_uid uuid := '6d16f85c-cc58-4bea-ae3e-0b24568066b9'; -- a@x.com  → doctor
  d2_uid uuid := 'e5351321-0352-46c5-8241-428454aa23c3'; -- b@x.com  → doctor
  p1_uid uuid := '9bfb9335-ecf4-491f-b03a-e62b9fd5ba7a'; -- c@x.com  → patient
  p2_uid uuid := 'b063e5fc-697f-4622-95ed-856efd07ee4f'; -- x@x.com  → patient
  p3_uid uuid := '3a91197a-3a67-4d5a-8932-38b915665a9b'; -- y@x.com  → patient
  d1_doc_id uuid;
  d2_doc_id uuid;
  p1_pat_id uuid;
  p2_pat_id uuid;
  p3_pat_id uuid;
BEGIN

  -- ── 1. PROFILES ───────────────────────────────────────────────────────────
  INSERT INTO public.profiles (id, email, full_name, role, phone) VALUES
    (d1_uid, 'a@x.com', 'Aisha Varma',  'doctor',  '+91-9811000001')
    ON CONFLICT (id) DO UPDATE SET full_name='Aisha Varma',  role='doctor',  phone=EXCLUDED.phone;
  INSERT INTO public.profiles (id, email, full_name, role, phone) VALUES
    (d2_uid, 'b@x.com', 'Kabir Singh',  'doctor',  '+91-9811000002')
    ON CONFLICT (id) DO UPDATE SET full_name='Kabir Singh',  role='doctor',  phone=EXCLUDED.phone;
  INSERT INTO public.profiles (id, email, full_name, role, phone) VALUES
    (p1_uid, 'c@x.com', 'Rohan Malhotra',   'patient', '+91-9811000003')
    ON CONFLICT (id) DO UPDATE SET full_name='Rohan Malhotra',   role='patient', phone=EXCLUDED.phone;
  INSERT INTO public.profiles (id, email, full_name, role, phone) VALUES
    (p2_uid, 'x@x.com', 'Sanya Kapoor',     'patient', '+91-9811000004')
    ON CONFLICT (id) DO UPDATE SET full_name='Sanya Kapoor',     role='patient', phone=EXCLUDED.phone;
  INSERT INTO public.profiles (id, email, full_name, role, phone) VALUES
    (p3_uid, 'y@x.com', 'Arjun Reddy',      'patient', '+91-9811000005')
    ON CONFLICT (id) DO UPDATE SET full_name='Arjun Reddy',      role='patient', phone=EXCLUDED.phone;

  -- ── 2. DOCTORS ────────────────────────────────────────────────────────────
  SELECT id INTO d1_doc_id FROM public.doctors WHERE profile_id = d1_uid;
  IF d1_doc_id IS NULL THEN
    INSERT INTO public.doctors (profile_id, specialization, qualification, experience_years, consultation_fee, bio, is_active)
    VALUES (d1_uid, 'Cardiology', 'MBBS, MD (Cardiology), FACC', 12, 1200.00,
      'Dr. Aisha Varma is a leading interventional cardiologist specialising in coronary artery disease, heart failure, and preventive cardiac care. She completed her fellowship at AIIMS Delhi.', true)
    RETURNING id INTO d1_doc_id;
  END IF;

  SELECT id INTO d2_doc_id FROM public.doctors WHERE profile_id = d2_uid;
  IF d2_doc_id IS NULL THEN
    INSERT INTO public.doctors (profile_id, specialization, qualification, experience_years, consultation_fee, bio, is_active)
    VALUES (d2_uid, 'Neurology', 'MBBS, MD, DM (Neurology)', 10, 1500.00,
      'Dr. Kabir Singh specialises in headache disorders, epilepsy, and stroke management. He trained at NIMHANS Bangalore and has published 18 peer-reviewed papers.', true)
    RETURNING id INTO d2_doc_id;
  END IF;

  -- ── 3. PATIENTS ───────────────────────────────────────────────────────────
  SELECT id INTO p1_pat_id FROM public.patients WHERE profile_id = p1_uid;
  IF p1_pat_id IS NULL THEN
    INSERT INTO public.patients (profile_id, date_of_birth, gender, address, occupation, status)
    VALUES (p1_uid, '1992-05-14', 'male', 'HSR Layout, Bengaluru - 560102', 'Software Engineer', 'active')
    RETURNING id INTO p1_pat_id;
  END IF;

  SELECT id INTO p2_pat_id FROM public.patients WHERE profile_id = p2_uid;
  IF p2_pat_id IS NULL THEN
    INSERT INTO public.patients (profile_id, date_of_birth, gender, address, occupation, status)
    VALUES (p2_uid, '1995-11-20', 'female', 'Koramangala, Bengaluru - 560095', 'Marketing Manager', 'active')
    RETURNING id INTO p2_pat_id;
  END IF;

  SELECT id INTO p3_pat_id FROM public.patients WHERE profile_id = p3_uid;
  IF p3_pat_id IS NULL THEN
    INSERT INTO public.patients (profile_id, date_of_birth, gender, address, occupation, status)
    VALUES (p3_uid, '1988-03-05', 'male', 'Indiranagar, Bengaluru - 560038', 'Business Owner', 'active')
    RETURNING id INTO p3_pat_id;
  END IF;

  -- ── 4. EMERGENCY PROFILES ─────────────────────────────────────────────────
  INSERT INTO public.emergency_profiles (patient_id, blood_group, allergies, critical_conditions, emergency_contact_name, emergency_contact_phone, emergency_contact_relation)
  VALUES (p1_pat_id, 'B+', '{Penicillin}', '{Hypertension}', 'Rajesh Malhotra', '+91-9999000001', 'Father')
  ON CONFLICT (patient_id) DO NOTHING;

  INSERT INTO public.emergency_profiles (patient_id, blood_group, allergies, critical_conditions, emergency_contact_name, emergency_contact_phone, emergency_contact_relation)
  VALUES (p2_pat_id, 'A-', '{Peanuts,Sulfa drugs}', '{}', 'Anita Kapoor', '+91-9999000002', 'Mother')
  ON CONFLICT (patient_id) DO NOTHING;

  INSERT INTO public.emergency_profiles (patient_id, blood_group, allergies, critical_conditions, emergency_contact_name, emergency_contact_phone, emergency_contact_relation)
  VALUES (p3_pat_id, 'O+', '{}', '{Type-2 Diabetes}', 'Venkatesh Reddy', '+91-9999000003', 'Spouse')
  ON CONFLICT (patient_id) DO NOTHING;

  -- ── 5. DOCTOR SCHEDULES ───────────────────────────────────────────────────
  -- Dr. Aisha: Mon-Fri 09:00–17:00, 30-min slots
  FOR i IN 1..5 LOOP
    INSERT INTO public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, buffer_minutes, max_emergency_slots)
    VALUES (d1_doc_id, i, '09:00', '17:00', 30, 5, 2)
    ON CONFLICT (doctor_id, day_of_week) DO NOTHING;
  END LOOP;
  -- Dr. Kabir: Tue-Sat 10:00–18:00, 30-min slots
  FOR i IN 2..6 LOOP
    INSERT INTO public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, buffer_minutes, max_emergency_slots)
    VALUES (d2_doc_id, i, '10:00', '18:00', 30, 5, 2)
    ON CONFLICT (doctor_id, day_of_week) DO NOTHING;
  END LOOP;

  RAISE NOTICE 'Part 1 done. doctor1=% doctor2=% pat1=% pat2=% pat3=%',
    d1_doc_id, d2_doc_id, p1_pat_id, p2_pat_id, p3_pat_id;
END $$;

-- Quick verify
SELECT p.email, p.full_name, p.role FROM public.profiles p
WHERE p.email IN ('a@x.com','b@x.com','c@x.com','x@x.com','y@x.com');
