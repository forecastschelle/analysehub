import { AppLayout } from "@/components/layout/AppLayout";

const Chat = () => {
  return (
    <AppLayout title="Chat" subtitle="AI Assistant">
      <div className="rounded-xl border border-border bg-card p-6">
        <p className="text-sm text-muted-foreground">
          Chat placeholder – öffnet künftig den AI Assistant.
        </p>
      </div>
    </AppLayout>
  );
};

export default Chat;
