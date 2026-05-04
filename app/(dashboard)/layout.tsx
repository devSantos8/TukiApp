import React from "react";
import { Sidebar } from "@/app/components/sidebar";
import { SettingsProvider } from "@/app/contexts/SettingsContext";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SettingsProvider>
      <div className="min-h-screen bg-background text-foreground flex overflow-hidden">
      {/* BACKGROUND EFFECTS */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/5 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-secondary/5 blur-[120px]" />
      </div>

      {/* SIDEBAR */}
      <Sidebar />

      {/* MAIN CONTENT */}
      {children}
      </div>
    </SettingsProvider>
  );
}
