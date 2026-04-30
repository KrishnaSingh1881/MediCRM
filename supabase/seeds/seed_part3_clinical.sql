-- ============================================================
-- SEED PART 3: Prescriptions, Prescription Items, Medical Records
-- Run AFTER Part 2.
-- ============================================================

-- ── PRESCRIPTIONS ────────────────────────────────────────────
INSERT INTO public.prescriptions (id, patient_id, doctor_id, appointment_id, diagnosis, notes, valid_until, status)
VALUES
  ('f0000001-0000-0000-0000-000000000001',
   'd0000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000001',
   'e0000001-0000-0000-0000-000000000001',
   'Paroxysmal Atrial Fibrillation',
   'Monitor heart rate. Avoid caffeine and alcohol. Return if palpitations worsen.',
   (now()-interval '5 months')::date,'active'),

  ('f0000001-0000-0000-0000-000000000002',
   'd0000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000003',
   'Essential Hypertension - Grade 1',
   'Low-sodium diet. Exercise 30 min daily. Follow up in 3 months.',
   (now()+interval '3 months')::date,'active'),

  ('f0000001-0000-0000-0000-000000000003',
   'd0000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000002',
   'e0000001-0000-0000-0000-000000000005',
   'Migraine with Aura',
   'Avoid triggers (bright light, stress, irregular sleep). Keep headache diary.',
   (now()+interval '6 months')::date,'active'),

  ('f0000001-0000-0000-0000-000000000004',
   'd0000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000004',
   'e0000001-0000-0000-0000-000000000006',
   'Contact Dermatitis - Allergic',
   'Avoid identified allergen. Apply cream sparingly twice daily.',
   (now()-interval '1 month')::date,'expired'),

  ('f0000001-0000-0000-0000-000000000005',
   'd0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000009',
   'Type 2 Diabetes Mellitus with Hypertension',
   'Check blood sugar daily. Low carb diet. Monthly HbA1c tracking.',
   (now()+interval '3 months')::date,'active'),

  ('f0000001-0000-0000-0000-000000000006',
   'd0000001-0000-0000-0000-000000000005','b0000001-0000-0000-0000-000000000003',
   'e0000001-0000-0000-0000-000000000016',
   'L4-L5 Disc Herniation with Radiculopathy',
   'Strict bed rest for 2 weeks. Hot fomentation twice daily. Physiotherapy 3x/week.',
   (now()-interval '4 months')::date,'expired'),

  ('f0000001-0000-0000-0000-000000000007',
   'd0000001-0000-0000-0000-000000000006','b0000001-0000-0000-0000-000000000004',
   'e0000001-0000-0000-0000-000000000019',
   'Moderate Plaque Psoriasis',
   'Sun exposure 15 min daily. Avoid triggers. Regular moisturising essential.',
   (now()+interval '3 months')::date,'active'),

  ('f0000001-0000-0000-0000-000000000008',
   'd0000001-0000-0000-0000-000000000007','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000022',
   'Type 2 Diabetes - Insulin Dependent, Hypertension',
   'Insulin injection before dinner. Monitor fasting glucose daily. Diabetic diet.',
   (now()+interval '3 months')::date,'active'),

  ('f0000001-0000-0000-0000-000000000009',
   'd0000001-0000-0000-0000-000000000008','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000024',
   'Hypothyroidism',
   'Take levothyroxine on empty stomach. Recheck TSH in 6 weeks.',
   (now()+interval '6 months')::date,'active'),

  ('f0000001-0000-0000-0000-000000000010',
   'd0000001-0000-0000-0000-000000000010','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000029',
   'Generalised Anxiety Disorder (GAD)',
   'Therapy + medication combination. Avoid alcohol. Practice mindfulness daily.',
   (now()+interval '3 months')::date,'active')

ON CONFLICT (id) DO NOTHING;

