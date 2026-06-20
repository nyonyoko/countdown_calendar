import { z } from "zod";

export const credentialsSchema = z.object({
  username: z.string().trim().min(3).max(30).regex(/^[a-zA-Z0-9_-]+$/),
  password: z.string().min(8).max(128)
});

export const eventBaseSchema = z.object({
  title: z.string().trim().min(1).max(100),
  notes: z.string().max(1000).optional().nullable(),
  startAt: z.coerce.date(),
  endAt: z.coerce.date(),
  isAllDay: z.boolean().default(false),
  repeatRule: z.enum(["NONE", "DAILY", "WEEKLY", "MONTHLY", "YEARLY"]).default("NONE"),
  repeatInterval: z.number().int().min(1).max(99).default(1),
  countdownBasis: z.enum(["START", "END"]).default("START"),
  status: z.enum(["ACTIVE", "COMPLETED", "ARCHIVED"]).default("ACTIVE"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  icon: z.string().min(1).max(30),
  categoryId: z.string().nullable().optional()
});

export const eventSchema = eventBaseSchema.refine((v) => v.endAt >= v.startAt, {
  message: "End must be after start."
});

export const eventUpdateSchema = eventBaseSchema.partial().refine(
  (v) => !v.startAt || !v.endAt || v.endAt >= v.startAt,
  { message: "End must be after start." }
);
