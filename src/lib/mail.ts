import nodemailer from "nodemailer";

export interface MailOptions {
  to: string;
  subject: string;
  text: string;
  devLogContext?: string;
}

export interface MailResult {
  sent: boolean;
  reason?: "not_configured_dev" | "not_configured_prod" | "send_failed";
}

export type MailTransport = {
  sendMail: (options: {
    from: string;
    to: string;
    subject: string;
    text: string;
  }) => Promise<unknown>;
};

let customTransportFactory: (() => MailTransport) | null = null;

export function setMailTransportFactoryForTest(factory: (() => MailTransport) | null): void {
  customTransportFactory = factory;
}

export function isSmtpConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.SMTP_HOST?.trim() && env.MAIL_FROM?.trim());
}

export function getAppUrl(env: NodeJS.ProcessEnv = process.env): string {
  return (env.APP_URL?.trim() || "http://localhost:3000").replace(/\/+$/, "");
}

function createTransport(env: NodeJS.ProcessEnv = process.env): MailTransport {
  if (customTransportFactory) {
    return customTransportFactory();
  }

  const port = Number(env.SMTP_PORT || "587");
  const secure = env.SMTP_SECURE === "true" || port === 465;
  const user = env.SMTP_USER?.trim();
  const pass = env.SMTP_PASS?.trim();

  return nodemailer.createTransport({
    host: env.SMTP_HOST!.trim(),
    port: Number.isNaN(port) ? 587 : port,
    secure,
    ...(user && pass ? { auth: { user, pass } } : {}),
  });
}

export async function sendMail(
  options: MailOptions,
  env: NodeJS.ProcessEnv = process.env
): Promise<MailResult> {
  if (!isSmtpConfigured(env)) {
    if (env.NODE_ENV === "production") {
      console.error(
        `[EWU MindCare Mail] SMTP is not configured in production; skipping email "${options.subject}".`
      );
      return { sent: false, reason: "not_configured_prod" };
    }

    console.info(
      options.devLogContext ??
        `[EWU MindCare Dev Mail] To: ${options.to} | Subject: ${options.subject}`
    );
    return { sent: false, reason: "not_configured_dev" };
  }

  try {
    const transport = createTransport(env);
    await transport.sendMail({
      from: env.MAIL_FROM!.trim(),
      to: options.to,
      subject: options.subject,
      text: options.text,
    });
    return { sent: true };
  } catch (error) {
    console.error("[EWU MindCare Mail] Failed to send email:", error);
    return { sent: false, reason: "send_failed" };
  }
}

export async function sendPasswordResetEmail(
  to: string,
  resetPath: string,
  env: NodeJS.ProcessEnv = process.env
): Promise<MailResult> {
  const fullUrl = `${getAppUrl(env)}${resetPath}`;
  return sendMail(
    {
      to,
      subject: "EWU MindCare — Password Reset Request",
      text: [
        "You requested a password reset for your EWU MindCare account.",
        `Open the link below within 30 minutes to set a new password:`,
        fullUrl,
        "",
        "If you did not request this, you can safely ignore this email.",
      ].join("\n"),
      devLogContext: `[EWU MindCare Dev] Password reset link for ${to}: ${resetPath}`,
    },
    env
  );
}

export async function sendAppointmentNotificationEmail(
  params: {
    to: string;
    title: string;
    portalPath?: string;
  },
  env: NodeJS.ProcessEnv = process.env
): Promise<MailResult> {
  const portalUrl = `${getAppUrl(env)}${params.portalPath || "/student/appointments"}`;
  return sendMail(
    {
      to: params.to,
      subject: `EWU MindCare — ${params.title}`,
      text: [
        `There is an update regarding your EWU MindCare appointment: ${params.title}.`,
        `Sign in to your portal to view the latest status:`,
        portalUrl,
      ].join("\n"),
      devLogContext: `[EWU MindCare Dev] Appointment notification email for ${params.to}: ${params.title}`,
    },
    env
  );
}