-- ── PRESCRIPTION ITEMS ───────────────────────────────────────
INSERT INTO public.prescription_items (prescription_id, medicine_name, dosage, frequency, duration, instructions)
VALUES
  -- Rx 1: AFib
  ('f0000001-0000-0000-0000-000000000001','Metoprolol Succinate','25 mg','Once daily','6 months','Take with food in the morning'),
  ('f0000001-0000-0000-0000-000000000001','Warfarin','2.5 mg','Once daily (evening)','6 months','Regular INR monitoring required'),
  ('f0000001-0000-0000-0000-000000000001','Aspirin','75 mg','Once daily','6 months','Take after meals'),

  -- Rx 2: Hypertension
  ('f0000001-0000-0000-0000-000000000002','Amlodipine','5 mg','Once daily','3 months','Take at the same time each day'),
  ('f0000001-0000-0000-0000-000000000002','Telmisartan','40 mg','Once daily (morning)','3 months','Do not skip doses'),

  -- Rx 3: Migraine
  ('f0000001-0000-0000-0000-000000000003','Topiramate','25 mg','Twice daily','6 months','Increase dose gradually as advised'),
  ('f0000001-0000-0000-0000-000000000003','Sumatriptan','50 mg','As needed (max 2/day)','On demand','Use at onset of migraine only'),
  ('f0000001-0000-0000-0000-000000000003','Propranolol','20 mg','Twice daily','3 months','Do not stop abruptly'),

  -- Rx 4: Dermatitis (expired)
  ('f0000001-0000-0000-0000-000000000004','Hydrocortisone 1% Cream','Apply thin layer','Twice daily','2 weeks','Apply to affected area only, avoid eyes'),
  ('f0000001-0000-0000-0000-000000000004','Cetirizine','10 mg','Once daily at bedtime','2 weeks','May cause drowsiness'),

  -- Rx 5: T2DM + HTN
  ('f0000001-0000-0000-0000-000000000005','Metformin','500 mg','Twice daily (with meals)','3 months','Monitor for GI side effects'),
  ('f0000001-0000-0000-0000-000000000005','Glimepiride','1 mg','Once daily before breakfast','3 months','Monitor blood glucose'),
  ('f0000001-0000-0000-0000-000000000005','Losartan','50 mg','Once daily','3 months','Check BP weekly'),
  ('f0000001-0000-0000-0000-000000000005','Atorvastatin','10 mg','Once daily at night','3 months','LFT check after 3 months'),

  -- Rx 6: Disc herniation (expired)
  ('f0000001-0000-0000-0000-000000000006','Diclofenac','50 mg','Twice daily after meals','2 weeks','Take with food, avoid if stomach upset'),
  ('f0000001-0000-0000-0000-000000000006','Methocarbamol','750 mg','Three times daily','2 weeks','May cause drowsiness, avoid driving'),
  ('f0000001-0000-0000-0000-000000000006','Pantoprazole','40 mg','Once daily before breakfast','2 weeks','Gastric protection'),

  -- Rx 7: Psoriasis
  ('f0000001-0000-0000-0000-000000000007','Methotrexate','10 mg','Once weekly','3 months','Take folic acid supplement next day'),
  ('f0000001-0000-0000-0000-000000000007','Folic Acid','5 mg','Once weekly (day after MTX)','3 months','Do not take same day as methotrexate'),
  ('f0000001-0000-0000-0000-000000000007','Calcipotriol Ointment','Apply pea-size amount','Twice daily','3 months','For skin lesions only, avoid face'),

  -- Rx 8: T2DM + HTN (insulin)
  ('f0000001-0000-0000-0000-000000000008','Insulin Glargine (Lantus)','10 units','Once daily (bedtime)','Ongoing','Rotate injection sites'),
  ('f0000001-0000-0000-0000-000000000008','Metformin','1000 mg','Twice daily','Ongoing','With breakfast and dinner'),
  ('f0000001-0000-0000-0000-000000000008','Amlodipine','10 mg','Once daily','Ongoing','Monitor BP at home'),

  -- Rx 9: Hypothyroidism
  ('f0000001-0000-0000-0000-000000000009','Levothyroxine','50 mcg','Once daily (empty stomach)','6 months','Take 30 min before breakfast'),

  -- Rx 10: GAD
  ('f0000001-0000-0000-0000-000000000010','Escitalopram','10 mg','Once daily (morning)','3 months','May take 2-4 weeks for full effect'),
  ('f0000001-0000-0000-0000-000000000010','Clonazepam','0.25 mg','As needed (max 1/day)','4 weeks','Short-term use only, taper before stopping');

