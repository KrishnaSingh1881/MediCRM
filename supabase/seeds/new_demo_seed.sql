-- ============================================================================
-- SEED DATA FOR 5 NEW MANUALLY CREATED USERS (Robust Version)
-- Works even if UNIQUE constraints are missing on profile_id.
-- ============================================================================

DO $$
DECLARE
  -- ── USER UUIDS (from dashboard) ──────────────────────────────────────────
  d1_uid uuid := '6d16f85c-cc58-4bea-ae3e-0b24568066b9'; -- a@x.com
  d2_uid uuid := 'e5351321-0352-46c5-8241-428454aa23c3'; -- b@x.com
  p1_uid uuid := '9bfb9335-ecf4-491f-b03a-e62b9fd5ba7a'; -- c@x.com
  p2_uid uuid := 'b063e5fc-697f-4622-95ed-856efd07ee4f'; -- x@x.com
  p3_uid uuid := '3a91197a-3a67-4d5a-8932-38b915665a9b'; -- y@x.com

  -- ── Internal ID variables ────────────────────────────────────────────────
  d1_doc_id uuid; d2_doc_id uuid;
  p1_pat_id uuid; p2_pat_id uuid; p3_pat_id uuid;
  app1_id uuid; app2_id uuid; app3_id uuid;
