"use client";

import React from "react";
import { AdminUsersView } from "@/app/components/admin/AdminUsersView";
import { useSettings } from "@/app/contexts/SettingsContext";

export default function UsuariosPage() {
  const { userName } = useSettings();

  return <AdminUsersView userName={userName} />;
}
