import { ChatPanel } from "~/components/dashboard/chat-panel";
import { DashboardShell } from "~/components/dashboard/dashboard-shell";

export default function ChatPage() {
  return (
    <DashboardShell>
      <ChatPanel />
    </DashboardShell>
  );
}
