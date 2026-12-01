import { z } from "zod";

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
    email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
    studentIdNumber: z
      .string()
      .trim()
      .min(4, "Student ID is required")
      .max(30, "Student ID is too long"),
    department: z.string().trim().min(2, "Department is required").max(80),
    semester: z.string().trim().min(2, "Semester/year is required").max(40),
    phone: z.string().trim().max(25).optional().or(z.literal("")),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100)
      .regex(/[A-Z]/, "Password must include an uppercase letter")
      .regex(/[a-z]/, "Password must include a lowercase letter")
      .regex(/[0-9]/, "Password must include a number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10, "Reset token is required"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100)
      .regex(/[A-Z]/, "Password must include an uppercase letter")
      .regex(/[a-z]/, "Password must include a lowercase letter")
      .regex(/[0-9]/, "Password must include a number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const bookAppointmentSchema = z.object({
  counselorId: z.string().min(1, "Counselor is required"),
  slotId: z.string().min(1, "Time slot is required"),
  mode: z.enum(["IN_PERSON", "ONLINE"]),
  reason: z.string().trim().min(10, "Please briefly describe what you would like to discuss (at least 10 characters)").max(1000),
});

export const cancelAppointmentSchema = z.object({
  reason: z.string().trim().min(5, "Please provide a brief cancellation reason").max(500),
});

export const rescheduleAppointmentSchema = z.object({
  newSlotId: z.string().min(1, "Please select a new available slot"),
  reason: z.string().trim().min(5, "Please provide a reason for rescheduling").max(500),
});

export const anonymousRequestSchema = z.object({
  counselorId: z.string().optional().nullable(),
  topic: z.string().trim().min(4, "Topic is required").max(120),
  urgency: z.enum(["ROUTINE", "MODERATE", "PRIORITY"]),
  preferredMode: z.enum(["IN_PERSON", "ONLINE"]),
  description: z
    .string()
    .trim()
    .min(15, "Please describe your concern (at least 15 characters). Do not include your name or student ID.")
    .max(2000),
});

export const unlockAnonymousSchema = z.object({
  caseCode: z.string().trim().min(6, "Case code is required").toUpperCase(),
  passcode: z.string().trim().min(6, "Passcode is required"),
});

export const messageSchema = z.object({
  appointmentId: z.string().optional().nullable(),
  counselingRequestId: z.string().optional().nullable(),
  body: z.string().trim().min(1, "Message cannot be empty").max(2000),
});

export const reviewSchema = z.object({
  appointmentId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, "Please write a short review").max(1000),
  isAnonymousDisplay: z.boolean().optional().default(false),
});

export const studentProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  department: z.string().trim().min(2).max(80),
  semester: z.string().trim().min(2).max(40),
  phone: z.string().trim().max(25).optional().or(z.literal("")),
  emergencyContactName: z.string().trim().max(100).optional().or(z.literal("")),
  emergencyContactRelation: z.string().trim().max(60).optional().or(z.literal("")),
  preferredLanguage: z.string().trim().min(2).max(40),
  emailNotifications: z.boolean(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(100)
      .regex(/[A-Z]/, "Must include an uppercase letter")
      .regex(/[a-z]/, "Must include a lowercase letter")
      .regex(/[0-9]/, "Must include a number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const availabilitySlotSchema = z.object({
  startTime: z.string().datetime({ offset: true }).or(z.string().min(10)),
  endTime: z.string().datetime({ offset: true }).or(z.string().min(10)),
  mode: z.enum(["IN_PERSON", "ONLINE", "EITHER"]),
});

export const counselorProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2).max(120),
  specialization: z.string().trim().min(3).max(200),
  bio: z.string().trim().min(20).max(2000),
  qualifications: z.string().trim().max(300).optional().or(z.literal("")),
  languages: z.string().trim().min(2).max(120),
  yearsExperience: z.coerce.number().int().min(0).max(60),
  officeLocation: z.string().trim().max(150).optional().or(z.literal("")),
  avatarUrl: z.string().trim().max(300).optional().or(z.literal("")),
  isAcceptingNew: z.boolean(),
});

export const adminCreateCounselorSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(100),
  title: z.string().trim().min(2).max(120),
  specialization: z.string().trim().min(3).max(200),
  bio: z.string().trim().min(20).max(2000),
  qualifications: z.string().trim().max(300).optional().or(z.literal("")),
  languages: z.string().trim().min(2).max(120).default("English, Bangla"),
  yearsExperience: z.coerce.number().int().min(0).max(60).default(3),
  officeLocation: z.string().trim().max(150).optional().or(z.literal("")),
  avatarUrl: z.string().trim().max(300).optional().or(z.literal("")),
});

export const schedulingRuleSchema = z.object({
  defaultDurationMinutes: z.coerce.number().int().min(15).max(180),
  minAdvanceBookingHours: z.coerce.number().int().min(0).max(168),
  cancellationCutoffHours: z.coerce.number().int().min(0).max(168),
  maxActiveBookingsPerStudent: z.coerce.number().int().min(1).max(20),
  allowAnonymousRequests: z.boolean(),
  allowSameDayBooking: z.boolean(),
  supportOfficeName: z.string().trim().min(3).max(150),
  supportOfficeLocation: z.string().trim().min(3).max(200),
  supportContactEmail: z.string().trim().min(3).max(150),
  supportHours: z.string().trim().min(3).max(150),
  emergencyNotice: z.string().trim().min(10).max(1000),
  emergencyContactLabel: z.string().trim().min(5).max(200),
});

export const heroSlideSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(150),
  description: z.string().trim().min(5, "Description must be at least 5 characters").max(300),
  imageUrl: z.string().trim().min(3, "Image URL is required").max(300),
  altText: z.string().trim().min(3, "Alt text is required for accessibility").max(200),
  buttonText: z.string().trim().min(1, "Button text is required").max(50).default("Book an Appointment"),
  buttonUrl: z.string().trim().min(1, "Button URL is required").max(200).default("/student/book"),
  secondaryButtonText: z.string().trim().max(50).optional().nullable().or(z.literal("")),
  secondaryButtonUrl: z.string().trim().max(200).optional().nullable().or(z.literal("")),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
  publishStart: z.string().optional().nullable().or(z.literal("")),
  publishEnd: z.string().optional().nullable().or(z.literal("")),
});

export const reorderHeroSlidesSchema = z.object({
  slideIds: z.array(z.string().min(1)),
});

export const adminEditStudentSchema = z.object({
  id: z.string().min(1, "Student ID is required"),
  action: z.literal("edit"),
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  department: z
    .string()
    .trim()
    .min(2, "Department must be at least 2 characters")
    .max(80)
    .optional()
    .or(z.literal("")),
  semester: z
    .string()
    .trim()
    .min(2, "Semester must be at least 2 characters")
    .max(40)
    .optional()
    .or(z.literal("")),
});

export const adminEditCounselorSchema = z.object({
  id: z.string().min(1, "Counselor user ID is required"),
  action: z.literal("edit"),
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(120),
  specialization: z.string().trim().min(3, "Specialization must be at least 3 characters").max(200),
  bio: z.string().trim().min(20, "Bio must be at least 20 characters").max(2000),
  officeLocation: z.string().trim().max(150).optional().nullable().or(z.literal("")),
  isAcceptingNew: z.boolean().optional(),
});

export const adminCreateAdminSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100)
    .regex(/[A-Z]/, "Password must include an uppercase letter")
    .regex(/[a-z]/, "Password must include a lowercase letter")
    .regex(/[0-9]/, "Password must include a number"),
});
