export const ROLES = {
  STUDENT: "STUDENT",
  COUNSELOR: "COUNSELOR",
  ADMIN: "ADMIN",
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const APPOINTMENT_STATUSES = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  RESCHEDULE_REQUESTED: "RESCHEDULE_REQUESTED",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
  REJECTED: "REJECTED",
} as const;

export type AppointmentStatus =
  (typeof APPOINTMENT_STATUSES)[keyof typeof APPOINTMENT_STATUSES];

export const REQUEST_STATUSES = {
  PENDING: "PENDING",
  IN_REVIEW: "IN_REVIEW",
  ACCEPTED: "ACCEPTED",
  REJECTED: "REJECTED",
  CLOSED: "CLOSED",
} as const;

export type RequestStatus =
  (typeof REQUEST_STATUSES)[keyof typeof REQUEST_STATUSES];

export const SESSION_MODES = {
  IN_PERSON: "IN_PERSON",
  ONLINE: "ONLINE",
  EITHER: "EITHER",
} as const;

export const URGENCY_LEVELS = {
  ROUTINE: "ROUTINE",
  MODERATE: "MODERATE",
  PRIORITY: "PRIORITY",
} as const;

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  STUDENT: "/student",
  COUNSELOR: "/counselor",
  ADMIN: "/admin",
};

export const SESSION_COOKIE_NAME = "ewu_mindcare_session";
export const ANON_COOKIE_NAME = "ewu_mindcare_anon";
