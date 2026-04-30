-- ============================================================
-- SEED PART 2: Appointments
-- Run AFTER Part 1. Uses fixed UUIDs from Part 1.
-- ============================================================

-- Disable status-transition trigger so we can insert 'completed' directly
ALTER TABLE public.appointments DISABLE TRIGGER trg_validate_appointment_status;

-- ── APPOINTMENT UUID MAP (referenced by Parts 3-5) ───────────
-- e0000001-0000-0000-0000-00000000000X  (X = 01..30)

INSERT INTO public.appointments
  (id, patient_id, doctor_id, scheduled_at, end_at, type, status, priority, reason, notes, created_by)
VALUES

-- === Rahul Gupta (d01) ===
-- Seen by Cardiologist (b01), GP (b05)
('e0000001-0000-0000-0000-000000000001','d0000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000001',
 now()-interval '11 months', now()-interval '11 months'+interval '30 min',
 'scheduled','completed','urgent','Chest pain and shortness of breath','ECG done, found mild arrhythmia',
 'a0000001-0000-0000-0000-000000000001'),

('e0000001-0000-0000-0000-000000000002','d0000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000001',
 now()-interval '8 months', now()-interval '8 months'+interval '30 min',
 'follow_up','completed','normal','Follow-up: arrhythmia management','Stable on medication, Holter monitor advised',
 'a0000001-0000-0000-0000-000000000001'),

('e0000001-0000-0000-0000-000000000003','d0000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000005',
 now()-interval '5 months', now()-interval '5 months'+interval '20 min',
 'scheduled','completed','normal','Annual health checkup','BP slightly elevated, advised lifestyle changes',
 'a0000001-0000-0000-0000-000000000005'),

('e0000001-0000-0000-0000-000000000004','d0000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000001',
 now()+interval '15 days', now()+interval '15 days'+interval '30 min',
 'scheduled','confirmed','normal','Cardiology review - 6 months','',
 'a0000001-0000-0000-0000-000000000001'),

-- === Anjali Singh (d02) ===
-- Seen by Neurologist (b02), Dermatologist (b04)
('e0000001-0000-0000-0000-000000000005','d0000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000002',
 now()-interval '10 months', now()-interval '10 months'+interval '40 min',
 'scheduled','completed','urgent','Severe migraines with visual aura','MRI ordered, migraine with aura confirmed',
 'a0000001-0000-0000-0000-000000000002'),

('e0000001-0000-0000-0000-000000000006','d0000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000004',
 now()-interval '7 months', now()-interval '7 months'+interval '20 min',
 'scheduled','completed','normal','Skin rash and itching for 3 weeks','Contact dermatitis, prescribed topical steroid',
 'a0000001-0000-0000-0000-000000000004'),

('e0000001-0000-0000-0000-000000000007','d0000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000002',
 now()-interval '4 months', now()-interval '4 months'+interval '30 min',
 'follow_up','completed','normal','Neurology follow-up: migraine management','Responding well to topiramate',
 'a0000001-0000-0000-0000-000000000002'),

('e0000001-0000-0000-0000-000000000008','d0000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000002',
 now()+interval '20 days', now()+interval '20 days'+interval '30 min',
 'follow_up','pending','normal','Neurology 6-month review','',
 'a0000001-0000-0000-0000-000000000002'),

-- === Mohan Das (d03) ===
-- Seen by GP (b05), Cardiologist (b01), Orthopedic (b03)
('e0000001-0000-0000-0000-000000000009','d0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000005',
 now()-interval '12 months', now()-interval '12 months'+interval '20 min',
 'scheduled','completed','normal','Diabetes management and BP check','HbA1c 8.2, adjusted metformin dose',
 'a0000001-0000-0000-0000-000000000005'),

('e0000001-0000-0000-0000-000000000010','d0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000001',
 now()-interval '9 months', now()-interval '9 months'+interval '30 min',
 'scheduled','completed','urgent','Palpitations and exertional dyspnoea','Stress ECG done, mild CAD suspected',
 'a0000001-0000-0000-0000-000000000001'),

('e0000001-0000-0000-0000-000000000011','d0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000003',
 now()-interval '6 months', now()-interval '6 months'+interval '30 min',
 'scheduled','completed','normal','Right knee pain for 6 months','X-ray: moderate osteoarthritis, physiotherapy advised',
 'a0000001-0000-0000-0000-000000000003'),

