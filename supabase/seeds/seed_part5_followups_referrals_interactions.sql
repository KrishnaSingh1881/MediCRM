-- ============================================================
-- SEED PART 5: Follow-ups, Referrals, Interactions
-- Run AFTER Part 4. Final part.
-- ============================================================

-- ── FOLLOW-UPS ───────────────────────────────────────────────
INSERT INTO public.follow_ups (patient_id, doctor_id, appointment_id, scheduled_date, reason, status, reminder_sent, created_by)
VALUES
  -- Rahul: cardiology 6-month check
  ('d0000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000001',
   'e0000001-0000-0000-0000-000000000002',
   (now()+interval '15 days')::date,
   'Review Holter monitor results and adjust anticoagulation dose','pending',true,
   'a0000001-0000-0000-0000-000000000001'),

  -- Anjali: neurology follow-up (completed)
  ('d0000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000002',
   'e0000001-0000-0000-0000-000000000007',
   (now()-interval '1 month')::date,
   'Migraine frequency reassessment after topiramate 3-month course','completed',true,
   'a0000001-0000-0000-0000-000000000002'),

  -- Mohan: diabetes quarterly
  ('d0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000012',
   (now()+interval '45 days')::date,
   'HbA1c recheck and medication review','pending',false,
   'a0000001-0000-0000-0000-000000000005'),

  -- Mohan: cardiology follow-up (missed)
  ('d0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000001',
   'e0000001-0000-0000-0000-000000000010',
   (now()-interval '3 months')::date,
   'Post stress ECG review and coronary angiography decision','missed',true,
   'a0000001-0000-0000-0000-000000000001'),

  -- Suresh: orthopedic physiotherapy review
  ('d0000001-0000-0000-0000-000000000005','b0000001-0000-0000-0000-000000000003',
   'e0000001-0000-0000-0000-000000000018',
   (now()+interval '30 days')::date,
   'Assess physiotherapy progress and consider surgical option if no improvement','pending',false,
   'a0000001-0000-0000-0000-000000000003'),

  -- Preethi: psoriasis treatment follow-up
  ('d0000001-0000-0000-0000-000000000006','b0000001-0000-0000-0000-000000000004',
   'e0000001-0000-0000-0000-000000000019',
   (now()+interval '20 days')::date,
   'Methotrexate toxicity monitoring - LFT and CBC check','pending',true,
   'a0000001-0000-0000-0000-000000000004'),

  -- Deepak: diabetes insulin titration
  ('d0000001-0000-0000-0000-000000000007','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000022',
   (now()+interval '7 days')::date,
   'Insulin dose titration based on home glucose log','pending',true,
   'a0000001-0000-0000-0000-000000000005'),

  -- Lakshmi: thyroid recheck
  ('d0000001-0000-0000-0000-000000000008','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000024',
   (now()+interval '14 days')::date,
   'TSH recheck after 6 weeks of levothyroxine','pending',false,
   'a0000001-0000-0000-0000-000000000005'),

  -- Amit: post-surgery cervical follow-up
  ('d0000001-0000-0000-0000-000000000009','b0000001-0000-0000-0000-000000000003',
   'e0000001-0000-0000-0000-000000000026',
   (now()+interval '60 days')::date,
   'Post-operative cervical spine follow-up','pending',false,
   'a0000001-0000-0000-0000-000000000003'),

  -- Nisha: anxiety medication review
  ('d0000001-0000-0000-0000-000000000010','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000029',
   (now()+interval '28 days')::date,
   'Escitalopram response assessment and CBT progress review','pending',false,
   'a0000001-0000-0000-0000-000000000005')

ON CONFLICT DO NOTHING;

