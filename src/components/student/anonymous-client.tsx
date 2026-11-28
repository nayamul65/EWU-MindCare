"use client";

import * as React from "react";
import { Shield, Lock, KeyRound, Send, Copy, Check, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, formatStatusLabel, getStatusBadgeTone } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { formatDateTime } from "@/lib/utils";

interface CounselorOption {
  id: string;
  fullName: string;
  specialization: string;
}

interface AnonymousCase {
  id: string;
  anonymousCaseCode: string;
  topic: string;
  urgency: string;
  preferredMode: string;
  description: string;
  status: string;
  rejectionReason: string | null;
  counselorNotes: string | null;
  counselorName: string;
  createdAt: string;
  messages: Array<{
    id: string;
    senderRole: string;
    body: string;
    createdAt: string;
  }>;
}

export function AnonymousClient({ counselors }: { counselors: CounselorOption[] }) {
  const [activeCase, setActiveCase] = React.useState<AnonymousCase | null>(null);
  const [loadingCase, setLoadingCase] = React.useState(true);

  // New anonymous request form
  const [counselorId, setCounselorId] = React.useState("");
  const [topic, setTopic] = React.useState("");
  const [urgency, setUrgency] = React.useState<"ROUTINE" | "MODERATE" | "PRIORITY">("ROUTINE");
  const [preferredMode, setPreferredMode] = React.useState<"ONLINE" | "IN_PERSON">("ONLINE");
  const [description, setDescription] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  // Generated one-time credentials
  const [issuedCredentials, setIssuedCredentials] = React.useState<{
    caseCode: string;
    passcode: string;
  } | null>(null);
  const [copied, setCopied] = React.useState(false);

  // Unlock existing case
  const [unlockCode, setUnlockCode] = React.useState("");
  const [unlockPasscode, setUnlockPasscode] = React.useState("");
  const [unlocking, setUnlocking] = React.useState(false);

  // Reply box
  const [replyBody, setReplyBody] = React.useState("");
  const [sendingReply, setSendingReply] = React.useState(false);

  const [feedback, setFeedback] = React.useState<{ tone: "error" | "success"; text: string } | null>(
    null
  );

  const loadActiveCase = React.useCallback(async () => {
    setLoadingCase(true);
    try {
      const res = await fetch("/api/student/anonymous");
      const data = await res.json();
      setActiveCase(data.activeCase ?? null);
    } finally {
      setLoadingCase(false);
    }
  }, []);

  React.useEffect(() => {
    loadActiveCase();
  }, [loadActiveCase]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/student/anonymous", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          counselorId: counselorId || null,
          topic,
          urgency,
          preferredMode,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "error", text: data.error ?? "Unable to submit request." });
        return;
      }
      setIssuedCredentials({ caseCode: data.caseCode, passcode: data.passcode });
      setTopic("");
      setDescription("");
      setFeedback({
        tone: "success",
        text: "Anonymous case created. Save your Case Code and Passcode below—they cannot be recovered later.",
      });
      await loadActiveCase();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setUnlocking(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/student/anonymous/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseCode: unlockCode, passcode: unlockPasscode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "error", text: data.error ?? "Invalid credentials." });
        return;
      }
      setUnlockPasscode("");
      await loadActiveCase();
    } finally {
      setUnlocking(false);
    }
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeCase || !replyBody.trim()) return;
    setSendingReply(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          counselingRequestId: activeCase.id,
          body: replyBody,
        }),
      });
      if (res.ok) {
        setReplyBody("");
        await loadActiveCase();
      }
    } finally {
      setSendingReply(false);
    }
  }

  function copyCredentials() {
    if (!issuedCredentials) return;
    navigator.clipboard.writeText(
      `EWU MindCare Anonymous Case\nCase Code: ${issuedCredentials.caseCode}\nPasscode: ${issuedCredentials.passcode}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#173D78]">
          Anonymous Counseling Request
        </h1>
        <p className="text-sm text-[#62738C]">
          Submit an unlinked counseling request protected by a one-time Case Code and Passcode.
        </p>
      </div>

      {/* Explicit Privacy Model & Limitations */}
      <Card className="border-[#D7E1EF] bg-white">
        <CardContent className="space-y-3 p-5">
          <div className="flex items-start gap-3">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#173D78]" />
            <div className="space-y-1.5 text-sm">
              <h2 className="font-heading font-semibold text-[#173D78]">
                How Your Identity Is Protected (and Its Limitations)
              </h2>
              <p className="text-xs leading-relaxed text-[#62738C]">
                <strong>Database Separation:</strong> Your student ID and account ID are{" "}
                <strong>never written</strong> to the anonymous request or its messages (
                <code>studentId = NULL</code>, <code>senderId = NULL</code>). Counselors only see a
                random case code such as <code>ANON-XXXX-XXXX</code>.
              </p>
              <p className="text-xs leading-relaxed text-[#62738C]">
                <strong>Limitations:</strong> Because no account linkage exists, losing your Case
                Code or Passcode permanently prevents reopening the thread. Please avoid typing
                your name, EWU ID, or phone number inside the message text. Standard server network
                timestamps may still exist at the infrastructure layer, and this workflow is not for
                immediate emergencies.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      {issuedCredentials && (
        <Card className="border-[#173D78] bg-[#E8F0FC]">
          <CardContent className="space-y-3 p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[#173D78]">
                <KeyRound className="h-5 w-5" />
                <h3 className="font-heading text-base font-bold">
                  Save Your Anonymous Case Credentials
                </h3>
              </div>
              <Button variant="outline" size="sm" onClick={copyCredentials}>
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy Credentials"}
              </Button>
            </div>
            <div className="grid gap-3 rounded-[10px] border border-[#D7E1EF] bg-white p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#62738C]">Case Code</p>
                <p className="font-mono text-base font-bold text-[#173D78]">
                  {issuedCredentials.caseCode}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#62738C]">Secret Passcode (shown once)</p>
                <p className="font-mono text-base font-bold text-[#173D78]">
                  {issuedCredentials.passcode}
                </p>
              </div>
            </div>
            <p className="flex items-center gap-1.5 text-xs text-[#263449]">
              <AlertTriangle className="h-3.5 w-3.5 text-[#173D78]" />
              Store these securely. MindCare cannot recover lost passcodes because your identity is
              not stored with this case.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Submit New Anonymous Request */}
        <div className="lg:col-span-6">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Submit New Anonymous Request
              </h2>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label htmlFor="anon-topic" className="mc-label">
                    Topic / Subject
                  </label>
                  <input
                    id="anon-topic"
                    required
                    minLength={4}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., Persistent anxiety before final exams"
                    className="mc-input"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="anon-urgency" className="mc-label">
                      Urgency Level
                    </label>
                    <select
                      id="anon-urgency"
                      value={urgency}
                      onChange={(e) =>
                        setUrgency(e.target.value as "ROUTINE" | "MODERATE" | "PRIORITY")
                      }
                      className="mc-input"
                    >
                      <option value="ROUTINE">Routine</option>
                      <option value="MODERATE">Moderate</option>
                      <option value="PRIORITY">Priority (Non-Emergency)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="anon-mode" className="mc-label">
                      Guidance Preference
                    </label>
                    <select
                      id="anon-mode"
                      value={preferredMode}
                      onChange={(e) => setPreferredMode(e.target.value as "ONLINE" | "IN_PERSON")}
                      className="mc-input"
                    >
                      <option value="ONLINE">Asynchronous / Online</option>
                      <option value="IN_PERSON">Eventual In-Person Guidance</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="anon-counselor" className="mc-label">
                    Preferred Counselor (Optional)
                  </label>
                  <select
                    id="anon-counselor"
                    value={counselorId}
                    onChange={(e) => setCounselorId(e.target.value)}
                    className="mc-input"
                  >
                    <option value="">Auto-assign an available counselor</option>
                    {counselors.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} — {c.specialization}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="anon-desc" className="mc-label">
                    Describe What You Are Experiencing
                  </label>
                  <textarea
                    id="anon-desc"
                    rows={4}
                    required
                    minLength={15}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Share your thoughts without including your name or EWU student ID..."
                    className="mc-input"
                  />
                </div>

                <Button type="submit" className="w-full" isLoading={submitting}>
                  <Lock className="h-4 w-4" />
                  Submit Anonymous Case
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Unlock or View Active Anonymous Case */}
        <div className="space-y-5 lg:col-span-6">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Reopen an Existing Anonymous Case
              </h2>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUnlock} className="grid gap-3 sm:grid-cols-3">
                <input
                  required
                  value={unlockCode}
                  onChange={(e) => setUnlockCode(e.target.value)}
                  placeholder="ANON-XXXX-XXXX"
                  className="mc-input font-mono uppercase"
                />
                <input
                  type="password"
                  required
                  value={unlockPasscode}
                  onChange={(e) => setUnlockPasscode(e.target.value)}
                  placeholder="Secret passcode"
                  className="mc-input"
                />
                <Button type="submit" variant="secondary" isLoading={unlocking}>
                  Unlock Case
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Unlocked Anonymous Thread
              </h2>
            </CardHeader>
            <CardContent>
              {loadingCase ? (
                <p className="text-sm text-[#62738C]">Checking active anonymous session...</p>
              ) : !activeCase ? (
                <p className="text-sm text-[#62738C]">
                  No anonymous case unlocked in this browser session. Submit a new request or unlock
                  an existing case using your Case Code and Passcode.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-[10px] border border-[#D7E1EF] bg-[#F4F7FC] p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-[#173D78]">
                        {activeCase.anonymousCaseCode}
                      </span>
                      <div className="flex gap-2">
                        <Badge tone={getStatusBadgeTone(activeCase.urgency)}>
                          {activeCase.urgency}
                        </Badge>
                        <Badge tone={getStatusBadgeTone(activeCase.status)}>
                          {formatStatusLabel(activeCase.status)}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-sm font-semibold text-[#263449]">{activeCase.topic}</p>
                    <p className="text-xs text-[#62738C]">
                      Assigned: {activeCase.counselorName} · Submitted{" "}
                      {formatDateTime(activeCase.createdAt)}
                    </p>
                    <p className="text-xs leading-relaxed text-[#263449]">
                      {activeCase.description}
                    </p>
                    {activeCase.rejectionReason && (
                      <Alert tone="error" title="Counselor Note">
                        {activeCase.rejectionReason}
                      </Alert>
                    )}
                  </div>

                  <div className="max-h-64 space-y-2.5 overflow-y-auto rounded-[10px] border border-[#D7E1EF] p-3">
                    {activeCase.messages.length === 0 ? (
                      <p className="text-xs text-[#62738C]">
                        No replies yet. A counselor will respond shortly.
                      </p>
                    ) : (
                      activeCase.messages.map((m) => (
                        <div
                          key={m.id}
                          className={`rounded-[10px] p-3 text-xs ${
                            m.senderRole === "COUNSELOR"
                              ? "bg-[#E8F0FC] text-[#173D78]"
                              : "bg-[#F4F7FC] text-[#263449] ml-6"
                          }`}
                        >
                          <p className="font-semibold">
                            {m.senderRole === "COUNSELOR" ? "Counselor" : "You (Anonymous)"}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap">{m.body}</p>
                          <p className="mt-1 text-[10px] text-[#62738C]">
                            {formatDateTime(m.createdAt)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {activeCase.status !== "CLOSED" && activeCase.status !== "REJECTED" && (
                    <form onSubmit={handleReply} className="flex gap-2">
                      <input
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        placeholder="Send an anonymous follow-up message..."
                        className="mc-input"
                      />
                      <Button type="submit" isLoading={sendingReply}>
                        <Send className="h-4 w-4" />
                        Send
                      </Button>
                    </form>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