('e0000001-0000-0000-0000-000000000012','d0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000005',
 now()-interval '3 months', now()-interval '3 months'+interval '20 min',
 'follow_up','completed','normal','Diabetes quarterly review','HbA1c improved to 7.4',
 'a0000001-0000-0000-0000-000000000005'),

-- === Kavya Reddy (d04) ===
-- Seen by Dermatologist (b04), GP (b05)
('e0000001-0000-0000-0000-000000000013','d0000001-0000-0000-0000-000000000004','b0000001-0000-0000-0000-000000000004',
 now()-interval '9 months', now()-interval '9 months'+interval '20 min',
 'scheduled','completed','normal','Acne and pigmentation concerns','Prescribed tretinoin cream and vitamin C serum',
 'a0000001-0000-0000-0000-000000000004'),

('e0000001-0000-0000-0000-000000000014','d0000001-0000-0000-0000-000000000004','b0000001-0000-0000-0000-000000000005',
 now()-interval '5 months', now()-interval '5 months'+interval '20 min',
 'scheduled','completed','normal','General checkup - fatigue and low energy','Thyroid function test ordered',
 'a0000001-0000-0000-0000-000000000005'),

('e0000001-0000-0000-0000-000000000015','d0000001-0000-0000-0000-000000000004','b0000001-0000-0000-0000-000000000004',
 now()+interval '10 days', now()+interval '10 days'+interval '20 min',
 'follow_up','pending','normal','Dermatology follow-up: acne treatment response','',
 'a0000001-0000-0000-0000-000000000004'),

-- === Suresh Kumar (d05) ===
-- Seen by Orthopedic (b03), GP (b05)
('e0000001-0000-0000-0000-000000000016','d0000001-0000-0000-0000-000000000005','b0000001-0000-0000-0000-000000000003',
 now()-interval '10 months', now()-interval '10 months'+interval '30 min',
 'scheduled','completed','urgent','Severe low back pain radiating to left leg','MRI: L4-L5 disc herniation',
 'a0000001-0000-0000-0000-000000000003'),

('e0000001-0000-0000-0000-000000000017','d0000001-0000-0000-0000-000000000005','b0000001-0000-0000-0000-000000000005',
 now()-interval '7 months', now()-interval '7 months'+interval '20 min',
 'scheduled','completed','normal','Hypertension and lifestyle counselling','BP 148/92, started amlodipine',
 'a0000001-0000-0000-0000-000000000005'),

('e0000001-0000-0000-0000-000000000018','d0000001-0000-0000-0000-000000000005','b0000001-0000-0000-0000-000000000003',
 now()-interval '3 months', now()-interval '3 months'+interval '30 min',
 'follow_up','completed','normal','Ortho follow-up: back pain management','Improved after physiotherapy, advised to continue',
 'a0000001-0000-0000-0000-000000000003'),

-- === Preethi Iyer (d06) ===
-- Seen by Dermatologist (b04), Neurologist (b02)
('e0000001-0000-0000-0000-000000000019','d0000001-0000-0000-0000-000000000006','b0000001-0000-0000-0000-000000000004',
 now()-interval '8 months', now()-interval '8 months'+interval '20 min',
 'scheduled','completed','normal','Psoriasis flare-up on elbows and knees','Moderate plaque psoriasis, started methotrexate',
 'a0000001-0000-0000-0000-000000000004'),

('e0000001-0000-0000-0000-000000000020','d0000001-0000-0000-0000-000000000006','b0000001-0000-0000-0000-000000000002',
 now()-interval '4 months', now()-interval '4 months'+interval '40 min',
 'scheduled','completed','normal','Numbness in hands and feet','EMG/NCS done: mild peripheral neuropathy',
 'a0000001-0000-0000-0000-000000000002'),

-- === Deepak Joshi (d07) ===
-- Seen by Cardiologist (b01), GP (b05), Orthopedic (b03)
('e0000001-0000-0000-0000-000000000021','d0000001-0000-0000-0000-000000000007','b0000001-0000-0000-0000-000000000001',
 now()-interval '11 months', now()-interval '11 months'+interval '30 min',
 'scheduled','completed','critical','Acute chest pain with diaphoresis','STEMI ruled out, unstable angina diagnosed',
 'a0000001-0000-0000-0000-000000000001'),