-- ── REFERRALS ────────────────────────────────────────────────
INSERT INTO public.referrals (patient_id, referring_doctor_id, referred_to_doctor_id, reason, notes, status, referred_at, resolved_at)
VALUES
  -- GP refers Mohan to Cardiologist
  ('d0000001-0000-0000-0000-000000000003',
   'b0000001-0000-0000-0000-000000000005','b0000001-0000-0000-0000-000000000001',
   'Palpitations and exertional dyspnoea in T2DM patient with hypertension - rule out CAD',
   'Patient has controlled diabetes but new cardiac symptoms. ECG shows LVH. Urgent cardiology review needed.',
   'completed',now()-interval '10 months',now()-interval '9 months'),

  -- Cardiologist refers Deepak to GP for diabetes co-management
  ('d0000001-0000-0000-0000-000000000007',
   'b0000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000005',
   'Post-ACS stabilised patient needs glycaemic optimisation for cardiac risk reduction',
   'HbA1c 9.1% is a major cardiac risk factor. Cardiology managing CAD, GP to intensify diabetes regimen.',
   'completed',now()-interval '11 months',now()-interval '8 months'),

  -- Neurologist refers Anjali to Dermatologist for drug rash
  ('d0000001-0000-0000-0000-000000000002',
   'b0000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000004',
   'Possible drug-induced skin reaction post topiramate initiation',
   'Patient developed rash on arms 2 weeks after starting topiramate. Needs dermatology assessment before deciding to continue medication.',
   'completed',now()-interval '8 months',now()-interval '7 months'),

  -- Orthopedic refers Amit to Cardiologist for pre-op clearance
  ('d0000001-0000-0000-0000-000000000009',
   'b0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000001',
   'Pre-operative cardiac clearance required for elective cervical spine surgery',
   'Patient 42M, planned for C5-C6 discectomy. No known cardiac history but needs Echo and ECG clearance.',
   'completed',now()-interval '3 months',now()-interval '2 months'),

  -- GP refers Preethi to Neurologist for neuropathy
  ('d0000001-0000-0000-0000-000000000006',
   'b0000001-0000-0000-0000-000000000004','b0000001-0000-0000-0000-000000000002',
   'Bilateral distal sensory neuropathy in patient on methotrexate - exclude drug toxicity vs primary neuropathy',
   'Patient on MTX for psoriasis now reporting numbness in hands and feet. Need NCS/EMG and neurology opinion.',
   'accepted',now()-interval '5 months',null),

  -- GP refers Suresh to Orthopedic
  ('d0000001-0000-0000-0000-000000000005',
   'b0000001-0000-0000-0000-000000000005','b0000001-0000-0000-0000-000000000003',
   'Chronic low back pain with left leg radiation - MRI confirms L4-L5 disc herniation',
   'Conservative management failed for 3 months. MRI confirms herniation. Orthopedic evaluation for surgical vs interventional pain management.',
   'completed',now()-interval '11 months',now()-interval '10 months')

ON CONFLICT DO NOTHING;