BEGIN

  -- 1. ── PROFILES ──────────────────────────────────────────────────────────
  INSERT INTO public.profiles (id, email, full_name, role, phone) VALUES
  (d1_uid, 'a@x.com', 'Dr. Aisha Varma', 'doctor', '+91-9876543210') ON CONFLICT (id) DO UPDATE SET role = 'doctor';
  INSERT INTO public.profiles (id, email, full_name, role, phone) VALUES
  (d2_uid, 'b@x.com', 'Dr. Kabir Singh', 'doctor', '+91-9876543211') ON CONFLICT (id) DO UPDATE SET role = 'doctor';
  INSERT INTO public.profiles (id, email, full_name, role, phone) VALUES
  (p1_uid, 'c@x.com', 'Rohan Malhotra', 'patient', '+91-9876543212') ON CONFLICT (id) DO UPDATE SET role = 'patient';
  INSERT INTO public.profiles (id, email, full_name, role, phone) VALUES
  (p2_uid, 'x@x.com', 'Sanya Kapoor', 'patient', '+91-9876543213') ON CONFLICT (id) DO UPDATE SET role = 'patient';
  INSERT INTO public.profiles (id, email, full_name, role, phone) VALUES
  (p3_uid, 'y@x.com', 'Arjun Reddy', 'patient', '+91-9876543214') ON CONFLICT (id) DO UPDATE SET role = 'patient';

  -- 2. ── DOCTORS ───────────────────────────────────────────────────────────
  -- Handle Doctors (check if profile_id exists first)
  SELECT id INTO d1_doc_id FROM public.doctors WHERE profile_id = d1_uid;
  IF d1_doc_id IS NULL THEN
    INSERT INTO public.doctors (profile_id, specialization, qualification, experience_years, consultation_fee, bio)
    VALUES (d1_uid, 'Cardiology', 'MBBS, MD (Cardiology)', 12, 1200.00, 'Specialist in interventional cardiology.')
    RETURNING id INTO d1_doc_id;
  END IF;

  SELECT id INTO d2_doc_id FROM public.doctors WHERE profile_id = d2_uid;
  IF d2_doc_id IS NULL THEN
    INSERT INTO public.doctors (profile_id, specialization, qualification, experience_years, consultation_fee, bio)
    VALUES (d2_uid, 'Neurology', 'MBBS, MD, DM (Neurology)', 10, 1500.00, 'Expert in treating complex neurological disorders.')
    RETURNING id INTO d2_doc_id;
  END IF;

  -- 3. ── PATIENTS ──────────────────────────────────────────────────────────
  -- Handle Patients (check if profile_id exists first)
  SELECT id INTO p1_pat_id FROM public.patients WHERE profile_id = p1_uid;
  IF p1_pat_id IS NULL THEN
    INSERT INTO public.patients (profile_id, date_of_birth, gender, address, occupation)
    VALUES (p1_uid, '1992-05-14', 'male', 'HSR Layout, Bangalore', 'Software Engineer')
    RETURNING id INTO p1_pat_id;
  END IF;

  SELECT id INTO p2_pat_id FROM public.patients WHERE profile_id = p2_uid;
  IF p2_pat_id IS NULL THEN
    INSERT INTO public.patients (profile_id, date_of_birth, gender, address, occupation)
    VALUES (p2_uid, '1995-11-20', 'female', 'Koramangala, Bangalore', 'Marketing Manager')
    RETURNING id INTO p2_pat_id;
  END IF;

  SELECT id INTO p3_pat_id FROM public.patients WHERE profile_id = p3_uid;
  IF p3_pat_id IS NULL THEN
    INSERT INTO public.patients (profile_id, date_of_birth, gender, address, occupation)
    VALUES (p3_uid, '1988-03-05', 'male', 'Indiranagar, Bangalore', 'Business Owner')
    RETURNING id INTO p3_pat_id;
  END IF;

  -- 4. ── EMERGENCY PROFILES ────────────────────────────────────────────────
  INSERT INTO public.emergency_profiles (patient_id, blood_group, allergies, emergency_contact_name, emergency_contact_phone) VALUES
  (p1_pat_id, 'B+', '{Penicillin}', 'Rajesh Malhotra', '+91-9999999991') ON CONFLICT (patient_id) DO NOTHING;
  INSERT INTO public.emergency_profiles (patient_id, blood_group, allergies, emergency_contact_name, emergency_contact_phone) VALUES
  (p2_pat_id, 'A-', '{Peanuts, Dust}', 'Anita Kapoor', '+91-9999999992') ON CONFLICT (patient_id) DO NOTHING;
  INSERT INTO public.emergency_profiles (patient_id, blood_group, allergies, emergency_contact_name, emergency_contact_phone) VALUES
  (p3_pat_id, 'O+', '{}', 'Venkatesh Reddy', '+91-9999999993') ON CONFLICT (patient_id) DO NOTHING;

  -- 5. ── DOCTOR SCHEDULES ──────────────────────────────────────────────────
  FOR i IN 1..5 LOOP
    INSERT INTO public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes)
    VALUES (d1_doc_id, i, '09:00:00', '17:00:00', 30) ON CONFLICT (doctor_id, day_of_week) DO NOTHING;
  END LOOP;
  FOR i IN 2..6 LOOP
    INSERT INTO public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes)
    VALUES (d2_doc_id, i, '10:00:00', '18:00:00', 30) ON CONFLICT (doctor_id, day_of_week) DO NOTHING;
  END LOOP;

  -- 6. ── APPOINTMENTS ──────────────────────────────────────────────────────
  -- Note: Appointments are always new to avoid status transition errors
  INSERT INTO public.appointments (patient_id, doctor_id, scheduled_at, end_at, type, status, priority, reason, created_by)
  VALUES (p1_pat_id, d1_doc_id, now() - interval '1 day', now() - interval '1 day' + interval '30 minutes', 'scheduled', 'completed', 'normal', 'Regular checkup.', d1_uid)
  RETURNING id INTO app1_id;

  INSERT INTO public.appointments (patient_id, doctor_id, scheduled_at, end_at, type, status, priority, reason, created_by)
  VALUES (p2_pat_id, d2_doc_id, now(), now() + interval '30 minutes', 'walk_in', 'confirmed', 'urgent', 'Severe migraine.', d2_uid)
  RETURNING id INTO app2_id;

  INSERT INTO public.appointments (patient_id, doctor_id, scheduled_at, end_at, type, status, priority, reason, created_by)
  VALUES (p3_pat_id, d1_doc_id, now() + interval '1 day', now() + interval '1 day' + interval '30 minutes', 'scheduled', 'confirmed', 'normal', 'Pre-surgery consultation.', d1_uid)
  RETURNING id INTO app3_id;

  -- 7. ── MEDICAL RECORDS ───────────────────────────────────────────────────
  INSERT INTO public.medical_records (patient_id, doctor_id, appointment_id, record_type, title, description) VALUES
  (p1_pat_id, d1_doc_id, app1_id, 'diagnosis', 'Stable Angina', 'Chest pain during physical activity.'),
  (p2_pat_id, d2_doc_id, app2_id, 'general', 'Neurology Assessment', 'Migraine symptoms assessment.');

  -- 8. ── PRESCRIPTIONS ─────────────────────────────────────────────────────
  DECLARE
    pres_id uuid;
  BEGIN
    INSERT INTO public.prescriptions (patient_id, doctor_id, appointment_id, diagnosis, notes, valid_until)
    VALUES (p1_pat_id, d1_doc_id, app1_id, 'Stable Angina', 'Take meds after meals.', current_date + interval '30 days')
    RETURNING id INTO pres_id;

    INSERT INTO public.prescription_items (prescription_id, medicine_name, dosage, frequency, duration, instructions) VALUES
    (pres_id, 'Aspirin', '75mg', 'Once daily', '30 days', 'Take in the morning'),
    (pres_id, 'Atorvastatin', '20mg', 'Once daily', '30 days', 'Take at bedtime');
  END;

  -- 9. ── BILLS & PAYMENTS ──────────────────────────────────────────────────
  DECLARE
    bill_id uuid;
  BEGIN
    INSERT INTO public.bills (patient_id, appointment_id, total_amount, due_date, status, created_by)
    VALUES (p1_pat_id, app1_id, 1200.00, current_date + interval '7 days', 'paid', d1_uid)
    RETURNING id INTO bill_id;

    INSERT INTO public.bill_items (bill_id, description, quantity, unit_price, total_price)
    VALUES (bill_id, 'Consultation Fee', 1, 1200.00, 1200.00);

    INSERT INTO public.payments (bill_id, patient_id, amount, payment_method, transaction_reference, recorded_by)
    VALUES (bill_id, p1_pat_id, 1200.00, 'upi', 'UPI-' || floor(random() * 1000000)::text, d1_uid);
  END;

  RAISE NOTICE 'Seed completed successfully!';
END $$;
