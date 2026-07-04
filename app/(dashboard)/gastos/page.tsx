"use client";

import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Trash2, 
  ChevronLeft, 
  ChevronRight,
  DollarSign,
  PieChart,
  ShoppingBag,
  Zap,
  AlignLeft,
  CheckCircle2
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

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export default function GastosPage() {
  const { shiftsData, budgetsData, userName, setIsNavHidden } = useSettings();
  const { showToast } = useToast();
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);

  // Form states
  const [expenseName, setExpenseName] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>("normal");
  const [expenseNote, setExpenseNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  // Hide mobile nav when any modal is open
  useEffect(() => {
    setIsNavHidden(isAddModalOpen || selectedExpense !== null);
    return () => setIsNavHidden(false);
  }, [isAddModalOpen, selectedExpense, setIsNavHidden]);

  const monthStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  const displayMonth = `${MESES_ES[currentDate.getMonth()]} ${currentDate.getFullYear()}`;

  const prevMonth = () => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() - 1);
      return newDate;
    });
  };

  const nextMonth = () => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + 1);
      return newDate;
    });
  };

  const totalEarnings = useMemo(() => {
    return Object.values(shiftsData).reduce((sum, shift) => {
      if (shift.dateStr.startsWith(monthStr)) {
        return sum + shift.earnings;
      }
      return sum;
    }, 0);
  }, [shiftsData, monthStr]);

  const currentBudget = budgetsData[monthStr] || { monthStr, expenses: [] };
  const expenses = currentBudget.expenses || [];
  
  const totalExpenses = useMemo(() => {
    return expenses.reduce((sum, exp) => sum + exp.amount, 0);
  }, [expenses]);

  const sobra = totalEarnings - totalExpenses;

  const resetForm = () => {
    setExpenseName("");
    setExpenseAmount("");
    setExpenseCategory("normal");
    setExpenseNote("");
    setSelectedExpense(null);
    setIsAddModalOpen(false);
    setIsConfirmingDelete(false);
  };

  const openAddModal = () => {
    resetForm();
    setIsAddModalOpen(true);
  };

  const openEditModal = (exp: Expense) => {
    setExpenseName(exp.name);
    setExpenseAmount(exp.amount.toString());
    setExpenseCategory(exp.category || "normal");
    setExpenseNote(exp.note || "");
    setSelectedExpense(exp);
    setIsConfirmingDelete(false);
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
      const isEditing = !!selectedExpense;
      
      if (isEditing) {
        updatedExpenses = expenses.map(exp => 
          exp.id === selectedExpense.id 
            ? { ...exp, name: expenseName, amount: parseInt(expenseAmount, 10), category: expenseCategory, note: expenseNote }
            : exp
        );
      } else {
        const newExpense: Expense = {
          id: crypto.randomUUID(),
          name: expenseName,
          amount: parseInt(expenseAmount, 10),
          category: expenseCategory,
          note: expenseNote,
          createdAt: new Date().toISOString()
        };
        updatedExpenses = [...expenses, newExpense];
      }
      
      await updateBudget(user.uid, monthStr, {
        monthStr,
        expenses: updatedExpenses
      });

      showToast(isEditing ? "Gasto actualizado" : "Gasto guardado exitosamente");
      resetForm();
    } catch (error) {
      console.error("Error saving expense:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteExpense = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    
    if (!isConfirmingDelete) {
      setIsConfirmingDelete(true);
      return;
    }

    try {
      const user = getCurrentUser();
      if (!user) throw new Error("No user");

      const updatedExpenses = expenses.filter(exp => exp.id !== id);
      
      await updateBudget(user.uid, monthStr, {
        monthStr,
        expenses: updatedExpenses
      });
      
      showToast("Gasto eliminado correctamente");
      
      if (selectedExpense?.id === id) {
        resetForm();
      }
    } catch (error) {
      console.error("Error deleting expense:", error);
    }
  };

  const getCategoryColor = (cat?: ExpenseCategory) => {
    switch (cat) {
      case "capricho": return "text-amber-500 bg-amber-500/10 border-amber-500/20";
      case "obligatorio": return "text-red-500 bg-red-500/10 border-red-500/20";
      default: return "text-primary bg-primary/10 border-primary/20"; // normal
    }
  };

  const getCategoryIcon = (cat?: ExpenseCategory) => {
    switch (cat) {
      case "capricho": return <ShoppingBag className="w-5 h-5 text-amber-500" />;
      case "obligatorio": return <Zap className="w-5 h-5 text-red-500" />;
      default: return <PieChart className="w-5 h-5 text-primary" />;
    }
  };

  const getCategoryLabel = (cat?: ExpenseCategory) => {
    switch (cat) {
      case "capricho": return "Gustito";
      case "obligatorio": return "Obligatorio";
      default: return "Normal";
    }
  };

  return (
    <>
      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
        className="relative z-10 px-3.5 sm:p-6 lg:p-12 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(5rem,env(safe-area-inset-bottom))]"
      >
        <div className="max-w-[390px] sm:max-w-5xl mx-auto space-y-6 lg:space-y-10">
          
          {/* iOS Large Title Header */}
          <header className="flex flex-row items-center justify-between pt-2 sm:pt-4 pb-2 px-1 gap-2">
            <h1 className="text-3xl min-[390px]:text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter text-foreground leading-none truncate" style={premiumFontStyle}>Gastos</h1>
            <div className="flex items-center gap-1 sm:gap-4 bg-card/50 backdrop-blur-md px-2 sm:px-4 py-1.5 sm:py-2 rounded-full border border-border/50 shadow-sm shrink-0">
              <button onClick={prevMonth} className="p-1 hover:bg-muted rounded-full transition-colors active:scale-90"><ChevronLeft className="w-4 h-4" /></button>
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest min-w-[70px] sm:min-w-[110px] text-center" style={premiumFontStyle}>{displayMonth}</span>
              <button onClick={nextMonth} className="p-1 hover:bg-muted rounded-full transition-colors active:scale-90"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </header>

          {/* SUMMARY CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* GANADO */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card/40 backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-20 group-hover:opacity-100 transition-opacity"><TrendingUp className="w-6 h-6 text-green-500" /></div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 mb-1" style={premiumFontStyle}>Ganado este mes</p>
              <h3 className="text-3xl font-black text-foreground" style={premiumFontStyle}>${totalEarnings.toLocaleString('es-CL')}</h3>
              <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-green-500/10 blur-2xl rounded-full" />
            </motion.div>

            {/* GASTOS */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-card/40 backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-20 group-hover:opacity-100 transition-opacity"><TrendingDown className="w-6 h-6 text-red-500" /></div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 mb-1" style={premiumFontStyle}>Total Gastos</p>
              <h3 className="text-3xl font-black text-foreground" style={premiumFontStyle}>${totalExpenses.toLocaleString('es-CL')}</h3>
              <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-red-500/10 blur-2xl rounded-full" />
            </motion.div>

            {/* SOBRA */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className={cn("backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 relative overflow-hidden group", sobra >= 0 ? "bg-primary/10" : "bg-red-500/10")}>
              <div className="absolute top-0 right-0 p-4 opacity-20 group-hover:opacity-100 transition-opacity"><Wallet className={cn("w-6 h-6", sobra >= 0 ? "text-primary" : "text-red-500")} /></div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 mb-1" style={premiumFontStyle}>Disponible</p>
              <h3 className={cn("text-4xl font-black", sobra >= 0 ? "text-primary" : "text-red-500")} style={premiumFontStyle}>${sobra.toLocaleString('es-CL')}</h3>
              <div className={cn("absolute -bottom-6 -right-6 w-24 h-24 blur-2xl rounded-full", sobra >= 0 ? "bg-primary/20" : "bg-red-500/20")} />
            </motion.div>
          </div>

          {/* EXPENSES LIST */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl tracking-tight text-foreground" style={premiumFontStyle}>Tus Gastos</h3>
              <button 
                onClick={openAddModal}
                className="bg-foreground text-background text-xs font-black uppercase px-4 py-2 rounded-full flex items-center gap-2 hover:scale-105 transition-transform active:scale-95 shadow-lg"
              >
                <Plus className="w-3.5 h-3.5" /> Agregar
              </button>
            </div>
            
            <div className="bg-card dark:bg-[#1C1C1E] rounded-[2rem] shadow-sm border border-border/40 overflow-hidden">
              {expenses.length > 0 ? (
                <div className="flex flex-col divide-y divide-border/40">
                  <AnimatePresence mode="popLayout">
                    {expenses.map((exp) => (
                      <motion.div 
                        key={exp.id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -50 }}
                        onClick={() => openEditModal(exp)}
                        className="flex items-center justify-between p-4 sm:p-5 cursor-pointer bg-transparent hover:bg-muted/30 active:bg-muted/50 transition-colors group"
                      >
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border shadow-sm", getCategoryColor(exp.category))}>
                            {getCategoryIcon(exp.category)}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <p className="font-bold text-[15px] text-foreground truncate" style={premiumFontStyle}>{exp.name}</p>
                            <div className="flex items-center gap-1.5 mt-0.5 overflow-hidden">
                              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground shrink-0">{getCategoryLabel(exp.category)}</span>
                              {exp.note && (
                                <>
                                  <span className="w-1 h-1 rounded-full bg-muted-foreground/30 shrink-0"></span>
                                  <span className="text-[11px] font-medium text-muted-foreground truncate">{exp.note}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="pl-4 shrink-0">
                          <p className="font-black text-[17px] text-foreground tracking-tight" style={premiumFontStyle}>${exp.amount.toLocaleString('es-CL')}</p>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="h-[220px] flex flex-col items-center justify-center text-muted-foreground/50">
                  <Wallet className="w-12 h-12 mb-4 opacity-30" />
                  <p className="text-sm font-bold uppercase tracking-widest text-center">Lista en Blanco</p>
                  <p className="text-xs text-center mt-1 font-medium">No has registrado ningún gasto aún.</p>
                </div>
              )}
            </div>
          </motion.div>

        </div>
      </motion.div>

      {/* ADD / EDIT EXPENSE MODAL */}
      <AnimatePresence>
        {(isAddModalOpen || selectedExpense) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[200] flex items-end lg:items-center justify-center bg-black/80 backdrop-blur-md p-0 lg:p-6">
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 300 }} className="w-full lg:max-w-md bg-card rounded-t-[2.5rem] lg:rounded-[2rem] shadow-2xl overflow-hidden border border-border/10 max-h-[90vh] flex flex-col">
              <div className="p-6 border-b border-border/10 flex items-center justify-between bg-muted/30 shrink-0">
                <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>
                  {selectedExpense ? "Editar Gasto" : "Añadir Gasto"}
                </h2>
                <button onClick={resetForm} className="w-10 h-10 rounded-full bg-muted flex items-center justify-center hover:bg-border transition-colors"><Plus className="w-5 h-5 rotate-45" /></button>
              </div>
              <div className="overflow-y-auto flex-1">
                <form id="expenseForm" onSubmit={handleSubmit} className="p-6 space-y-6">
                  
                  {/* Category Selector */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">Categoría</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(["normal", "capricho", "obligatorio"] as const).map(cat => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => { setExpenseCategory(cat); setIsConfirmingDelete(false); }}
                          className={cn(
                            "flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border transition-all",
                            expenseCategory === cat 
                              ? getCategoryColor(cat) + " shadow-md scale-105" 
                              : "border-border/50 bg-muted/30 text-muted-foreground hover:bg-muted"
                          )}
                        >
                          {getCategoryIcon(cat)}
                          <span className="text-[10px] font-bold uppercase tracking-wider">{getCategoryLabel(cat)}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">Nombre</label>
                    <input 
                      type="text" 
                      required
                      value={expenseName}
                      onChange={(e) => setExpenseName(e.target.value)}
                      placeholder="Ej. Arriendo, Zapatillas..."
                      className="w-full bg-muted/50 border border-border/50 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">Monto ($)</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <input 
                        type="number" 
                        required
                        min="1"
                        value={expenseAmount}
                        onChange={(e) => setExpenseAmount(e.target.value)}
                        placeholder="0"
                        className="w-full bg-muted/50 border border-border/50 rounded-2xl pl-10 pr-4 py-3 text-lg font-black focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        style={premiumFontStyle}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                      Nota (Opcional)
                    </label>
                    <div className="relative">
                      <div className="absolute top-3 left-4 pointer-events-none">
                        <AlignLeft className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <textarea 
                        value={expenseNote}
                        onChange={(e) => setExpenseNote(e.target.value)}
                        placeholder="Detalles adicionales..."
                        className="w-full bg-muted/50 border border-border/50 rounded-2xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none min-h-[80px]"
                      />
                    </div>
                  </div>
                </form>
              </div>
              <div className="p-6 border-t border-border/10 bg-card shrink-0 space-y-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
                <button 
                  type="submit" 
                  form="expenseForm"
                  disabled={isSubmitDisabled}
                  className="w-full h-14 bg-foreground text-background rounded-2xl font-black text-sm flex items-center justify-center disabled:opacity-50 shadow-xl active:scale-95 transition-transform"
                >
                  {isSubmitting ? "Guardando..." : "Guardar Gasto"}
                </button>
                {selectedExpense && (
                  <button 
                    type="button" 
                    onClick={(e) => handleDeleteExpense(selectedExpense.id, e)}
                    className={cn(
                      "w-full h-14 rounded-2xl font-bold text-sm flex items-center justify-center transition-all",
                      isConfirmingDelete 
                        ? "bg-red-500 text-white shadow-lg shadow-red-500/20 scale-[1.02]" 
                        : "bg-red-500/10 text-red-500 hover:bg-red-500/20 active:scale-95"
                    )}
                  >
                    {isConfirmingDelete ? "¿Estás segur@? (Toca de nuevo)" : "Eliminar Gasto"}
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
