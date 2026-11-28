"use client";

import * as React from "react";
import { MessageSquare, Send } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, formatStatusLabel, getStatusBadgeTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/utils";

interface ThreadSummary {
  type: "APPOINTMENT" | "ANONYMOUS_REQUEST";
  id: string;
  title: string;
  subtitle: string;
  status: string;
  scheduledStart: string;
  lastMessage: { body: string; createdAt: string } | null;
  unreadCount: number;
}

interface ChatMessage {
  id: string;
  senderRole: string;
  body: string;
  createdAt: string;
}

export function MessagesWorkspace({ viewerRole }: { viewerRole: "STUDENT" | "COUNSELOR" }) {
  const [threads, setThreads] = React.useState<ThreadSummary[]>([]);
  const [selected, setSelected] = React.useState<ThreadSummary | null>(null);
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [body, setBody] = React.useState("");
  const [loadingThreads, setLoadingThreads] = React.useState(true);
  const [loadingMessages, setLoadingMessages] = React.useState(false);
  const [sending, setSending] = React.useState(false);

  const loadThreads = React.useCallback(async () => {
    setLoadingThreads(true);
    try {
      const res = await fetch("/api/messages");
      const data = await res.json();
      const list: ThreadSummary[] = data.threads ?? [];
      setThreads(list);
      setSelected((prev) => prev ?? list[0] ?? null);
    } finally {
      setLoadingThreads(false);
    }
  }, []);

  const loadMessages = React.useCallback(async (thread: ThreadSummary) => {
    setLoadingMessages(true);
    try {
      const param =
        thread.type === "APPOINTMENT"
          ? `appointmentId=${encodeURIComponent(thread.id)}`
          : `counselingRequestId=${encodeURIComponent(thread.id)}`;
      const res = await fetch(`/api/messages?${param}`);
      const data = await res.json();
      setMessages(data.messages ?? []);
      setThreads((prev) =>
        prev.map((t) => (t.id === thread.id ? { ...t, unreadCount: 0 } : t))
      );
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  React.useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  React.useEffect(() => {
    if (selected) {
      loadMessages(selected);
    }
  }, [selected, loadMessages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !body.trim()) return;
    setSending(true);
    try {
      const payload =
        selected.type === "APPOINTMENT"
          ? { appointmentId: selected.id, body }
          : { counselingRequestId: selected.id, body };
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setBody("");
        await loadMessages(selected);
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#173D78]">Secure Messaging</h1>
        <p className="text-sm text-[#62738C]">
          Private, role-protected conversations linked strictly to your counseling sessions.
        </p>
      </div>

      {loadingThreads ? (
        <Card>
          <CardContent className="p-6 text-sm text-[#62738C]">Loading conversations...</CardContent>
        </Card>
      ) : threads.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No conversation threads yet"
          description="Conversation threads appear automatically once an appointment or request exists."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-4">
            {threads.map((t) => {
              const active = selected?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelected(t)}
                  className={`w-full rounded-[12px] border p-3.5 text-left transition-colors ${
                    active
                      ? "border-[#173D78] bg-[#E8F0FC]"
                      : "border-[#D7E1EF] bg-white hover:bg-[#F4F7FC]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-heading text-sm font-bold text-[#263449]">{t.title}</p>
                    {t.unreadCount > 0 && (
                      <span className="rounded-full bg-[#173D78] px-2 py-0.5 text-[11px] font-semibold text-white">
                        {t.unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-[#62738C]">{t.subtitle}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <Badge tone={getStatusBadgeTone(t.status)}>
                      {formatStatusLabel(t.status)}
                    </Badge>
                    <span className="text-[11px] text-[#62738C]">
                      {formatDateTime(t.scheduledStart)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8">
            {selected && (
              <Card className="flex h-[540px] flex-col">
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <h2 className="font-heading text-base font-bold text-[#263449]">
                      {selected.title}
                    </h2>
                    <p className="text-xs text-[#62738C]">{selected.subtitle}</p>
                  </div>
                  <Badge tone={getStatusBadgeTone(selected.status)}>
                    {formatStatusLabel(selected.status)}
                  </Badge>
                </CardHeader>

                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  {loadingMessages ? (
                    <p className="text-sm text-[#62738C]">Loading message history...</p>
                  ) : messages.length === 0 ? (
                    <p className="text-sm text-[#62738C]">
                      No messages in this thread yet. Start the conversation below.
                    </p>
                  ) : (
                    messages.map((m) => {
                      const isMine =
                        (viewerRole === "STUDENT" && m.senderRole === "STUDENT") ||
                        (viewerRole === "COUNSELOR" && m.senderRole === "COUNSELOR");
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                        >
                          <div
                            className={`max-w-[82%] rounded-[12px] px-4 py-2.5 text-sm ${
                              isMine
                                ? "bg-[#173D78] text-white"
                                : "border border-[#D7E1EF] bg-[#F4F7FC] text-[#263449]"
                            }`}
                          >
                            <p className="whitespace-pre-wrap">{m.body}</p>
                          </div>
                          <span className="mt-1 text-[11px] text-[#62738C]">
                            {isMine ? "You" : m.senderRole.replace("_", " ")} ·{" "}
                            {formatDateTime(m.createdAt)}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2.5 border-t border-[#D7E1EF] p-4"
                >
                  <input
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Write a confidential message..."
                    className="mc-input"
                  />
                  <Button type="submit" isLoading={sending}>
                    <Send className="h-4 w-4" />
                    Send
                  </Button>
                </form>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
