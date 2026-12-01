"use client";

import * as React from "react";
import { FileDown, FileSpreadsheet, Filter } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { formatDateTime } from "@/lib/utils";
import type { ReportSummaryPayload } from "@/lib/pdf";

interface ReportHistoryRow {
  id: string;
  title: string;
  reportType: string;
  format: string;
  createdAt: string;
  generatedBy: { fullName: string };
}

export function AdminReportsClient() {
  const [summary, setSummary] = React.useState<ReportSummaryPayload | null>(null);
  const [history, setHistory] = React.useState<ReportHistoryRow[]>([]);
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [reportType, setReportType] = React.useState<
    "OVERVIEW_SUMMARY" | "COUNSELOR_ACTIVITY" | "BOOKING_TRENDS"
  >("OVERVIEW_SUMMARY");
  const [loading, setLoading] = React.useState(true);
  const [exporting, setExporting] = React.useState<"PDF" | "CSV" | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const loadReports = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set("start", startDate);
      if (endDate) params.set("end", endDate);
      const res = await fetch(`/api/admin/reports?${params.toString()}`);
      const data = await res.json();
      setSummary(data.summary ?? null);
      setHistory(data.history ?? []);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  React.useEffect(() => {
    loadReports();
  }, [loadReports]);

  async function handleExport(format: "PDF" | "CSV") {
    setExporting(format);
    setError(null);
    try {
      const res = await fetch("/api/admin/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format,
          reportType,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Export failed.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ewu-mindcare-report.${format.toLowerCase()}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      await loadReports();
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#173D78]">
            Reports &amp; Exports
          </h1>
          <p className="text-sm text-[#62738C]">
            Generate privacy-safe operational reports computed directly from live database records.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="outline"
            isLoading={exporting === "CSV"}
            onClick={() => handleExport("CSV")}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export CSV
          </Button>
          <Button isLoading={exporting === "PDF"} onClick={() => handleExport("PDF")}>
            <FileDown className="h-4 w-4" />
            Export PDF
          </Button>
        </div>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      <Card>
        <CardContent className="flex flex-col items-end gap-3 p-4 sm:flex-row">
          <div className="w-full sm:w-56">
            <label htmlFor="report-type" className="mc-label">
              Report Type
            </label>
            <select
              id="report-type"
              value={reportType}
              onChange={(e) =>
                setReportType(
                  e.target.value as "OVERVIEW_SUMMARY" | "COUNSELOR_ACTIVITY" | "BOOKING_TRENDS"
                )
              }
              className="mc-input"
            >
              <option value="OVERVIEW_SUMMARY">Overview Summary</option>
              <option value="COUNSELOR_ACTIVITY">Counselor Activity</option>
              <option value="BOOKING_TRENDS">Booking Trends</option>
            </select>
          </div>
          <div className="w-full sm:w-48">
            <label className="mc-label">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mc-input"
            />
          </div>
          <div className="w-full sm:w-48">
            <label className="mc-label">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mc-input"
            />
          </div>
          <Button variant="secondary" onClick={loadReports}>
            <Filter className="h-4 w-4" />
            Apply Range
          </Button>
        </CardContent>
      </Card>

      {loading || !summary ? (
        <Card>
          <CardContent className="p-6 text-sm text-[#62738C]">Computing live metrics...</CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-[#62738C]">Students (Active / Total)</p>
                <p className="mt-1 font-heading text-xl font-bold text-[#173D78]">
                  {summary.overview.activeStudents} / {summary.overview.totalStudents}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-[#62738C]">Counselors (Active / Total)</p>
                <p className="mt-1 font-heading text-xl font-bold text-[#173D78]">
                  {summary.overview.activeCounselors} / {summary.overview.totalCounselors}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-[#62738C]">Appointments (Completed / Total)</p>
                <p className="mt-1 font-heading text-xl font-bold text-[#263449]">
                  {summary.overview.completedAppointments} / {summary.overview.totalAppointments}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-[#62738C]">Anonymous Support Cases</p>
                <p className="mt-1 font-heading text-xl font-bold text-[#263449]">
                  {summary.overview.anonymousRequestsCount}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Counselor Activity Breakdown
              </h2>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#D7E1EF] bg-[#F4F7FC] text-xs text-[#62738C]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Counselor</th>
                    <th className="px-5 py-3 font-semibold">Specialization</th>
                    <th className="px-5 py-3 font-semibold">Total Sessions</th>
                    <th className="px-5 py-3 font-semibold">Completed</th>
                    <th className="px-5 py-3 font-semibold">Open Future Slots</th>
                    <th className="px-5 py-3 font-semibold">Avg Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D7E1EF]">
                  {summary.counselorActivity.map((row) => (
                    <tr key={row.counselorName}>
                      <td className="px-5 py-3 font-semibold text-[#263449]">
                        {row.counselorName}
                      </td>
                      <td className="px-5 py-3 text-xs text-[#62738C]">{row.specialization}</td>
                      <td className="px-5 py-3 text-xs font-semibold text-[#173D78]">
                        {row.totalSessions}
                      </td>
                      <td className="px-5 py-3 text-xs text-[#263449]">{row.completedSessions}</td>
                      <td className="px-5 py-3 text-xs text-[#263449]">{row.openSlots}</td>
                      <td className="px-5 py-3 text-xs font-semibold text-[#2457A6]">
                        {row.averageRating}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Export History
              </h2>
            </CardHeader>
            <CardContent>
              {history.length === 0 ? (
                <p className="text-sm text-[#62738C]">
                  No reports exported yet. Click Export PDF or Export CSV above to generate one.
                </p>
              ) : (
                <ul className="divide-y divide-[#D7E1EF]">
                  {history.map((h) => (
                    <li
                      key={h.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#263449]">{h.title}</p>
                        <p className="text-[#62738C]">
                          Generated by {h.generatedBy.fullName} · {formatDateTime(h.createdAt)}
                        </p>
                      </div>
                      <span className="rounded bg-[#E8F0FC] px-2.5 py-1 font-semibold text-[#173D78]">
                        {h.format}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
