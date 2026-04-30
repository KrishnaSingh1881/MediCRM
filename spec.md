Here's the complete final spec for your Healthcare CRM:

---

## 🏥 Healthcare CRM — Final Specification

### Tech Stack
| Layer | Choice |
|---|---|
| Framework | Next.js 15 + React 19 + TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth + custom roles via JWT |
| Storage | Supabase Storage (prescriptions, reports, PDFs) |
| Realtime | Supabase Realtime subscriptions |
| Email | Resend + React Email |
| SMS | MSG91 |
| PDF Gen | @react-pdf/renderer |
| Charts | Recharts |
| Design | Twilight Blossom palette · `#030029` `#162147` `#F3F4D7` `#E09E80` `#C76668` |

---

### Roles (RBAC)
| Role | Access |
|---|---|
| **Admin** | Everything |
| **Doctor** | Own schedule, assigned patients, prescriptions, referrals |
| **Receptionist** | Appointments + billing only, no medical records |
| **Patient** | Self-service portal — own records, prescriptions, billing |

---

### Core Features (17 total)

**1. Patient Management**
Registration, personal details, medical history, visit tracking, lifecycle from first contact to long-term follow-up.

**2. Appointment Management**
Booking, rescheduling, cancellation, history. Walk-in + scheduled. Priority flagging for urgent cases.

**3. Doctor Management**
Doctor profiles, specialization, workload overview.

**4. Doctor Schedule Management**
Availability by day/time slot, buffer time between appointments, emergency slot reservation.

**5. Medical Records Management**
Prescriptions, diagnostic reports, lab results, full treatment history — all linked to patient profile.

**6. Prescription Management**
Digital prescriptions by doctors. Patients can view + download history. Auto-notification on new prescription.

**7. Follow-up & Reminder System**
Auto-scheduling from treatment plans. 24hr pre-appointment alert. Missed follow-up flagging. Manual follow-up creation by doctor/admin.

**8. Patient Interaction Hub** *(merged from Notification System + Communication Log)*
Unified chronological timeline per patient — visits, messages, reminders sent, prescriptions issued, feedback received. Email + SMS delivery via Resend + MSG91.

**9. Patient Feedback & Satisfaction Module**
Post-visit rating + comments. Satisfaction trend tracking. Complaint logging assigned to admin. Feeds CRM dashboard.

**10. Billing & Payment Management**
Bill generation, itemized invoices, partial payment support, payment status (paid/pending/overdue), billing history per patient.

**11. Role-Based Access Control**
Secure login. Admin / Doctor / Receptionist / Patient — each sees only their relevant modules.

**12. Dashboard & Reports**
Active patients, today's appointments, revenue summary. CRM metrics: engagement, retention rate, follow-up completion rate, satisfaction scores.

**13. Audit Trail**
Every sensitive action logged — who, what, when. Implemented via Postgres triggers on all critical tables. Zero app-layer overhead.

**14. Emergency Patient Profile**
Permanent flag on patient profile: blood group, known allergies, critical conditions, emergency contact. Surfaced instantly for doctors.

**15. Inter-Doctor Referral Tracking**
Track patient handoffs between doctors within the hospital. Referral chain visible on patient profile and referring doctor's dashboard.

**16. Patient Self-Service Portal** *(Phase 2)*
Patients independently book appointments, view records, download prescriptions, track billing.

**17. Advanced Analytics** *(Phase 2)*
Visit trends, churn risk (patients not returning in X months), doctor performance, revenue forecasting.

---

### Database — High-Level Table List
`users` · `profiles` · `roles` · `patients` · `doctors` · `doctor_schedules` · `appointments` · `medical_records` · `prescriptions` · `prescription_items` · `follow_ups` · `interactions` · `notifications` · `feedback` · `bills` · `bill_items` · `payments` · `referrals` · `emergency_profiles` · `audit_logs`

---
