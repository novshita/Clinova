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
});

export const DataSchema = z.object({
  tokens: z.array(TokenSchema).default([]),
  doctors: z.array(DoctorSchema),
  schedules: z.array(ScheduleSchema),
  appointments: z.array(AppointmentSchema),
});

export type DoctorStatus = z.infer<typeof DoctorStatusSchema>;
export type Token = z.infer<typeof TokenSchema>;
export type Doctor = z.infer<typeof DoctorSchema>;
export type Schedule = z.infer<typeof ScheduleSchema>;
export type PreVisit = z.infer<typeof PreVisitSchema>;
export type Appointment = z.infer<typeof AppointmentSchema>;
export type Data = z.infer<typeof DataSchema>;
