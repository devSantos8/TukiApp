"use client";

import React, { useState, useMemo, useRef } from "react";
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
  Download,
  Share2
} from "lucide-react";
import { toPng } from "html-to-image";
import { cn } from "@/lib/utils";
import { useSettings, type ShiftData } from "@/app/contexts/SettingsContext";
import { ThemeSwitcher } from "@/app/components/ThemeSwitcher";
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

function formatDateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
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
  const isAdmin = userRole?.toLowerCase().includes("admin");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<"semana" | "mes">("semana");
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [shiftLabel, setShiftLabel] = useState("Turno Día");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("18:00");
  const [registerTotal, setRegisterTotal] = useState("");
  const [isExtra, setIsExtra] = useState(false);
  const [showDetailedRegister, setShowDetailedRegister] = useState(false);
  const [cashDetails, setCashDetails] = useState({ b20: 0, b10: 0, b5: 0, b2: 0, b1: 0, c500: 0, c100: 0, c50: 0, c10: 0 });

  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [batchStep, setBatchStep] = useState<1 | 2 | 3>(1);
  const [batchSelectedDates, setBatchSelectedDates] = useState<string[]>([]);
  const [batchRole, setBatchRole] = useState("Turno Tarde");
  const [batchStart, setBatchStart] = useState("14:00");
  const [batchEnd, setBatchEnd] = useState("22:00");
  const [batchColor, setBatchColor] = useState("indigo");
  const [stagedShifts, setStagedShifts] = useState<{ id: string; dates: string[]; role: string; startTime: string; endTime: string; color: string }[]>([]);
  const [showBatchSuccess, setShowBatchSuccess] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleteSuccess, setIsDeleteSuccess] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  const handleExportImage = async () => {
    if (!exportRef.current) return;
    setIsExporting(true);
    try {
      // Small delay to ensure styles are ready if needed
      await new Promise(r => setTimeout(r, 100));
      const dataUrl = await toPng(exportRef.current, {
        cacheBust: true,
        backgroundColor: '#fff',
        pixelRatio: 2,
      });
      const link = document.createElement('a');
      link.download = `${MESES_ES[currentDate.getMonth()]} - ${currentDate.getFullYear()} desglose.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Error exporting image:", err);
    } finally {
      setIsExporting(false);
    }
  };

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
    const dateStr = formatDateKey(date);
    const existing = shiftsData[dateStr];
    setSelectedDate(date);
    if (existing) {
      setShiftLabel(existing.role);
      setStartTime(existing.startTime);
      setEndTime(existing.endTime);
      setRegisterTotal(existing.registerTotal?.toString() || "");
      setIsExtra(existing.isExtra || false);
    } else {
      setShiftLabel("Turno Día");
      setStartTime("09:00");
      setEndTime("18:00");
      setRegisterTotal("");
      setIsExtra(false);
    }
    setShowDeleteConfirm(false);
    setIsNavHidden(true);
    setIsModalOpen(true);
  };

  const handleSaveShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) return;
    const dateStr = formatDateKey(selectedDate);
    const earnings = calculateEarnings(startTime, endTime, hourlyRate);
    const newShift: ShiftData = {
      dateStr,
      role: shiftLabel,
      location: "Local Principal",
      startTime,
      endTime,
      earnings,
      isExtra,
      registerTotal: (registerTotal && !isNaN(parseInt(registerTotal))) ? parseInt(registerTotal) : undefined
    };
    addShift(dateStr, newShift);
    setIsModalOpen(false);
  };

  const handleDeleteShift = async () => {
    if (!selectedDate) return;
    const dateStr = formatDateKey(selectedDate);
    try {
      await deleteShift(dateStr);
      setIsDeleteSuccess(true);
      setTimeout(() => {
        setIsDeleteSuccess(false);
        setShowDeleteConfirm(false);
        setIsNavHidden(false);
        setIsModalOpen(false);
      }, 1500);
    } catch (error) {
      console.error("Error deleting shift:", error);
    }
  };

  const toggleColumn = (colIdx: number) => {
    const targetDates = monthDays.filter((_, i) => i % 7 === colIdx && _.getMonth() === currentDate.getMonth()).map(d => formatDateKey(d));
    const allSelected = targetDates.every(d => batchSelectedDates.includes(d));
    setBatchSelectedDates(prev => allSelected ? prev.filter(d => !targetDates.includes(d)) : Array.from(new Set([...prev, ...targetDates])));
  };

  const handleStageShifts = () => {
    const id = Math.random().toString(36).substr(2, 9);
    setStagedShifts(prev => [...prev, { id, dates: [...batchSelectedDates], role: batchRole, startTime: batchStart, endTime: batchEnd, color: batchColor }]);
    setBatchSelectedDates([]);
    setBatchStep(3);
  };

  const handleRemoveStaged = (id: string) => setStagedShifts(prev => prev.filter(s => s.id !== id));

  const handleBatchSave = () => {
    const newBatchData: Record<string, ShiftData> = {};
    stagedShifts.forEach(group => {
      group.dates.forEach(dateStr => {
        newBatchData[dateStr] = {
          dateStr,
          role: group.role,
          location: "Local Principal",
          startTime: group.startTime,
          endTime: group.endTime,
          earnings: calculateEarnings(group.startTime, group.endTime, hourlyRate),
          isExtra: false,
          color: group.color
        };
      });
    });
    bulkAddShifts(newBatchData);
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
    const targetMonth = currentDate.getMonth();
    const targetYear = currentDate.getFullYear();

    if (viewMode === "semana") {
      const weekDateStrings = weekDays.map(d => formatDateKey(d));
      return list.filter(s => weekDateStrings.includes(s.dateStr));
    } else {
      return list.filter(s => {
        const [y, m] = s.dateStr.split('-').map(Number);
        return m - 1 === targetMonth && y === targetYear;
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
          {/* Top Bar: Back Button & Actions */}
          <div className="flex items-center justify-between lg:mb-2">
            <div className="flex items-center gap-2">
              <Link 
                href="/dashboard"
                className="w-10 h-10 rounded-full bg-card/80 border border-border/40 flex items-center justify-center shadow-sm active:scale-90 transition-transform lg:hidden"
              >
                <ChevronLeft className="w-6 h-6 text-foreground" />
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <ThemeSwitcher />
              <button
                onClick={handleExportImage}
                disabled={isExporting}
                className="w-10 h-10 flex items-center justify-center bg-card border border-border/40 rounded-2xl shadow-sm active:scale-95 transition-all disabled:opacity-50"
                title="Exportar Imagen"
              >
                {isExporting ? (
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                    <Share2 className="w-4 h-4 text-muted-foreground" />
                  </motion.div>
                ) : (
                  <Download className="w-4 h-4 text-foreground" />
                )}
              </button>
              <button
                onClick={() => { setBatchStep(1); setIsBatchModalOpen(true); }}
                className="h-10 px-4 flex items-center justify-center gap-2 bg-foreground text-background rounded-2xl shadow-lg active:scale-95 transition-all"
              >
                <CalendarCheck className="w-4 h-4" />
                <span className="text-[10px] font-black uppercase tracking-wider">Planificar</span>
              </button>
            </div>
          </div>

          {/* Hero Section: Month Display */}
          <div className="text-center lg:text-left">
            <motion.h1 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-4xl sm:text-6xl font-black tracking-tighter text-foreground leading-none" 
              style={premiumFontStyle}
            >
              {MESES_ES[currentDate.getMonth()]} 
              <span className="block sm:inline sm:ml-4 text-indigo-500/20 font-light tracking-normal">{currentDate.getFullYear()}</span>
            </motion.h1>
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
                  const dateStr = formatDateKey(date);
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
                  const dateStr = formatDateKey(date);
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
            <motion.div key="mes" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="bg-card border border-border/40 rounded-[2.5rem] lg:rounded-3xl overflow-hidden shadow-sm">
              <div className="grid grid-cols-7 bg-muted/10 border-b border-border/40">
                {DIES_MES_GRID.map(d => <div key={d} className="py-3 lg:py-5 text-[10px] lg:text-xs font-black text-muted-foreground uppercase text-center">{d}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-px bg-border/10">
                {monthDays.map((date, i) => {
                  const dateStr = formatDateKey(date);
                  const shift = shiftsData[dateStr];
                  const isToday = date.toDateString() === new Date().toDateString();
                  const isOtherMonth = date.getMonth() !== currentDate.getMonth();
                  
                  // Color for the circle if there's a shift
                  const shiftColorClass = shift ? PRESET_COLORS.find(c => c.var === (shift.color || 'indigo'))?.class : '';

                  return (
                    <button key={i} onClick={() => openModal(date)} className={cn("aspect-square p-1 lg:p-3 flex flex-col items-center lg:items-start bg-card hover:bg-muted/10 transition-colors min-h-[60px] lg:min-h-[120px]", isOtherMonth && "opacity-20 pointer-events-none")}>
                      <span className={cn(
                        "text-[10px] lg:text-sm font-black w-7 h-7 lg:w-8 lg:h-8 flex items-center justify-center rounded-full transition-all", 
                        isToday ? "ring-2 ring-indigo-500 ring-offset-2" : "",
                        shift ? shiftColorClass : "text-foreground"
                      )}>
                        {date.getDate()}
                      </span>
                      {shift && (
                        <div className="mt-auto w-full">
                          <div className={cn("hidden lg:block p-1.5 rounded-lg border text-[9px] font-black truncate", getColorClass(shift.color || 'indigo'))}>
                            {shift.startTime} - {shift.role}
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
              <p className="text-[10px] lg:text-xs font-black uppercase tracking-widest opacity-40 mb-1">
                {viewMode === "semana" ? "Ganancia de la Semana" : `Ganancia de ${MESES_ES[currentDate.getMonth()]}`}
              </p>
              <h2 className="text-4xl lg:text-5xl font-black tracking-tighter" style={premiumFontStyle}>
                ${getVisibleShiftsList().reduce((acc, s) => acc + s.earnings, 0).toLocaleString('es-CL')}
              </h2>
            </div>
            <div className="text-right">
              <p className="text-[10px] lg:text-xs font-black uppercase tracking-widest opacity-40 mb-1">
                {viewMode === "semana" ? "Turnos Semanales" : "Turnos del Mes"}
              </p>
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
            <h3 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Desglose de Turnos</h3>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
              <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                {viewMode === 'mes' ? MESES_ES[currentDate.getMonth()] : 'Esta Semana'}
              </span>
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
                        <p className="text-sm font-black text-indigo-600 tracking-tight">${shift.earnings.toLocaleString('es-CL')}</p>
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
            <motion.div initial={{ y: "100%", scale: 1 }} animate={{ y: 0, scale: 1 }} exit={{ y: "100%", scale: 1 }} transition={{ type: "spring", damping: 25, stiffness: 200 }} className="w-full h-[92dvh] lg:h-auto lg:max-w-xl bg-[#f8f9fa] rounded-t-[3rem] lg:rounded-[3rem] flex flex-col shadow-2xl">
              <div className="p-6 flex items-center justify-between">
                <button onClick={() => { setIsNavHidden(false); setIsModalOpen(false); }} className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-sm active:scale-90 transition-transform"><ChevronLeft className="w-6 h-6" /></button>
                <div className="text-center">
                  <h2 className="text-lg font-black tracking-tight" style={premiumFontStyle}>Configurar Turno</h2>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">{DIES_ES[selectedDate.getDay()]}, {selectedDate.getDate()} {MESES_ES[selectedDate.getMonth()]}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-sm"><Briefcase className="w-5 h-5 text-indigo-500" /></div>
              </div>
              <AnimatePresence mode="wait">
                {isDeleteSuccess ? (
                  <motion.div 
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex-1 flex flex-col items-center justify-center p-12 space-y-4"
                  >
                    <div className="w-20 h-20 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-red-200">
                      <Trash2 className="w-10 h-10" />
                    </div>
                    <h3 className="text-2xl font-black" style={premiumFontStyle}>Turno Borrado</h3>
                    <p className="text-muted-foreground text-sm font-bold">El registro ha sido eliminado.</p>
                  </motion.div>
                ) : (
                  <form onSubmit={(e) => { e.preventDefault(); handleSaveShift(e); setIsNavHidden(false); }} className="flex-1 overflow-y-auto px-6 space-y-6 pb-12">
                    <motion.div 
                      animate={{ opacity: showDeleteConfirm ? 0 : 1, y: showDeleteConfirm ? 20 : 0, scale: showDeleteConfirm ? 0.95 : 1 }}
                      className={cn("space-y-6 transition-all duration-300", showDeleteConfirm && "pointer-events-none")}
                    >
                      {/* ETIQUETA */}
                      <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-border/40 space-y-3">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Tipo de Turno</label>
                        <div className="flex flex-wrap gap-2">
                          {["Turno Día", "Turno Tarde", "Turno Noche", "Extra"].map(label => (
                            <button
                              key={label}
                              type="button"
                              onClick={() => setShiftLabel(label)}
                              className={cn(
                                "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all",
                                shiftLabel === label ? "bg-indigo-600 text-white shadow-md" : "bg-muted/30 text-muted-foreground hover:bg-muted/50"
                              )}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                        <input 
                          type="text" 
                          value={shiftLabel} 
                          onChange={(e) => setShiftLabel(e.target.value)} 
                          placeholder="Personalizado..."
                          className="w-full bg-muted/20 border-none rounded-2xl px-5 py-4 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all mt-2" 
                        />
                      </div>

                      {/* HORARIOS REDISEÑADOS */}
                      <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-border/40">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1 mb-4 block">Rango de Horario</label>
                        <div className="grid grid-cols-2 gap-px bg-border/20 rounded-2xl overflow-hidden border border-border/10">
                          <div className="bg-white p-4 flex flex-col items-center gap-1">
                            <Clock className="w-4 h-4 text-indigo-500 mb-1" />
                            <span className="text-[8px] font-black uppercase text-muted-foreground">Entrada</span>
                            <input 
                              type="time" 
                              value={startTime} 
                              onChange={(e) => setStartTime(e.target.value)} 
                              className="w-full bg-transparent text-center text-xl font-black outline-none" 
                            />
                          </div>
                          <div className="bg-white p-4 flex flex-col items-center gap-1">
                            <Clock className="w-4 h-4 text-red-400 mb-1" />
                            <span className="text-[8px] font-black uppercase text-muted-foreground">Salida</span>
                            <input 
                              type="time" 
                              value={endTime} 
                              onChange={(e) => setEndTime(e.target.value)} 
                              className="w-full bg-transparent text-center text-xl font-black outline-none" 
                            />
                          </div>
                        </div>
                      </div>

                      <div className="bg-indigo-600 text-white p-6 rounded-[2rem] flex items-center justify-between shadow-lg shadow-indigo-200">
                        <div>
                          <p className="text-[10px] font-black uppercase opacity-60 mb-1">Pago Estimado</p>
                          <p className="text-3xl font-black tracking-tighter">${calculateEarnings(startTime, endTime, hourlyRate).toLocaleString('es-CL')}</p>
                        </div>
                        <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-md"><DollarSign className="w-7 h-7" /></div>
                      </div>
                    </motion.div>

                    {/* BOTONES DE ACCIÓN / CONFIRMACIÓN */}
                    <div className="relative h-20 mt-4">
                      <AnimatePresence mode="wait">
                        {showDeleteConfirm ? (
                          <motion.div
                            key="confirm"
                            initial={{ opacity: 0, scale: 0.95, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                            className="absolute inset-0 flex flex-col gap-3"
                          >
                            <div className="flex-1 bg-red-50 border border-red-200 rounded-[2rem] px-6 flex items-center justify-between">
                              <p className="text-xs font-black text-red-600 uppercase tracking-widest">¿Confirmar borrado?</p>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => setShowDeleteConfirm(false)}
                                  className="px-4 py-2 rounded-xl bg-white border border-red-200 text-[10px] font-black text-red-400 uppercase"
                                >
                                  No
                                </button>
                                <button
                                  type="button"
                                  onClick={handleDeleteShift}
                                  className="px-6 py-2 rounded-xl bg-red-500 text-white text-[10px] font-black uppercase shadow-lg shadow-red-200"
                                >
                                  Sí, borrar
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="actions"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            className="absolute inset-0 grid grid-cols-5 gap-3"
                          >
                            <button 
                              type="button" 
                              onClick={() => setShowDeleteConfirm(true)} 
                              className="col-span-2 rounded-2xl bg-red-50 text-red-500 font-black text-xs active:scale-95 transition-all flex items-center justify-center gap-2 border border-red-100"
                            >
                              <Trash2 className="w-5 h-5" /> Borrar
                            </button>
                            <button 
                              type="submit" 
                              className="col-span-3 rounded-2xl bg-indigo-600 text-white font-black text-sm active:scale-95 transition-all shadow-xl shadow-indigo-200"
                            >
                              Guardar Cambios
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </form>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isBatchModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[200] flex items-end lg:items-center lg:justify-center bg-black/60 backdrop-blur-sm p-0 lg:p-6">
            <motion.div initial={{ y: "100%", scale: 1 }} animate={{ y: 0, scale: 1 }} exit={{ y: "100%", scale: 1 }} transition={{ type: "spring", damping: 25, stiffness: 180 }} className="w-full h-[92dvh] lg:h-auto lg:max-w-2xl bg-[#f8f9fa] rounded-t-[3rem] lg:rounded-[3rem] flex flex-col shadow-2xl">
              
              <div className="p-6 flex items-center justify-between">
                <button onClick={() => { if (batchStep > 1) setBatchStep(prev => (prev - 1) as any); else setIsBatchModalOpen(false); }} className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm"><ChevronLeft className="w-5 h-5" /></button>
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-black uppercase opacity-30">Paso {batchStep} de 3</span>
                  <div className="flex gap-1 mt-1">
                    {[1, 2, 3].map(s => <div key={s} className={cn("h-1 rounded-full transition-all duration-500", s <= batchStep ? "w-4 bg-indigo-600" : "w-2 bg-muted")} />)}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm"><LayoutGrid className="w-5 h-5 text-indigo-500" /></div>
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
                          <h3 className="text-3xl font-black tracking-tight" style={premiumFontStyle}>Elige los <br /><span className="text-indigo-600">Días de Turno</span></h3>
                          <p className="text-xs font-bold text-muted-foreground mt-2">Marca los días que quieres planificar este mes.</p>
                        </div>
                        <div className="bg-white rounded-[2.5rem] p-6 shadow-sm border border-border/40">
                          <div className="grid grid-cols-7 mb-4 text-center">
                            {DIES_MES_GRID.map((d, idx) => <button key={d} onClick={() => toggleColumn(idx)} className="text-[9px] font-black text-muted-foreground/30 uppercase">{d}</button>)}
                          </div>
                          <div className="grid grid-cols-7 gap-2">
                            {monthDays.map((date, i) => {
                              const dateStr = formatDateKey(date);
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
                        <div className="bg-white rounded-[2.5rem] p-6 shadow-sm border border-border/40 space-y-6">
                          <div className="space-y-1.5"><label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Etiqueta</label><input type="text" value={batchRole} onChange={e => setBatchRole(e.target.value)} className="w-full bg-muted/20 border-none rounded-2xl px-5 py-4 text-sm font-black outline-none" /></div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5"><label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Entrada</label><input type="time" value={batchStart} onChange={e => setBatchStart(e.target.value)} className="w-full bg-muted/20 border-none rounded-2xl px-4 py-4 text-sm font-black outline-none" /></div>
                            <div className="space-y-1.5"><label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Salida</label><input type="time" value={batchEnd} onChange={e => setBatchEnd(e.target.value)} className="w-full bg-muted/20 border-none rounded-2xl px-4 py-4 text-sm font-black outline-none" /></div>
                          </div>
                          <div className="space-y-3 pt-2">
                            <label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Color de Identificación</label>
                            <div className="flex gap-4">
                              {PRESET_COLORS.map(c => <button key={c.var} onClick={() => setBatchColor(c.var)} className={cn("w-8 h-8 rounded-full transition-all", c.class, batchColor === c.var ? "ring-2 ring-indigo-600 ring-offset-4 scale-110" : "opacity-40")} />)}
                            </div>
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
                            <div key={s.id} className="bg-white rounded-[1.5rem] p-4 border border-border/40 flex items-center justify-between group">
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

      {/* HIDDEN EXPORT CANVAS - JAPANESE MINIMALIST STYLE */}
      <div className="fixed left-[-9999px] top-0 pointer-events-none">
        <div 
          ref={exportRef}
          className="w-[400px] bg-[#faf9f6] p-10 font-serif relative overflow-hidden"
          style={{ 
            backgroundImage: 'radial-gradient(#d1d1d1 0.5px, transparent 0.5px)', 
            backgroundSize: '20px 20px',
            fontFamily: 'var(--font-noto-serif), serif'
          }}
        >
          {/* Decorative Corner */}
          <div className="absolute top-0 right-0 w-24 h-24 border-t-4 border-r-4 border-red-600/20 m-4" />
          
          <div className="relative z-10 space-y-8">
            <div className="flex justify-between items-start border-b-2 border-black/10 pb-6">
              <div>
                <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-red-600 mb-1">Registro de Turnos</h2>
                <h1 className="text-4xl font-black tracking-tighter text-black">
                  {MESES_ES[currentDate.getMonth()]}
                </h1>
                <p className="text-xs text-black/40 mt-1 uppercase tracking-widest">{currentDate.getFullYear()}</p>
              </div>
              <div className="text-right">
                <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center text-white font-black text-xs mb-2 mx-auto">Tuki</div>
                <p className="text-[8px] font-bold uppercase tracking-tighter text-black/30">Premium Record</p>
              </div>
            </div>

            <div className="bg-white/50 backdrop-blur-sm border border-black/5 p-6 rounded-2xl">
              <p className="text-[9px] font-black uppercase tracking-widest text-black/40 mb-2">Monto Total Acumulado</p>
              <p className="text-5xl font-black text-black tracking-tighter">
                ${getVisibleShiftsList().reduce((acc, s) => acc + s.earnings, 0).toLocaleString('es-CL')}
              </p>
            </div>

            <div className="space-y-4">
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-black/60 border-b border-black/5 pb-2">Desglose Mensual</p>
              <div className="space-y-3">
                {getVisibleShiftsList()
                  .sort((a,b) => a.dateStr.localeCompare(b.dateStr))
                  .map((s, idx) => {
                    const d = new Date(s.dateStr + 'T00:00:00');
                    return (
                      <div key={idx} className="flex items-center justify-between py-1">
                        <div className="flex items-center gap-3">
                          <div className="flex flex-col items-center">
                            <span className="text-[7px] font-black text-black/30 uppercase">{DIES_CORTOS[d.getDay()]}</span>
                            <span className="text-xs font-black text-black/80">{d.getDate()}</span>
                          </div>
                          <div>
                            <p className="text-[11px] font-black text-black">{s.role}</p>
                            <p className="text-[8px] font-bold text-black/40 uppercase">{s.startTime} - {s.endTime}</p>
                          </div>
                        </div>
                        <p className="text-xs font-black text-black">${s.earnings.toLocaleString('es-CL')}</p>
                      </div>
                    );
                  })
                }
              </div>
            </div>

            <div className="pt-10 border-t border-black/10 flex justify-between items-center">
              <div>
                <p className="text-[9px] font-bold text-black/40 uppercase">Usuario</p>
                <p className="text-xs font-black text-black">{userName}</p>
              </div>
              <div className="w-16 h-16 border-2 border-red-600/30 rounded-full flex items-center justify-center relative opacity-40">
                <span className="text-[8px] font-black text-red-600 uppercase -rotate-12">Original</span>
              </div>
            </div>
          </div>
          
          {/* Subtle sumi-e style circles */}
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-black/5 rounded-full blur-3xl pointer-events-none" />
        </div>
      </div>
    </motion.div>
  );
}
