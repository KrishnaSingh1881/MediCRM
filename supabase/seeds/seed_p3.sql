-- ============================================================================
-- PART 3 / 4 — Prescriptions, Bills, Payments  (idempotent version)
-- Run AFTER Part 2
-- ============================================================================

DO $$
DECLARE
  d1_uid    uuid := '6d16f85c-cc58-4bea-ae3e-0b24568066b9';
  d2_uid    uuid := 'e5351321-0352-46c5-8241-428454aa23c3';
  d1_doc_id uuid; d2_doc_id uuid;
  p1_pat_id uuid; p2_pat_id uuid; p3_pat_id uuid;

  a1 uuid; a2 uuid; a3 uuid; a4 uuid; a5 uuid;
  pr1 uuid; pr2 uuid; pr3 uuid;
  b1  uuid; b2  uuid; b3  uuid; b4  uuid; b5  uuid;

  sfx text := to_char(now(), 'HHMMSS'); -- unique suffix so re-runs don't clash
BEGIN
  SELECT id INTO d1_doc_id FROM public.doctors WHERE profile_id = d1_uid;
  SELECT id INTO d2_doc_id FROM public.doctors WHERE profile_id = d2_uid;
  SELECT id INTO p1_pat_id FROM public.patients WHERE profile_id = '9bfb9335-ecf4-491f-b03a-e62b9fd5ba7a';
  SELECT id INTO p2_pat_id FROM public.patients WHERE profile_id = 'b063e5fc-697f-4622-95ed-856efd07ee4f';
  SELECT id INTO p3_pat_id FROM public.patients WHERE profile_id = '3a91197a-3a67-4d5a-8932-38b915665a9b';

  -- Grab appointment IDs
  SELECT id INTO a1 FROM public.appointments WHERE patient_id=p1_pat_id AND doctor_id=d1_doc_id ORDER BY scheduled_at ASC  LIMIT 1;
  SELECT id INTO a2 FROM public.appointments WHERE patient_id=p1_pat_id AND doctor_id=d1_doc_id ORDER BY scheduled_at ASC  LIMIT 1 OFFSET 1;
  SELECT id INTO a3 FROM public.appointments WHERE patient_id=p2_pat_id AND doctor_id=d2_doc_id ORDER BY scheduled_at ASC  LIMIT 1;
  SELECT id INTO a4 FROM public.appointments WHERE patient_id=p3_pat_id AND doctor_id=d1_doc_id ORDER BY scheduled_at ASC  LIMIT 1;
  SELECT id INTO a5 FROM public.appointments WHERE patient_id=p2_pat_id AND doctor_id=d2_doc_id ORDER BY scheduled_at DESC LIMIT 1;

  -- ── PRESCRIPTIONS ─────────────────────────────────────────────────────────
  INSERT INTO public.prescriptions (patient_id, doctor_id, appointment_id, diagnosis, notes, valid_until, status)
  VALUES (p1_pat_id, d1_doc_id, a1, 'Stable Angina Pectoris',
    'Take all medications after meals. Avoid grapefruit. Follow low-fat diet.',
    current_date + interval '90 days', 'active')
  RETURNING id INTO pr1;
  INSERT INTO public.prescription_items (prescription_id, medicine_name, dosage, frequency, duration, instructions) VALUES
  (pr1, 'Aspirin',       '75mg',  'Once daily (morning)', '3 months', 'Take with breakfast'),
  (pr1, 'Atorvastatin',  '40mg',  'Once daily (night)',   '3 months', 'Take at bedtime'),
  (pr1, 'Metoprolol',    '25mg',  'Twice daily',          '3 months', 'Do not stop abruptly'),
  (pr1, 'Nitroglycerin', '0.5mg', 'SOS under tongue',     'As needed', 'Sit down first');

  INSERT INTO public.prescriptions (patient_id, doctor_id, appointment_id, diagnosis, notes, valid_until, status)
  VALUES (p2_pat_id, d2_doc_id, a3, 'Chronic Migraine with Aura',
    'Start Topiramate at low dose and titrate. Keep headache diary.',
    current_date + interval '60 days', 'active')
  RETURNING id INTO pr2;
  INSERT INTO public.prescription_items (prescription_id, medicine_name, dosage, frequency, duration, instructions) VALUES
  (pr2, 'Topiramate',  '25mg', 'Twice daily',            '2 months', 'Titrate up weekly'),
  (pr2, 'Sumatriptan', '50mg', 'SOS max 2/day',          'As needed', 'Acute attacks only'),
  (pr2, 'Domperidone', '10mg', 'Thrice daily with food', '2 weeks',  'For nausea');

  INSERT INTO public.prescriptions (patient_id, doctor_id, appointment_id, diagnosis, notes, valid_until, status)
  VALUES (p3_pat_id, d1_doc_id, a4, 'Dyslipidaemia — Type IIa',
    'Dietary modification mandatory. Recheck lipid panel in 6 weeks.',
    current_date + interval '45 days', 'active')
  RETURNING id INTO pr3;
  INSERT INTO public.prescription_items (prescription_id, medicine_name, dosage, frequency, duration, instructions) VALUES
  (pr3, 'Rosuvastatin', '10mg', 'Once daily (night)',    '45 days', 'Take at bedtime'),
  (pr3, 'Omega-3 FA',   '1g',   'Twice daily with food', '45 days', 'Reduces GI upset');

  -- ── BILLS & PAYMENTS ──────────────────────────────────────────────────────
  -- Bill 1: Rohan — first visit (paid)
  INSERT INTO public.bills (patient_id, appointment_id, invoice_number, total_amount, paid_amount, status, due_date, created_by)
  VALUES (p1_pat_id, a1, 'INV-001-'||sfx, 2400.00, 2400.00, 'paid', current_date - interval '40 days', d1_uid)
  RETURNING id INTO b1;
  INSERT INTO public.bill_items (bill_id, description, quantity, unit_price, total) VALUES
  (b1, 'Cardiology Consultation', 1, 1200.00, 1200.00),
  (b1, 'ECG (12-lead)',           1,  600.00,  600.00),
  (b1, 'Echocardiography',        1,  600.00,  600.00);
  INSERT INTO public.payments (bill_id, patient_id, amount, payment_method, reference_number, recorded_by)
  VALUES (b1, p1_pat_id, 2400.00, 'upi', 'UPI-'||sfx||'-001', d1_uid);

  -- Bill 2: Rohan — follow-up (paid)
  INSERT INTO public.bills (patient_id, appointment_id, invoice_number, total_amount, paid_amount, status, due_date, created_by)
  VALUES (p1_pat_id, a2, 'INV-002-'||sfx, 1200.00, 1200.00, 'paid', current_date - interval '15 days', d1_uid)
  RETURNING id INTO b2;
  INSERT INTO public.bill_items (bill_id, description, quantity, unit_price, total) VALUES
  (b2, 'Follow-up Consultation', 1, 1200.00, 1200.00);
  INSERT INTO public.payments (bill_id, patient_id, amount, payment_method, reference_number, recorded_by)
  VALUES (b2, p1_pat_id, 1200.00, 'card', 'CARD-'||sfx||'-002', d1_uid);

  -- Bill 3: Sanya — first visit (paid via insurance)
  INSERT INTO public.bills (patient_id, appointment_id, invoice_number, total_amount, paid_amount, status, due_date, created_by)
  VALUES (p2_pat_id, a3, 'INV-003-'||sfx, 2200.00, 2200.00, 'paid', current_date - interval '25 days', d2_uid)
  RETURNING id INTO b3;
  INSERT INTO public.bill_items (bill_id, description, quantity, unit_price, total) VALUES
  (b3, 'Neurology Consultation', 1, 1500.00, 1500.00),
  (b3, 'MRI Brain',              1,  700.00,  700.00);
  INSERT INTO public.payments (bill_id, patient_id, amount, payment_method, reference_number, recorded_by)
  VALUES (b3, p2_pat_id, 2200.00, 'insurance', 'INS-'||sfx||'-003', d2_uid);

  -- Bill 4: Arjun — partial payment
  INSERT INTO public.bills (patient_id, appointment_id, invoice_number, total_amount, paid_amount, status, due_date, created_by)
  VALUES (p3_pat_id, a4, 'INV-004-'||sfx, 1800.00, 1200.00, 'partial', current_date + interval '7 days', d1_uid)
  RETURNING id INTO b4;
  INSERT INTO public.bill_items (bill_id, description, quantity, unit_price, total) VALUES
  (b4, 'Cardiology Consultation',   1, 1200.00, 1200.00),
  (b4, 'Lipid Profile (Advanced)',  1,  600.00,  600.00);
  INSERT INTO public.payments (bill_id, patient_id, amount, payment_method, reference_number, recorded_by)
  VALUES (b4, p3_pat_id, 1200.00, 'cash', 'CASH-'||sfx||'-004', d1_uid);

  -- Bill 5: Sanya — follow-up (pending)
  INSERT INTO public.bills (patient_id, appointment_id, invoice_number, total_amount, paid_amount, status, due_date, created_by)
  VALUES (p2_pat_id, a5, 'INV-005-'||sfx, 1500.00, 0.00, 'pending', current_date + interval '14 days', d2_uid)
  RETURNING id INTO b5;
  INSERT INTO public.bill_items (bill_id, description, quantity, unit_price, total) VALUES
  (b5, 'Follow-up Consultation', 1, 1500.00, 1500.00);

  RAISE NOTICE 'Part 3 done. sfx=% pr1=% pr2=% pr3=%', sfx, pr1, pr2, pr3;
END $$;