-- ── MEDICAL RECORDS ──────────────────────────────────────────
INSERT INTO public.medical_records (patient_id, doctor_id, appointment_id, record_type, title, description)
VALUES
  ('d0000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000001',
   'e0000001-0000-0000-0000-000000000001',
   'diagnosis','Paroxysmal Atrial Fibrillation','12-lead ECG shows irregular rhythm consistent with paroxysmal AFib. Echo: preserved EF 60%. No valvular disease.'),

  ('d0000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000001',
   'e0000001-0000-0000-0000-000000000001',
   'lab_result','Cardiac Biomarkers Panel','Troponin I: 0.02 (normal). BNP: 85 pg/mL (mildly elevated). CBC, LFT, RFT: within normal limits.'),

  ('d0000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000002',
   'e0000001-0000-0000-0000-000000000005',
   'imaging','MRI Brain - Migraine Workup','No space-occupying lesion. No acute infarct. Mild periventricular white matter changes consistent with migraine.'),

  ('d0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000009',
   'lab_result','Diabetes Panel Q1 2024','HbA1c: 8.2%, FBS: 162 mg/dL, PPBS: 224 mg/dL. Lipid: TC 210, LDL 138. Creatinine: 1.1.'),

  ('d0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000001',
   'e0000001-0000-0000-0000-000000000010',
   'imaging','Stress ECG + 2D Echo','Stress ECG: positive at 6 METS. Echo: EF 52%, mild hypokinesia inferior wall. TMT equivocal - CAD workup recommended.'),

  ('d0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000003',
   'e0000001-0000-0000-0000-000000000011',
   'imaging','X-Ray Right Knee AP & Lateral','Moderate joint space narrowing medial compartment. Osteophyte formation. Subchondral sclerosis. Grade 2 OA.'),

  ('d0000001-0000-0000-0000-000000000005','b0000001-0000-0000-0000-000000000003',
   'e0000001-0000-0000-0000-000000000016',
   'imaging','MRI Lumbar Spine','L4-L5: posterior disc herniation with left paracentral component impinging on L5 nerve root. Mild foraminal stenosis.'),

  ('d0000001-0000-0000-0000-000000000007','b0000001-0000-0000-0000-000000000001',
   'e0000001-0000-0000-0000-000000000021',
   'diagnosis','Unstable Angina - ACS Workup','Serial troponins negative. TIMI score 4 (intermediate risk). Cath deferred. Started dual antiplatelet, statin, beta-blocker.'),

  ('d0000001-0000-0000-0000-000000000008','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000024',
   'lab_result','Thyroid Function Test','TSH: 12.4 mIU/L (high), T4: 0.7 ng/dL (low), T3: 68 ng/dL (low). Consistent with primary hypothyroidism.'),

  ('d0000001-0000-0000-0000-000000000009','b0000001-0000-0000-0000-000000000003',
   'e0000001-0000-0000-0000-000000000026',
   'imaging','MRI Cervical Spine','C5-C6: broad-based disc osteophyte complex with posterior protrusion. Left foraminal narrowing causing C6 radiculopathy.'),

  ('d0000001-0000-0000-0000-000000000009','b0000001-0000-0000-0000-000000000001',
   'e0000001-0000-0000-0000-000000000027',
   'diagnosis','Pre-Operative Cardiac Evaluation','ECG: sinus rhythm, LVH pattern. Echo: EF 58%, concentric LVH, no RWMA. Cleared for elective surgery.'),

  ('d0000001-0000-0000-0000-000000000010','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000029',
   'diagnosis','Generalised Anxiety Disorder','PHQ-9: 14 (moderate depression). GAD-7: 16 (severe anxiety). Referred for CBT. Started pharmacotherapy.')

ON CONFLICT DO NOTHING;

SELECT 'Part 3 complete: 10 prescriptions, 26 prescription items, 12 medical records seeded.' AS status;
