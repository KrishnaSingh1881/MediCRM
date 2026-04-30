/**
 * lib/constants.ts
 *
 * App-wide constants for MediCRM — enums, SMS templates, config values,
 * design tokens, and route mappings.
 *
 * No external dependencies — pure TypeScript constants only.
 */

// ---------------------------------------------------------------------------
// Enums (as const objects matching Supabase schema enum values)
// ---------------------------------------------------------------------------

export const USER_ROLE = {
  admin: "admin",
  doctor: "doctor",
  receptionist: "receptionist",
  patient: "patient",
} as const;
export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

export const GENDER = {
  male: "male",
  female: "female",
  other: "other",
} as const;
export type Gender = (typeof GENDER)[keyof typeof GENDER];

export const PATIENT_STATUS = {
  active: "active",
  inactive: "inactive",
  deceased: "deceased",
} as const;
export type PatientStatus = (typeof PATIENT_STATUS)[keyof typeof PATIENT_STATUS];

export const APPOINTMENT_TYPE = {
  scheduled: "scheduled",
  walk_in: "walk_in",
  emergency: "emergency",
  follow_up: "follow_up",
} as const;
export type AppointmentType = (typeof APPOINTMENT_TYPE)[keyof typeof APPOINTMENT_TYPE];

export const APPOINTMENT_STATUS = {
  pending: "pending",
  confirmed: "confirmed",
  completed: "completed",
  cancelled: "cancelled",
  no_show: "no_show",
} as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUS)[keyof typeof APPOINTMENT_STATUS];

export const APPOINTMENT_PRIORITY = {
  normal: "normal",
  urgent: "urgent",
  critical: "critical",
} as const;
export type AppointmentPriority = (typeof APPOINTMENT_PRIORITY)[keyof typeof APPOINTMENT_PRIORITY];

export const RECORD_TYPE = {
  diagnosis: "diagnosis",
  lab_result: "lab_result",
  imaging: "imaging",
  surgery: "surgery",
  general: "general",
} as const;
export type RecordType = (typeof RECORD_TYPE)[keyof typeof RECORD_TYPE];

export const PRESCRIPTION_STATUS = {
  active: "active",
  expired: "expired",
  cancelled: "cancelled",
} as const;
export type PrescriptionStatus = (typeof PRESCRIPTION_STATUS)[keyof typeof PRESCRIPTION_STATUS];

export const FOLLOW_UP_STATUS = {
  pending: "pending",
  completed: "completed",
  missed: "missed",
  cancelled: "cancelled",
} as const;
export type FollowUpStatus = (typeof FOLLOW_UP_STATUS)[keyof typeof FOLLOW_UP_STATUS];

export const REFERRAL_STATUS = {
  pending: "pending",
  accepted: "accepted",
  completed: "completed",
  rejected: "rejected",
} as const;
export type ReferralStatus = (typeof REFERRAL_STATUS)[keyof typeof REFERRAL_STATUS];

export const INTERACTION_TYPE = {
  visit: "visit",
  call: "call",
  sms: "sms",
  email: "email",
  reminder: "reminder",
  prescription: "prescription",
  feedback: "feedback",
  billing: "billing",
  referral: "referral",
} as const;
export type InteractionType = (typeof INTERACTION_TYPE)[keyof typeof INTERACTION_TYPE];

export const NOTIFICATION_CHANNEL = {
  email: "email",
  sms: "sms",
  in_app: "in_app",
} as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNEL)[keyof typeof NOTIFICATION_CHANNEL];

export const NOTIFICATION_TYPE = {
  appointment_confirmation: "appointment_confirmation",
  appointment_reminder: "appointment_reminder",
  prescription_issued: "prescription_issued",
  follow_up_reminder: "follow_up_reminder",
  billing_alert: "billing_alert",
  general: "general",
} as const;
export type NotificationType = (typeof NOTIFICATION_TYPE)[keyof typeof NOTIFICATION_TYPE];

export const NOTIFICATION_STATUS = {
  pending: "pending",
  sent: "sent",
  failed: "failed",
} as const;
export type NotificationStatus = (typeof NOTIFICATION_STATUS)[keyof typeof NOTIFICATION_STATUS];

export const COMPLAINT_STATUS = {
  none: "none",
  open: "open",
  resolved: "resolved",
} as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUS)[keyof typeof COMPLAINT_STATUS];

export const BILL_STATUS = {
  pending: "pending",
  partial: "partial",
  paid: "paid",
  overdue: "overdue",
} as const;
export type BillStatus = (typeof BILL_STATUS)[keyof typeof BILL_STATUS];

export const PAYMENT_METHOD = {
  cash: "cash",
  card: "card",
  upi: "upi",
  insurance: "insurance",
  other: "other",
} as const;
export type PaymentMethod = (typeof PAYMENT_METHOD)[keyof typeof PAYMENT_METHOD];

export const AUDIT_ACTION = {
  INSERT: "INSERT",
  UPDATE: "UPDATE",
  DELETE: "DELETE",
} as const;
export type AuditAction = (typeof AUDIT_ACTION)[keyof typeof AUDIT_ACTION];

