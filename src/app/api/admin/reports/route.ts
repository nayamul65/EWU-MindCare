import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { csvEscape } from "@/lib/utils";
import { generateSummaryPdf, type ReportSummaryPayload } from "@/lib/pdf";
import { ROLES } from "@/lib/constants";

async function buildReportPayload(userName: string, start?: Date, end?: Date): Promise<ReportSummaryPayload> {
  const dateFilter =
    start || end
      ? {
          scheduledStart: {
            ...(start ? { gte: start } : {}),
            ...(end ? { lte: end } : {}),
          },
        }
      : {};

  const [
    totalStudents,
    activeStudents,
    totalCounselors,
    activeCounselors,
    appointments,
    anonymousRequestsCount,
    counselors,
  ] = await Promise.all([
    prisma.user.count({ where: { role: ROLES.STUDENT } }),
    prisma.user.count({ where: { role: ROLES.STUDENT, isActive: true } }),
    prisma.user.count({ where: { role: ROLES.COUNSELOR } }),
    prisma.user.count({ where: { role: ROLES.COUNSELOR, isActive: true } }),
    prisma.appointment.findMany({
      where: dateFilter,
      select: {
        id: true,
        status: true,
        scheduledStart: true,
        counselorId: true,
      },
    }),
    prisma.counselingRequest.count({
      where: {
        isAnonymous: true,
        ...(start || end
          ? {
              createdAt: {
                ...(start ? { gte: start } : {}),
                ...(end ? { lte: end } : {}),
              },
            }
          : {}),
      },
    }),
    prisma.counselorProfile.findMany({
      include: {
        user: { select: { fullName: true } },
        availabilitySlots: {
          where: { isActive: true, isBooked: false, startTime: { gte: new Date() } },
          select: { id: true },
        },
        reviews: { select: { rating: true } },
      },
    }),
  ]);

  const pendingAppointments = appointments.filter((a) => a.status === "PENDING").length;
  const confirmedAppointments = appointments.filter((a) => a.status === "CONFIRMED").length;
  const completedAppointments = appointments.filter((a) => a.status === "COMPLETED").length;
  const cancelledOrRejectedAppointments = appointments.filter((a) =>
    ["CANCELLED", "REJECTED"].includes(a.status)
  ).length;

  const counselorActivity = counselors.map((c) => {
    const cAppts = appointments.filter((a) => a.counselorId === c.id);
    const completed = cAppts.filter((a) => a.status === "COMPLETED").length;
    const avg =
      c.reviews.length > 0
        ? (c.reviews.reduce((s, r) => s + r.rating, 0) / c.reviews.length).toFixed(1)
        : "N/A";
    return {
      counselorName: c.user.fullName,
      specialization: c.specialization,
      totalSessions: cAppts.length,
      completedSessions: completed,
      openSlots: c.availabilitySlots.length,
      averageRating: avg,
    };
  });

  const monthMap = new Map<string, { bookings: number; completed: number }>();
  for (const appt of appointments) {
    const label = new Intl.DateTimeFormat("en-US", {
      month: "short",
      year: "numeric",
    }).format(appt.scheduledStart);
    const entry = monthMap.get(label) ?? { bookings: 0, completed: 0 };
    entry.bookings += 1;
    if (appt.status === "COMPLETED") entry.completed += 1;
    monthMap.set(label, entry);
  }

  const monthlyTrends = Array.from(monthMap.entries()).map(([month, counts]) => ({
    month,
    ...counts,
  }));

  const dateRangeLabel =
    start || end
      ? `${start ? start.toISOString().slice(0, 10) : "Start"} to ${
          end ? end.toISOString().slice(0, 10) : "Present"
        }`
      : "All Recorded Dates";

  return {
    generatedAt: new Date().toISOString().slice(0, 19).replace("T", " "),
    generatedBy: userName,
    reportTitle: "System Counseling Activity & Operations Report",
    dateRangeLabel,
    overview: {
      totalStudents,
      activeStudents,
      totalCounselors,
      activeCounselors,
      totalAppointments: appointments.length,
      pendingAppointments,
      confirmedAppointments,
      completedAppointments,
      cancelledOrRejectedAppointments,
      anonymousRequestsCount,
    },
    counselorActivity,
    monthlyTrends,
  };
}

export async function GET(request: Request) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const startParam = searchParams.get("start");
  const endParam = searchParams.get("end");
  const start = startParam ? new Date(`${startParam}T00:00:00`) : undefined;
  const end = endParam ? new Date(`${endParam}T23:59:59`) : undefined;

  const [summary, history] = await Promise.all([
    buildReportPayload(user.fullName, start, end),
    prisma.report.findMany({
      include: { generatedBy: { select: { fullName: true } } },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
  ]);

  return NextResponse.json({ summary, history });
}

export async function POST(request: Request) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { format = "PDF", reportType = "OVERVIEW_SUMMARY", startDate, endDate } = body as {
    format?: "PDF" | "CSV";
    reportType?: string;
    startDate?: string;
    endDate?: string;
  };

  const start = startDate ? new Date(`${startDate}T00:00:00`) : undefined;
  const end = endDate ? new Date(`${endDate}T23:59:59`) : undefined;
  const payload = await buildReportPayload(user.fullName, start, end);

  await prisma.report.create({
    data: {
      generatedById: user.id,
      title: `${reportType.replace(/_/g, " ")} (${payload.dateRangeLabel})`,
      reportType,
      format,
      dateRangeStart: start ?? null,
      dateRangeEnd: end ?? null,
      summaryJson: JSON.stringify(payload.overview),
    },
  });

  await logActivity({
    actorId: user.id,
    actorRole: ROLES.ADMIN,
    action: "REPORT_EXPORTED",
    entityType: "Report",
    details: `Exported ${format} report (${payload.dateRangeLabel}).`,
  });

  if (format === "CSV") {
    const lines: string[] = [];
    lines.push("Section,Metric,Value,Extra");
    lines.push(`Overview,Total Students,${payload.overview.totalStudents},Active: ${payload.overview.activeStudents}`);
    lines.push(`Overview,Total Counselors,${payload.overview.totalCounselors},Active: ${payload.overview.activeCounselors}`);
    lines.push(`Overview,Total Appointments,${payload.overview.totalAppointments},Completed: ${payload.overview.completedAppointments}`);
    lines.push(`Overview,Pending Appointments,${payload.overview.pendingAppointments},Confirmed: ${payload.overview.confirmedAppointments}`);
    lines.push(`Overview,Cancelled or Rejected,${payload.overview.cancelledOrRejectedAppointments},`);
    lines.push(`Overview,Anonymous Requests,${payload.overview.anonymousRequestsCount},`);
    lines.push("");
    lines.push("Counselor Name,Specialization,Total Sessions,Completed Sessions,Open Slots,Avg Rating");
    for (const c of payload.counselorActivity) {
      lines.push(
        [
          csvEscape(c.counselorName),
          csvEscape(c.specialization),
          c.totalSessions,
          c.completedSessions,
          c.openSlots,
          csvEscape(c.averageRating),
        ].join(",")
      );
    }

    return new NextResponse(lines.join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ewu-mindcare-report-${Date.now()}.csv"`,
      },
    });
  }

  const pdfBytes = await generateSummaryPdf(payload);
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="ewu-mindcare-report-${Date.now()}.pdf"`,
    },
  });
}
