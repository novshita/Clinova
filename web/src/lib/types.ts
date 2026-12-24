import { z } from "zod";

export const DoctorStatusSchema = z.enum(["AVAILABLE", "IN_CONSULTATION", "BREAK", "EMERGENCY", "OFF"]);

export const DoctorSchema = z.object({
  status: DoctorStatusSchema.default("AVAILABLE"),
  id: z.string(),
  name: z.string(),
  specialty: z.string(),
  languages: z.array(z.string()),
  bio: z.string(),
  avgConsultMinutes: z.number(),
  fee: z.number().int().default(500), // consultation fee in whole rupees
});

// start/end are "HH:mm" local clinic time
export const ScheduleSchema = z.object({
  doctorId: z.string(),
  weekday: z.number().min(0).max(6),
  start: z.string(),
  end: z.string(),
  slotMinutes: z.number(),
});

export const PreVisitSchema = z.object({
  symptoms: z.string().min(1, "Describe the reason for your visit"),
  allergies: z.string(),
  medicines: z.string(),
});

export const AppointmentSchema = z.object({
  id: z.string(),
  patientId: z.string(),
  patientName: z.string().optional(), // set for staff-made or waitlist bookings
  doctorId: z.string(),
  slotStart: z.string(), // "YYYY-MM-DDTHH:mm" local
  slotEnd: z.string(),
  status: z.enum(["LOCKED", "CONFIRMED", "CANCELLED", "COMPLETED", "NO_SHOW"]),
  lockExpiresAt: z.number().optional(),
  preVisit: PreVisitSchema.optional(),
  createdAt: z.number(),
});

export const TokenSchema = z.object({
  id: z.string(),
  doctorId: z.string(),
  patientId: z.string().optional(),
  patientName: z.string(),
  appointmentId: z.string().optional(),
  slotStart: z.string().optional(), // appointment tokens only
  date: z.string(),
  number: z.number(),
  type: z.enum(["APPOINTMENT", "WALK_IN", "FOLLOW_UP", "EMERGENCY"]),
  status: z.enum(["WAITING", "CALLED", "IN_CONSULTATION", "COMPLETED", "SKIPPED", "NO_SHOW", "CANCELLED"]),
  reason: z.string(),
  allergies: z.string(),
  issuedAt: z.number(),
  calledAt: z.number().optional(),
  startedAt: z.number().optional(),
  completedAt: z.number().optional(),
  recalls: z.number().default(0), // times re-inserted from the recall list (max 1)
  recalledAt: z.number().optional(), // set while a recalled token waits for its re-insert position
  recallAfter: z.array(z.string()).default([]), // the two tokens it must wait behind, fixed at recall time
  notifiedEstimate: z.number().optional(), // wait estimate (min) the patient was last told, for the 15-minute shift alert
});

export const VisitSchema = z.object({
  id: z.string(),
  tokenId: z.string(),
  patientId: z.string().optional(),
  patientName: z.string(),
  doctorId: z.string(),
  date: z.string(),
  symptoms: z.string(),
  notes: z.string().default(""),
  vitals: z.object({ bp: z.string(), pulse: z.string(), temp: z.string(), weight: z.string() }).default({ bp: "", pulse: "", temp: "", weight: "" }),
  allergies: z.string(),
  currentMedicines: z.string(),
  followUpDate: z.string().default(""),
  startedAt: z.number(),
  completedAt: z.number().optional(),
});

export const RxItemSchema = z.object({
  medicineId: z.string(),
  strength: z.string(),
  qty: z.number().positive(), // tablets/capsules, or ml for syrup
  frequency: z.enum(["OD", "BD", "TDS", "SOS"]),
  timing: z.enum(["AFTER_FOOD", "BEFORE_FOOD", "ANY"]),
  durationDays: z.number().int().positive(),
  notes: z.string().default(""),
  plain: z.object({ en: z.string(), hi: z.string() }).optional(), // frozen when issued
});

export const PrescriptionSchema = z.object({
  id: z.string(),
  visitId: z.string(),
  doctorId: z.string(),
  version: z.number(),
  status: z.enum(["DRAFT", "ISSUED"]),
  items: z.array(RxItemSchema),
  ackedWarnings: z.array(z.string()),
  createdAt: z.number(),
  issuedAt: z.number().optional(),
});

export const AuditSchema = z.object({
  id: z.string(),
  at: z.number(),
  actor: z.string(),
  action: z.string(),
  entity: z.string(),
  entityId: z.string(),
  detail: z.string(),
});

