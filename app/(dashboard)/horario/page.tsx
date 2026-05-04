"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Coffee,
  CheckCircle2,
  Plus,
  X,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSettings, CashBreakdown, ShiftData } from "@/app/contexts/SettingsContext";
import { ThemeSwitcher } from "@/app/components/ThemeSwitcher";

// Helper para obtener los días de la semana actual
const getDaysOfWeek = (currentDate: Date) => {
  const day = currentDate.getDay();
  // Ajustar para que la semana empiece el Lunes (1) en lugar de Domingo (0)
  const diff = currentDate.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(currentDate.setDate(diff));

  return Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
};

// Helper para obtener los días del mes (grilla de 42 días)
const getDaysOfMonth = (currentDate: Date) => {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1);

  let startOffset = firstDay.getDay() - 1;
  if (startOffset === -1) startOffset = 6; // Domingo = 6

  const startDate = new Date(firstDay);
  startDate.setDate(startDate.getDate() - startOffset);

  return Array.from({ length: 42 }).map((_, i) => {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    return d;
  });
};

// Historial global migrado a SettingsContext

const DIES_ES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const DIES_CORTOS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MESES_ES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

const PRESET_COLORS = [
  { name: "Azul", class: "bg-blue-500", var: "blue" },
  { name: "Morado", class: "bg-purple-500", var: "purple" },
  { name: "Verde", class: "bg-emerald-500", var: "emerald" },
  { name: "Naranja", class: "bg-orange-500", var: "orange" },
  { name: "Rosa", class: "bg-rose-500", var: "rose" },
];

const getColorClass = (colorVar?: string) => {
  switch(colorVar) {
    case "purple": return "bg-purple-500/15 text-purple-500 border-purple-500/30";
    case "emerald": return "bg-emerald-500/15 text-emerald-500 border-emerald-500/30";
    case "orange": return "bg-orange-500/15 text-orange-500 border-orange-500/30";
    case "rose": return "bg-rose-500/15 text-rose-500 border-rose-500/30";
    case "blue":
    default: return "bg-primary/15 text-primary border-primary/30";
  }
};

