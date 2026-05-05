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
      <div className="h-screen bg-background text-foreground flex overflow-hidden">
        {/* Minimal floating scrollbar */}
        <style>{`
          ::-webkit-scrollbar {
            width: 4px;
            background: transparent;
          }
          ::-webkit-scrollbar-track {
            background: transparent;
            border: none;
            box-shadow: none;
          }
          ::-webkit-scrollbar-thumb {
            background: rgba(0, 0, 0, 0.08);
            border-radius: 4px;
          }
          ::-webkit-scrollbar-thumb:hover {
            background: rgba(0, 0, 0, 0.2);
          }
          * {
            scrollbar-width: thin;
            scrollbar-color: rgba(0, 0, 0, 0.08) transparent;
          }
        `}</style>

        {/* SIDEBAR */}
        <div className="z-10 flex-shrink-0 flex">
          <Sidebar />
        </div>

        {/* RIGHT AREA */}
        <div className="flex-1 flex min-h-0 relative z-10 my-4 mr-4 lg:my-6 lg:mr-6">
          
          {/* STATIC VISUAL CARD BACKGROUND */}
          <div 
            className="absolute inset-0 bg-card pointer-events-none -z-10" 
            style={{ 
              borderRadius: '28px',
              border: '1px solid var(--border)',
              boxShadow: '0px 2px 16px 0px rgba(0, 0, 0, 0.06)',
            }}
          />

          {/* SCROLL CONTAINER */}
          <main className="flex-1 overflow-y-auto h-full scroll-smooth mr-[-12px] pr-[12px] lg:mr-[-16px] lg:pr-[16px]">
            {children}
          </main>
          
        </div>
      </div>
    </SettingsProvider>
  );
}