export const InvoiceLineSchema = z.object({
  description: z.string().min(1),
  quantity: z.number().int().positive(),
  unitPrice: z.number().int().nonnegative(), // whole rupees
});

export const InvoiceSchema = z.object({
  id: z.string(),
  visitId: z.string(),
  patientId: z.string().optional(),
  patientName: z.string(),
  doctorId: z.string(),
  date: z.string(),
  lines: z.array(InvoiceLineSchema),
  tax: z.number().int(),
  status: z.enum(["UNPAID", "PARTIAL", "PAID"]),
  issuedAt: z.number(),
  paidAt: z.number().optional(),
});

export const PaymentSchema = z.object({
  id: z.string(),
  invoiceId: z.string(),
  method: z.enum(["CASH", "CARD", "UPI"]),
  amount: z.number().int().positive(),
  status: z.enum(["SUCCESS", "FAILED"]),
  reference: z.string(),
  paidAt: z.number(),
});

export const WaitlistEntrySchema = z.object({
  id: z.string(),
  patientId: z.string(),
  patientName: z.string(),
  doctorId: z.string(),
  from: z.string(), // first acceptable date, "YYYY-MM-DD"
  to: z.string(), // last acceptable date
  status: z.enum(["WAITING", "OFFERED", "BOOKED", "REMOVED"]),
  createdAt: z.number(),
});

export const WaitlistOfferSchema = z.object({
  id: z.string(),
  entryId: z.string(),
  patientId: z.string(),
  doctorId: z.string(),
  slotStart: z.string(),
  slotEnd: z.string(),
  expiresAt: z.number(),
  status: z.enum(["OFFERED", "ACCEPTED", "DECLINED", "EXPIRED"]),
  createdAt: z.number(),
});

export const NotificationSchema = z.object({
  id: z.string(),
  userId: z.string(),
  channel: z.literal("IN_APP"), // SMS / WhatsApp need a backend
  template: z.string(),
  title: z.string(),
  body: z.string(),
  link: z.string().optional(),
  key: z.string().optional(), // dedupe key: one notification per key
  createdAt: z.number(),
  read: z.boolean(),
});

/** One flat profile shape for all three roles; each role shows only the fields it uses. */
export const ProfileSchema = z.object({
  name: z.string().default(""),
  email: z.string().default(""),
  phone: z.string().default(""),
  dob: z.string().default(""),
  gender: z.string().default(""),
  bloodGroup: z.string().default(""),
  allergies: z.string().default(""),
  emergencyName: z.string().default(""),
  emergencyPhone: z.string().default(""),
  staffId: z.string().default(""),
  registrationNo: z.string().default(""),
  bio: z.string().default(""),
  languages: z.string().default(""),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const DataSchema = z.object({
  profiles: z.record(z.string(), ProfileSchema).default({}),
  waitlist: z.array(WaitlistEntrySchema).default([]),
  offers: z.array(WaitlistOfferSchema).default([]),
  notifications: z.array(NotificationSchema).default([]),
  invoices: z.array(InvoiceSchema).default([]),
  payments: z.array(PaymentSchema).default([]),
  visits: z.array(VisitSchema).default([]),
  prescriptions: z.array(PrescriptionSchema).default([]),
  audit: z.array(AuditSchema).default([]),
  tokens: z.array(TokenSchema).default([]),
  doctors: z.array(DoctorSchema),
  schedules: z.array(ScheduleSchema),
  appointments: z.array(AppointmentSchema),
});

export type DoctorStatus = z.infer<typeof DoctorStatusSchema>;
export type Token = z.infer<typeof TokenSchema>;
export type Visit = z.infer<typeof VisitSchema>;
export type RxItem = z.infer<typeof RxItemSchema>;
export type Prescription = z.infer<typeof PrescriptionSchema>;
export type AuditEntry = z.infer<typeof AuditSchema>;
export type InvoiceLine = z.infer<typeof InvoiceLineSchema>;
export type Invoice = z.infer<typeof InvoiceSchema>;
export type Payment = z.infer<typeof PaymentSchema>;
export type WaitlistEntry = z.infer<typeof WaitlistEntrySchema>;
export type WaitlistOffer = z.infer<typeof WaitlistOfferSchema>;
export type Notification = z.infer<typeof NotificationSchema>;
export type Doctor = z.infer<typeof DoctorSchema>;
export type Schedule = z.infer<typeof ScheduleSchema>;
export type PreVisit = z.infer<typeof PreVisitSchema>;
export type Appointment = z.infer<typeof AppointmentSchema>;
export type Data = z.infer<typeof DataSchema>;