export const BLOOD_GROUP = {
  "A+": "A+",
  "A-": "A-",
  "B+": "B+",
  "B-": "B-",
  "AB+": "AB+",
  "AB-": "AB-",
  "O+": "O+",
  "O-": "O-",
} as const;
export type BloodGroup = (typeof BLOOD_GROUP)[keyof typeof BLOOD_GROUP];

// ---------------------------------------------------------------------------
// SMS Message Templates (for MSG91)
// Each function returns a plain-text string ready to send via the MSG91 API.
// ---------------------------------------------------------------------------

export const SMS_TEMPLATES = {
  /**
   * Sent when an appointment is booked/confirmed.
   * REQ-NOT-1, REQ-NOT-2
   */
  appointment_confirmation: (
    patientName: string,
    doctorName: string,
    date: string,
    time: string
  ): string =>
    `Hi ${patientName}, your appointment with ${doctorName} is confirmed on ${date} at ${time}. Please arrive 10 minutes early. - MediCRM`,

  /**
   * Sent 24 hours before the appointment.
   * REQ-FOL-6
   */
  appointment_reminder: (
    patientName: string,
    doctorName: string,
    date: string,
    time: string
  ): string =>
    `Hi ${patientName}, reminder: your appointment with ${doctorName} is tomorrow, ${date} at ${time}. Reply CANCEL to cancel. - MediCRM`,

  /**
   * Sent when a doctor issues a new prescription.
   * REQ-NOT-2
   */
  prescription_issued: (patientName: string, doctorName: string): string =>
    `Hi ${patientName}, Dr. ${doctorName} has issued a new prescription for you. Log in to MediCRM to view and download it. - MediCRM`,

  /**
   * Sent the day before a scheduled follow-up.
   * REQ-FOL-5
   */
  follow_up_reminder: (
    patientName: string,
    doctorName: string,
    date: string
  ): string =>
    `Hi ${patientName}, this is a reminder for your follow-up with ${doctorName} on ${date}. Please contact us if you need to reschedule. - MediCRM`,

  /**
   * Sent when a bill is created or a payment is due.
   * REQ-NOT-2
   */
  billing_alert: (
    patientName: string,
    amount: string,
    dueDate: string
  ): string =>
    `Hi ${patientName}, you have an outstanding balance of ${amount} due by ${dueDate}. Log in to MediCRM to view your invoice and make a payment. - MediCRM`,

  /**
   * Generic SMS for any other notification type.
   * REQ-NOT-2
   */
  general: (message: string): string => `${message} - MediCRM`,
} as const;

// ---------------------------------------------------------------------------
// App-wide Config Values
// ---------------------------------------------------------------------------

/** Display name of the application. */
export const APP_NAME = "MediCRM" as const;

/** Public base URL — falls back to localhost for local development. */
export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

/**
 * Header name used to authenticate cron job requests.
 * REQ-SEC-5
 */
export const CRON_SECRET_HEADER = "x-cron-secret" as const;

/** Maximum allowed file upload size in megabytes. REQ-SEC-6 */
export const MAX_FILE_SIZE_MB = 10 as const;

/**
 * Permitted MIME types for file uploads (medical records, etc.).
 * REQ-SEC-6
 */
export const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export type AllowedFileType = (typeof ALLOWED_FILE_TYPES)[number];

/** Default appointment slot length in minutes. */
export const SLOT_DURATION_DEFAULT = 20 as const;

/** Default buffer between consecutive appointment slots in minutes. */
export const BUFFER_MINUTES_DEFAULT = 5 as const;

/** Default maximum number of emergency slots per doctor per day. */
export const MAX_EMERGENCY_SLOTS_DEFAULT = 2 as const;

/**
 * Number of days without a visit after which a patient is considered
 * at churn risk (used in the analytics page).
 */
export const CHURN_RISK_DAYS = 90 as const;

/** Maximum number of notifications to process in a single batch. */
export const NOTIFICATION_BATCH_SIZE = 50 as const;

/**
 * Supabase Realtime table subscriptions used across the app.
 * REQ-DSH-5, REQ-NOT-7
 */
export const REALTIME_TABLES = [
  "appointments",
  "notifications",
  "interactions",
] as const;
export type RealtimeTable = (typeof REALTIME_TABLES)[number];

// ---------------------------------------------------------------------------
// Design System Tokens
// Twilight Blossom palette — for use in non-Tailwind contexts (e.g. react-pdf)
// These values must stay in sync with the CSS variables in globals.css.
// ---------------------------------------------------------------------------

export const COLORS = {
  /** #030029 — deep-night (primary background) */
  deepNight: "#030029",
  /** #162147 — navy (cards, sidebar) */
  navy: "#162147",
  /** #F3F4D7 — cream (primary text on dark) */
  cream: "#F3F4D7",
  /** #E09E80 — peach (accents, CTAs) */
  peach: "#E09E80",
  /** #C76668 — rose (destructive, alerts, overdue) */
  rose: "#C76668",
} as const;
export type ColorToken = keyof typeof COLORS;

// ---------------------------------------------------------------------------
// Route Constants
// Used by middleware for role-based redirects.
// REQ-AUTH-4
// ---------------------------------------------------------------------------

export const ROLE_DASHBOARD_ROUTES: Record<UserRole, string> = {
  admin: "/dashboard/admin",
  doctor: "/dashboard/doctor",
  receptionist: "/dashboard/receptionist",
  patient: "/dashboard/patient",
} as const;
