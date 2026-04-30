-- ============================================================================
-- MediCRM Performance Migration — Missing Indexes
-- Tasks: Add indexes to all foreign keys to speed up joins and filtering.
-- ============================================================================

-- profiles & users
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- patients
CREATE INDEX IF NOT EXISTS idx_patients_profile_id ON public.patients(profile_id);
CREATE INDEX IF NOT EXISTS idx_patients_status ON public.patients(status);

-- doctors
CREATE INDEX IF NOT EXISTS idx_doctors_profile_id ON public.doctors(profile_id);
CREATE INDEX IF NOT EXISTS idx_doctors_specialization ON public.doctors(specialization);

-- schedules
CREATE INDEX IF NOT EXISTS idx_doctor_schedules_doctor_id ON public.doctor_schedules(doctor_id);

-- medical_records
CREATE INDEX IF NOT EXISTS idx_medical_records_patient_id ON public.medical_records(patient_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_doctor_id ON public.medical_records(doctor_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_appointment_id ON public.medical_records(appointment_id);

-- prescriptions
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient_id ON public.prescriptions(patient_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor_id ON public.prescriptions(doctor_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_appointment_id ON public.prescriptions(appointment_id);
CREATE INDEX IF NOT EXISTS idx_prescription_items_prescription_id ON public.prescription_items(prescription_id);

-- follow_ups
CREATE INDEX IF NOT EXISTS idx_follow_ups_patient_id ON public.follow_ups(patient_id);
CREATE INDEX IF NOT EXISTS idx_follow_ups_doctor_id ON public.follow_ups(doctor_id);

-- referrals
CREATE INDEX IF NOT EXISTS idx_referrals_patient_id ON public.referrals(patient_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referring_doctor_id ON public.referrals(referring_doctor_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referred_to_doctor_id ON public.referrals(referred_to_doctor_id);
CREATE INDEX IF NOT EXISTS idx_referrals_status ON public.referrals(status);

-- feedback
CREATE INDEX IF NOT EXISTS idx_feedback_patient_id ON public.feedback(patient_id);
CREATE INDEX IF NOT EXISTS idx_feedback_doctor_id ON public.feedback(doctor_id);

-- billing
CREATE INDEX IF NOT EXISTS idx_bills_patient_id ON public.bills(patient_id);
CREATE INDEX IF NOT EXISTS idx_bills_appointment_id ON public.bills(appointment_id);
CREATE INDEX IF NOT EXISTS idx_bills_status ON public.bills(status);
CREATE INDEX IF NOT EXISTS idx_bill_items_bill_id ON public.bill_items(bill_id);
CREATE INDEX IF NOT EXISTS idx_payments_bill_id ON public.payments(bill_id);
CREATE INDEX IF NOT EXISTS idx_payments_patient_id ON public.payments(patient_id);
