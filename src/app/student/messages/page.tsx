import { MessagesWorkspace } from "@/components/shared/messages-workspace";

export const dynamic = "force-dynamic";

export default function StudentMessagesPage() {
  return <MessagesWorkspace viewerRole="STUDENT" />;
}
