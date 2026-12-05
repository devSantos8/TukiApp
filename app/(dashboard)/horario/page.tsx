"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Calendar as CalendarIcon, 
  Clock, 
  Trash2, 
  Briefcase,
  DollarSign,
  LayoutGrid,
  List,
  CheckCircle2,
  X,
  CalendarCheck,
  Download
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSettings, type ShiftData } from "@/app/contexts/SettingsContext";
import { useToast } from "@/app/contexts/ToastContext";
import { ConfirmationModal } from "@/app/components/ConfirmationModal";
import { IOSSpinner } from "@/app/components/IOSLoading";
import * as htmlToImage from "html-to-image";

import Link from "next/link";

const MESES_ES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const DIES_ES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const DIES_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const DIES_MES_GRID = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

const PRESET_COLORS = [
  { name: 'Violeta', var: 'indigo', class: 'bg-indigo-500 text-white border-indigo-200' },
  { name: 'Esmeralda', var: 'emerald', class: 'bg-emerald-500 text-white border-emerald-200' },
  { name: 'Ámbar', var: 'amber', class: 'bg-amber-500 text-white border-amber-200' },
  { name: 'Rosa', var: 'rose', class: 'bg-rose-500 text-white border-rose-200' },
  { name: 'Cian', var: 'cyan', class: 'bg-cyan-500 text-white border-cyan-200' },
];

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

function getColorClass(colorVar?: string) {
  const c = PRESET_COLORS.find(x => x.var === colorVar);
  return c ? `${c.class} shadow-sm` : 'bg-indigo-500 text-white';
}

function calculateEarnings(start: string, end: string, rate: number) {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let diff = (eh + em / 60) - (sh + sm / 60);
  if (diff < 0) diff += 24;
  return Math.round(diff * rate);
}

function useSwipeGesture(ref: React.RefObject<HTMLElement | null>, onLeft: () => void, onRight: () => void) {
  const touchStart = useRef<number | null>(null);
  const touchEnd = useRef<number | null>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handleStart = (e: TouchEvent) => { touchStart.current = e.targetTouches[0].clientX; };
    const handleMove = (e: TouchEvent) => { touchEnd.current = e.targetTouches[0].clientX; };
    const handleEnd = () => {
      if (!touchStart.current || !touchEnd.current) return;
      const dist = touchStart.current - touchEnd.current;
      if (dist > 70) onLeft();
      if (dist < -70) onRight();
      touchStart.current = null;
      touchEnd.current = null;
    };
    el.addEventListener('touchstart', handleStart);
    el.addEventListener('touchmove', handleMove);
    el.addEventListener('touchend', handleEnd);
    return () => {
      el.removeEventListener('touchstart', handleStart);
      el.removeEventListener('touchmove', handleMove);
      el.removeEventListener('touchend', handleEnd);
    };
  }, [ref, onLeft, onRight]);
}

