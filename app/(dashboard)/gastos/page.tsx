"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  ChevronLeft, 
  ChevronRight,
  DollarSign,
  ShoppingBag,
  Zap,
  AlignLeft,
  LayoutList,
  PieChart,
  X,
  ChevronDown
} from "lucide-react";
import { useSettings, type Expense, type ExpenseCategory } from "@/app/contexts/SettingsContext";
import { useToast } from "@/app/contexts/ToastContext";
import { updateBudget } from "@/lib/firestore";
import { getCurrentUser } from "@/lib/auth";
import { cn } from "@/lib/utils";

const MESES_ES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", 
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

const DIAS_ES = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

type CategoryFilter = "all" | ExpenseCategory;

// ─── Donut SVG ring ──────────────────────────────────────────────────────────
function DonutChart({ 
  normal, capricho, obligatorio 
}: { normal: number; capricho: number; obligatorio: number }) {
  const total = normal + capricho + obligatorio;
  if (total === 0) return null;

  const r = 42;
  const circ = 2 * Math.PI * r;

  const segments = [
    { value: normal, color: "#5433eb" },       // primary / normal
    { value: capricho, color: "#f59e0b" },      // amber / gustito
    { value: obligatorio, color: "#ef4444" },   // red / obligatorio
  ];

  let offset = 0;
  const slices = segments.map((seg) => {
    const pct = total > 0 ? seg.value / total : 0;
    const dash = pct * circ;
    const gap = circ - dash;
    const slice = { ...seg, dash, gap, offset };
    offset += dash;
    return slice;
  });

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
      {/* Track */}
      <circle cx="50" cy="50" r={r} fill="none" strokeWidth="13" className="stroke-muted/40" />
      {slices.map((s, i) => (
        s.dash > 0 && (
          <circle
            key={i}
            cx="50" cy="50" r={r}
            fill="none"
            stroke={s.color}
            strokeWidth="13"
            strokeDasharray={`${s.dash} ${s.gap}`}
            strokeDashoffset={-s.offset}
            strokeLinecap="round"
            style={{ transition: "stroke-dasharray 0.6s ease" }}
          />
        )
      ))}
    </svg>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatDayLabel(dateStr: string): string {
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const isToday = date.toDateString() === today.toDateString();
  const isYesterday = date.toDateString() === yesterday.toDateString();

  if (isToday) return "Hoy";
  if (isYesterday) return "Ayer";

  const dia = DIAS_ES[date.getDay()];
  const day = date.getDate();
  const mes = MESES_ES[date.getMonth()].slice(0, 3);
  return `${dia} ${day} ${mes}`;
}

function groupExpensesByDate(expenses: Expense[]): { label: string; dayTotal: number; items: Expense[] }[] {
  const map = new Map<string, Expense[]>();

  // Sort newest first
  const sorted = [...expenses].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  for (const exp of sorted) {
    const key = new Date(exp.createdAt).toDateString();
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(exp);
  }

  return Array.from(map.entries()).map(([key, items]) => ({
    label: formatDayLabel(new Date(key).toISOString()),
    dayTotal: items.reduce((s, e) => s + e.amount, 0),
    items,
  }));
}

export default function GastosPage() {
  const { shiftsData, budgetsData, setIsNavHidden } = useSettings();
  const { showToast } = useToast();
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const filterRef = useRef<HTMLDivElement>(null);

  // Form states
  const [expenseName, setExpenseName] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>("normal");
  const [expenseNote, setExpenseNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  useEffect(() => {
    setIsNavHidden(isAddModalOpen || selectedExpense !== null);
    return () => setIsNavHidden(false);
  }, [isAddModalOpen, selectedExpense, setIsNavHidden]);

  const monthStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  const displayMonth = `${MESES_ES[currentDate.getMonth()]} ${currentDate.getFullYear()}`;

  const prevMonth = () => setCurrentDate(prev => { const d = new Date(prev); d.setMonth(prev.getMonth() - 1); return d; });
  const nextMonth = () => setCurrentDate(prev => { const d = new Date(prev); d.setMonth(prev.getMonth() + 1); return d; });

  const totalEarnings = useMemo(() =>
    Object.values(shiftsData).reduce((sum, shift) =>
      shift.dateStr.startsWith(monthStr) ? sum + shift.earnings : sum, 0),
    [shiftsData, monthStr]
  );

  const currentBudget = budgetsData[monthStr] || { monthStr, expenses: [] };
  const expenses = useMemo(() => currentBudget.expenses || [], [currentBudget.expenses]);

  const totalExpenses = useMemo(() => expenses.reduce((s, e) => s + e.amount, 0), [expenses]);
  const sobra = totalEarnings - totalExpenses;
  const usagePercent = totalEarnings > 0 ? Math.min(100, (totalExpenses / totalEarnings) * 100) : 0;

  // Category totals
  const catTotals = useMemo(() => ({
    normal: expenses.filter(e => !e.category || e.category === "normal").reduce((s, e) => s + e.amount, 0),
    capricho: expenses.filter(e => e.category === "capricho").reduce((s, e) => s + e.amount, 0),
    obligatorio: expenses.filter(e => e.category === "obligatorio").reduce((s, e) => s + e.amount, 0),
  }), [expenses]);

  const filteredExpenses = useMemo(() =>
    categoryFilter === "all"
      ? expenses
      : expenses.filter(e => (e.category || "normal") === categoryFilter),
    [expenses, categoryFilter]
  );

  const groupedExpenses = useMemo(() => groupExpensesByDate(filteredExpenses), [filteredExpenses]);

  // ─── Helpers ─────────────────────────────────────────────────────────────
  const resetForm = () => {
    setExpenseName(""); setExpenseAmount(""); setExpenseCategory("normal");
    setExpenseNote(""); setSelectedExpense(null); setIsAddModalOpen(false);
    setIsConfirmingDelete(false);
  };

  const openAddModal = () => { resetForm(); setIsAddModalOpen(true); };

  const openEditModal = (exp: Expense) => {
    setExpenseName(exp.name); setExpenseAmount(exp.amount.toString());
    setExpenseCategory(exp.category || "normal"); setExpenseNote(exp.note || "");
    setSelectedExpense(exp); setIsConfirmingDelete(false);
  };

  const isSubmitDisabled = isSubmitting || !expenseName || !expenseAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitDisabled) return;
    setIsSubmitting(true);
    try {
      const user = getCurrentUser();
      if (!user) throw new Error("No user");
      let updatedExpenses: Expense[];
      if (selectedExpense) {
        updatedExpenses = expenses.map(exp =>
          exp.id === selectedExpense.id
            ? { ...exp, name: expenseName, amount: parseInt(expenseAmount, 10), category: expenseCategory, note: expenseNote }
            : exp
        );
      } else {
        const newExpense: Expense = {
          id: crypto.randomUUID(), name: expenseName,
          amount: parseInt(expenseAmount, 10), category: expenseCategory,
          note: expenseNote, createdAt: new Date().toISOString()
        };
        updatedExpenses = [...expenses, newExpense];
      }
      await updateBudget(user.uid, monthStr, { monthStr, expenses: updatedExpenses });
      showToast(selectedExpense ? "Gasto actualizado" : "Gasto guardado exitosamente");
      resetForm();
    } catch (error) {
      console.error("Error saving expense:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteExpense = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!isConfirmingDelete) { setIsConfirmingDelete(true); return; }
    try {
      const user = getCurrentUser();
      if (!user) throw new Error("No user");
      const updatedExpenses = expenses.filter(exp => exp.id !== id);
      await updateBudget(user.uid, monthStr, { monthStr, expenses: updatedExpenses });
      showToast("Gasto eliminado correctamente");
      if (selectedExpense?.id === id) resetForm();
    } catch (error) {
      console.error("Error deleting expense:", error);
    }
  };

  const getCategoryColor = (cat?: ExpenseCategory) => {
    switch (cat) {
      case "capricho": return "text-amber-500 bg-amber-500/10 border-amber-500/20";
      case "obligatorio": return "text-red-500 bg-red-500/10 border-red-500/20";
      default: return "text-primary bg-primary/10 border-primary/20";
    }
  };

  const getCategoryDot = (cat?: ExpenseCategory) => {
    switch (cat) {
      case "capricho": return "bg-amber-500";
      case "obligatorio": return "bg-red-500";
      default: return "bg-primary";
    }
  };

  const getCategoryIcon = (cat?: ExpenseCategory) => {
    switch (cat) {
      case "capricho": return <ShoppingBag className="w-4 h-4" />;
      case "obligatorio": return <Zap className="w-4 h-4" />;
      default: return <PieChart className="w-4 h-4" />;
    }
  };

  const getCategoryLabel = (cat?: ExpenseCategory) => {
    switch (cat) {
      case "capricho": return "Gustito";
      case "obligatorio": return "Obligatorio";
      default: return "Normal";
    }
  };

  const FILTERS: { id: CategoryFilter; label: string; color: string }[] = [
    { id: "all", label: "Todos", color: "bg-foreground text-background" },
    { id: "normal", label: "Normal", color: "bg-primary/15 text-primary border border-primary/20" },
    { id: "capricho", label: "Gustito", color: "bg-amber-500/15 text-amber-600 border border-amber-500/20" },
    { id: "obligatorio", label: "Fijo", color: "bg-red-500/15 text-red-500 border border-red-500/20" },
  ];

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
        className="relative z-10 px-3.5 sm:px-6 lg:px-12 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(6rem,env(safe-area-inset-bottom))]"
      >
        <div className="max-w-[440px] sm:max-w-5xl mx-auto space-y-5">

          {/* ── iOS Large Title Header ── */}
          <header className="flex flex-row items-center justify-between pt-2 sm:pt-4 pb-1 px-0.5 gap-2">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter text-foreground leading-none" style={premiumFontStyle}>
              Gastos
            </h1>
            <div className="flex items-center gap-1.5 bg-card/60 backdrop-blur-md px-2.5 py-1.5 rounded-full border border-border/50 shadow-sm shrink-0">
              <button onClick={prevMonth} className="p-1 hover:bg-muted rounded-full transition-colors active:scale-90">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest min-w-[75px] sm:min-w-[110px] text-center" style={premiumFontStyle}>
                {displayMonth}
              </span>
              <button onClick={nextMonth} className="p-1 hover:bg-muted rounded-full transition-colors active:scale-90">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* ── Hero Card (Apple Card style) ── */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="relative rounded-[2.25rem] overflow-hidden bg-gradient-to-br from-card via-card/90 to-card/70 border border-border/40 backdrop-blur-xl shadow-lg"
          >
            {/* Subtle gradient orbs */}
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary/15 rounded-full blur-3xl" />
            <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl" />

            <div className="relative p-5 sm:p-7">
              {/* Top Row */}
              <div className="flex items-start justify-between gap-4">
                {/* Donut ring */}
                <div className="relative w-[90px] h-[90px] sm:w-[100px] sm:h-[100px] shrink-0">
                  <DonutChart 
                    normal={catTotals.normal} 
                    capricho={catTotals.capricho} 
                    obligatorio={catTotals.obligatorio} 
                  />
                  {/* Center label */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-[9px] font-black uppercase tracking-wider text-muted-foreground/60 leading-none">
                      Gastado
                    </p>
                    <p className="text-sm font-black text-foreground leading-none mt-0.5" style={premiumFontStyle}>
                      {usagePercent.toFixed(0)}%
                    </p>
                  </div>
                </div>

                {/* Stats column */}
                <div className="flex-1 space-y-3 min-w-0">
                  {/* Disponible */}
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground/50">Disponible</p>
                    <p className={cn("text-3xl sm:text-4xl font-black tracking-tighter leading-none mt-0.5", sobra >= 0 ? "text-foreground" : "text-red-500")} style={premiumFontStyle}>
                      ${sobra.toLocaleString('es-CL')}
                    </p>
                  </div>

                  {/* Mini stats row */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-2xl bg-green-500/8 border border-green-500/15 px-3 py-2">
                      <div className="flex items-center gap-1 mb-0.5">
                        <TrendingUp className="w-3 h-3 text-green-500" />
                        <p className="text-[8px] font-black uppercase tracking-wider text-muted-foreground/60">Ganado</p>
                      </div>
                      <p className="text-sm font-black text-foreground" style={premiumFontStyle}>
                        ${totalEarnings.toLocaleString('es-CL')}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-red-500/8 border border-red-500/15 px-3 py-2">
                      <div className="flex items-center gap-1 mb-0.5">
                        <TrendingDown className="w-3 h-3 text-red-500" />
                        <p className="text-[8px] font-black uppercase tracking-wider text-muted-foreground/60">Gastos</p>
                      </div>
                      <p className="text-sm font-black text-foreground" style={premiumFontStyle}>
                        ${totalExpenses.toLocaleString('es-CL')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress bar */}
              {totalEarnings > 0 && (
                <div className="mt-4 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/50">
                      {expenses.length} gastos · {usagePercent.toFixed(1)}% del sueldo
                    </p>
                    <p className="text-[9px] font-bold text-muted-foreground/50">
                      ${totalExpenses.toLocaleString('es-CL')} / ${totalEarnings.toLocaleString('es-CL')}
                    </p>
                  </div>
                  <div className="h-1.5 bg-muted/60 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${usagePercent}%` }}
                      transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1], delay: 0.3 }}
                      className={cn("h-full rounded-full", usagePercent > 85 ? "bg-red-500" : usagePercent > 60 ? "bg-amber-500" : "bg-primary")}
                    />
                  </div>
                </div>
              )}

              {/* Category legend dots */}
              {totalExpenses > 0 && (
                <div className="mt-3 flex items-center gap-3 flex-wrap">
                  {[
                    { label: "Normal", amount: catTotals.normal, dot: "bg-primary", cat: "normal" as ExpenseCategory },
                    { label: "Gustito", amount: catTotals.capricho, dot: "bg-amber-500", cat: "capricho" as ExpenseCategory },
                    { label: "Fijo", amount: catTotals.obligatorio, dot: "bg-red-500", cat: "obligatorio" as ExpenseCategory },
                  ].filter(c => c.amount > 0).map(c => (
                    <button
                      key={c.cat}
                      onClick={() => setCategoryFilter(prev => prev === c.cat ? "all" : c.cat)}
                      className={cn(
                        "flex items-center gap-1.5 text-[10px] font-bold transition-all rounded-full px-2 py-1",
                        categoryFilter === c.cat ? "bg-muted/60" : "opacity-70 hover:opacity-100"
                      )}
                    >
                      <span className={cn("w-2 h-2 rounded-full shrink-0", c.dot)} />
                      <span className="text-muted-foreground">{c.label}</span>
                      <span className="text-foreground font-black">${c.amount.toLocaleString('es-CL')}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>

          {/* ── List Section ── */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="space-y-3"
          >
            {/* Section Header with filter chips */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <LayoutList className="w-4 h-4 text-muted-foreground/60" />
                <h2 className="text-base font-black tracking-tight text-foreground" style={premiumFontStyle}>Tus Gastos</h2>
                {expenses.length > 0 && (
                  <span className="text-[10px] font-black bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                    {filteredExpenses.length}
                  </span>
                )}
              </div>
              <button
                onClick={openAddModal}
                className="bg-foreground text-background text-xs font-black px-4 py-2 rounded-full flex items-center gap-1.5 hover:scale-105 transition-transform active:scale-95 shadow-md"
              >
                <Plus className="w-3.5 h-3.5" /> Agregar
              </button>
            </div>

            {/* Filter chips */}
            {expenses.length > 0 && (
              <div ref={filterRef} className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {FILTERS.map(f => (
                  <button
                    key={f.id}
                    onClick={() => setCategoryFilter(f.id)}
                    className={cn(
                      "shrink-0 px-3.5 py-1.5 rounded-full text-[11px] font-black tracking-wide transition-all",
                      categoryFilter === f.id ? f.color : "bg-muted/60 text-muted-foreground border border-border/40"
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            {/* Grouped expense list */}
            {groupedExpenses.length > 0 ? (
              <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                  {groupedExpenses.map((group, gi) => (
                    <motion.div
                      key={group.label}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ delay: gi * 0.05 }}
                    >
                      {/* Day Header */}
                      <div className="flex items-center justify-between px-1 mb-2">
                        <p className="text-xs font-black uppercase tracking-widest text-muted-foreground/60">
                          {group.label}
                        </p>
                        <p className="text-xs font-black text-muted-foreground/60">
                          −${group.dayTotal.toLocaleString('es-CL')}
                        </p>
                      </div>

                      {/* Day card (iOS grouped style) */}
                      <div className="bg-card/60 dark:bg-[#1C1C1E]/80 backdrop-blur-xl rounded-[1.75rem] border border-border/30 overflow-hidden shadow-sm">
                        {group.items.map((exp, idx) => (
                          <React.Fragment key={exp.id}>
                            {idx > 0 && <div className="h-px bg-border/30 mx-4" />}
                            <motion.button
                              layout
                              onClick={() => openEditModal(exp)}
                              className="w-full flex items-center gap-3.5 px-4 py-3.5 hover:bg-muted/20 active:bg-muted/40 transition-colors text-left"
                            >
                              {/* Icon */}
                              <div className={cn("w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border", getCategoryColor(exp.category))}>
                                {getCategoryIcon(exp.category)}
                              </div>

                              {/* Text */}
                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-[14px] text-foreground truncate leading-tight" style={premiumFontStyle}>
                                  {exp.name}
                                </p>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", getCategoryDot(exp.category))} />
                                  <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-wider">
                                    {getCategoryLabel(exp.category)}
                                  </span>
                                  {exp.note && (
                                    <>
                                      <span className="text-muted-foreground/30 text-[10px]">·</span>
                                      <span className="text-[11px] text-muted-foreground/60 truncate">{exp.note}</span>
                                    </>
                                  )}
                                </div>
                              </div>

                              {/* Amount + chevron */}
                              <div className="flex items-center gap-1 shrink-0">
                                <p className="font-black text-base text-foreground tracking-tight" style={premiumFontStyle}>
                                  ${exp.amount.toLocaleString('es-CL')}
                                </p>
                                <ChevronDown className="w-3.5 h-3.5 text-muted-foreground/40 -rotate-90" />
                              </div>
                            </motion.button>
                          </React.Fragment>
                        ))}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-[200px] flex flex-col items-center justify-center text-muted-foreground/40 gap-3"
              >
                <div className="w-16 h-16 rounded-[1.5rem] bg-muted/30 flex items-center justify-center">
                  <Wallet className="w-8 h-8 opacity-40" />
                </div>
                <div className="text-center space-y-0.5">
                  <p className="text-sm font-black uppercase tracking-widest">
                    {categoryFilter !== "all" ? "Sin gastos en esta categoría" : "Lista en blanco"}
                  </p>
                  <p className="text-xs font-medium">
                    {categoryFilter !== "all" ? "Prueba otro filtro" : "Toca \"Agregar\" para registrar un gasto"}
                  </p>
                </div>
              </motion.div>
            )}
          </motion.div>

        </div>
      </motion.div>

      {/* ── ADD / EDIT EXPENSE MODAL (iOS sheet) ── */}
      <AnimatePresence>
        {(isAddModalOpen || selectedExpense) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-end lg:items-center justify-center bg-black/75 backdrop-blur-md"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="w-full lg:max-w-md bg-card rounded-t-[2.5rem] lg:rounded-[2rem] shadow-2xl border border-border/20 max-h-[92vh] flex flex-col overflow-hidden"
            >
              {/* Handle bar (iOS style) */}
              <div className="flex justify-center pt-3 pb-1 shrink-0">
                <div className="w-10 h-1 rounded-full bg-muted-foreground/25" />
              </div>

              {/* Modal Header */}
              <div className="px-6 pt-2 pb-4 flex items-center justify-between shrink-0">
                <div>
                  <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/50">
                    {selectedExpense ? "Editar" : "Registrar"}
                  </p>
                  <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>
                    {selectedExpense ? "Editar Gasto" : "Nuevo Gasto"}
                  </h2>
                </div>
                <button
                  onClick={resetForm}
                  className="w-9 h-9 rounded-full bg-muted/60 flex items-center justify-center hover:bg-muted transition-colors active:scale-90"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto flex-1">
                <form id="expenseForm" onSubmit={handleSubmit} className="px-6 pb-4 space-y-5">

                  {/* Category Selector */}
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-3">
                      Categoría
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(["normal", "capricho", "obligatorio"] as const).map(cat => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setExpenseCategory(cat)}
                          className={cn(
                            "flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border transition-all",
                            expenseCategory === cat
                              ? getCategoryColor(cat) + " shadow-sm scale-[1.03]"
                              : "border-border/40 bg-muted/30 text-muted-foreground hover:bg-muted"
                          )}
                        >
                          {getCategoryIcon(cat)}
                          <span className="text-[10px] font-black uppercase tracking-wide">{getCategoryLabel(cat)}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Amount (big, iOS numpad feel) */}
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-2">
                      Monto
                    </label>
                    <div className="relative flex items-center bg-muted/40 border border-border/40 rounded-2xl overflow-hidden">
                      <div className="pl-4 pr-2 text-muted-foreground/60">
                        <DollarSign className="w-5 h-5" />
                      </div>
                      <input
                        type="number"
                        required
                        min="1"
                        value={expenseAmount}
                        onChange={(e) => setExpenseAmount(e.target.value)}
                        placeholder="0"
                        className="flex-1 bg-transparent py-4 text-3xl font-black outline-none placeholder:text-muted-foreground/30 tracking-tight"
                        style={premiumFontStyle}
                      />
                    </div>
                  </div>

                  {/* Name */}
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-2">
                      Descripción
                    </label>
                    <input
                      type="text"
                      required
                      value={expenseName}
                      onChange={(e) => setExpenseName(e.target.value)}
                      placeholder="Ej. Arriendo, Zapatillas..."
                      className="w-full bg-muted/40 border border-border/40 rounded-2xl px-4 py-3 text-sm font-bold outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                    />
                  </div>

                  {/* Note */}
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-2">
                      Nota <span className="normal-case font-medium text-muted-foreground/40">(opcional)</span>
                    </label>
                    <div className="relative">
                      <div className="absolute top-3.5 left-4 pointer-events-none">
                        <AlignLeft className="w-4 h-4 text-muted-foreground/50" />
                      </div>
                      <textarea
                        value={expenseNote}
                        onChange={(e) => setExpenseNote(e.target.value)}
                        placeholder="Detalles adicionales..."
                        className="w-full bg-muted/40 border border-border/40 rounded-2xl pl-10 pr-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/40 transition-all resize-none min-h-[72px] font-medium"
                      />
                    </div>
                  </div>
                </form>
              </div>

              {/* Footer Actions */}
              <div className="px-6 py-4 border-t border-border/15 bg-card/80 space-y-2.5 shrink-0 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                <button
                  type="submit"
                  form="expenseForm"
                  disabled={isSubmitDisabled}
                  className="w-full h-14 bg-foreground text-background rounded-2xl font-black text-sm flex items-center justify-center gap-2 disabled:opacity-40 shadow-lg active:scale-[0.98] transition-transform"
                >
                  {isSubmitting ? "Guardando..." : selectedExpense ? "Guardar Cambios" : "Guardar Gasto"}
                </button>
                {selectedExpense && (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteExpense(selectedExpense.id, e)}
                    className={cn(
                      "w-full h-12 rounded-2xl font-bold text-sm flex items-center justify-center transition-all",
                      isConfirmingDelete
                        ? "bg-red-500 text-white shadow-lg shadow-red-500/20"
                        : "bg-red-500/10 text-red-500 hover:bg-red-500/20 active:scale-[0.98]"
                    )}
                  >
                    {isConfirmingDelete ? "¿Estás seguro? (Toca de nuevo)" : "Eliminar Gasto"}
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
