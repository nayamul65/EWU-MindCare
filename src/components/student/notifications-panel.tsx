"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  link: string | null;
  isRead: boolean;
  createdAt: string | Date;
}

export function NotificationsPanel({
  initialNotifications,
}: {
  initialNotifications: NotificationItem[];
}) {
  const [items, setItems] = React.useState(initialNotifications);
  const [loading, setLoading] = React.useState(false);

  const unreadCount = items.filter((n) => !n.isRead).length;

  async function markRead(id?: string) {
    setLoading(true);
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id } : {}),
      });
      setItems((prev) =>
        prev.map((n) => (!id || n.id === id ? { ...n, isRead: true } : n))
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#2457A6]" />
          <h2 className="font-heading text-base font-semibold text-[#263449]">
            Notifications {unreadCount > 0 && `(${unreadCount} unread)`}
          </h2>
        </div>
        {unreadCount > 0 && (
          <Button variant="text" size="sm" onClick={() => markRead()} isLoading={loading}>
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all read
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-[#62738C]">You have no notifications yet.</p>
        ) : (
          <ul className="divide-y divide-[#D7E1EF]">
            {items.map((n) => (
              <li key={n.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    {!n.isRead && (
                      <span className="h-2 w-2 rounded-full bg-[#2457A6]" aria-label="Unread" />
                    )}
                    <p className="text-sm font-semibold text-[#263449]">{n.title}</p>
                  </div>
                  <p className="text-xs text-[#62738C]">{n.message}</p>
                  <p className="text-[11px] text-[#62738C]">{formatDateTime(n.createdAt)}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {n.link && (
                    <Link
                      href={n.link}
                      className="rounded-[8px] bg-[#E8F0FC] px-2.5 py-1 text-xs font-medium text-[#173D78] hover:bg-[#D8E5F8]"
                    >
                      Open
                    </Link>
                  )}
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      className="text-xs font-medium text-[#2457A6] hover:underline"
                    >
                      Dismiss
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
