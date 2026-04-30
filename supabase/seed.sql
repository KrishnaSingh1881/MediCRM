-- ============================================================
-- SEED PART 1: Users, Profiles, Doctors, Patients
-- Run this FIRST in Supabase SQL Editor
-- Password for all accounts: 12345678
-- ============================================================

-- ── DOCTOR AUTH USERS ────────────────────────────────────────
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, aud, role, raw_user_meta_data, created_at, updated_at)
VALUES
  ('a0000001-0000-0000-0000-000000000001','arjun.sharma@medicrm.in', crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Dr. Arjun Sharma"}',now(),now()),
  ('a0000001-0000-0000-0000-000000000002','priya.nair@medicrm.in',   crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Dr. Priya Nair"}',  now(),now()),
  ('a0000001-0000-0000-0000-000000000003','ravi.mehta@medicrm.in',   crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Dr. Ravi Mehta"}',  now(),now()),
  ('a0000001-0000-0000-0000-000000000004','sunita.patel@medicrm.in', crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Dr. Sunita Patel"}',now(),now()),
  ('a0000001-0000-0000-0000-000000000005','vikram.rao@medicrm.in',   crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Dr. Vikram Rao"}',  now(),now())
ON CONFLICT (id) DO NOTHING;

-- ── PATIENT AUTH USERS ───────────────────────────────────────
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, aud, role, raw_user_meta_data, created_at, updated_at)
VALUES
  ('c0000001-0000-0000-0000-000000000001','rahul.gupta@gmail.com',   crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Rahul Gupta"}',   now(),now()),
  ('c0000001-0000-0000-0000-000000000002','anjali.singh@gmail.com',  crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Anjali Singh"}',  now(),now()),
  ('c0000001-0000-0000-0000-000000000003','mohan.das@gmail.com',     crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Mohan Das"}',     now(),now()),
  ('c0000001-0000-0000-0000-000000000004','kavya.reddy@gmail.com',   crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Kavya Reddy"}',   now(),now()),
  ('c0000001-0000-0000-0000-000000000005','suresh.kumar@gmail.com',  crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Suresh Kumar"}',  now(),now()),
  ('c0000001-0000-0000-0000-000000000006','preethi.iyer@gmail.com',  crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Preethi Iyer"}',  now(),now()),
  ('c0000001-0000-0000-0000-000000000007','deepak.joshi@gmail.com',  crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Deepak Joshi"}',  now(),now()),
  ('c0000001-0000-0000-0000-000000000008','lakshmi.pillai@gmail.com',crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Lakshmi Pillai"}',now(),now()),
  ('c0000001-0000-0000-0000-000000000009','amit.verma@gmail.com',    crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Amit Verma"}',    now(),now()),
  ('c0000001-0000-0000-0000-000000000010','nisha.agarwal@gmail.com', crypt('12345678',gen_salt('bf')), now(),'authenticated','authenticated','{"full_name":"Nisha Agarwal"}', now(),now())
ON CONFLICT (id) DO NOTHING;

-- ── DOCTOR PROFILES ──────────────────────────────────────────
INSERT INTO public.profiles (id, email, full_name, role, phone, created_at)
VALUES
  ('a0000001-0000-0000-0000-000000000001','arjun.sharma@medicrm.in','Dr. Arjun Sharma','doctor','+91-9810001001',now()-interval '2 years'),
  ('a0000001-0000-0000-0000-000000000002','priya.nair@medicrm.in',  'Dr. Priya Nair',  'doctor','+91-9810001002',now()-interval '2 years'),
  ('a0000001-0000-0000-0000-000000000003','ravi.mehta@medicrm.in',  'Dr. Ravi Mehta',  'doctor','+91-9810001003',now()-interval '18 months'),
  ('a0000001-0000-0000-0000-000000000004','sunita.patel@medicrm.in','Dr. Sunita Patel','doctor','+91-9810001004',now()-interval '18 months'),
  ('a0000001-0000-0000-0000-000000000005','vikram.rao@medicrm.in',  'Dr. Vikram Rao',  'doctor','+91-9810001005',now()-interval '1 year')
ON CONFLICT (id) DO UPDATE SET role='doctor', full_name=EXCLUDED.full_name;

-- ── PATIENT PROFILES ─────────────────────────────────────────
INSERT INTO public.profiles (id, email, full_name, role, phone, created_at)
VALUES
  ('c0000001-0000-0000-0000-000000000001','rahul.gupta@gmail.com',  'Rahul Gupta',   'patient','+91-9900000001',now()-interval '14 months'),
  ('c0000001-0000-0000-0000-000000000002','anjali.singh@gmail.com', 'Anjali Singh',  'patient','+91-9900000002',now()-interval '13 months'),
  ('c0000001-0000-0000-0000-000000000003','mohan.das@gmail.com',    'Mohan Das',     'patient','+91-9900000003',now()-interval '12 months'),
  ('c0000001-0000-0000-0000-000000000004','kavya.reddy@gmail.com',  'Kavya Reddy',   'patient','+91-9900000004',now()-interval '11 months'),
  ('c0000001-0000-0000-0000-000000000005','suresh.kumar@gmail.com', 'Suresh Kumar',  'patient','+91-9900000005',now()-interval '10 months'),
  ('c0000001-0000-0000-0000-000000000006','preethi.iyer@gmail.com', 'Preethi Iyer',  'patient','+91-9900000006',now()-interval '9 months'),
  ('c0000001-0000-0000-0000-000000000007','deepak.joshi@gmail.com', 'Deepak Joshi',  'patient','+91-9900000007',now()-interval '8 months'),
  ('c0000001-0000-0000-0000-000000000008','lakshmi.pillai@gmail.com','Lakshmi Pillai','patient','+91-9900000008',now()-interval '7 months'),
  ('c0000001-0000-0000-0000-000000000009','amit.verma@gmail.com',   'Amit Verma',    'patient','+91-9900000009',now()-interval '6 months'),
  ('c0000001-0000-0000-0000-000000000010','nisha.agarwal@gmail.com','Nisha Agarwal', 'patient','+91-9900000010',now()-interval '5 months')
ON CONFLICT (id) DO UPDATE SET role='patient', full_name=EXCLUDED.full_name;

-- ── DOCTORS TABLE ────────────────────────────────────────────
-- Fixed doctor record UUIDs used by all later parts
INSERT INTO public.doctors (id, profile_id, specialization, qualification, experience_years, consultation_fee, bio, is_active)
VALUES
  ('b0000001-0000-0000-0000-000000000001','a0000001-0000-0000-0000-000000000001',
   'Cardiology','MBBS, MD (Cardiology), DM',14,800.00,
   'Senior cardiologist specializing in interventional cardiology and heart failure management. 14 years of clinical experience at leading hospitals.',true),
  ('b0000001-0000-0000-0000-000000000002','a0000001-0000-0000-0000-000000000002',
   'Neurology','MBBS, MD (Neurology), DNB',11,900.00,
   'Expert neurologist with focus on stroke rehabilitation, epilepsy, and movement disorders. Published researcher with 30+ peer-reviewed papers.',true),
  ('b0000001-0000-0000-0000-000000000003','a0000001-0000-0000-0000-000000000003',
   'Orthopedics','MBBS, MS (Orthopedics), FRCS',9,700.00,
   'Orthopedic surgeon specializing in joint replacement, sports injuries, and spine surgery. Performed 500+ successful surgeries.',true),
  ('b0000001-0000-0000-0000-000000000004','a0000001-0000-0000-0000-000000000004',
   'Dermatology','MBBS, MD (Dermatology), DVD',8,600.00,
   'Dermatologist with expertise in medical and cosmetic dermatology, psoriasis, and skin cancer screening.',true),
  ('b0000001-0000-0000-0000-000000000005','a0000001-0000-0000-0000-000000000005',
   'General Medicine','MBBS, MD (General Medicine)',12,500.00,
   'General physician experienced in managing chronic diseases, diabetes, hypertension, and preventive care.',true)
ON CONFLICT (id) DO NOTHING;

-- ── PATIENTS TABLE ───────────────────────────────────────────
INSERT INTO public.patients (id, profile_id, date_of_birth, gender, address, occupation, registration_date, status)
VALUES
  ('d0000001-0000-0000-0000-000000000001','c0000001-0000-0000-0000-000000000001',
   '1989-03-15','male','42 MG Road, Bengaluru, Karnataka','Software Engineer','2024-02-01','active'),
  ('d0000001-0000-0000-0000-000000000002','c0000001-0000-0000-0000-000000000002',
   '1996-07-22','female','15 Anna Nagar, Chennai, Tamil Nadu','Teacher','2024-03-10','active'),
  ('d0000001-0000-0000-0000-000000000003','c0000001-0000-0000-0000-000000000003',
   '1972-11-08','male','8 Lal Bagh, Lucknow, UP','Businessman','2024-04-05','active'),
  ('d0000001-0000-0000-0000-000000000004','c0000001-0000-0000-0000-000000000004',
   '2000-01-30','female','77 Hitech City, Hyderabad, Telangana','Student','2024-05-12','active'),
  ('d0000001-0000-0000-0000-000000000005','c0000001-0000-0000-0000-000000000005',
   '1979-06-18','male','22 Shivaji Nagar, Pune, Maharashtra','Farmer','2024-06-01','active'),
  ('d0000001-0000-0000-0000-000000000006','c0000001-0000-0000-0000-000000000006',
   '1986-09-25','female','3 Koramangala, Bengaluru, Karnataka','Nurse','2024-07-15','active'),
  ('d0000001-0000-0000-0000-000000000007','c0000001-0000-0000-0000-000000000007',
   '1964-04-12','male','55 Civil Lines, Delhi, Delhi','Retired','2024-08-20','active'),
  ('d0000001-0000-0000-0000-000000000008','c0000001-0000-0000-0000-000000000008',
   '1993-12-03','female','19 Panampilly Nagar, Kochi, Kerala','Homemaker','2024-09-08','active'),
  ('d0000001-0000-0000-0000-000000000009','c0000001-0000-0000-0000-000000000009',
   '1982-08-14','male','67 Salt Lake, Kolkata, WB','Driver','2024-10-01','active'),
  ('d0000001-0000-0000-0000-000000000010','c0000001-0000-0000-0000-000000000010',
   '1995-05-20','female','11 Banjara Hills, Hyderabad, Telangana','Architect','2024-11-05','active')
ON CONFLICT (id) DO NOTHING;

-- ── EMERGENCY PROFILES ───────────────────────────────────────
INSERT INTO public.emergency_profiles (patient_id, blood_group, allergies, critical_conditions, emergency_contact_name, emergency_contact_phone, emergency_contact_relation)
VALUES
  ('d0000001-0000-0000-0000-000000000001','O+',ARRAY['Penicillin'],ARRAY['Hypertension'],'Sunita Gupta','+91-9900010001','Wife'),
  ('d0000001-0000-0000-0000-000000000002','A+',ARRAY['Sulfa drugs','Aspirin'],ARRAY['Asthma'],'Rakesh Singh','+91-9900010002','Father'),
  ('d0000001-0000-0000-0000-000000000003','B+',ARRAY['NSAIDs'],ARRAY['Type 2 Diabetes','Hypertension'],'Geeta Das','+91-9900010003','Wife'),
  ('d0000001-0000-0000-0000-000000000004','AB-',ARRAY[]::text[],ARRAY[]::text[],'Ramesh Reddy','+91-9900010004','Father'),
  ('d0000001-0000-0000-0000-000000000005','O-',ARRAY['Codeine'],ARRAY['Chronic Back Pain'],'Sarla Kumar','+91-9900010005','Wife'),
  ('d0000001-0000-0000-0000-000000000006','A-',ARRAY['Latex'],ARRAY['Hypothyroidism'],'Venkat Iyer','+91-9900010006','Husband'),
  ('d0000001-0000-0000-0000-000000000007','B-',ARRAY['Statins'],ARRAY['Coronary Artery Disease','Type 2 Diabetes','Hypertension'],'Rekha Joshi','+91-9900010007','Wife'),
  ('d0000001-0000-0000-0000-000000000008','O+',ARRAY[]::text[],ARRAY['Anaemia'],'Sunil Pillai','+91-9900010008','Husband'),
  ('d0000001-0000-0000-0000-000000000009','A+',ARRAY['Ibuprofen'],ARRAY['Lumbar Spondylosis'],'Meena Verma','+91-9900010009','Wife'),
  ('d0000001-0000-0000-0000-000000000010','B+',ARRAY[]::text[],ARRAY[]::text[],'Suresh Agarwal','+91-9900010010','Father')
ON CONFLICT (patient_id) DO NOTHING;

-- ── DOCTOR SCHEDULES (Mon-Sat for each doctor) ───────────────
INSERT INTO public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, buffer_minutes, is_active)
SELECT b.id::uuid, d.dow::int, '09:00'::time, '17:00'::time, 20, 5, true
FROM (VALUES
  ('b0000001-0000-0000-0000-000000000001'::text),
  ('b0000001-0000-0000-0000-000000000002'::text),
  ('b0000001-0000-0000-0000-000000000003'::text),
  ('b0000001-0000-0000-0000-000000000004'::text),
  ('b0000001-0000-0000-0000-000000000005'::text)
) AS b(id)
CROSS JOIN (VALUES (1),(2),(3),(4),(5),(6)) AS d(dow)
ON CONFLICT (doctor_id, day_of_week) DO NOTHING;

SELECT 'Part 1 complete: 5 doctors, 10 patients seeded.' AS status;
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
-- ============================================================
-- SEED PART 4: Bills, Bill Items, Payments, Feedback
-- Run AFTER Part 3.
-- ============================================================

-- ── BILLS ────────────────────────────────────────────────────
INSERT INTO public.bills (id, patient_id, appointment_id, invoice_number, total_amount, paid_amount, status, due_date, notes, created_by)
VALUES
  ('fe000001-0000-0000-0000-000000000001',
   'd0000001-0000-0000-0000-000000000001','e0000001-0000-0000-0000-000000000001',
   'INV-2024-001',2400.00,2400.00,'paid',
   (now()-interval '10 months')::date,'Cardiology consultation + ECG',
   'a0000001-0000-0000-0000-000000000001'),

  ('fe000001-0000-0000-0000-000000000002',
   'd0000001-0000-0000-0000-000000000001','e0000001-0000-0000-0000-000000000003',
   'INV-2024-002',1200.00,1200.00,'paid',
   (now()-interval '4 months')::date,'General physician consultation + BP monitoring',
   'a0000001-0000-0000-0000-000000000005'),

  ('fe000001-0000-0000-0000-000000000003',
   'd0000001-0000-0000-0000-000000000002','e0000001-0000-0000-0000-000000000005',
   'INV-2024-003',3800.00,3800.00,'paid',
   (now()-interval '9 months')::date,'Neurology consultation + MRI brain',
   'a0000001-0000-0000-0000-000000000002'),

  ('fe000001-0000-0000-0000-000000000004',
   'd0000001-0000-0000-0000-000000000002','e0000001-0000-0000-0000-000000000006',
   'INV-2024-004',950.00,0.00,'overdue',
   (now()-interval '5 months')::date,'Dermatology consultation',
   'a0000001-0000-0000-0000-000000000004'),

  ('fe000001-0000-0000-0000-000000000005',
   'd0000001-0000-0000-0000-000000000003','e0000001-0000-0000-0000-000000000009',
   'INV-2024-005',1800.00,1800.00,'paid',
   (now()-interval '11 months')::date,'GP consultation + diabetes panel',
   'a0000001-0000-0000-0000-000000000005'),

  ('fe000001-0000-0000-0000-000000000006',
   'd0000001-0000-0000-0000-000000000003','e0000001-0000-0000-0000-000000000010',
   'INV-2024-006',4500.00,4500.00,'paid',
   (now()-interval '8 months')::date,'Cardiology + stress ECG + Echo',
   'a0000001-0000-0000-0000-000000000001'),

  ('fe000001-0000-0000-0000-000000000007',
   'd0000001-0000-0000-0000-000000000005','e0000001-0000-0000-0000-000000000016',
   'INV-2024-007',5200.00,2600.00,'partial',
   (now()-interval '8 months')::date,'Orthopedic consultation + MRI lumbar',
   'a0000001-0000-0000-0000-000000000003'),

  ('fe000001-0000-0000-0000-000000000008',
   'd0000001-0000-0000-0000-000000000006','e0000001-0000-0000-0000-000000000019',
   'INV-2024-008',1850.00,1850.00,'paid',
   (now()-interval '7 months')::date,'Dermatology + psoriasis management',
   'a0000001-0000-0000-0000-000000000004'),

  ('fe000001-0000-0000-0000-000000000009',
   'd0000001-0000-0000-0000-000000000007','e0000001-0000-0000-0000-000000000021',
   'INV-2024-009',6500.00,6500.00,'paid',
   (now()-interval '10 months')::date,'Emergency cardiology + ACS workup',
   'a0000001-0000-0000-0000-000000000001'),

  ('fe000001-0000-0000-0000-000000000010',
   'd0000001-0000-0000-0000-000000000008','e0000001-0000-0000-0000-000000000024',
   'INV-2024-010',1500.00,1500.00,'paid',
   (now()-interval '6 months')::date,'GP consultation + thyroid panel',
   'a0000001-0000-0000-0000-000000000005'),

  ('fe000001-0000-0000-0000-000000000011',
   'd0000001-0000-0000-0000-000000000009','e0000001-0000-0000-0000-000000000026',
   'INV-2024-011',4800.00,4800.00,'paid',
   (now()-interval '5 months')::date,'Orthopedic + MRI cervical spine',
   'a0000001-0000-0000-0000-000000000003'),

  ('fe000001-0000-0000-0000-000000000012',
   'd0000001-0000-0000-0000-000000000010','e0000001-0000-0000-0000-000000000029',
   'INV-2024-012',1000.00,0.00,'pending',
   (now()+interval '15 days')::date,'GP consultation + mental health evaluation',
   'a0000001-0000-0000-0000-000000000005')

ON CONFLICT (id) DO NOTHING;

-- ── BILL ITEMS ───────────────────────────────────────────────
INSERT INTO public.bill_items (bill_id, description, quantity, unit_price, total)
VALUES
  ('fe000001-0000-0000-0000-000000000001','Cardiology Consultation',1,800.00,800.00),
  ('fe000001-0000-0000-0000-000000000001','12-Lead ECG',1,500.00,500.00),
  ('fe000001-0000-0000-0000-000000000001','2D Echocardiography',1,1100.00,1100.00),

  ('fe000001-0000-0000-0000-000000000002','General Physician Consultation',1,500.00,500.00),
  ('fe000001-0000-0000-0000-000000000002','BP Monitoring (24-hr)',1,700.00,700.00),

  ('fe000001-0000-0000-0000-000000000003','Neurology Consultation',1,900.00,900.00),
  ('fe000001-0000-0000-0000-000000000003','MRI Brain (with contrast)',1,2900.00,2900.00),

  ('fe000001-0000-0000-0000-000000000004','Dermatology Consultation',1,600.00,600.00),
  ('fe000001-0000-0000-0000-000000000004','Patch Test',1,350.00,350.00),

  ('fe000001-0000-0000-0000-000000000005','General Physician Consultation',1,500.00,500.00),
  ('fe000001-0000-0000-0000-000000000005','HbA1c Test',1,450.00,450.00),
  ('fe000001-0000-0000-0000-000000000005','Lipid Profile',1,400.00,400.00),
  ('fe000001-0000-0000-0000-000000000005','Renal Function Test',1,450.00,450.00),

  ('fe000001-0000-0000-0000-000000000006','Cardiology Consultation',1,800.00,800.00),
  ('fe000001-0000-0000-0000-000000000006','Treadmill Stress Test',1,1800.00,1800.00),
  ('fe000001-0000-0000-0000-000000000006','2D Echocardiography',1,1100.00,1100.00),
  ('fe000001-0000-0000-0000-000000000006','Cardiac Biomarkers',1,800.00,800.00),

  ('fe000001-0000-0000-0000-000000000007','Orthopedic Consultation',1,700.00,700.00),
  ('fe000001-0000-0000-0000-000000000007','MRI Lumbar Spine',1,3500.00,3500.00),
  ('fe000001-0000-0000-0000-000000000007','Physiotherapy Assessment',2,500.00,1000.00),

  ('fe000001-0000-0000-0000-000000000008','Dermatology Consultation',1,600.00,600.00),
  ('fe000001-0000-0000-0000-000000000008','Skin Biopsy',1,1250.00,1250.00),

  ('fe000001-0000-0000-0000-000000000009','Emergency Cardiology Consultation',1,1500.00,1500.00),
  ('fe000001-0000-0000-0000-000000000009','Serial Troponins (x3)',3,500.00,1500.00),
  ('fe000001-0000-0000-0000-000000000009','12-Lead ECG',2,500.00,1000.00),
  ('fe000001-0000-0000-0000-000000000009','CCU Monitoring (12 hr)',1,2500.00,2500.00),

  ('fe000001-0000-0000-0000-000000000010','General Physician Consultation',1,500.00,500.00),
  ('fe000001-0000-0000-0000-000000000010','Thyroid Function Test (TSH, T3, T4)',1,1000.00,1000.00),

  ('fe000001-0000-0000-0000-000000000011','Orthopedic Consultation',1,700.00,700.00),
  ('fe000001-0000-0000-0000-000000000011','MRI Cervical Spine',1,3500.00,3500.00),
  ('fe000001-0000-0000-0000-000000000011','EMG / NCS Study',1,600.00,600.00),

  ('fe000001-0000-0000-0000-000000000012','General Physician Consultation',1,500.00,500.00),
  ('fe000001-0000-0000-0000-000000000012','PHQ-9 / GAD-7 Assessment',1,300.00,300.00),
  ('fe000001-0000-0000-0000-000000000012','CBT Referral Processing',1,200.00,200.00);

-- ── PAYMENTS ─────────────────────────────────────────────────
INSERT INTO public.payments (bill_id, patient_id, amount, payment_method, reference_number, paid_at, recorded_by)
VALUES
  ('fe000001-0000-0000-0000-000000000001','d0000001-0000-0000-0000-000000000001',2400.00,'upi',   'UPI-TXN-20240201', now()-interval '11 months',      'a0000001-0000-0000-0000-000000000001'),
  ('fe000001-0000-0000-0000-000000000002','d0000001-0000-0000-0000-000000000001',1200.00,'card',  'CARD-TXN-20240601',now()-interval '5 months',        'a0000001-0000-0000-0000-000000000005'),
  ('fe000001-0000-0000-0000-000000000003','d0000001-0000-0000-0000-000000000002',3800.00,'cash',  null,               now()-interval '9 months 15 days','a0000001-0000-0000-0000-000000000002'),
  ('fe000001-0000-0000-0000-000000000005','d0000001-0000-0000-0000-000000000003',1800.00,'upi',   'UPI-TXN-20240410', now()-interval '11 months 20 days','a0000001-0000-0000-0000-000000000005'),
  ('fe000001-0000-0000-0000-000000000006','d0000001-0000-0000-0000-000000000003',4500.00,'insurance','INS-CLAIM-00342',now()-interval '8 months 5 days', 'a0000001-0000-0000-0000-000000000001'),
  ('fe000001-0000-0000-0000-000000000007','d0000001-0000-0000-0000-000000000005',2600.00,'cash',  null,               now()-interval '9 months',        'a0000001-0000-0000-0000-000000000003'),
  ('fe000001-0000-0000-0000-000000000008','d0000001-0000-0000-0000-000000000006',1850.00,'upi',   'UPI-TXN-20240720', now()-interval '7 months 10 days', 'a0000001-0000-0000-0000-000000000004'),
  ('fe000001-0000-0000-0000-000000000009','d0000001-0000-0000-0000-000000000007',6500.00,'insurance','INS-CLAIM-00891',now()-interval '10 months 3 days','a0000001-0000-0000-0000-000000000001'),
  ('fe000001-0000-0000-0000-000000000010','d0000001-0000-0000-0000-000000000008',1500.00,'card',  'CARD-TXN-20240902',now()-interval '6 months 20 days', 'a0000001-0000-0000-0000-000000000005'),
  ('fe000001-0000-0000-0000-000000000011','d0000001-0000-0000-0000-000000000009',4800.00,'upi',   'UPI-TXN-20241005', now()-interval '5 months 28 days', 'a0000001-0000-0000-0000-000000000003');

-- ── FEEDBACK ─────────────────────────────────────────────────
INSERT INTO public.feedback (patient_id, doctor_id, appointment_id, rating, comment, complaint, complaint_status)
VALUES
  ('d0000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000001',
   'e0000001-0000-0000-0000-000000000001',5,
   'Dr. Sharma was extremely thorough. Explained everything clearly and gave me confidence.',
   null,'none'),

  ('d0000001-0000-0000-0000-000000000001','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000003',4,
   'Very professional and prompt. Waiting time was a bit long.',
   null,'none'),

  ('d0000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000002',
   'e0000001-0000-0000-0000-000000000005',5,
   'Dr. Priya took extra time to explain my condition. Excellent doctor!',
   null,'none'),

  ('d0000001-0000-0000-0000-000000000002','b0000001-0000-0000-0000-000000000004',
   'e0000001-0000-0000-0000-000000000006',2,
   'Felt rushed. Did not explain the treatment plan properly.',
   'Doctor spent less than 5 minutes with me and did not answer my questions.','open'),

  ('d0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000009',4,
   'Good consultation. Clear advice on diet and medication management.',
   null,'none'),

  ('d0000001-0000-0000-0000-000000000003','b0000001-0000-0000-0000-000000000001',
   'e0000001-0000-0000-0000-000000000010',5,
   'Dr. Sharma is outstanding. Very reassuring during a stressful visit.',
   null,'none'),

  ('d0000001-0000-0000-0000-000000000005','b0000001-0000-0000-0000-000000000003',
   'e0000001-0000-0000-0000-000000000016',4,
   'Dr. Ravi explained the MRI results well and gave a clear physiotherapy plan.',
   null,'none'),

  ('d0000001-0000-0000-0000-000000000006','b0000001-0000-0000-0000-000000000004',
   'e0000001-0000-0000-0000-000000000019',5,
   'Excellent doctor! Very patient and understanding about my psoriasis.',
   null,'none'),

  ('d0000001-0000-0000-0000-000000000007','b0000001-0000-0000-0000-000000000001',
   'e0000001-0000-0000-0000-000000000021',5,
   'Quick and precise diagnosis during emergency. Possibly saved my life.',
   null,'none'),

  ('d0000001-0000-0000-0000-000000000008','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000024',4,
   'Very kind doctor. Made me feel comfortable discussing my symptoms.',
   null,'none'),

  ('d0000001-0000-0000-0000-000000000009','b0000001-0000-0000-0000-000000000003',
   'e0000001-0000-0000-0000-000000000026',3,
   'Average experience. Treatment was ok but wait time was over an hour.',
   'Waited 70 minutes despite having a scheduled appointment.','open'),

  ('d0000001-0000-0000-0000-000000000010','b0000001-0000-0000-0000-000000000005',
   'e0000001-0000-0000-0000-000000000029',5,
   'Dr. Vikram is wonderful. Took my anxiety seriously and gave a comprehensive plan.',
   null,'none')

ON CONFLICT DO NOTHING;

SELECT 'Part 4 complete: 12 bills, 34 bill items, 10 payments, 12 feedback records seeded.' AS status;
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
  ('d0000001-0000-0000-0000-000000000001','visit','Cardiology Initial Consultation',
   'Patient presented with chest pain and palpitations. AFib diagnosed on ECG.',
   'a0000001-0000-0000-0000-000000000001',now()-interval '11 months'),
  ('d0000001-0000-0000-0000-000000000001','prescription','Anticoagulation Started',
   'Warfarin and Metoprolol initiated for atrial fibrillation management.',
   'a0000001-0000-0000-0000-000000000001',now()-interval '11 months'+interval '1 hour'),
  ('d0000001-0000-0000-0000-000000000001','billing','Invoice INV-2024-001 Raised',
   'Bill of ₹2,400 raised for cardiology consultation and ECG.',
   'a0000001-0000-0000-0000-000000000001',now()-interval '11 months'+interval '2 hours'),

  -- Anjali
  ('d0000001-0000-0000-0000-000000000002','visit','Neurology - Migraine Diagnosis',
   'MRI ordered after migraine with visual aura confirmed. Topiramate started.',
   'a0000001-0000-0000-0000-000000000002',now()-interval '10 months'),
  ('d0000001-0000-0000-0000-000000000002','referral','Referred to Dermatology',
   'Drug rash suspected post topiramate. Referred to Dr. Sunita Patel.',
   'a0000001-0000-0000-0000-000000000002',now()-interval '8 months'),
  ('d0000001-0000-0000-0000-000000000002','feedback','Complaint Filed - Dr. Patel Visit',
   'Patient submitted complaint regarding brief consultation during dermatology visit.',
   'c0000001-0000-0000-0000-000000000002',now()-interval '7 months'),

  -- Mohan
  ('d0000001-0000-0000-0000-000000000003','visit','Diabetes + Hypertension Management',
   'HbA1c 8.2%, Metformin dose adjusted. BP 148/90, Losartan added.',
   'a0000001-0000-0000-0000-000000000005',now()-interval '12 months'),
  ('d0000001-0000-0000-0000-000000000003','referral','Cardiology Referral Raised',
   'New cardiac symptoms - referred to Dr. Arjun Sharma urgently.',
   'a0000001-0000-0000-0000-000000000005',now()-interval '10 months'),
  ('d0000001-0000-0000-0000-000000000003','visit','Cardiac Workup - CAD Evaluation',
   'Stress ECG positive. Mild hypokinesia on echo. Cardiology follow-up scheduled.',
   'a0000001-0000-0000-0000-000000000001',now()-interval '9 months'),

  -- Deepak
  ('d0000001-0000-0000-0000-000000000007','visit','Emergency - Unstable Angina',
   'Admitted as emergency. ACS workup done. Antiplatelet + statin + beta-blocker started.',
   'a0000001-0000-0000-0000-000000000001',now()-interval '11 months'),
  ('d0000001-0000-0000-0000-000000000007','billing','Insurance Claim Processed',
   'Emergency bill ₹6,500 settled via health insurance (Claim #INS-CLAIM-00891).',
   'a0000001-0000-0000-0000-000000000001',now()-interval '10 months'),
  ('d0000001-0000-0000-0000-000000000007','prescription','Insulin Therapy Initiated',
   'Insulin Glargine 10U bedtime added due to HbA1c 9.1%.',
   'a0000001-0000-0000-0000-000000000005',now()-interval '8 months'),

  -- Amit
  ('d0000001-0000-0000-0000-000000000009','visit','Cervical Disc Herniation Diagnosed',
   'MRI confirms C5-C6 protrusion causing left arm radiculopathy.',
   'a0000001-0000-0000-0000-000000000003',now()-interval '6 months'),
  ('d0000001-0000-0000-0000-000000000009','referral','Pre-Op Cardiac Referral',
   'Referred to Dr. Arjun Sharma for cardiac clearance before spinal surgery.',
   'a0000001-0000-0000-0000-000000000003',now()-interval '3 months'),
  ('d0000001-0000-0000-0000-000000000009','visit','Cardiac Clearance Granted',
   'Echo EF 58%, LVH present. Fit for elective surgery under anaesthesia.',
   'a0000001-0000-0000-0000-000000000001',now()-interval '2 months'),

  -- Nisha
  ('d0000001-0000-0000-0000-000000000010','visit','Eczema + GAD Initial Visit',
   'Atopic dermatitis managed with hydrocortisone. GAD diagnosed, escitalopram started.',
   'a0000001-0000-0000-0000-000000000005',now()-interval '2 months'),
  ('d0000001-0000-0000-0000-000000000010','prescription','Anxiolytic Prescription',
   'Escitalopram 10mg + Clonazepam 0.25mg PRN prescribed for GAD.',
   'a0000001-0000-0000-0000-000000000005',now()-interval '2 months'+interval '30 min'),

  -- Suresh
  ('d0000001-0000-0000-0000-000000000005','visit','L4-L5 Disc Herniation',
   'Emergency visit - acute sciatica. MRI confirms herniation. Physiotherapy started.',
   'a0000001-0000-0000-0000-000000000003',now()-interval '10 months'),
  ('d0000001-0000-0000-0000-000000000005','billing','Partial Payment Received',
   'Patient paid ₹2,600 of ₹5,200 bill. Balance outstanding.',
   'a0000001-0000-0000-0000-000000000003',now()-interval '9 months'),

  -- Lakshmi
  ('d0000001-0000-0000-0000-000000000008','visit','Hypothyroidism Diagnosed',
   'TSH 12.4 (high). Levothyroxine 50mcg started. TSH recheck in 6 weeks.',
   'a0000001-0000-0000-0000-000000000005',now()-interval '7 months'),
  ('d0000001-0000-0000-0000-000000000008','feedback','5-Star Feedback Received',
   'Patient gave 5 stars and praised Dr. Vikram for patience and thoroughness.',
   'c0000001-0000-0000-0000-000000000008',now()-interval '6 months')

ON CONFLICT DO NOTHING;

SELECT 'Part 5 complete: 10 follow-ups, 6 referrals, 21 interactions seeded. ALL DONE!' AS status;
