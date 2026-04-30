-- ============================================================================
-- PART 4 / 4 — Follow-ups, Referrals, Interactions
-- Run AFTER Part 3
-- ============================================================================

DO $$
DECLARE
  d1_uid uuid := '6d16f85c-cc58-4bea-ae3e-0b24568066b9';
  d2_uid uuid := 'e5351321-0352-46c5-8241-428454aa23c3';

  d1_doc_id uuid; d2_doc_id uuid;
  p1_pat_id uuid; p2_pat_id uuid; p3_pat_id uuid;
  a_last_p1 uuid; a_last_p2 uuid; a_last_p3 uuid;
BEGIN
  SELECT id INTO d1_doc_id FROM public.doctors WHERE profile_id = d1_uid;
  SELECT id INTO d2_doc_id FROM public.doctors WHERE profile_id = d2_uid;
  SELECT id INTO p1_pat_id FROM public.patients WHERE profile_id = '9bfb9335-ecf4-491f-b03a-e62b9fd5ba7a';
  SELECT id INTO p2_pat_id FROM public.patients WHERE profile_id = 'b063e5fc-697f-4622-95ed-856efd07ee4f';
  SELECT id INTO p3_pat_id FROM public.patients WHERE profile_id = '3a91197a-3a67-4d5a-8932-38b915665a9b';

  SELECT id INTO a_last_p1 FROM public.appointments WHERE patient_id=p1_pat_id ORDER BY scheduled_at DESC LIMIT 1;
  SELECT id INTO a_last_p2 FROM public.appointments WHERE patient_id=p2_pat_id ORDER BY scheduled_at DESC LIMIT 1;
  SELECT id INTO a_last_p3 FROM public.appointments WHERE patient_id=p3_pat_id ORDER BY scheduled_at DESC LIMIT 1;

  -- ── FOLLOW-UPS ────────────────────────────────────────────────────────────
  INSERT INTO public.follow_ups (patient_id, doctor_id, appointment_id, scheduled_date, reason, status, created_by) VALUES
  (p1_pat_id, d1_doc_id, a_last_p1, current_date + interval '7 days',
    'Monthly cardiac review — check BP and lipid response to medication.', 'pending', d1_uid),
  (p2_pat_id, d2_doc_id, a_last_p2, current_date + interval '14 days',
    'Migraine diary review — evaluate Topiramate efficacy at 2 months.', 'pending', d2_uid),
  (p3_pat_id, d1_doc_id, a_last_p3, current_date + interval '21 days',
    'Lipid panel recheck post dietary changes and statin therapy.', 'pending', d1_uid),
  (p3_pat_id, d2_doc_id, a_last_p3, current_date + interval '30 days',
    'Neurology review for stress-related headaches.', 'pending', d2_uid);

  -- ── REFERRALS ─────────────────────────────────────────────────────────────
  -- Aisha refers Arjun to Kabir for headache evaluation
  INSERT INTO public.referrals (patient_id, referring_doctor_id, referred_to_doctor_id, reason, notes, status) VALUES
  (p3_pat_id, d1_doc_id, d2_doc_id,
    'Acute onset headache in a hypertensive patient. Rule out secondary neurological cause.',
    'Patient has elevated BP (142/88). No focal deficits. Urgent neurology opinion requested.',
    'completed');

  -- ── INTERACTIONS ──────────────────────────────────────────────────────────
  INSERT INTO public.interactions (patient_id, type, title, description, triggered_by, created_at) VALUES
  -- Rohan's full interaction history
  (p1_pat_id, 'visit',        'Initial Cardiology Consultation',
    'Patient presented with stable angina. Full cardiac workup ordered. Diagnosis confirmed.', d1_uid, now()-interval '45 days'),
  (p1_pat_id, 'prescription', 'Prescription Issued — Stable Angina',
    'Aspirin 75mg + Atorvastatin 40mg + Metoprolol 25mg + Nitroglycerin SOS prescribed.', d1_uid, now()-interval '45 days'),
  (p1_pat_id, 'billing',      'Invoice INV-2024-001 Generated',
    'Bill raised for consultation + ECG + Echo. Total: ₹2400. Paid via UPI.', d1_uid, now()-interval '44 days'),
  (p1_pat_id, 'visit',        'Follow-up — Stable Angina (Month 1)',
    'Patient stable. Medication compliance good. Chest pain reduced significantly.', d1_uid, now()-interval '20 days'),
  (p1_pat_id, 'reminder',     'Upcoming Cardiac Review Reminder',
    'Reminder sent for monthly follow-up appointment scheduled tomorrow.', d1_uid, now()-interval '1 day'),

  -- Sanya's interaction history
  (p2_pat_id, 'visit',        'Initial Neurology Consultation',
    'Chronic migraine diagnosed. MRI Brain normal. Prophylactic treatment initiated.', d2_uid, now()-interval '30 days'),
  (p2_pat_id, 'prescription', 'Prescription Issued — Chronic Migraine',
    'Topiramate 25mg BD + Sumatriptan 50mg SOS + Domperidone prescribed.', d2_uid, now()-interval '30 days'),
  (p2_pat_id, 'call',         'Patient Query — Medication Side Effects',
    'Patient called reporting mild tingling in hands. Explained paraesthesia as known Topiramate side effect. Continue medication.', d2_uid, now()-interval '22 days'),
  (p2_pat_id, 'visit',        'Follow-up — Migraine (Month 2)',
    'Headache frequency reduced to 6 days/month (from 18). Good treatment response.', d2_uid, now()-interval '5 days'),
  (p2_pat_id, 'billing',      'Invoice INV-2024-005 Pending',
    'Follow-up bill raised. ₹1500 due within 14 days.', d2_uid, now()-interval '5 days'),

  -- Arjun's interaction history
  (p3_pat_id, 'visit',        'Cardiac Screening — Dyslipidaemia',
    'Elevated cholesterol (LDL 182). Family history significant. Statin therapy initiated.', d1_uid, now()-interval '15 days'),
  (p3_pat_id, 'prescription', 'Prescription Issued — Dyslipidaemia',
    'Rosuvastatin 10mg + Omega-3 FA prescribed. Low-fat diet counselling done.', d1_uid, now()-interval '15 days'),
  (p3_pat_id, 'referral',     'Referral to Neurology',
    'Referred to Dr. Kabir Singh for evaluation of acute headache in hypertensive patient.', d1_uid, now()-interval '2 days'),
  (p3_pat_id, 'visit',        'Neurology Walk-in — Acute Headache',
    'Tension-type headache confirmed. No alarming features. Conservative management.', d2_uid, now()-interval '1 day'),
  (p3_pat_id, 'email',        'Dietary Plan Shared',
    'Heart-healthy diet plan emailed to patient. Low saturated fat, high fibre recommendations.', d1_uid, now()-interval '14 days');

  RAISE NOTICE 'Part 4 done. Follow-ups, referrals, and interactions created.';
END $$;

-- ── FINAL VERIFY ─────────────────────────────────────────────────────────────
SELECT
  p.full_name,
  p.role,
  (SELECT count(*) FROM public.appointments a
   JOIN public.patients pt ON pt.id = a.patient_id WHERE pt.profile_id = p.id) AS appointments,
  (SELECT count(*) FROM public.prescriptions pr
   JOIN public.patients pt ON pt.id = pr.patient_id WHERE pt.profile_id = p.id) AS prescriptions,
  (SELECT count(*) FROM public.interactions i
   JOIN public.patients pt ON pt.id = i.patient_id WHERE pt.profile_id = p.id) AS interactions
FROM public.profiles p
WHERE p.email IN ('c@x.com','x@x.com','y@x.com')
ORDER BY p.full_name;
