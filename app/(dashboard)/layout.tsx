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
      {/* ANIMATED BACKGROUND EFFECTS */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none transition-colors duration-500">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/20 blur-[100px] opacity-60 animate-blob" />
        <div className="absolute top-[20%] right-[-10%] w-[40%] h-[40%] rounded-full bg-secondary/30 blur-[100px] opacity-60 animate-blob animation-delay-2000" />
        <div className="absolute bottom-[-20%] left-[20%] w-[60%] h-[60%] rounded-full bg-primary/10 blur-[100px] opacity-60 animate-blob animation-delay-4000" />
      </div>

      {/* SIDEBAR */}
      <Sidebar />

      {/* MAIN CONTENT */}
      {children}
      </div>
    </SettingsProvider>
  );
}
