-- ============================================================================
-- PART 2 / 4 — Appointments (past/present/future) + Medical Records
-- Run AFTER Part 1
-- ============================================================================

DO $$
DECLARE
  d1_uid uuid := '6d16f85c-cc58-4bea-ae3e-0b24568066b9';
  d2_uid uuid := 'e5351321-0352-46c5-8241-428454aa23c3';

  d1_doc_id uuid; d2_doc_id uuid;
  p1_pat_id uuid; p2_pat_id uuid; p3_pat_id uuid;

  a1 uuid; a2 uuid; a3 uuid; a4 uuid; a5 uuid; a6 uuid; a7 uuid;
BEGIN
  SELECT id INTO d1_doc_id FROM public.doctors WHERE profile_id = d1_uid;
  SELECT id INTO d2_doc_id FROM public.doctors WHERE profile_id = d2_uid;
  SELECT id INTO p1_pat_id FROM public.patients WHERE profile_id = '9bfb9335-ecf4-491f-b03a-e62b9fd5ba7a';
  SELECT id INTO p2_pat_id FROM public.patients WHERE profile_id = 'b063e5fc-697f-4622-95ed-856efd07ee4f';
  SELECT id INTO p3_pat_id FROM public.patients WHERE profile_id = '3a91197a-3a67-4d5a-8932-38b915665a9b';

  -- ── APPOINTMENTS ──────────────────────────────────────────────────────────
  -- 1. Rohan + Aisha — 45 days ago, completed
  INSERT INTO public.appointments (patient_id, doctor_id, scheduled_at, end_at, type, status, priority, reason, notes, created_by)
  VALUES (p1_pat_id, d1_doc_id,
    now()-interval '45 days', now()-interval '45 days'+interval '30 min',
    'scheduled', 'completed', 'normal',
    'Chest pain on exertion, shortness of breath.',
    'ECG and Echo ordered. Stable angina confirmed.', d1_uid)
  RETURNING id INTO a1;

  -- 2. Rohan + Aisha — 20 days ago, completed
  INSERT INTO public.appointments (patient_id, doctor_id, scheduled_at, end_at, type, status, priority, reason, notes, created_by)
  VALUES (p1_pat_id, d1_doc_id,
    now()-interval '20 days', now()-interval '20 days'+interval '30 min',
    'follow_up', 'completed', 'normal',
    'Follow-up after medication initiation.',
    'Patient responding well to Aspirin and Atorvastatin.', d1_uid)
  RETURNING id INTO a2;

  -- 3. Sanya + Kabir — 30 days ago, completed
  INSERT INTO public.appointments (patient_id, doctor_id, scheduled_at, end_at, type, status, priority, reason, notes, created_by)
  VALUES (p2_pat_id, d2_doc_id,
    now()-interval '30 days', now()-interval '30 days'+interval '30 min',
    'scheduled', 'completed', 'urgent',
    'Severe recurring migraines for 2 weeks.',
    'MRI Brain normal. Prophylactic treatment initiated.', d2_uid)
  RETURNING id INTO a3;

  -- 4. Arjun + Aisha — 15 days ago, completed
  INSERT INTO public.appointments (patient_id, doctor_id, scheduled_at, end_at, type, status, priority, reason, notes, created_by)
  VALUES (p3_pat_id, d1_doc_id,
    now()-interval '15 days', now()-interval '15 days'+interval '30 min',
    'scheduled', 'completed', 'normal',
    'Routine cardiac screening. Family history of heart disease.',
    'Lipid profile elevated. Lifestyle modifications advised.', d1_uid)
  RETURNING id INTO a4;

  -- 5. Sanya + Kabir — 5 days ago, completed
  INSERT INTO public.appointments (patient_id, doctor_id, scheduled_at, end_at, type, status, priority, reason, notes, created_by)
  VALUES (p2_pat_id, d2_doc_id,
    now()-interval '5 days', now()-interval '5 days'+interval '30 min',
    'follow_up', 'completed', 'normal',
    'Migraine follow-up.',
    'Frequency reduced from daily to 2x/week. Dosage maintained.', d2_uid)
  RETURNING id INTO a5;

  -- 6. Arjun + Kabir (referral appointment) — yesterday, confirmed
  INSERT INTO public.appointments (patient_id, doctor_id, scheduled_at, end_at, type, status, priority, reason, notes, created_by)
  VALUES (p3_pat_id, d2_doc_id,
    now()-interval '1 day', now()-interval '1 day'+interval '30 min',
    'walk_in', 'completed', 'urgent',
    'Sudden severe headache. Referred by Dr. Aisha Varma.',
    'Tension-type headache. No alarming features.', d2_uid)
  RETURNING id INTO a6;

  -- 7. Rohan + Aisha — tomorrow, confirmed (upcoming)
  INSERT INTO public.appointments (patient_id, doctor_id, scheduled_at, end_at, type, status, priority, reason, created_by)
  VALUES (p1_pat_id, d1_doc_id,
    now()+interval '1 day', now()+interval '1 day'+interval '30 min',
    'follow_up', 'confirmed', 'normal',
    'Monthly cardiac review.', d1_uid)
  RETURNING id INTO a7;

  -- ── MEDICAL RECORDS ───────────────────────────────────────────────────────
  INSERT INTO public.medical_records (patient_id, doctor_id, appointment_id, record_type, title, description) VALUES
  (p1_pat_id, d1_doc_id, a1, 'diagnosis',  'Stable Angina Pectoris',
    'Patient presents with classic stable angina. ECG shows T-wave inversions in V4-V6. Echo: EF 55%, mild wall motion abnormality. Diagnosed as stable coronary artery disease.'),
  (p1_pat_id, d1_doc_id, a1, 'lab_result', 'Lipid Panel & CBC',
    'LDL: 165 mg/dL (HIGH). HDL: 38 mg/dL (LOW). Triglycerides: 210 mg/dL. HbA1c: 5.8%. CBC within normal limits.'),
  (p1_pat_id, d1_doc_id, a2, 'general',    '1-Month Follow-up — Stable Angina',
    'Patient on Aspirin 75mg + Atorvastatin 20mg for 3 weeks. Reports significant reduction in chest pain episodes. BP: 128/82 mmHg. HR: 74 bpm.'),
  (p2_pat_id, d2_doc_id, a3, 'diagnosis',  'Chronic Migraine',
    'Patient reports >15 headache days/month for past 3 months. MRI Brain: Normal. Diagnosis: Chronic migraine with aura. Prophylactic treatment with Topiramate initiated.'),
  (p2_pat_id, d2_doc_id, a3, 'imaging',    'MRI Brain — Normal',
    'T1/T2 weighted sequences obtained. No intracranial mass, haemorrhage, or infarct identified. Normal grey-white differentiation. Ventricles and sulci within normal limits.'),
  (p3_pat_id, d1_doc_id, a4, 'diagnosis',  'Dyslipidaemia — Type IIa',
    'Lipid profile: Total cholesterol 248 mg/dL, LDL 182 mg/dL (HIGH). No current angina symptoms but family history significant (father: MI at 52). Lifestyle modification and dietary changes prescribed.'),
  (p2_pat_id, d2_doc_id, a5, 'general',    'Migraine Follow-up Month 2',
    'Topiramate 25mg BD tolerated well. Headache diary shows reduction to 6 days/month. Mild cognitive slowing reported — dose maintained. Review in 4 weeks.'),
  (p3_pat_id, d2_doc_id, a6, 'general',    'Acute Headache Evaluation',
    'Sudden-onset headache, severity 7/10. No neck stiffness. No photophobia. BP: 142/88. Fundoscopy: Normal. Diagnosis: Tension-type headache. Paracetamol + rest advised.');

  RAISE NOTICE 'Part 2 done. Appointments and medical records created.';
END $$;