export default function Horario() {
  const { shiftsData, addShift, deleteShift, bulkAddShifts, hourlyRate, userName, userRole, setIsNavHidden } = useSettings();
  const { showToast } = useToast();

  const isAdmin = userRole?.toLowerCase().includes("admin");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<"semana" | "mes">("mes");
  const exportRef = useRef<HTMLDivElement>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  const handleDownloadReport = async () => {
    const node = exportRef.current;
    if (!node || isGeneratingReport) return;

    setIsGeneratingReport(true);
    showToast("Generando reporte...");

    try {
      // Aseguramos que Inter esté cargada antes de capturar
      if (typeof document !== "undefined" && "fonts" in document) {
        await document.fonts.ready;
      }

      // iOS limita el área del canvas: bajamos el pixelRatio si el reporte es muy largo
      const maxPixels = 12_000_000;
      const area = Math.max(node.offsetWidth * node.offsetHeight, 1);
      const pixelRatio = Math.max(1, Math.min(2, Math.sqrt(maxPixels / area)));

      const options = {
        quality: 1,
        pixelRatio,
        backgroundColor: "#09090b",
        cacheBust: true,
      };

      let blob: Blob | null = null;
      try {
        blob = await htmlToImage.toBlob(node, options);
      } catch (fontError) {
        console.warn("Reintentando reporte sin fuentes embebidas:", fontError);
        blob = await htmlToImage.toBlob(node, { ...options, skipFonts: true });
      }

      if (!blob) throw new Error("La imagen del reporte quedó vacía");

      const fileName = `Reporte_${viewMode}_${MESES_ES[currentDate.getMonth()]}_${currentDate.getFullYear()}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      const isMobileDevice =
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

      let canShareFiles = false;
      if (isMobileDevice && typeof navigator.canShare === "function") {
        try {
          canShareFiles = navigator.canShare({ files: [file] });
        } catch {
          canShareFiles = false;
        }
      }

      // En móvil, hoja de compartir nativa: guardar en Fotos o Archivos
      if (canShareFiles) {
        try {
          await navigator.share({
            files: [file],
            title: "Reporte de turnos",
            text: "Reporte generado por Tuki",
          });
          showToast("Reporte listo para guardar");
          return;
        } catch (shareError) {
          if ((shareError as Error)?.name === "AbortError") return;
          console.warn("No se pudo compartir, descargando directamente:", shareError);
        }
      }

      // Descarga directa con Blob y el enlace adjunto al DOM
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      showToast("Reporte descargado");
    } catch (err) {
      console.error("Error al generar el reporte:", err);
      showToast("No se pudo generar el reporte");
    } finally {
      setIsGeneratingReport(false);
    }
  };
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const [shiftLabel, setShiftLabel] = useState("Turno Día");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("18:00");
  const [registerTotal, setRegisterTotal] = useState("");
  const [isExtra, setIsExtra] = useState(false);
  const [isFixedSalary, setIsFixedSalary] = useState(false);
  const [customEarnings, setCustomEarnings] = useState("");
  const [showDetailedRegister, setShowDetailedRegister] = useState(false);
  const [cashDetails, setCashDetails] = useState({ b20: 0, b10: 0, b5: 0, b2: 0, b1: 0, c500: 0, c100: 0, c50: 0, c10: 0 });

  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  
  // Hide mobile nav when any modal is open
  useEffect(() => {
    setIsNavHidden(isModalOpen || isBatchModalOpen || showDeleteModal);
    return () => setIsNavHidden(false); // Cleanup on unmount just in case
  }, [isModalOpen, isBatchModalOpen, showDeleteModal, setIsNavHidden]);

  const [batchStep, setBatchStep] = useState<1 | 2 | 3>(1);
  const [batchSelectedDates, setBatchSelectedDates] = useState<string[]>([]);
  const [batchRole, setBatchRole] = useState("Turno Tarde");
  const [batchStart, setBatchStart] = useState("14:00");
  const [batchEnd, setBatchEnd] = useState("22:00");
  const [batchColor, setBatchColor] = useState("indigo");
  const [batchIsFixedSalary, setBatchIsFixedSalary] = useState(false);
  const [batchCustomEarnings, setBatchCustomEarnings] = useState("");
  const [stagedShifts, setStagedShifts] = useState<{ id: string; dates: string[]; role: string; startTime: string; endTime: string; color: string; isFixedSalary?: boolean; fixedEarnings?: number }[]>([]);
  const [showBatchSuccess, setShowBatchSuccess] = useState(false);

  const weekDays = useMemo(() => {
    const start = new Date(currentDate);
    start.setDate(currentDate.getDate() - currentDate.getDay() + (currentDate.getDay() === 0 ? -6 : 1));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [currentDate]);

  const monthDays = useMemo(() => {
    const start = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const day = start.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    start.setDate(start.getDate() + diff);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [currentDate]);

  const openModal = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    const existing = shiftsData[dateStr];
    setSelectedDate(date);
    if (existing) {
      setShiftLabel(existing.role);
      setStartTime(existing.startTime);
      setEndTime(existing.endTime);
      setRegisterTotal(existing.registerTotal?.toString() || "");
      setIsExtra(existing.isExtra || false);
      setIsFixedSalary(existing.isFixedSalary || false);
      setCustomEarnings(existing.isFixedSalary ? existing.earnings.toString() : "");
    } else {
      setShiftLabel("Turno Día");
      setStartTime("09:00");
      setEndTime("18:00");
      setRegisterTotal("");
      setIsExtra(false);
      setIsFixedSalary(false);
      setCustomEarnings("");
    }
    setIsModalOpen(true);
  };

  const handleSaveShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) return;
    const dateStr = selectedDate.toISOString().split('T')[0];
    const calculatedEarnings = calculateEarnings(startTime, endTime, hourlyRate);
    const parsedCustom = parseInt(customEarnings, 10);
    const useFixed = isFixedSalary && !isNaN(parsedCustom) && parsedCustom >= 0;
    const earnings = useFixed ? parsedCustom : calculatedEarnings;

    const newShift: ShiftData = {
      dateStr,
      role: shiftLabel,
      location: "Local Principal",
      startTime,
      endTime,
      earnings,
      isExtra,
      isFixedSalary: useFixed,
      registerTotal: registerTotal ? parseInt(registerTotal) : undefined
    };
    await addShift(dateStr, newShift);
    showToast("Turno guardado");
    setIsModalOpen(false);
  };

  const handleDeleteShift = async () => {
    if (!selectedDate) return;
    const dateStr = selectedDate.toISOString().split('T')[0];
    await deleteShift(dateStr);
    showToast("Turno eliminado");
    setIsModalOpen(false);
  };

  const toggleColumn = (colIdx: number) => {
    const targetDates = monthDays.filter((_, i) => i % 7 === colIdx && _.getMonth() === currentDate.getMonth()).map(d => d.toISOString().split('T')[0]);
    const allSelected = targetDates.every(d => batchSelectedDates.includes(d));
    setBatchSelectedDates(prev => allSelected ? prev.filter(d => !targetDates.includes(d)) : Array.from(new Set([...prev, ...targetDates])));
  };

  const handleStageShifts = () => {
    const id = Math.random().toString(36).substr(2, 9);
    const parsedCustom = parseInt(batchCustomEarnings, 10);
    const useFixed = batchIsFixedSalary && !isNaN(parsedCustom) && parsedCustom >= 0;
    setStagedShifts(prev => [...prev, {
      id,
      dates: [...batchSelectedDates],
      role: batchRole,
      startTime: batchStart,
      endTime: batchEnd,
      color: batchColor,
      isFixedSalary: useFixed,
      fixedEarnings: useFixed ? parsedCustom : undefined
    }]);
    setBatchSelectedDates([]);
    setBatchIsFixedSalary(false);
    setBatchCustomEarnings("");
    setBatchStep(3);
  };

  const handleRemoveStaged = (id: string) => setStagedShifts(prev => prev.filter(s => s.id !== id));

  const handleBatchSave = async () => {
    const newShiftsDict: Record<string, ShiftData> = {};
    stagedShifts.forEach(group => {
      group.dates.forEach(dateStr => {
        const earnings = group.isFixedSalary && group.fixedEarnings !== undefined
          ? group.fixedEarnings
          : calculateEarnings(group.startTime, group.endTime, hourlyRate);
        newShiftsDict[dateStr] = {
          dateStr,
          role: group.role,
          location: "Local Principal",
          startTime: group.startTime,
          endTime: group.endTime,
          earnings,
          isExtra: false,
          color: group.color,
          isFixedSalary: group.isFixedSalary
        };
      });
    });
    await bulkAddShifts(newShiftsDict);
    showToast(`${stagedShifts.length} turnos añadidos al mes`);
    setShowBatchSuccess(true);
    setTimeout(() => {
      setShowBatchSuccess(false);
      setIsBatchModalOpen(false);
      setStagedShifts([]);
      setBatchStep(1);
    }, 2000);
  };

  const getVisibleShiftsList = () => {
    const list = Object.values(shiftsData);
    if (viewMode === "semana") {
      const weekDateStrings = weekDays.map(d => d.toISOString().split('T')[0]);
      return list.filter(s => weekDateStrings.includes(s.dateStr));
    } else {
      return list.filter(s => {
        const d = new Date(s.dateStr + 'T00:00:00');
        return d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
      });
    }
  };

  const mobileWeekRef = useRef(null);
  useSwipeGesture(mobileWeekRef, 
    () => { const d = new Date(currentDate); d.setDate(d.getDate() + 7); setCurrentDate(d); },
    () => { const d = new Date(currentDate); d.setDate(d.getDate() - 7); setCurrentDate(d); }
  );

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="relative z-10 p-4 pb-10" 
      style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
    >
      <div className="max-w-6xl mx-auto space-y-6">

        {/* PREMIUM HEADER - REDESIGNED FOR MOBILE */}
        <motion.header
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex flex-col gap-6"
        >
          {/* iOS Large Title Header */}
          <div className="flex flex-row items-center justify-between pt-2 sm:pt-4 pb-2 px-1 gap-2">
            <motion.h1 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-3xl min-[390px]:text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter text-foreground leading-none truncate" 
              style={premiumFontStyle}
            >
              {MESES_ES[currentDate.getMonth()]} 
              <span className="text-muted-foreground ml-1.5 font-bold tracking-tight text-2xl min-[390px]:text-3xl sm:text-4xl">{currentDate.getFullYear()}</span>
            </motion.h1>

            <button
              onClick={() => { setBatchStep(1); setIsBatchModalOpen(true); }}
              className="h-8 sm:h-9 px-3 sm:px-3.5 flex items-center justify-center gap-1.5 bg-foreground text-background rounded-full shadow-sm active:scale-95 transition-all shrink-0"
            >
              <CalendarCheck className="w-4 h-4" />
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider hidden min-[390px]:inline">Planificar</span>
            </button>
          </div>

          {/* Toolbar: Navigation & View Toggle */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-muted/40 dark:bg-black/40 backdrop-blur-2xl border border-border/60 dark:border-white/10 p-2 rounded-[2rem] shadow-sm">
            <div className="flex items-center gap-1 w-full sm:w-auto">
              <button onClick={() => setCurrentDate(new Date())} className="px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest bg-foreground text-background shadow-sm active:scale-95 transition-all">Hoy</button>
              <div className="flex-1 sm:flex-none flex items-center justify-between bg-background/50 dark:bg-muted/10 rounded-2xl p-1 ml-1 border border-border/40">
                <button onClick={() => { const d = new Date(currentDate); d.setMonth(d.getMonth() - (viewMode === 'semana' ? 0 : 1)); if(viewMode === 'semana') d.setDate(d.getDate() - 7); setCurrentDate(d); }} className="p-2 text-muted-foreground hover:text-foreground transition-colors"><ChevronLeft className="w-5 h-5" /></button>
                <span className="text-[9px] font-black uppercase text-muted-foreground px-2 sm:hidden">Navegar</span>
                <button onClick={() => { const d = new Date(currentDate); d.setMonth(d.getMonth() + (viewMode === 'semana' ? 0 : 1)); if(viewMode === 'semana') d.setDate(d.getDate() + 7); setCurrentDate(d); }} className="p-2 text-muted-foreground hover:text-foreground transition-colors"><ChevronRight className="w-5 h-5" /></button>
              </div>
            </div>
            
            <div className="flex bg-muted/60 dark:bg-black/40 rounded-2xl p-1 w-full sm:w-auto border border-border/80 shadow-inner">
              <button onClick={() => setViewMode("semana")} className={cn("flex-1 sm:flex-none px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2", viewMode === "semana" ? "bg-white dark:bg-white/10 text-indigo-600 shadow-md border border-border" : "text-muted-foreground/70 hover:text-foreground")}>
                <List className="w-3.5 h-3.5" /> Semana
              </button>
              <button onClick={() => setViewMode("mes")} className={cn("flex-1 sm:flex-none px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2", viewMode === "mes" ? "bg-white dark:bg-white/10 text-indigo-600 shadow-md border border-border" : "text-muted-foreground/70 hover:text-foreground")}>
                <LayoutGrid className="w-3.5 h-3.5" /> Mes
              </button>
            </div>
          </div>
        </motion.header>

        {/* GRID RENDERER */}
        <AnimatePresence mode="wait">
          {viewMode === "semana" ? (
            <motion.div key="semana" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              
              {/* VISTA SEMANA MÓVIL */}
              <div className="flex flex-col gap-3 lg:hidden" ref={mobileWeekRef}>
                {weekDays.map((date, i) => {
                  const dateStr = date.toISOString().split('T')[0];
                  const shift = shiftsData[dateStr];
                  const isToday = date.toDateString() === new Date().toDateString();
                  return (
                    <motion.button
                      key={dateStr}
                      onClick={() => openModal(date)}
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                      className={cn(
                        "w-full flex items-center gap-4 p-4 rounded-[2rem] border transition-all active:scale-[0.98]",
                        isToday ? "bg-indigo-50/50 border-indigo-200/50" : "bg-card border-border/40"
                      )}
                    >
                      <div className="flex flex-col items-center justify-center w-12 h-14 rounded-2xl bg-muted/20 border border-border/10">
                        <span className="text-[9px] font-black uppercase text-muted-foreground/50">{DIES_CORTOS[date.getDay()]}</span>
                        <span className={cn("text-lg font-black mt-0.5", isToday ? "text-indigo-600" : "text-foreground")}>{date.getDate()}</span>
                      </div>
                      <div className="flex-1 text-left">
                        {shift ? (
                          <div className="space-y-0.5">
                            <h3 className="font-black text-sm flex items-center gap-2">{shift.role} <div className={cn("w-1.5 h-1.5 rounded-full", PRESET_COLORS.find(c => c.var === (shift.color || 'indigo'))?.class)} /></h3>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase">{shift.startTime} - {shift.endTime}</p>
                          </div>
                        ) : <span className="text-xs font-bold text-muted-foreground/30 uppercase tracking-widest">Sin Turno</span>}
                      </div>
                      {shift && <div className="text-right">
                        <p className="text-sm font-black text-indigo-600">${shift.earnings.toLocaleString('es-CL')}</p>
                        <p className="text-[8px] font-black text-green-500/60 uppercase tracking-tighter">Confirmado</p>
                      </div>}
                    </motion.button>
                  );
                })}
              </div>

              {/* VISTA SEMANA ESCRITORIO */}
              <div className="hidden lg:grid grid-cols-7 gap-4">
                {weekDays.map((date, i) => {
                  const dateStr = date.toISOString().split('T')[0];
                  const shift = shiftsData[dateStr];
                  const isToday = date.toDateString() === new Date().toDateString();

                  return (
                    <motion.div
                      key={dateStr}
                      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                      className={cn(
                        "group relative p-4 rounded-3xl border transition-all h-40 flex flex-col justify-between",
                        isToday ? "bg-indigo-50/50 border-indigo-200/50 shadow-lg" : "bg-card border-border/40 hover:shadow-xl hover:-translate-y-1"
                      )}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className={cn("text-[10px] font-black uppercase tracking-wider", isToday ? "text-indigo-600" : "text-muted-foreground")}>
                            {DIES_ES[date.getDay()]}
                          </span>
                          <span className={cn("text-xl font-black", isToday ? "text-indigo-600" : "text-foreground")}>
                            {date.getDate()}
                          </span>
                        </div>

                        {shift ? (
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <div className={cn("w-2 h-2 rounded-full", PRESET_COLORS.find(c => c.var === (shift.color || 'indigo'))?.class)} />
                              <p className="text-sm font-black truncate">{shift.role}</p>
                            </div>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase">{shift.startTime} - {shift.endTime}</p>
                          </div>
                        ) : (
                          <button onClick={() => openModal(date)} className="w-full py-2 rounded-xl border border-dashed border-border/50 text-[10px] font-bold text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                            + Añadir
                          </button>
                        )}
                      </div>

                      {shift && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-black text-indigo-600">${shift.earnings.toLocaleString('es-CL')}</span>
                          <button onClick={() => openModal(date)} className="p-1.5 rounded-full hover:bg-indigo-50 text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Plus className="w-4 h-4 rotate-45" />
                          </button>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          ) : (
            <motion.div key="mes" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="bg-card border border-border/40 rounded-[2.5rem] lg:rounded-3xl overflow-hidden shadow-sm lg:max-w-5xl lg:mx-auto">
              <div className="grid grid-cols-7 bg-muted/10 border-b border-border/40">
                {DIES_MES_GRID.map(d => <div key={d} className="py-3 lg:py-5 text-[10px] lg:text-xs font-black text-muted-foreground uppercase text-center">{d}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-px bg-border/10">
                {monthDays.map((date, i) => {
                  const dateStr = date.toISOString().split('T')[0];
                  const shift = shiftsData[dateStr];
                  const isToday = date.toDateString() === new Date().toDateString();
                  const isOtherMonth = date.getMonth() !== currentDate.getMonth();
                  return (
                    <button key={i} onClick={() => openModal(date)} className={cn("aspect-square lg:aspect-auto p-1 lg:p-2 flex flex-col items-center lg:items-start bg-card hover:bg-muted/10 transition-colors min-h-[60px] lg:h-24 lg:min-h-0", isOtherMonth && "opacity-20 pointer-events-none")}>
                      <span className={cn(
                        "text-[10px] lg:text-sm font-black w-6 h-6 lg:w-7 lg:h-7 flex items-center justify-center rounded-full lg:mb-1", 
                        shift ? PRESET_COLORS.find(c => c.var === (shift.color || 'indigo'))?.class 
                              : isToday ? "bg-foreground text-background" : "text-foreground",
                        isToday && shift && "ring-2 ring-offset-2 ring-foreground dark:ring-offset-background"
                      )}>
                        {date.getDate()}
                      </span>
                      {shift && (
                        <div className="mt-auto w-full">
                          <div className={cn("hidden lg:block px-1.5 py-1 rounded-md border text-[9px] font-black truncate leading-tight", getColorClass(shift.color || 'indigo'))}>
                            {shift.role}
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* SUMMARY STRIP */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-foreground text-background p-6 lg:p-8 rounded-[2.5rem] lg:rounded-3xl shadow-xl relative overflow-hidden">
          <DollarSign className="absolute -right-4 -top-4 w-32 h-32 lg:w-48 lg:h-48 opacity-5 rotate-12" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] lg:text-xs font-black uppercase tracking-widest opacity-40 mb-1">Ganancia Estimada</p>
              <h2 className="text-4xl lg:text-5xl font-black tracking-tighter" style={premiumFontStyle}>
                ${getVisibleShiftsList().reduce((acc, s) => acc + s.earnings, 0).toLocaleString('es-CL')}
              </h2>
            </div>
            <div className="text-right">
              <p className="text-[10px] lg:text-xs font-black uppercase tracking-widest opacity-40 mb-1">Turnos Totales</p>
              <p className="text-2xl lg:text-3xl font-black">{getVisibleShiftsList().length}</p>
            </div>
          </div>
        </motion.div>

        {/* DETALLE DE TURNOS (BREAKDOWN) */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.2 }}
          className="space-y-5"
        >
          <div className="flex items-center justify-between px-2">
            <div>
              <h3 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Desglose de Turnos</h3>
              <p className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest mt-0.5">
                {getVisibleShiftsList().reduce((acc, s) => {
                  const [sh, sm] = s.startTime.split(':').map(Number);
                  const [eh, em] = s.endTime.split(':').map(Number);
                  let diff = (eh + em / 60) - (sh + sm / 60);
                  if (diff < 0) diff += 24;
                  return acc + diff;
                }, 0).toFixed(1)} hrs totales
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleDownloadReport}
                disabled={isGeneratingReport}
                className="hide-on-export flex items-center gap-1.5 px-3 py-1.5 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-200 dark:hover:bg-indigo-500/30 transition-colors shadow-sm active:scale-95 disabled:opacity-60 disabled:cursor-wait"
              >
                {isGeneratingReport ? (
                  <IOSSpinner size={14} />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>{isGeneratingReport ? "Generando" : "Descargar"}</span>
              </button>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest hidden sm:inline">
                  {viewMode === 'mes' ? MESES_ES[currentDate.getMonth()] : 'Esta Semana'}
                </span>
              </div>
            </div>
          </div>
          
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {getVisibleShiftsList().length === 0 ? (
              <div className="col-span-full py-16 border-2 border-dashed border-border/40 rounded-[2.5rem] flex flex-col items-center justify-center bg-card/20">
                <div className="w-16 h-16 rounded-3xl bg-muted/20 flex items-center justify-center mb-4">
                  <CalendarIcon className="w-8 h-8 text-muted-foreground/30" />
                </div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">No hay turnos registrados</p>
              </div>
            ) : (
              getVisibleShiftsList()
                .sort((a,b) => b.dateStr.localeCompare(a.dateStr))
                .map((shift, idx) => {
                  const date = new Date(shift.dateStr + 'T00:00:00');
                  return (
                    <motion.button 
                      key={shift.dateStr}
                      onClick={() => openModal(date)}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      className="w-full bg-card border border-border/40 p-5 rounded-[2rem] flex items-center justify-between group hover:border-indigo-500/30 hover:shadow-lg hover:shadow-indigo-500/5 transition-all text-left"
                    >
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-110", 
                          PRESET_COLORS.find(c => c.var === (shift.color || 'indigo'))?.class
                        )}>
                          <Briefcase className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-black text-sm tracking-tight">{shift.role}</h4>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase">
                              {DIES_CORTOS[date.getDay()]} {date.getDate()}
                            </span>
                            <span className="w-1 h-1 rounded-full bg-border" />
                            <span className="text-[10px] font-bold text-muted-foreground uppercase">{shift.startTime} - {shift.endTime}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <p className="text-sm font-black text-indigo-600 tracking-tight flex items-center justify-end gap-1.5">
                          ${shift.earnings.toLocaleString('es-CL')}
                          {shift.isFixedSalary && (
                            <span className="px-1.5 py-0.5 rounded-full text-[8px] font-black bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                              Fijo
                            </span>
                          )}
                        </p>
                        {shift.registerTotal !== undefined && (
                          <div className="flex items-center justify-end gap-1.5 mt-0.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-500/40" />
                            <p className="text-[9px] font-black text-green-600/70 uppercase tracking-tighter">Caja: ${shift.registerTotal.toLocaleString('es-CL')}</p>
                          </div>
                        )}
                      </div>
                    </motion.button>
                  );
                })
            )}
          </div>
        </motion.div>

      </div>

      <AnimatePresence>
        {isModalOpen && selectedDate && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[200] flex items-end lg:items-center lg:justify-center bg-black/60 backdrop-blur-sm p-0 lg:p-6">
            <motion.div initial={{ y: "100%", scale: 1 }} animate={{ y: 0, scale: 1 }} exit={{ y: "100%", scale: 1 }} transition={{ type: "spring", damping: 25, stiffness: 200 }} className="w-full max-h-[92dvh] lg:h-auto lg:max-w-xl bg-card rounded-t-[3rem] lg:rounded-[3rem] flex flex-col shadow-2xl border border-border/10">
              <div className="p-6 flex items-center justify-between border-b border-border/10 bg-muted/20">
                <button onClick={() => setIsModalOpen(false)} className="w-12 h-12 rounded-full bg-background flex items-center justify-center shadow-sm active:scale-90 transition-transform"><ChevronLeft className="w-6 h-6" /></button>
                <div className="text-center">
                  <h2 className="text-lg font-black tracking-tight" style={premiumFontStyle}>Configurar Turno</h2>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">{DIES_ES[selectedDate.getDay()]}, {selectedDate.getDate()} {MESES_ES[selectedDate.getMonth()]}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-background flex items-center justify-center shadow-sm"><Briefcase className="w-5 h-5 text-indigo-500" /></div>
              </div>

              <form onSubmit={handleSaveShift} className="px-6 space-y-6 pt-6 pb-32 lg:pb-12 bg-card">
                <div className="bg-background rounded-[2rem] p-6 shadow-sm border border-border/40 space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Etiqueta (Editable)</label>
                    <input type="text" value={shiftLabel} onChange={(e) => setShiftLabel(e.target.value)} className="w-full bg-card border border-border/80 shadow-inner rounded-2xl px-5 py-4 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-muted-foreground/30" placeholder="Ej. Turno Tarde" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Entrada</label>
                      <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full bg-card border border-border/80 shadow-inner rounded-2xl px-4 py-4 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500 transition-all" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Salida</label>
                      <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full bg-card border border-border/80 shadow-inner rounded-2xl px-4 py-4 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500 transition-all" />
                    </div>
                  </div>
                </div>

                <div className="bg-background rounded-[2rem] p-6 shadow-sm border border-border/40 flex items-center justify-between">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Turno Extra</label>
                    <p className="text-[10px] font-bold text-muted-foreground/60 ml-1">¿Este turno es adicional?</p>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setIsExtra(!isExtra)}
                    className={cn(
                      "w-14 h-8 rounded-full transition-all relative p-1 shrink-0",
                      isExtra ? "bg-indigo-600" : "bg-muted"
                    )}
                  >
                    <motion.div 
                      animate={{ x: isExtra ? 24 : 0 }}
                      className="w-6 h-6 rounded-full bg-white shadow-sm"
                    />
                  </button>
                </div>

                <div className="bg-background rounded-[2rem] p-6 shadow-sm border border-border/40 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Sueldo Fijo</label>
                      <p className="text-[10px] font-bold text-muted-foreground/60 ml-1">¿Establecer un sueldo fijo para este turno?</p>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => setIsFixedSalary(!isFixedSalary)}
                      className={cn(
                        "w-14 h-8 rounded-full transition-all relative p-1 shrink-0",
                        isFixedSalary ? "bg-indigo-600" : "bg-muted"
                      )}
                    >
                      <motion.div 
                        animate={{ x: isFixedSalary ? 24 : 0 }}
                        className="w-6 h-6 rounded-full bg-white shadow-sm"
                      />
                    </button>
                  </div>

                  {isFixedSalary && (
                    <div className="space-y-1.5 pt-2 border-t border-border/20">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Monto Sueldo Fijo ($)</label>
                      <input 
                        type="number" 
                        value={customEarnings} 
                        onChange={(e) => setCustomEarnings(e.target.value)} 
                        className="w-full bg-card border border-border/80 shadow-inner rounded-2xl px-5 py-4 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-muted-foreground/30" 
                        placeholder={calculateEarnings(startTime, endTime, hourlyRate).toString()} 
                      />
                    </div>
                  )}
                </div>

                <div className="bg-indigo-600 text-white p-6 rounded-[2rem] flex items-center justify-between shadow-lg shadow-indigo-200 dark:shadow-none">
                  <div>
                    <p className="text-[10px] font-black uppercase opacity-60 mb-1">
                      {isFixedSalary ? "Pago por Turno (Sueldo Fijo)" : "Pago por Turno (Por Hora)"}
                    </p>
                    <p className="text-2xl font-black">
                      ${(
                        isFixedSalary && customEarnings && !isNaN(parseInt(customEarnings, 10))
                          ? parseInt(customEarnings, 10)
                          : calculateEarnings(startTime, endTime, hourlyRate)
                      ).toLocaleString('es-CL')}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center"><DollarSign className="w-6 h-6" /></div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4">
                  <button type="button" onClick={() => setShowDeleteModal(true)} className="h-16 rounded-3xl bg-red-50 text-red-500 font-black text-sm active:scale-95 transition-all flex items-center justify-center gap-2 border border-red-100 hover:bg-red-100"><Trash2 className="w-5 h-5" /> Borrar</button>
                  <button type="submit" className="h-16 rounded-3xl bg-indigo-600 text-white font-black text-sm active:scale-95 transition-all shadow-xl shadow-indigo-200 dark:shadow-none hover:bg-indigo-700">Guardar</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isBatchModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[200] flex items-end lg:items-center lg:justify-center bg-black/60 backdrop-blur-sm p-0 lg:p-6">
            <motion.div initial={{ y: "100%", scale: 1 }} animate={{ y: 0, scale: 1 }} exit={{ y: "100%", scale: 1 }} transition={{ type: "spring", damping: 25, stiffness: 180 }} className="w-full h-[92dvh] lg:h-auto lg:max-w-2xl bg-card border border-border/10 rounded-t-[3rem] lg:rounded-[3rem] flex flex-col shadow-2xl">
              
              <div className="p-6 flex items-center justify-between">
                <button onClick={() => { if (batchStep > 1) setBatchStep(prev => (prev - 1) as 1 | 2 | 3); else setIsBatchModalOpen(false); }} className="w-10 h-10 rounded-full bg-background border border-border/40 flex items-center justify-center shadow-sm"><ChevronLeft className="w-5 h-5" /></button>
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-black uppercase opacity-30">Paso {batchStep} de 3</span>
                  <div className="flex gap-1 mt-1">
                    {[1, 2, 3].map(s => <div key={s} className={cn("h-1 rounded-full transition-all duration-500", s <= batchStep ? "w-4 bg-indigo-600" : "w-2 bg-muted")} />)}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-full bg-background border border-border/40 flex items-center justify-center shadow-sm"><LayoutGrid className="w-5 h-5 text-indigo-500" /></div>
              </div>

              {showBatchSuccess ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 lg:p-20 space-y-4">
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-20 h-20 bg-green-500 text-white rounded-full flex items-center justify-center shadow-lg"><CheckCircle2 className="w-10 h-10" /></motion.div>
                  <h2 className="text-2xl font-black text-center" style={premiumFontStyle}>Planificación Exitosa</h2>
                  <p className="text-muted-foreground text-sm font-bold">Tus turnos han sido registrados.</p>
                </div>
              ) : (
                <div className="flex-1 flex flex-col overflow-hidden pb-8">
                  <AnimatePresence mode="wait">
                    {batchStep === 1 && (
                      <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex-1 px-6 overflow-y-auto space-y-6">
                        <div className="pt-2">
                          <h3 className="text-3xl font-black tracking-tight" style={premiumFontStyle}>Selecciona tus <br /><span className="text-indigo-600">Turnos</span></h3>
                          <p className="text-xs font-bold text-muted-foreground mt-2">Marca los días que quieres asignar a un turno.</p>
                        </div>
                        <div className="bg-background rounded-[2.5rem] p-6 shadow-sm border border-border/40">
                          <div className="grid grid-cols-7 mb-4 text-center">
                            {DIES_MES_GRID.map((d, idx) => <button key={d} onClick={() => toggleColumn(idx)} className="text-[9px] font-black text-muted-foreground/30 uppercase">{d}</button>)}
                          </div>
                          <div className="grid grid-cols-7 gap-2">
                            {monthDays.map((date, i) => {
                              const dateStr = date.toISOString().split('T')[0];
                              const isOtherMonth = date.getMonth() !== currentDate.getMonth();
                              if (isOtherMonth) return <div key={i} className="aspect-square" />;
                              const isSelected = batchSelectedDates.includes(dateStr);
                              const alreadyStaged = stagedShifts.some(s => s.dates.includes(dateStr));
                              const hasShift = !!shiftsData[dateStr] || alreadyStaged;
                              return (
                                <button key={i} onClick={() => { if (!hasShift || alreadyStaged) setBatchSelectedDates(prev => isSelected ? prev.filter(d => d !== dateStr) : [...prev, dateStr]); }} className={cn("aspect-square flex items-center justify-center rounded-2xl text-sm font-black transition-all", isSelected ? "bg-indigo-600 text-white shadow-lg scale-110" : alreadyStaged ? "bg-indigo-100 text-indigo-600" : hasShift ? "opacity-10 cursor-not-allowed" : "bg-muted/20 text-foreground/50 hover:bg-muted/40")}>{date.getDate()}</button>
                              );
                            })}
                          </div>
                        </div>
                        <button onClick={() => setBatchStep(2)} disabled={batchSelectedDates.length === 0} className="w-full h-16 bg-foreground text-background rounded-3xl font-black text-sm flex items-center justify-center gap-2 shadow-xl disabled:opacity-20 transition-all">Siguiente <ChevronRight className="w-5 h-5" /></button>
                      </motion.div>
                    )}

                    {batchStep === 2 && (
                      <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex-1 px-6 overflow-y-auto space-y-6">
                        <div className="pt-2">
                          <h3 className="text-3xl font-black tracking-tight" style={premiumFontStyle}>Define el <br /><span className="text-indigo-600">Horario</span></h3>
                          <p className="text-xs font-bold text-muted-foreground mt-2">Configura estos {batchSelectedDates.length} días seleccionados.</p>
                        </div>
                        <div className="bg-background rounded-[2.5rem] p-6 shadow-sm border border-border/40 space-y-6">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Etiqueta</label>
                            <input type="text" value={batchRole} onChange={e => setBatchRole(e.target.value)} className="w-full bg-muted/50 border border-border/50 rounded-2xl px-5 py-4 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all" />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Entrada</label>
                              <input type="time" value={batchStart} onChange={e => setBatchStart(e.target.value)} className="w-full bg-muted/50 border border-border/50 rounded-2xl px-4 py-4 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all" />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Salida</label>
                              <input type="time" value={batchEnd} onChange={e => setBatchEnd(e.target.value)} className="w-full bg-muted/50 border border-border/50 rounded-2xl px-4 py-4 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all" />
                            </div>
                          </div>
                          <div className="space-y-3 pt-2">
                            <label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Color de Identificación</label>
                            <div className="flex gap-4">
                              {PRESET_COLORS.map(c => <button key={c.var} onClick={() => setBatchColor(c.var)} className={cn("w-8 h-8 rounded-full transition-all", c.class, batchColor === c.var ? "ring-2 ring-indigo-600 ring-offset-4 scale-110" : "opacity-40")} />)}
                            </div>
                          </div>
                          <div className="space-y-3 border-t border-border/20 pt-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Sueldo Fijo (Opcional)</label>
                                <p className="text-[10px] font-bold text-muted-foreground/60 ml-1">Establecer monto fijo para estos turnos</p>
                              </div>
                              <button 
                                type="button" 
                                onClick={() => setBatchIsFixedSalary(!batchIsFixedSalary)}
                                className={cn(
                                  "w-14 h-8 rounded-full transition-all relative p-1 shrink-0",
                                  batchIsFixedSalary ? "bg-indigo-600" : "bg-muted"
                                )}
                              >
                                <motion.div 
                                  animate={{ x: batchIsFixedSalary ? 24 : 0 }}
                                  className="w-6 h-6 rounded-full bg-white shadow-sm"
                                />
                              </button>
                            </div>
                            {batchIsFixedSalary && (
                              <div className="space-y-1.5 pt-1">
                                <label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Monto Sueldo Fijo ($)</label>
                                <input type="number" value={batchCustomEarnings} onChange={e => setBatchCustomEarnings(e.target.value)} placeholder="Ej. 45000" className="w-full bg-muted/50 border border-border/50 rounded-2xl px-5 py-4 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all" />
                              </div>
                            )}
                          </div>
                        </div>
                        <button onClick={handleStageShifts} className="w-full h-16 bg-indigo-600 text-white rounded-3xl font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-indigo-100 active:scale-95 transition-all">Añadir al Resumen <Plus className="w-5 h-5" /></button>
                      </motion.div>
                    )}

                    {batchStep === 3 && (
                      <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex-1 px-6 overflow-y-auto space-y-6">
                        <div className="pt-2">
                          <h3 className="text-3xl font-black tracking-tight" style={premiumFontStyle}>Finalizar <br /><span className="text-indigo-600">Resumen</span></h3>
                          <p className="text-xs font-bold text-muted-foreground mt-2">Tienes {stagedShifts.length} grupos de turnos pendientes.</p>
                        </div>
                        <div className="space-y-3">
                          {stagedShifts.map(s => (
                            <div key={s.id} className="bg-background rounded-[1.5rem] p-4 border border-border/40 flex items-center justify-between group">
                              <div className="flex items-center gap-3">
                                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-white", PRESET_COLORS.find(x => x.var === s.color)?.class)}><Briefcase className="w-5 h-5" /></div>
                                <div><h4 className="text-sm font-black">{s.role}</h4><p className="text-[9px] font-bold text-muted-foreground uppercase">{s.startTime} - {s.endTime} · {s.dates.length} días</p></div>
                              </div>
                              <button onClick={() => handleRemoveStaged(s.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"><X className="w-4 h-4" /></button>
                            </div>
                          ))}
                          {stagedShifts.length === 0 && <div className="py-12 text-center border-2 border-dashed border-border/40 rounded-[2rem]"><p className="text-xs font-bold text-muted-foreground">No hay turnos añadidos</p></div>}
                        </div>
                        <div className="grid grid-cols-2 gap-4 pt-4">
                          <button onClick={() => setBatchStep(1)} className="h-16 rounded-2xl bg-muted/20 font-black text-xs uppercase tracking-widest active:scale-95 transition-all">+ Más Días</button>
                          <button onClick={handleBatchSave} disabled={stagedShifts.length === 0} className="h-16 rounded-2xl bg-foreground text-background font-black text-sm active:scale-95 transition-all shadow-xl disabled:opacity-20">Confirmar Todo</button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmationModal 
        isOpen={showDeleteModal} 
        onClose={() => setShowDeleteModal(false)} 
        onConfirm={() => {
          handleDeleteShift();
          setShowDeleteModal(false);
        }}
        title="¿Borrar turno?"
        description="Esta acción eliminará este turno y no se podrá recuperar."
        confirmText="Sí, borrar turno"
        icon={Trash2}
        danger={true}
      />

      {/* HIDDEN REPORT FOR EXPORT */}
      <div aria-hidden className="fixed top-0 pointer-events-none" style={{ left: "-10000px" }}>
        <div ref={exportRef} className="w-[800px] bg-[#09090b] text-white p-16 flex flex-col gap-10" style={premiumFontStyle}>
          
          <div className="flex items-center justify-between border-b border-white/10 pb-8">
            <div>
              <p className="text-white/50 font-black uppercase tracking-[0.2em] mb-2">
                Reporte {viewMode === 'mes' ? 'Mensual' : 'Semanal'}
              </p>
              <h2 className="text-6xl font-black tracking-tighter">
                {viewMode === 'mes' ? (
                  <>{MESES_ES[currentDate.getMonth()]} <span className="text-indigo-400">{currentDate.getFullYear()}</span></>
                ) : (
                  <>Semana <span className="text-indigo-400">Actual</span></>
                )}
              </h2>
            </div>
            <div className="text-right flex flex-col items-end">
              <div className="w-16 h-16 bg-white text-black rounded-2xl flex items-center justify-center font-black text-3xl mb-3 shadow-lg shadow-white/10">
                T
              </div>
              <p className="font-black uppercase tracking-widest text-white/50 text-xs">Tuki App</p>
            </div>
          </div>

          <div className="flex items-center justify-between bg-white/5 rounded-[2rem] p-8 border border-white/10">
            <div>
              <p className="text-white/40 font-bold uppercase tracking-widest text-xs mb-1">Trabajador</p>
              <p className="text-2xl font-black">{userName || 'Usuario'}</p>
            </div>
            <div className="text-right">
              <p className="text-white/40 font-bold uppercase tracking-widest text-xs mb-1">Cargo</p>
              <p className="text-xl font-bold text-indigo-400">{userRole || 'Staff'}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6">
            <div className="bg-gradient-to-br from-indigo-500/20 to-purple-500/10 border border-indigo-500/20 p-6 rounded-[2rem]">
              <p className="text-indigo-300 font-bold uppercase tracking-widest text-xs mb-3">Estimado</p>
              <h3 className="text-4xl font-black tracking-tighter text-indigo-400">
                ${getVisibleShiftsList().reduce((acc, s) => acc + s.earnings, 0).toLocaleString('es-CL')}
              </h3>
            </div>
            <div className="bg-white/5 border border-white/10 p-6 rounded-[2rem]">
              <p className="text-white/50 font-bold uppercase tracking-widest text-xs mb-3">Horas</p>
              <h3 className="text-4xl font-black tracking-tighter text-white">
                {getVisibleShiftsList().reduce((acc, s) => {
                  const [sh, sm] = s.startTime.split(':').map(Number);
                  const [eh, em] = s.endTime.split(':').map(Number);
                  let diff = (eh + em / 60) - (sh + sm / 60);
                  if (diff < 0) diff += 24;
                  return acc + diff;
                }, 0).toFixed(1)}h
              </h3>
            </div>
            <div className="bg-white/5 border border-white/10 p-6 rounded-[2rem]">
              <p className="text-white/50 font-bold uppercase tracking-widest text-xs mb-3">Turnos</p>
              <h3 className="text-4xl font-black tracking-tighter text-white">
                {getVisibleShiftsList().length}
              </h3>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 mt-4">
            <h4 className="text-sm font-black uppercase tracking-widest text-white/40 border-b border-white/10 pb-6 mb-6">Detalle de Turnos</h4>
            <div className="space-y-6">
              {getVisibleShiftsList().length === 0 ? (
                <p className="text-center text-white/30 font-bold uppercase tracking-widest py-10">Sin turnos registrados</p>
              ) : (
                getVisibleShiftsList()
                  .sort((a,b) => b.dateStr.localeCompare(a.dateStr))
                  .map((shift, idx) => {
                    const date = new Date(shift.dateStr + 'T00:00:00');
                    return (
                      <div key={idx} className="flex items-center justify-between pb-6 border-b border-white/5 last:border-0 last:pb-0">
                        <div className="flex items-center gap-6">
                          <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center text-white", PRESET_COLORS.find(c => c.var === (shift.color || 'indigo'))?.class || 'bg-indigo-500')}>
                            <Briefcase className="w-6 h-6" />
                          </div>
                          <div>
                            <h5 className="text-xl font-black">{shift.role}</h5>
                            <p className="text-white/50 font-bold text-sm uppercase tracking-wider mt-1">
                              {DIES_CORTOS[date.getDay()]} {date.getDate()} • {shift.startTime} - {shift.endTime}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-black text-white">${shift.earnings.toLocaleString('es-CL')}</p>
                          {shift.registerTotal !== undefined && (
                            <p className="text-green-400 font-bold text-xs uppercase tracking-widest mt-1">Caja: ${shift.registerTotal.toLocaleString('es-CL')}</p>
                          )}
                        </div>
                      </div>
                    )
                  })
              )}
            </div>
          </div>

          <div className="text-center mt-6">
            <p className="text-white/20 font-bold uppercase tracking-widest text-xs">
              Generado automáticamente por Tuki • {new Date().toLocaleDateString('es-CL')}
            </p>
          </div>

        </div>
      </div>
    </motion.div>
  );
}
