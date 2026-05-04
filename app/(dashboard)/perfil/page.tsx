"use client";

import React from "react";
import { motion } from "framer-motion";
import { Settings, DollarSign, Save, User, Briefcase } from "lucide-react";
import { useSettings } from "@/app/contexts/SettingsContext";

export default function PerfilPage() {
  const { hourlyRate, setHourlyRate, userName, setUserName, userRole, setUserRole } = useSettings();
  const [localRate, setLocalRate] = React.useState(hourlyRate.toString());
  const [localName, setLocalName] = React.useState(userName);
  const [localRole, setLocalRole] = React.useState(userRole);
  const [saved, setSaved] = React.useState(false);

  // Sync state when context loads initially from localStorage
  React.useEffect(() => {
    setLocalRate(hourlyRate.toString());
    setLocalName(userName);
    setLocalRole(userRole);
  }, [hourlyRate, userName, userRole]);

  const handleSave = () => {
    const parsed = parseInt(localRate, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setHourlyRate(parsed);
    }
    if (localName.trim()) setUserName(localName.trim());
    if (localRole.trim()) setUserRole(localRole.trim());
    
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <main className="flex-1 overflow-y-auto relative z-10 w-full h-full">
      <div className="p-4 lg:p-8 pt-8 lg:pt-12 min-h-full">
        <div className="max-w-4xl mx-auto space-y-8">
          
          <motion.header 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="flex items-center gap-4"
          >
            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
              <User className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-3xl lg:text-4xl font-serif tracking-tight text-foreground">Tu Perfil</h1>
              <p className="text-muted-foreground mt-1 text-sm lg:text-base">Ajusta tu información y preferencias financieras</p>
            </div>
          </motion.header>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.4 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-8"
          >
            {/* PERFIL */}
            <div className="bg-card border border-border/50 rounded-3xl p-6 lg:p-8">
              <h2 className="text-xl font-bold mb-6">Información Personal</h2>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground block">Nombre Corto</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input 
                      type="text" 
                      value={localName} 
                      onChange={(e) => setLocalName(e.target.value)}
                      placeholder="Ej: Isidora"
                      className="w-full bg-muted/50 border border-border/50 rounded-xl pl-10 pr-4 py-3 text-lg font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground block">Cargo / Puesto</label>
                  <div className="relative">
                    <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input 
                      type="text" 
                      value={localRole} 
                      onChange={(e) => setLocalRole(e.target.value)}
                      placeholder="Ej: Cajera"
                      className="w-full bg-muted/50 border border-border/50 rounded-xl pl-10 pr-4 py-3 text-lg font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* FINANZAS */}
            <div className="bg-card border border-border/50 rounded-3xl p-6 lg:p-8 flex flex-col justify-between">
              <div>
                <h2 className="text-xl font-bold mb-6">Finanzas</h2>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground block">Valor por Hora (CLP)</label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <input 
                        type="number" 
                        value={localRate} 
                        onChange={(e) => setLocalRate(e.target.value)}
                        className="w-full bg-muted/50 border border-border/50 rounded-xl pl-10 pr-4 py-3 text-lg font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">Se utilizará para calcular ganancias.</p>
                  </div>
                </div>
              </div>

              <button 
                onClick={handleSave}
                className="w-full flex items-center justify-center gap-2 py-4 bg-primary text-primary-foreground font-bold rounded-xl hover:bg-primary/90 transition-all mt-8 shadow-md hover:shadow-primary/25"
              >
                <Save className="w-5 h-5" />
                {saved ? "Guardado" : "Guardar Cambios"}
              </button>
            </div>
          </motion.div>

        </div>
      </div>
    </main>
  );
}
