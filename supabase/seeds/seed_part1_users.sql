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
SELECT b.id, d.dow, '09:00'::time, '17:00'::time, 20, 5, true
FROM (VALUES
  ('b0000001-0000-0000-0000-000000000001'),
  ('b0000001-0000-0000-0000-000000000002'),
  ('b0000001-0000-0000-0000-000000000003'),
  ('b0000001-0000-0000-0000-000000000004'),
  ('b0000001-0000-0000-0000-000000000005')
) AS b(id)
CROSS JOIN (VALUES (1),(2),(3),(4),(5),(6)) AS d(dow)
ON CONFLICT (doctor_id, day_of_week) DO NOTHING;

SELECT 'Part 1 complete: 5 doctors, 10 patients seeded.' AS status;