-- ── INTERACTIONS ──────────────────────────────────────────────
INSERT INTO public.interactions (patient_id, type, title, description, triggered_by, created_at)
VALUES
  -- Rahul
  ('d0000001-0000-0000-0000-000000000001','appointment','Cardiology Initial Consultation',
   'Patient presented with chest pain and palpitations. AFib diagnosed on ECG.',
   'a0000001-0000-0000-0000-000000000001',now()-interval '11 months'),
  ('d0000001-0000-0000-0000-000000000001','prescription','Anticoagulation Started',
   'Warfarin and Metoprolol initiated for atrial fibrillation management.',
   'a0000001-0000-0000-0000-000000000001',now()-interval '11 months'+interval '1 hour'),
  ('d0000001-0000-0000-0000-000000000001','billing','Invoice INV-2024-001 Raised',
   'Bill of ₹2,400 raised for cardiology consultation and ECG.',
   'a0000001-0000-0000-0000-000000000001',now()-interval '11 months'+interval '2 hours'),

  -- Anjali
  ('d0000001-0000-0000-0000-000000000002','appointment','Neurology - Migraine Diagnosis',
   'MRI ordered after migraine with visual aura confirmed. Topiramate started.',
   'a0000001-0000-0000-0000-000000000002',now()-interval '10 months'),
  ('d0000001-0000-0000-0000-000000000002','referral','Referred to Dermatology',
   'Drug rash suspected post topiramate. Referred to Dr. Sunita Patel.',
   'a0000001-0000-0000-0000-000000000002',now()-interval '8 months'),
  ('d0000001-0000-0000-0000-000000000002','feedback','Complaint Filed - Dr. Patel Visit',
   'Patient submitted complaint regarding brief consultation during dermatology visit.',
   'c0000001-0000-0000-0000-000000000002',now()-interval '7 months'),

  -- Mohan
  ('d0000001-0000-0000-0000-000000000003','appointment','Diabetes + Hypertension Management',
   'HbA1c 8.2%, Metformin dose adjusted. BP 148/90, Losartan added.',
   'a0000001-0000-0000-0000-000000000005',now()-interval '12 months'),
  ('d0000001-0000-0000-0000-000000000003','referral','Cardiology Referral Raised',
   'New cardiac symptoms - referred to Dr. Arjun Sharma urgently.',
   'a0000001-0000-0000-0000-000000000005',now()-interval '10 months'),
  ('d0000001-0000-0000-0000-000000000003','appointment','Cardiac Workup - CAD Evaluation',
   'Stress ECG positive. Mild hypokinesia on echo. Cardiology follow-up scheduled.',
   'a0000001-0000-0000-0000-000000000001',now()-interval '9 months'),

  -- Deepak
  ('d0000001-0000-0000-0000-000000000007','appointment','Emergency - Unstable Angina',
   'Admitted as emergency. ACS workup done. Antiplatelet + statin + beta-blocker started.',
   'a0000001-0000-0000-0000-000000000001',now()-interval '11 months'),
  ('d0000001-0000-0000-0000-000000000007','billing','Insurance Claim Processed',
   'Emergency bill ₹6,500 settled via health insurance (Claim #INS-CLAIM-00891).',
   'a0000001-0000-0000-0000-000000000001',now()-interval '10 months'),
  ('d0000001-0000-0000-0000-000000000007','prescription','Insulin Therapy Initiated',
   'Insulin Glargine 10U bedtime added due to HbA1c 9.1%.',
   'a0000001-0000-0000-0000-000000000005',now()-interval '8 months'),

  -- Amit
  ('d0000001-0000-0000-0000-000000000009','appointment','Cervical Disc Herniation Diagnosed',
   'MRI confirms C5-C6 protrusion causing left arm radiculopathy.',
   'a0000001-0000-0000-0000-000000000003',now()-interval '6 months'),
  ('d0000001-0000-0000-0000-000000000009','referral','Pre-Op Cardiac Referral',
   'Referred to Dr. Arjun Sharma for cardiac clearance before spinal surgery.',
   'a0000001-0000-0000-0000-000000000003',now()-interval '3 months'),
  ('d0000001-0000-0000-0000-000000000009','appointment','Cardiac Clearance Granted',
   'Echo EF 58%, LVH present. Fit for elective surgery under anaesthesia.',
   'a0000001-0000-0000-0000-000000000001',now()-interval '2 months'),

  -- Nisha
  ('d0000001-0000-0000-0000-000000000010','appointment','Eczema + GAD Initial Visit',
   'Atopic dermatitis managed with hydrocortisone. GAD diagnosed, escitalopram started.',
   'a0000001-0000-0000-0000-000000000005',now()-interval '2 months'),
  ('d0000001-0000-0000-0000-000000000010','prescription','Anxiolytic Prescription',
   'Escitalopram 10mg + Clonazepam 0.25mg PRN prescribed for GAD.',
   'a0000001-0000-0000-0000-000000000005',now()-interval '2 months'+interval '30 min'),

  -- Suresh
  ('d0000001-0000-0000-0000-000000000005','appointment','L4-L5 Disc Herniation',
   'Emergency visit - acute sciatica. MRI confirms herniation. Physiotherapy started.',
   'a0000001-0000-0000-0000-000000000003',now()-interval '10 months'),
  ('d0000001-0000-0000-0000-000000000005','billing','Partial Payment Received',
   'Patient paid ₹2,600 of ₹5,200 bill. Balance outstanding.',
   'a0000001-0000-0000-0000-000000000003',now()-interval '9 months'),

  -- Lakshmi
  ('d0000001-0000-0000-0000-000000000008','appointment','Hypothyroidism Diagnosed',
   'TSH 12.4 (high). Levothyroxine 50mcg started. TSH recheck in 6 weeks.',
   'a0000001-0000-0000-0000-000000000005',now()-interval '7 months'),
  ('d0000001-0000-0000-0000-000000000008','feedback','5-Star Feedback Received',
   'Patient gave 5 stars and praised Dr. Vikram for patience and thoroughness.',
   'c0000001-0000-0000-0000-000000000008',now()-interval '6 months')

ON CONFLICT DO NOTHING;

SELECT 'Part 5 complete: 10 follow-ups, 6 referrals, 21 interactions seeded. ALL DONE!' AS status;