('e0000001-0000-0000-0000-000000000022','d0000001-0000-0000-0000-000000000007','b0000001-0000-0000-0000-000000000005',
 now()-interval '8 months', now()-interval '8 months'+interval '20 min',
 'follow_up','completed','normal','Diabetes and BP management','HbA1c 9.1, insulin therapy initiated',
 'a0000001-0000-0000-0000-000000000005'),

('e0000001-0000-0000-0000-000000000023','d0000001-0000-0000-0000-000000000007','b0000001-0000-0000-0000-000000000003',
 now()-interval '4 months', now()-interval '4 months'+interval '30 min',
 'scheduled','completed','normal','Hip replacement follow-up at 6 months','Recovery progressing well',
 'a0000001-0000-0000-0000-000000000003'),

-- === Lakshmi Pillai (d08) ===
-- Seen by GP (b05), Neurologist (b02)
('e0000001-0000-0000-0000-000000000024','d0000001-0000-0000-0000-000000000008','b0000001-0000-0000-0000-000000000005',
 now()-interval '7 months', now()-interval '7 months'+interval '20 min',
 'scheduled','completed','normal','Fatigue, hair loss and weight gain','Thyroid panel: hypothyroidism, started levothyroxine',
 'a0000001-0000-0000-0000-000000000005'),

('e0000001-0000-0000-0000-000000000025','d0000001-0000-0000-0000-000000000008','b0000001-0000-0000-0000-000000000002',
 now()-interval '3 months', now()-interval '3 months'+interval '30 min',
 'scheduled','completed','normal','Headaches and dizziness spells','Vertigo: Epley manoeuvre performed',
 'a0000001-0000-0000-0000-000000000002'),

-- === Amit Verma (d09) ===
-- Seen by Orthopedic (b03), Cardiologist (b01)
('e0000001-0000-0000-0000-000000000026','d0000001-0000-0000-0000-000000000009','b0000001-0000-0000-0000-000000000003',
 now()-interval '6 months', now()-interval '6 months'+interval '30 min',
 'scheduled','completed','urgent','Neck pain with left arm tingling','MRI cervical spine: C5-C6 disc protrusion',
 'a0000001-0000-0000-0000-000000000003'),

('e0000001-0000-0000-0000-000000000027','d0000001-0000-0000-0000-000000000009','b0000001-0000-0000-0000-000000000001',
 now()-interval '2 months', now()-interval '2 months'+interval '30 min',
 'scheduled','completed','normal','Pre-operative cardiac clearance','Fit for surgery, mild LVH on Echo',
 'a0000001-0000-0000-0000-000000000001'),

-- === Nisha Agarwal (d10) ===
-- Seen by Dermatologist (b04), GP (b05), Neurologist (b02)
('e0000001-0000-0000-0000-000000000028','d0000001-0000-0000-0000-000000000010','b0000001-0000-0000-0000-000000000004',
 now()-interval '5 months', now()-interval '5 months'+interval '20 min',
 'scheduled','completed','normal','Eczema flare-up and dry skin','Moderate atopic dermatitis, moisturiser + hydrocortisone',
 'a0000001-0000-0000-0000-000000000004'),

('e0000001-0000-0000-0000-000000000029','d0000001-0000-0000-0000-000000000010','b0000001-0000-0000-0000-000000000005',
 now()-interval '2 months', now()-interval '2 months'+interval '20 min',
 'scheduled','completed','normal','Stress and anxiety management','GAD diagnosed, CBT referral + escitalopram',
 'a0000001-0000-0000-0000-000000000005'),

('e0000001-0000-0000-0000-000000000030','d0000001-0000-0000-0000-000000000010','b0000001-0000-0000-0000-000000000002',
 now()+interval '25 days', now()+interval '25 days'+interval '30 min',
 'scheduled','pending','normal','Sleep disturbances and memory issues','',
 'a0000001-0000-0000-0000-000000000002')

ON CONFLICT (id) DO NOTHING;

-- Re-enable trigger
ALTER TABLE public.appointments ENABLE TRIGGER trg_validate_appointment_status;

SELECT 'Part 2 complete: 30 appointments seeded.' AS status;