export default function Horario() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [weekDays, setWeekDays] = useState<Date[]>(() => getDaysOfWeek(new Date()));
  const [monthDays, setMonthDays] = useState<Date[]>(() => getDaysOfMonth(new Date()));
  const [currentTime, setCurrentTime] = useState("");
  const [viewMode, setViewMode] = useState<"semana" | "mes">("semana");

  // Estados para Turnos
  const { hourlyRate, shiftsData, setShiftsData, userName } = useSettings();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [showBatchSuccess, setShowBatchSuccess] = useState(false);
  const [batchSelectedDates, setBatchSelectedDates] = useState<string[]>([]);
  const [batchRole, setBatchRole] = useState("Turno Día");
  const [batchColor, setBatchColor] = useState("blue");
  const [stagedShifts, setStagedShifts] = useState<{ id: string, dates: string[], role: string, startTime: string, endTime: string, color: string }[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("18:00");
  const [registerTotal, setRegisterTotal] = useState("");
  const [shiftLabel, setShiftLabel] = useState("Turno");

  // Estado para el Arqueo de Caja
  const [showDetailedRegister, setShowDetailedRegister] = useState(false);
  const [cashDetails, setCashDetails] = useState<CashBreakdown>({
    c50: 0, c100: 0, c500: 0,
    b1000: 0, b2000: 0, b5000: 0, b10000: 0, b20000: 0,
    debit: 0
  });

  useEffect(() => {
    // Al cambiar la fecha, actualizamos los arreglos de días
    setWeekDays(getDaysOfWeek(currentDate));
    setMonthDays(getDaysOfMonth(currentDate));
  }, [currentDate]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Efecto para calcular el total si está en modo detallado
  useEffect(() => {
    if (showDetailedRegister) {
      const total =
        (cashDetails.c50 * 50) +
        (cashDetails.c100 * 100) +
        (cashDetails.c500 * 500) +
        (cashDetails.b1000 * 1000) +
        (cashDetails.b2000 * 2000) +
        (cashDetails.b5000 * 5000) +
        (cashDetails.b10000 * 10000) +
        (cashDetails.b20000 * 20000) +
        cashDetails.debit;
      setRegisterTotal(total > 0 ? total.toString() : "");
    }
  }, [cashDetails, showDetailedRegister]);

  const handleCashDetailChange = (field: keyof CashBreakdown, value: string) => {
    const num = parseInt(value) || 0;
    setCashDetails(prev => ({ ...prev, [field]: num }));
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  };

  const calculateEarnings = (start: string, end: string, rate: number) => {
    if (!start || !end) return 0;
    const [startH, startM] = start.split(':').map(Number);
    const [endH, endM] = end.split(':').map(Number);
    let diff = (endH + endM / 60) - (startH + startM / 60);
    if (diff < 0) diff += 24; // Pasa la medianoche
    return Math.round(diff * rate);
  };

  const getShiftForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    const existing = shiftsData[dateStr];

    if (existing) {
      return {
        ...existing,
        earnings: calculateEarnings(existing.startTime, existing.endTime, hourlyRate)
      };
    }

    return null;
  };

  const prevPeriod = () => {
    const newDate = new Date(currentDate);
    if (viewMode === "semana") newDate.setDate(newDate.getDate() - 7);
    else newDate.setMonth(newDate.getMonth() - 1);
    setCurrentDate(newDate);
  };

  const nextPeriod = () => {
    const newDate = new Date(currentDate);
    if (viewMode === "semana") newDate.setDate(newDate.getDate() + 7);
    else newDate.setMonth(newDate.getMonth() + 1);
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const isCurrentPeriod = (() => {
    const today = new Date();
    if (viewMode === "semana") {
      const d = today.getDay();
      const todayMonday = new Date(today);
      todayMonday.setDate(today.getDate() - d + (d === 0 ? -6 : 1));

      const currD = currentDate.getDay();
      const currentMonday = new Date(currentDate);
      currentMonday.setDate(currentDate.getDate() - currD + (currD === 0 ? -6 : 1));

      return todayMonday.toDateString() === currentMonday.toDateString();
    } else {
      return currentDate.getMonth() === today.getMonth() && currentDate.getFullYear() === today.getFullYear();
    }
  })();

  const getVisibleShiftsList = () => {
    let filtered: ShiftData[] = [];
    if (viewMode === "mes") {
      const year = currentDate.getFullYear();
      const month = String(currentDate.getMonth() + 1).padStart(2, '0');
      const prefix = `${year}-${month}`;
      filtered = Object.keys(shiftsData)
        .filter(dateStr => dateStr.startsWith(prefix))
        .map(dateStr => getShiftForDate(new Date(dateStr + "T00:00:00"))!)
        .filter(Boolean);
    } else {
      if (weekDays.length < 7) return [];
      const startStr = weekDays[0].toISOString().split('T')[0];
      const endStr = weekDays[6].toISOString().split('T')[0];
      filtered = Object.keys(shiftsData)
        .filter(dateStr => dateStr >= startStr && dateStr <= endStr)
        .map(dateStr => getShiftForDate(new Date(dateStr + "T00:00:00"))!)
        .filter(Boolean);
    }
    return filtered.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
  };

  const visibleShifts = getVisibleShiftsList();

  const handleSaveShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) return;

    const dateStr = selectedDate.toISOString().split('T')[0];
    const earnings = calculateEarnings(startTime, endTime, hourlyRate);
    const existing = shiftsData[dateStr] || getShiftForDate(selectedDate);

    const newShift: ShiftData = {
      dateStr,
      startTime,
      endTime,
      role: shiftLabel || (existing ? existing.role : "Turno"),
      location: "",
      earnings,
      registerTotal: registerTotal ? parseInt(registerTotal) : undefined,
      cashBreakdown: showDetailedRegister ? cashDetails : undefined,
      isExtra: existing ? existing.isExtra : true
    };

    setShiftsData(prev => ({ ...prev, [dateStr]: newShift }));
    setIsModalOpen(false);
  };

  const handleDeleteShift = () => {
    if (!selectedDate) return;
    const dateStr = selectedDate.toISOString().split('T')[0];
    
    setShiftsData(prev => {
      const newData = { ...prev };
      delete newData[dateStr];
      return newData;
    });
    
    setIsModalOpen(false);
  };

  const handleStageShifts = () => {
    if (batchSelectedDates.length === 0) return;
    setStagedShifts(prev => [
      ...prev,
      {
        id: Math.random().toString(),
        dates: [...batchSelectedDates],
        role: batchRole,
        startTime,
        endTime,
        color: batchColor
      }
    ]);
    setBatchSelectedDates([]);
  };

  const handleRemoveStaged = (id: string) => {
    setStagedShifts(prev => prev.filter(s => s.id !== id));
  };

  const handleBatchSave = () => {
    if (stagedShifts.length === 0) return;
    
    const newShifts = { ...shiftsData };
    
    stagedShifts.forEach(stage => {
      const earnings = calculateEarnings(stage.startTime, stage.endTime, hourlyRate);
      stage.dates.forEach(dateStr => {
        newShifts[dateStr] = {
          dateStr,
          startTime: stage.startTime,
          endTime: stage.endTime,
          role: stage.role,
          location: "",
          earnings,
          isExtra: false,
          color: stage.color
        };
      });
    });

    setShiftsData(newShifts);
    setShowBatchSuccess(true);
    setTimeout(() => {
      setShowBatchSuccess(false);
      setStagedShifts([]);
      setBatchSelectedDates([]);
      setIsBatchModalOpen(false);
    }, 2000);
  };

  const toggleColumn = (colIndex: number) => {
    const daysInColumn = monthDays.filter((date, i) => {
      const isCurrentMonth = date.getMonth() === currentDate.getMonth();
      return isCurrentMonth && (i % 7 === colIndex);
    }).map(d => d.toISOString().split('T')[0]);

    setBatchSelectedDates(prev => {
      const allSelected = daysInColumn.every(d => prev.includes(d));
      if (allSelected) {
        return prev.filter(d => !daysInColumn.includes(d));
      } else {
        const newSet = new Set([...prev, ...daysInColumn]);
        return Array.from(newSet);
      }
    });
  };

  const openModal = (date: Date) => {
    setSelectedDate(date);
    const existing = getShiftForDate(date);
    if (existing) {
      setStartTime(existing.startTime);
      setEndTime(existing.endTime);
      setShiftLabel(existing.role || "Turno");
      setRegisterTotal(existing.registerTotal ? existing.registerTotal.toString() : "");
      if (existing.cashBreakdown) {
        setCashDetails(existing.cashBreakdown);
        setShowDetailedRegister(true);
      } else {
        setCashDetails({ c50: 0, c100: 0, c500: 0, b1000: 0, b2000: 0, b5000: 0, b10000: 0, b20000: 0, debit: 0 });
        setShowDetailedRegister(false);
      }
    } else {
      setStartTime("10:00");
      setEndTime("18:00");
      setShiftLabel("Turno");
      setRegisterTotal("");
      setCashDetails({ c50: 0, c100: 0, c500: 0, b1000: 0, b2000: 0, b5000: 0, b10000: 0, b20000: 0, debit: 0 });
      setShowDetailedRegister(false);
    }
    setIsModalOpen(true);
  };

  return (
    <>
      <main className="flex-1 h-screen overflow-y-auto relative z-10 p-6 lg:p-12">
        <div className="max-w-6xl mx-auto space-y-8 lg:space-y-12">

          {/* HEADER */}
          <motion.header
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.4, ease: "easeOut" }}
            className="flex flex-col md:flex-row md:items-end justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-widest">
                  Tu Horario
                </h2>
                <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold shadow-[0_0_15px_rgba(var(--primary),0.2)] animate-pulse">
                  En Vivo {currentTime && `• ${currentTime}`}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 mt-1">
                <h1 className="text-4xl lg:text-5xl font-serif tracking-tight text-foreground capitalize">
                  {MESES_ES[currentDate.getMonth()]} {currentDate.getFullYear()}
                </h1>

                {/* Premium Date Navigation */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={goToToday}
                    disabled={isCurrentPeriod}
                    className={cn(
                      "px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300",
                      isCurrentPeriod
                        ? "bg-muted/30 text-muted-foreground/50 cursor-default"
                        : "bg-primary text-primary-foreground hover:bg-primary/90 hover:scale-105 shadow-md hover:shadow-primary/25 cursor-pointer"
                    )}
                  >
                    Hoy
                  </button>

                  <div className="flex items-center bg-card/50 border border-border/50 rounded-xl p-1 shadow-sm backdrop-blur-md">
                    <button onClick={prevPeriod} className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors group">
                      <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
                    </button>
                    <div className="w-[1px] h-4 bg-border/50 mx-1" />
                    <button onClick={nextPeriod} className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors group">
                      <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 mt-6 md:mt-0 flex-wrap">
              <button
                onClick={() => setIsBatchModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-md hover:shadow-primary/25"
              >
                <CalendarIcon className="w-4 h-4" /> Planificar Mes
              </button>

              {/* View Toggle */}
              <div className="flex items-center bg-card/50 border border-border/50 rounded-2xl p-1">
                <button
                  onClick={() => setViewMode("semana")}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all",
                    viewMode === "semana" ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  <List className="w-4 h-4" /> <span className="hidden sm:inline">Semana</span>
                </button>
                <button
                  onClick={() => setViewMode("mes")}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all",
                    viewMode === "mes" ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  <LayoutGrid className="w-4 h-4" /> <span className="hidden sm:inline">Mes</span>
                </button>
              </div>

              <ThemeSwitcher />
              
              <Link href="/perfil" className="h-12 w-12 rounded-full bg-gradient-to-tr from-primary to-secondary p-0.5 cursor-pointer hover:scale-105 transition-transform block">
                <div className="w-full h-full rounded-full bg-card flex items-center justify-center overflow-hidden">
                  <span className="text-xl font-serif font-bold text-foreground">{userName?.charAt(0).toUpperCase()}</span>
                </div>
              </Link>
            </div>
          </motion.header>

          {/* SCHEDULE GRID */}
          <AnimatePresence mode="wait">
            {viewMode === "semana" ? (
              <motion.div
                key="semana"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-4 lg:gap-6"
              >
                {weekDays.map((date, index) => {
                  const today = isToday(date);
                  const details = getShiftForDate(date);

                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.05, duration: 0.4 }}
                      className={cn(
                        "flex flex-col h-full min-h-[300px] rounded-3xl border p-5 transition-all duration-300 relative overflow-hidden group",
                        today
                          ? "bg-card border-primary shadow-[0_0_30px_-5px_rgba(var(--primary),0.3)] scale-[1.02] z-10"
                          : "bg-card/40 border-border/50 hover:bg-card/80 hover:border-border"
                      )}
                    >
                      {/* Today Highlight Indicator */}
                      {today && (
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-secondary" />
                      )}

                      <div className="flex items-center justify-between mb-6">
                        <div>
                          <h3 className={cn(
                            "text-xl font-bold tracking-tight",
                            today ? "text-foreground" : "text-foreground/80"
                          )}>
                            {DIES_ES[date.getDay()]}
                          </h3>
                          <p className="text-sm font-medium text-muted-foreground mt-1">
                            {date.getDate()} de {MESES_ES[date.getMonth()].slice(0, 3)}
                          </p>
                        </div>
                        {today && (
                          <span className="flex h-3 w-3 relative">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                          </span>
                        )}
                      </div>

                      {/* Add/Edit Button */}
                      <button
                        onClick={() => openModal(date)}
                        className="absolute top-2.5 right-2.5 p-2 rounded-xl bg-card border border-border/50 text-muted-foreground hover:text-primary hover:border-primary/50 shadow-sm transition-all opacity-0 group-hover:opacity-100 z-20 scale-90 group-hover:scale-100"
                        title={details ? "Editar Turno" : "Añadir Turno Extra"}
                      >
                        <Plus className="w-4 h-4" />
                      </button>

                      <div className="flex-1 flex flex-col justify-center">
                        {details ? (
                          <div className="space-y-4">
                            <div className={cn("p-4 rounded-2xl relative overflow-hidden border", getColorClass(details.color))}>
                              <div className="absolute -right-4 -top-4 w-16 h-16 bg-current opacity-20 rounded-full blur-xl group-hover:scale-150 transition-transform" />
                              <h4 className="text-lg font-bold mb-1 relative z-10">{details.role}</h4>
                              <div className="flex items-center gap-2 text-sm font-medium relative z-10 opacity-90">
                                <Clock className="w-4 h-4" />
                                <span>{details.startTime} - {details.endTime}</span>
                              </div>
                            </div>

                            <div className="space-y-3 px-1">
                              {details.registerTotal !== undefined && (
                                <div className="flex items-center gap-3 text-sm text-blue-400 font-medium">
                                  <DollarSign className="w-4 h-4" />
                                  <span>Recaudado: ${details.registerTotal.toLocaleString('es-CL')}</span>
                                </div>
                              )}
                              {details.earnings ? (
                                <div className="flex items-center gap-3 text-sm text-green-500/80 font-medium">
                                  <DollarSign className="w-4 h-4" />
                                  <span>Ganancia: ${details.earnings.toLocaleString('es-CL')}</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-3 text-sm text-green-500/80">
                                  <CheckCircle2 className="w-4 h-4" />
                                  <span>Confirmado</span>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center h-full text-center space-y-3 opacity-50 grayscale group-hover:grayscale-0 group-hover:opacity-100 transition-all">
                            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                              <Coffee className="w-6 h-6 text-muted-foreground" />
                            </div>
                            <div>
                              <p className="font-medium text-foreground">Día Libre</p>
                              <p className="text-xs text-muted-foreground mt-1">Disfruta tu descanso</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            ) : (
              <motion.div
                key="mes"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="bg-card/40 border border-border/50 rounded-3xl overflow-hidden backdrop-blur-xl"
              >
                {/* Header Días */}
                <div className="grid grid-cols-7 border-b border-border/50 bg-muted/20">
                  {DIES_CORTOS.map((dia) => (
                    <div key={dia} className="py-4 text-center text-sm font-bold text-muted-foreground uppercase tracking-wider">
                      {dia}
                    </div>
                  ))}
                </div>
                {/* Grid Mes */}
                <div className="grid grid-cols-7">
                  {monthDays.map((date, index) => {
                    const isCurrentMonth = date.getMonth() === currentDate.getMonth();
                    const today = isToday(date);
                    const details = getShiftForDate(date);

                    return (
                      <div
                        key={index}
                        onClick={() => openModal(date)}
                        className={cn(
                          "min-h-[80px] lg:min-h-[100px] p-2 border-r border-b border-border/30 cursor-pointer transition-colors relative group",
                          !isCurrentMonth ? "bg-background/40 opacity-40 hover:opacity-60" : "hover:bg-muted/30",
                          today && isCurrentMonth && "bg-primary/5"
                        )}
                      >
                        {today && isCurrentMonth && <div className="absolute top-0 left-0 w-full h-0.5 bg-primary" />}
                        <div className="flex justify-between items-start mb-1">
                          <span className={cn(
                            "text-sm font-medium w-6 h-6 flex items-center justify-center rounded-full",
                            today && isCurrentMonth ? "bg-primary text-primary-foreground font-bold" : "text-foreground/80"
                          )}>
                            {date.getDate()}
                          </span>
                        </div>

                        {details && (
                          <div className={cn(
                            "mt-1 px-1.5 py-1 rounded md:rounded-md text-[10px] sm:text-xs font-semibold leading-tight border",
                            getColorClass(details.color)
                          )}>
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate">{details.startTime}</span>
                              {details.registerTotal !== undefined && (
                                <span className="hidden lg:inline opacity-80 font-normal">
                                  ${(details.registerTotal / 1000).toFixed(0)}k
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>


          {/* EARNINGS STRIP */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.4 }}
            className="mt-8 bg-card border border-border/60 rounded-2xl shadow-sm overflow-hidden"
          >
            <div className="flex flex-col md:flex-row items-stretch divide-y md:divide-y-0 md:divide-x divide-border/50">
              {/* Main Stat */}
              <div className="flex-[2] p-6 lg:p-8">
                <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
                  Ganancias · {viewMode === "mes" ? MESES_ES[currentDate.getMonth()] : "Esta Semana"}
                </p>
                <p className="text-4xl lg:text-5xl font-extrabold text-foreground tracking-tight tabular-nums">
                  ${(viewMode === "semana" ? weekDays : monthDays).reduce((acc, date) => {
                    const d = getShiftForDate(date);
                    if (viewMode === "mes" && date.getMonth() !== currentDate.getMonth()) return acc;
                    return acc + (d?.earnings || 0);
                  }, 0).toLocaleString('es-CL')}
                </p>
              </div>
              {/* Turnos */}
              <div className="flex-1 p-6 lg:p-8 flex flex-col justify-center">
                <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Turnos</p>
                <p className="text-3xl font-extrabold text-foreground tabular-nums">{visibleShifts.length}</p>
              </div>
              {/* Horas */}
              <div className="flex-1 p-6 lg:p-8 flex flex-col justify-center">
                <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Horas</p>
                <p className="text-3xl font-extrabold text-foreground tabular-nums">
                  {visibleShifts.reduce((acc, shift) => {
                    const [sh, sm] = shift.startTime.split(':').map(Number);
                    const [eh, em] = shift.endTime.split(':').map(Number);
                    let diff = (eh + em/60) - (sh + sm/60);
                    if (diff < 0) diff += 24;
                    return acc + diff;
                  }, 0).toFixed(0)}<span className="text-lg text-muted-foreground font-semibold ml-0.5">h</span>
                </p>
              </div>
            </div>
          </motion.div>
          
          {/* DESGLOSE DE TURNOS */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.4 }}
            className="mt-8"
          >
            <div className="rounded-[2rem] overflow-hidden border border-border/60 bg-card shadow-sm">
              {/* Table Header */}
              <div className="px-8 py-6 flex items-center justify-between border-b border-border/50">
                <div className="flex items-center gap-3">
                  <div className="w-1.5 h-6 rounded-full bg-primary" />
                  <h2 className="text-xl font-serif font-black text-foreground tracking-tight">
                    Desglose de Turnos
                  </h2>
                </div>
                <span className="bg-muted text-muted-foreground text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wider">
                  {visibleShifts.length} {visibleShifts.length === 1 ? "turno" : "turnos"}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-muted/30">
                      <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.15em] text-muted-foreground whitespace-nowrap">Fecha</th>
                      <th className="px-4 py-4 text-[10px] font-black uppercase tracking-[0.15em] text-muted-foreground whitespace-nowrap">Nombre</th>
                      <th className="px-4 py-4 text-[10px] font-black uppercase tracking-[0.15em] text-muted-foreground whitespace-nowrap">Horario</th>
                      <th className="px-4 py-4 text-[10px] font-black uppercase tracking-[0.15em] text-muted-foreground whitespace-nowrap">Ganancia</th>
                      <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.15em] text-muted-foreground whitespace-nowrap text-right">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleShifts.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-8 py-20 text-center">
                          <div className="flex flex-col items-center gap-3 text-muted-foreground">
                            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                              <Clock className="w-7 h-7 opacity-50" />
                            </div>
                            <p className="text-sm font-medium">No hay turnos en este periodo.</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      visibleShifts.map((shift, i) => {
                        const d = new Date(shift.dateStr + "T00:00:00");
                        const isToday = shift.dateStr === new Date().toISOString().split('T')[0];
                        const isPast = d < new Date(new Date().setHours(0,0,0,0));
                        
                        return (
                          <tr
                            key={i}
                            onClick={() => openModal(d)}
                            className="border-t border-border/40 hover:bg-muted/30 transition-colors cursor-pointer group"
                          >
                            <td className="px-8 py-5 whitespace-nowrap">
                              <div className="flex items-center gap-3">
                                <div className="flex flex-col items-center justify-center w-11 h-11 rounded-xl bg-muted/60 border border-border/50 shrink-0">
                                  <span className="text-[9px] font-black text-muted-foreground uppercase leading-none">{DIES_ES[d.getDay()].substring(0,3)}</span>
                                  <span className="text-lg font-black text-foreground leading-none">{d.getDate()}</span>
                                </div>
                                {isToday && (
                                  <span className="bg-primary text-primary-foreground text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wide">Hoy</span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-5 whitespace-nowrap">
                              <div className="flex items-center gap-2.5">
                                <div
                                  className="w-3 h-3 rounded-full shrink-0 ring-2 ring-offset-2 ring-offset-card"
                                  style={{ backgroundColor: shift.color || 'var(--primary)' }}
                                />
                                <span className="font-bold text-foreground text-sm group-hover:text-primary transition-colors">{shift.role}</span>
                              </div>
                            </td>
                            <td className="px-4 py-5 whitespace-nowrap">
                              <div className="flex items-center gap-2 bg-muted/50 rounded-lg px-3 py-1.5 w-fit">
                                <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                                <span className="text-sm font-semibold text-foreground">{shift.startTime} – {shift.endTime}</span>
                              </div>
                            </td>
                            <td className="px-4 py-5 whitespace-nowrap">
                              <span className="font-black text-primary text-base">
                                ${shift.earnings.toLocaleString('es-CL')}
                              </span>
                            </td>
                            <td className="px-8 py-5 whitespace-nowrap text-right">
                              {isToday ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-black bg-orange-500/10 text-orange-500 border border-orange-500/20">
                                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                                  En Curso
                                </span>
                              ) : isPast ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-black bg-green-500/10 text-green-500 border border-green-500/20">
                                  <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                                  Completado
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-black bg-blue-500/10 text-blue-500 border border-blue-500/20">
                                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                                  Próximo
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      {/* MODAL TURNOS EXTRAS */}
      <AnimatePresence>
        {isModalOpen && selectedDate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-card border border-border/50 rounded-3xl p-6 w-full max-w-md shadow-2xl relative"
            >
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-4 right-4 p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <h2 className="text-2xl font-serif font-bold text-foreground mb-1">{getShiftForDate(selectedDate) ? "Editar Turno" : "Añadir Turno"}</h2>
              <p className="text-sm text-muted-foreground mb-4">
                {DIES_ES[selectedDate.getDay()]}, {selectedDate.getDate()} de {MESES_ES[selectedDate.getMonth()]} del {selectedDate.getFullYear()}
              </p>

              <form onSubmit={handleSaveShift} className="space-y-4">
                {/* Nombre / Etiqueta del turno */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Nombre del Turno</label>
                  <input
                    type="text"
                    value={shiftLabel}
                    onChange={(e) => setShiftLabel(e.target.value)}
                    placeholder="Ej: Turno Mañana, Turno Noche..."
                    className="w-full bg-muted/50 border border-border/50 rounded-xl px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <div className="flex flex-wrap gap-2 mt-1">
                    {["Turno", "Mañana", "Tarde", "Noche", "Extra"].map(s => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setShiftLabel(s)}
                        className="text-xs px-3 py-1 rounded-full bg-muted/60 hover:bg-primary/10 hover:text-primary border border-border/50 transition-colors"
                      >{s}</button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Inicio</label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full bg-muted/50 border border-border/50 rounded-xl px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Fin</label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full bg-muted/50 border border-border/50 rounded-xl px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-4 mt-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-foreground">Caja Recaudada (En tus horas)</label>
                    <button
                      type="button"
                      onClick={() => setShowDetailedRegister(!showDetailedRegister)}
                      className="text-xs text-primary font-bold hover:underline bg-primary/10 px-3 py-1 rounded-full transition-colors"
                    >
                      {showDetailedRegister ? "Entrada Rápida" : "Arqueo Detallado (Monedas)"}
                    </button>
                  </div>

                  {!showDetailedRegister ? (
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <input
                        type="number"
                        placeholder="Ej: 150000"
                        value={registerTotal}
                        onChange={(e) => setRegisterTotal(e.target.value)}
                        className="w-full bg-muted/50 border border-border/50 rounded-xl pl-10 pr-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl border border-border/50 bg-muted/20 space-y-4">
                      <p className="text-xs text-muted-foreground mb-2">Ingresa la <b>CANTIDAD</b> de monedas/billetes, la suma se hará sola.</p>
                      <div className="grid grid-cols-3 gap-3">
                        {/* Monedas */}
                        <div className="space-y-1">
                          <label className="text-[10px] text-muted-foreground uppercase">$50</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.c50 || ""} onChange={e => handleCashDetailChange('c50', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-2 py-1.5 text-sm outline-none focus:border-primary" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-muted-foreground uppercase">$100</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.c100 || ""} onChange={e => handleCashDetailChange('c100', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-2 py-1.5 text-sm outline-none focus:border-primary" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-muted-foreground uppercase">$500</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.c500 || ""} onChange={e => handleCashDetailChange('c500', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-2 py-1.5 text-sm outline-none focus:border-primary" />
                        </div>

                        {/* Billetes chicos */}
                        <div className="space-y-1">
                          <label className="text-[10px] text-green-500/80 font-bold uppercase">$1.000</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.b1000 || ""} onChange={e => handleCashDetailChange('b1000', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-2 py-1.5 text-sm outline-none focus:border-primary" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-green-500/80 font-bold uppercase">$2.000</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.b2000 || ""} onChange={e => handleCashDetailChange('b2000', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-2 py-1.5 text-sm outline-none focus:border-primary" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-green-500/80 font-bold uppercase">$5.000</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.b5000 || ""} onChange={e => handleCashDetailChange('b5000', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-2 py-1.5 text-sm outline-none focus:border-primary" />
                        </div>

                        {/* Billetes grandes */}
                        <div className="space-y-1">
                          <label className="text-[10px] text-blue-500/80 font-bold uppercase">$10.000</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.b10000 || ""} onChange={e => handleCashDetailChange('b10000', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-2 py-1.5 text-sm outline-none focus:border-primary" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-blue-500/80 font-bold uppercase">$20.000</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.b20000 || ""} onChange={e => handleCashDetailChange('b20000', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-2 py-1.5 text-sm outline-none focus:border-primary" />
                        </div>
                      </div>

                      <div className="pt-3 border-t border-border/50 mt-2 space-y-1">
                        <label className="text-[11px] text-purple-400 font-bold uppercase">Débito / Transbank (Total en $)</label>
                        <input
                          type="number"
                          min="0"
                          placeholder="¿Cuánto hubo en pagos con tarjeta?"
                          value={cashDetails.debit || ""}
                          onChange={e => handleCashDetailChange('debit', e.target.value)}
                          className="w-full bg-card border border-purple-500/30 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-purple-400 outline-none"
                        />
                      </div>

                      <div className="pt-3 flex items-center justify-between font-bold border-t border-border/50 mt-2">
                        <span className="text-sm">Total Calculado:</span>
                        <span className="text-lg text-primary">${parseInt(registerTotal || "0").toLocaleString('es-CL')}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-green-500/10 border border-green-500/20 flex items-center justify-between mt-4">
                  <span className="text-sm font-medium text-green-500/80">Ganancia Estimada:</span>
                  <span className="text-xl font-bold text-green-500">
                    ${calculateEarnings(startTime, endTime, hourlyRate).toLocaleString('es-CL')}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground text-right">* Basado en tarifa de ${hourlyRate.toLocaleString('es-CL')}/hr</p>

                <div className="flex gap-3 mt-2">
                  {getShiftForDate(selectedDate) && (
                    <button
                      type="button"
                      onClick={handleDeleteShift}
                      className="w-1/3 py-4 bg-red-500/10 text-red-500 font-bold rounded-2xl hover:bg-red-500/20 transition-colors border border-red-500/20 shadow-sm"
                    >
                      Eliminar
                    </button>
                  )}
                  <button
                    type="submit"
                    className="flex-1 py-4 bg-primary text-primary-foreground font-bold rounded-2xl hover:bg-primary/90 transition-colors shadow-md hover:shadow-primary/25"
                  >
                    Guardar Turno
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL PLANIFICAR MES - STAGING UI */}
      <AnimatePresence>
        {isBatchModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 lg:p-8"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="w-full max-w-6xl bg-card border border-border shadow-2xl rounded-2xl overflow-hidden flex flex-col lg:flex-row h-[90vh] lg:h-[80vh] relative"
            >
              <button
                onClick={() => { setIsBatchModalOpen(false); setStagedShifts([]); setBatchSelectedDates([]); }}
                className="absolute top-4 right-4 lg:hidden p-2 text-muted-foreground hover:bg-muted rounded-full z-50"
              >
                <X className="w-5 h-5" />
              </button>

              {showBatchSuccess ? (
                <div className="w-full h-full flex flex-col items-center justify-center py-12 space-y-4">
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-24 h-24 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center mb-2">
                    <CheckCircle2 className="w-12 h-12" />
                  </motion.div>
                  <h2 className="text-3xl font-serif font-bold text-foreground">¡Calendario Guardado!</h2>
                  <p className="text-muted-foreground text-center">Tus turnos se han agendado correctamente.</p>
                </div>
              ) : (
                <>
                  {/* LEFT PANEL - CALENDAR */}
                  <div className="w-full lg:w-[40%] flex flex-col border-b lg:border-b-0 lg:border-r border-border bg-card/50 p-6">
                    <div className="mb-6">
                      <h2 className="text-2xl font-serif font-bold text-foreground">Planificador</h2>
                      <p className="text-sm text-muted-foreground mt-1">Selecciona los días que compartirán el mismo horario.</p>
                    </div>

                    <div className="bg-muted/30 border border-border/50 rounded-xl p-4 flex-1">
                      <div className="grid grid-cols-7 mb-2">
                        {DIES_CORTOS.map((d, index) => (
                          <button 
                            key={d} 
                            onClick={() => toggleColumn(index)}
                            className="text-center text-[10px] font-bold text-muted-foreground hover:bg-muted py-1.5 rounded transition-colors uppercase"
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-7 gap-1.5">
                        {monthDays.map((date, i) => {
                          const dateStr = date.toISOString().split('T')[0];
                          const isCurrentMonth = date.getMonth() === currentDate.getMonth();
                          if (!isCurrentMonth) return <div key={i} className="aspect-square p-2" />;
                          
                          const isSelected = batchSelectedDates.includes(dateStr);
                          const alreadyStaged = stagedShifts.find(s => s.dates.includes(dateStr));
                          const hasShift = !!shiftsData[dateStr] || !!alreadyStaged;
                          
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => {
                                if (hasShift && !alreadyStaged) return; // Prevent editing existing db shifts here
                                setBatchSelectedDates(prev => 
                                  isSelected ? prev.filter(d => d !== dateStr) : [...prev, dateStr]
                                );
                              }}
                              className={cn(
                                "relative aspect-square flex items-center justify-center rounded-lg text-sm font-medium transition-all duration-200",
                                isSelected ? "bg-primary text-primary-foreground shadow-md scale-105" : 
                                alreadyStaged ? "bg-card border-2 border-dashed opacity-60 grayscale hover:grayscale-0" :
                                hasShift ? "bg-muted text-muted-foreground opacity-50 cursor-not-allowed" : 
                                "hover:bg-secondary bg-card border border-border/30 text-foreground"
                              )}
                              style={alreadyStaged ? { borderColor: `var(--${alreadyStaged.color}-500)` } : {}}
                            >
                              {date.getDate()}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* CENTER PANEL - SETTINGS */}
                  <div className="w-full lg:w-[35%] flex flex-col p-6 bg-card border-b lg:border-b-0 lg:border-r border-border">
                    <div className="mb-6">
                      <h3 className="text-lg font-bold text-foreground">Definir Horario</h3>
                      <p className="text-sm text-muted-foreground">Configura el turno para los {batchSelectedDates.length} días seleccionados.</p>
                    </div>

                    <div className="space-y-6 flex-1 overflow-y-auto pr-2">
                      <div className="space-y-3 py-1">
                        <label className="text-xs font-bold text-muted-foreground uppercase">Color / Tag</label>
                        <div className="flex gap-3 items-center px-1">
                          {PRESET_COLORS.map(c => (
                            <button
                              key={c.var}
                              onClick={() => setBatchColor(c.var)}
                              className={cn(
                                "w-9 h-9 rounded-full transition-all relative",
                                c.class,
                                batchColor === c.var
                                  ? "ring-2 ring-offset-2 ring-offset-background ring-foreground scale-110 shadow-lg"
                                  : "opacity-50 hover:opacity-100 hover:scale-105"
                              )}
                              title={c.name}
                            >
                              {batchColor === c.var && (
                                <span className="absolute inset-0 flex items-center justify-center">
                                  <CheckCircle2 className="w-4 h-4 text-white drop-shadow" />
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-bold text-muted-foreground uppercase">Nombre del Turno</label>
                        <input
                          type="text"
                          value={batchRole}
                          onChange={(e) => setBatchRole(e.target.value)}
                          className="w-full bg-muted/50 border border-border/50 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/50 outline-none text-foreground"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-muted-foreground uppercase">Entrada</label>
                          <input
                            type="time"
                            value={startTime}
                            onChange={(e) => setStartTime(e.target.value)}
                            className="w-full bg-muted/50 border border-border/50 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/50 outline-none text-foreground"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-muted-foreground uppercase">Salida</label>
                          <input
                            type="time"
                            value={endTime}
                            onChange={(e) => setEndTime(e.target.value)}
                            className="w-full bg-muted/50 border border-border/50 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/50 outline-none text-foreground"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 mt-auto">
                      <button
                        onClick={handleStageShifts}
                        disabled={batchSelectedDates.length === 0}
                        className="w-full py-4 bg-primary/10 text-primary hover:bg-primary/20 font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        <Plus className="w-5 h-5" />
                        Añadir a la lista ({batchSelectedDates.length})
                      </button>
                    </div>
                  </div>

                  {/* RIGHT PANEL - SUMMARY */}
                  <div className="w-full lg:w-[25%] flex flex-col p-6 bg-muted/10 relative">
                    <button
                      onClick={() => { setIsBatchModalOpen(false); setStagedShifts([]); setBatchSelectedDates([]); }}
                      className="absolute top-4 right-4 hidden lg:flex p-2 text-muted-foreground hover:bg-muted rounded-full z-50"
                    >
                      <X className="w-5 h-5" />
                    </button>

                    <div className="mb-6">
                      <h3 className="text-lg font-bold text-foreground">Tu Mes</h3>
                      <p className="text-sm text-muted-foreground">Turnos preparados.</p>
                    </div>

                    <div className="flex-1 space-y-3 overflow-y-auto pr-2">
                      {stagedShifts.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center opacity-50">
                          <CalendarIcon className="w-10 h-10 mb-2" />
                          <p className="text-sm">Aún no has añadido turnos a la lista.</p>
                        </div>
                      ) : (
                        stagedShifts.map((stage) => {
                          const c = PRESET_COLORS.find(x => x.var === stage.color);
                          return (
                            <div key={stage.id} className={cn("p-3 rounded-xl border relative group", getColorClass(stage.color))}>
                              <button onClick={() => handleRemoveStaged(stage.id)} className="absolute top-2 right-2 p-1 bg-background/50 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white">
                                <X className="w-3 h-3" />
                              </button>
                              <div className="flex items-center gap-2 mb-1">
                                <span className={cn("w-2 h-2 rounded-full", c?.class)} />
                                <span className="font-bold text-sm">{stage.role}</span>
                              </div>
                              <div className="text-xs opacity-80 mb-2">{stage.startTime} - {stage.endTime}</div>
                              <div className="flex flex-wrap gap-1">
                                {stage.dates.map(d => {
                                  const date = new Date(d + "T00:00:00");
                                  return <span key={d} className="px-1.5 py-0.5 bg-background/50 rounded text-[10px] font-bold">{DIES_CORTOS[date.getDay()]} {date.getDate()}</span>
                                })}
                              </div>
                            </div>
                          )
                        })
                      )}
                    </div>

                    <div className="pt-4 mt-auto">
                      <button
                        onClick={handleBatchSave}
                        disabled={stagedShifts.length === 0}
                        className="w-full py-4 bg-foreground text-background hover:bg-foreground/90 font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-xl"
                      >
                        Confirmar Calendario
                      </button>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
