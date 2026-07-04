"use client";

import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Receipt,
  Plus,
  Trash2,
  Settings,
  ChevronLeft,
  ChevronRight,
  Calendar,
  DollarSign,
  X,
  Check,
  RefreshCw,
  TrendingDown,
  Info
} from "lucide-react";
import { useSettings } from "@/app/contexts/SettingsContext";
import { getCurrentUser } from "@/lib/auth";
import {
  Expense,
  subscribeToExpenses,
  subscribeToExpenseCategories,
  createExpense,
  deleteExpense,
  updateExpenseCategories,
} from "@/lib/expenses";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export default function GastosPage() {
  const { theme } = useSettings();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Date selection
  const [currentDate, setCurrentDate] = useState(() => new Date());
  
  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  
  // Form states
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  });
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringDay, setRecurringDay] = useState(() => new Date().getDate());
  
  // Category CRUD state
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCategoryIndex, setEditingCategoryIndex] = useState<number | null>(null);
  const [editingCategoryValue, setEditingCategoryValue] = useState("");
  
  // Action status feedback
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const uid = useMemo(() => getCurrentUser()?.uid, []);

  // 1. Subscribe to Firestore data
  useEffect(() => {
    if (!uid) return;
    
    setIsLoading(true);
    
    const unsubscribeExpenses = subscribeToExpenses(
      uid,
      (fetchedExpenses) => {
        setExpenses(fetchedExpenses);
        setIsLoading(false);
      },
      (err) => console.error("Error loading expenses:", err)
    );

    const unsubscribeCategories = subscribeToExpenseCategories(
      uid,
      (fetchedCategories) => {
        setCategories(fetchedCategories);
      },
      (err) => console.error("Error loading categories:", err)
    );

    return () => {
      unsubscribeExpenses();
      unsubscribeCategories();
    };
  }, [uid]);

  // 2. Automatically select default category when modal opens or categories change
  useEffect(() => {
    if (categories.length > 0 && !category) {
      setCategory(categories[0]);
    }
  }, [categories, category]);

  // 3. Auto-apply recurring expenses logic
  // Automatically runs when expenses or date changes. Checks if any recurring expense from previous months 
  // needs to be instantiated for the current month.
  useEffect(() => {
    if (!uid || expenses.length === 0 || isLoading) return;

    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth(); // 0-11
    
    // Find all expenses marked as recurring
    const recurringTemplates = expenses.filter(e => e.isRecurring);
    
    // For each template, check if a copy already exists for the *selected* month/year
    recurringTemplates.forEach(async (template) => {
      const templateDay = template.recurringDay || 1;
      
      // Look for a copy of this recurring expense in the target month
      const alreadyCreated = expenses.some(e => {
        const eDate = new Date(e.date + "T00:00:00");
        return (
          e.description === template.description &&
          e.amount === template.amount &&
          e.category === template.category &&
          eDate.getFullYear() === currentYear &&
          eDate.getMonth() === currentMonth &&
          !e.isRecurring // The instance is NOT the recurring template itself
        );
      });

      // If not created, and the date has reached or passed the recurring day of the target month
      const today = new Date();
      const isTargetMonthOrPast = (today.getFullYear() > currentYear) || 
                                  (today.getFullYear() === currentYear && today.getMonth() >= currentMonth);
      const isDayReached = today.getDate() >= templateDay || isTargetMonthOrPast;

      if (!alreadyCreated && isTargetMonthOrPast && isDayReached) {
        // Create the instance!
        const instMonth = String(currentMonth + 1).padStart(2, '0');
        const instDay = String(templateDay).padStart(2, '0');
        const instanceDateStr = `${currentYear}-${instMonth}-${instDay}`;

        try {
          await createExpense(uid, {
            amount: template.amount,
            category: template.category,
            description: template.description,
            date: instanceDateStr,
            isRecurring: false, // Instances are one-offs
          });
          console.log(`Auto-created recurring expense: ${template.description}`);
        } catch (error) {
          console.error("Error auto-creating recurring expense instance:", error);
        }
      }
    });
  }, [expenses, currentDate, uid, isLoading]);

  // Date Nav Helpers
  const handlePrevMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleCurrentMonth = () => {
    setCurrentDate(new Date());
  };

  // Month Display Name
  const monthLabel = useMemo(() => {
    return currentDate.toLocaleString("es-CL", { month: "long", year: "numeric" });
  }, [currentDate]);

  // Filtered expenses for selected month
  const monthlyExpenses = useMemo(() => {
    const targetYear = currentDate.getFullYear();
    const targetMonth = currentDate.getMonth();

    return expenses.filter(e => {
      // e.date is YYYY-MM-DD
      const dateObj = new Date(e.date + "T00:00:00");
      return dateObj.getFullYear() === targetYear && dateObj.getMonth() === targetMonth;
    });
  }, [expenses, currentDate]);

  // Calculations
  const totalSpent = useMemo(() => {
    return monthlyExpenses.reduce((acc, curr) => acc + curr.amount, 0);
  }, [monthlyExpenses]);

  // Category breakdown for charts
  const categorySummary = useMemo(() => {
    const summary: Record<string, number> = {};
    
    // Initialize all categories with 0 to show even unused ones in list
    categories.forEach(cat => {
      summary[cat] = 0;
    });

    monthlyExpenses.forEach(e => {
      const cat = e.category || "Otros";
      summary[cat] = (summary[cat] || 0) + e.amount;
    });

    return Object.entries(summary)
      .map(([name, amount]) => ({
        name,
        amount,
        percent: totalSpent > 0 ? (amount / totalSpent) * 100 : 0
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [monthlyExpenses, categories, totalSpent]);

  const topCategory = useMemo(() => {
    if (categorySummary.length === 0 || totalSpent === 0) return "Ninguno";
    return categorySummary[0].name;
  }, [categorySummary, totalSpent]);

  // Group monthly expenses by day
  const groupedExpensesByDay = useMemo(() => {
    const groups: Record<string, Expense[]> = {};
    monthlyExpenses.forEach(e => {
      if (!groups[e.date]) {
        groups[e.date] = [];
      }
      groups[e.date].push(e);
    });

    // Sort dates descending
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [monthlyExpenses]);

  // Create Gasto
  const handleAddExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;

    const parsedAmount = parseFloat(amount.replace(/[^0-9]/g, ""));
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      alert("Por favor ingresa un monto válido.");
      return;
    }

    if (!description.trim()) {
      alert("Por favor escribe una descripción.");
      return;
    }

    setIsSubmitting(true);
    try {
      await createExpense(uid, {
        amount: parsedAmount,
        category: category || categories[0] || "Otros",
        description: description.trim(),
        date,
        isRecurring,
        recurringDay: isRecurring ? recurringDay : undefined
      });

      // Clear form
      setAmount("");
      setDescription("");
      setIsRecurring(false);
      
      setSuccessMessage("Gasto agregado con éxito!");
      setTimeout(() => {
        setSuccessMessage("");
        setIsAddOpen(false);
      }, 1500);
    } catch (error) {
      console.error("Error saving expense:", error);
      alert("Hubo un error al guardar el gasto.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Gasto
  const handleDeleteExpenseClick = async (expenseId: string) => {
    if (!uid) return;
    if (window.confirm("¿Seguro que deseas eliminar este gasto?")) {
      try {
        await deleteExpense(uid, expenseId);
      } catch (error) {
        console.error("Error deleting expense:", error);
        alert("Error al eliminar el gasto.");
      }
    }
  };

  // Categories CRUD methods
  const handleAddCategory = async () => {
    if (!uid || !newCategoryName.trim()) return;
    if (categories.includes(newCategoryName.trim())) {
      alert("La categoría ya existe.");
      return;
    }

    const updated = [...categories, newCategoryName.trim()];
    try {
      await updateExpenseCategories(uid, updated);
      setNewCategoryName("");
    } catch (error) {
      console.error("Error adding category:", error);
    }
  };

  const handleEditCategory = async (index: number) => {
    if (!uid || !editingCategoryValue.trim()) return;
    if (categories.includes(editingCategoryValue.trim()) && categories[index] !== editingCategoryValue.trim()) {
      alert("La categoría ya existe.");
      return;
    }

    const oldName = categories[index];
    const newName = editingCategoryValue.trim();
    const updated = [...categories];
    updated[index] = newName;

    try {
      await updateExpenseCategories(uid, updated);
      
      // Optional: Migrate all expenses of the old category to the new one in Firestore
      const expensesToUpdate = expenses.filter(e => e.category === oldName);
      // Execute local/remote updates
      expensesToUpdate.forEach(async (exp) => {
        const { updateExpense } = await import("@/lib/expenses");
        await updateExpense(uid, exp.id, { category: newName });
      });

      setEditingCategoryIndex(null);
      setEditingCategoryValue("");
    } catch (error) {
      console.error("Error editing category:", error);
    }
  };

  const handleDeleteCategory = async (index: number) => {
    if (!uid) return;
    const catToDelete = categories[index];

    if (categories.length <= 1) {
      alert("Debes tener al menos una categoría.");
      return;
    }

    if (window.confirm(`¿Seguro que deseas eliminar la categoría "${catToDelete}"? Los gastos existentes de esta categoría se moverán a "Otros".`)) {
      const updated = categories.filter((_, i) => i !== index);
      try {
        await updateExpenseCategories(uid, updated);

        // Migrate expenses of deleted category to "Otros"
        const expensesToMigrate = expenses.filter(e => e.category === catToDelete);
        expensesToMigrate.forEach(async (exp) => {
          const { updateExpense } = await import("@/lib/expenses");
          await updateExpense(uid, exp.id, { category: "Otros" });
        });
      } catch (error) {
        console.error("Error deleting category:", error);
      }
    }
  };

  // Preset Colors for Category Bars
  const colors = [
    "bg-primary",
    "bg-emerald-500",
    "bg-amber-500",
    "bg-rose-500",
    "bg-cyan-500",
    "bg-purple-500",
    "bg-indigo-500",
  ];

  return (
    <div className="relative z-10 w-full min-h-screen px-4 lg:px-8 pb-20" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
      <div className="max-w-[1200px] mx-auto space-y-6">
        
        {/* HEADER SECTION */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card/30 backdrop-blur-xl border border-border/40 p-6 rounded-[2.5rem] relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-48 h-48 bg-primary/10 blur-[80px] rounded-full pointer-events-none" />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter" style={premiumFontStyle}>Mis Gastos</h1>
              <p className="text-xs text-muted-foreground/80">Controla tus finanzas personales y gastos recurrentes en CLP.</p>
            </div>
          </div>
          
          {/* Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCategoriesOpen(true)}
              className="px-4 py-3 rounded-2xl border border-border/40 bg-card/50 hover:bg-muted font-black text-xs uppercase tracking-widest flex items-center gap-2 transition-all active:scale-95 text-foreground cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              Categorías
            </button>
            <button
              onClick={() => setIsAddOpen(true)}
              className="px-5 py-3 rounded-2xl bg-foreground text-background hover:bg-foreground/90 font-black text-xs uppercase tracking-widest flex items-center gap-2 transition-all active:scale-95 cursor-pointer shadow-lg shadow-foreground/10"
            >
              <Plus className="w-4 h-4" />
              Añadir Gasto
            </button>
          </div>
        </section>

        {/* MONTH SELECTOR BAR */}
        <section className="flex items-center justify-between bg-card/20 backdrop-blur-xl border border-border/40 p-3 rounded-3xl">
          <button
            onClick={handlePrevMonth}
            className="w-10 h-10 rounded-xl hover:bg-muted flex items-center justify-center text-foreground transition-all cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3 cursor-pointer" onClick={handleCurrentMonth}>
            <span className="font-black text-sm capitalize select-none" style={premiumFontStyle}>{monthLabel}</span>
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          </div>
          <button
            onClick={handleNextMonth}
            className="w-10 h-10 rounded-xl hover:bg-muted flex items-center justify-center text-foreground transition-all cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </section>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center min-h-[400px] bg-card/20 backdrop-blur-xl rounded-[2.5rem] border border-border/40">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
            <p className="text-xs font-black uppercase tracking-widest text-muted-foreground/60 mt-4" style={premiumFontStyle}>Cargando Finanzas...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* LEFT COLUMN: Summary Cards & Categories breakdown */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* BENTO STATS */}
              <div className="grid grid-cols-2 gap-4">
                
                {/* Total Spent */}
                <div className="col-span-2 bg-foreground text-background p-6 rounded-[2rem] flex flex-col justify-between min-h-[150px] relative overflow-hidden">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-60">Total Gastado</span>
                    <h2 className="text-3xl lg:text-4xl font-black mt-2 tracking-tight" style={premiumFontStyle}>
                      ${totalSpent.toLocaleString("es-CL")}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5 opacity-80 text-xs">
                    <TrendingDown className="w-4 h-4 text-emerald-400" />
                    <span>Gastos de este mes</span>
                  </div>
                  <DollarSign className="absolute -right-8 -bottom-8 w-32 h-32 opacity-10 rotate-12 pointer-events-none" />
                </div>

                {/* Total Counts */}
                <div className="bg-card/20 backdrop-blur-xl border border-border/40 p-5 rounded-[2rem] flex flex-col justify-between min-h-[120px]">
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Transacciones</span>
                  <div className="mt-4">
                    <p className="text-2xl font-black" style={premiumFontStyle}>{monthlyExpenses.length}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">Registros en el mes</p>
                  </div>
                </div>

                {/* Top Category */}
                <div className="bg-card/20 backdrop-blur-xl border border-border/40 p-5 rounded-[2rem] flex flex-col justify-between min-h-[120px]">
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Mayor Rubro</span>
                  <div className="mt-4">
                    <p className="text-lg font-black truncate max-w-[120px]" style={premiumFontStyle}>{topCategory}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">Categoría más activa</p>
                  </div>
                </div>

              </div>

              {/* CATEGORIES PROGRESS BLOCK */}
              <div className="bg-card/30 backdrop-blur-xl border border-border/40 p-6 rounded-[2.5rem] space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black uppercase tracking-widest text-muted-foreground" style={premiumFontStyle}>Desglose por Categoría</h3>
                  <span className="text-xs text-muted-foreground font-black" style={premiumFontStyle}>% Del Total</span>
                </div>
                
                {totalSpent === 0 ? (
                  <div className="text-center py-8 text-muted-foreground/40 text-xs">
                    <Info className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    Sin datos de gastos este mes
                  </div>
                ) : (
                  <div className="space-y-4">
                    {categorySummary.map(({ name, amount, percent }, i) => {
                      if (amount === 0) return null;
                      const barColor = colors[i % colors.length];
                      
                      return (
                        <div key={name} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-black">
                            <span className="text-foreground">{name}</span>
                            <div className="space-x-1.5">
                              <span className="text-foreground">${amount.toLocaleString("es-CL")}</span>
                              <span className="text-muted-foreground/50">({Math.round(percent)}%)</span>
                            </div>
                          </div>
                          <div className="h-2 w-full bg-muted/40 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${percent}%` }}
                              transition={{ duration: 0.8, ease: "easeOut" }}
                              className={`h-full ${barColor} rounded-full`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>

            {/* RIGHT COLUMN: Expenses list grouped by day */}
            <div className="lg:col-span-7 space-y-6">
              
              {groupedExpensesByDay.length === 0 ? (
                <div className="flex flex-col items-center justify-center min-h-[350px] bg-card/20 backdrop-blur-xl rounded-[2.5rem] border border-border/40 text-center p-8">
                  <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                    <Receipt className="w-8 h-8 text-muted-foreground/60" />
                  </div>
                  <h3 className="text-lg font-black text-foreground" style={premiumFontStyle}>Sin gastos registrados</h3>
                  <p className="text-xs text-muted-foreground mt-2 max-w-sm">No has ingresado ningún gasto para {monthLabel}. Presiona "Añadir Gasto" para empezar a registrar.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {groupedExpensesByDay.map(([dateStr, dayExpenses]) => {
                    const parsedDate = new Date(dateStr + "T00:00:00");
                    const dateLabel = parsedDate.toLocaleDateString("es-CL", {
                      weekday: "long",
                      day: "numeric"
                    });
                    
                    const dayTotal = dayExpenses.reduce((sum, e) => sum + e.amount, 0);

                    return (
                      <div key={dateStr} className="space-y-2">
                        {/* Day Header */}
                        <div className="flex items-center justify-between px-4">
                          <span className="text-xs font-black capitalize text-muted-foreground" style={premiumFontStyle}>
                            {dateLabel}
                          </span>
                          <span className="text-xs font-black text-muted-foreground/80" style={premiumFontStyle}>
                            Total: ${dayTotal.toLocaleString("es-CL")}
                          </span>
                        </div>

                        {/* Day Cards */}
                        <div className="space-y-2">
                          {dayExpenses.map((exp) => (
                            <motion.div
                              layout
                              key={exp.id}
                              className="group bg-card/30 backdrop-blur-2xl border border-border/40 p-4 rounded-3xl flex items-center justify-between gap-4 transition-all duration-200 hover:bg-card/50"
                            >
                              <div className="flex items-center gap-4 min-w-0">
                                <div className="p-3 bg-muted/40 text-foreground rounded-2xl shrink-0">
                                  {exp.isRecurring ? <RefreshCw className="w-4 h-4 text-primary animate-spin-slow" /> : <Receipt className="w-4 h-4 text-muted-foreground" />}
                                </div>
                                <div className="min-w-0">
                                  <h4 className="text-sm font-black text-foreground truncate max-w-[200px] md:max-w-md" style={premiumFontStyle}>
                                    {exp.description}
                                  </h4>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <span className="text-[10px] font-black uppercase text-primary/70">{exp.category}</span>
                                    {exp.isRecurring && (
                                      <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-primary/10 text-primary rounded-full">Recurrente</span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                <span className="text-sm font-black text-foreground" style={premiumFontStyle}>
                                  -${exp.amount.toLocaleString("es-CL")}
                                </span>
                                <button
                                  onClick={() => handleDeleteExpenseClick(exp.id)}
                                  className="w-8 h-8 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/20 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

            </div>

          </div>
        )}

      </div>

      {/* ADD EXPENSE MODAL */}
      <AnimatePresence>
        {isAddOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            
            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="relative w-full max-w-md bg-card border border-border/40 rounded-[2.5rem] shadow-2xl p-6 lg:p-8 space-y-6 overflow-hidden z-10 text-foreground"
            >
              <button
                onClick={() => setIsAddOpen(false)}
                className="absolute top-5 right-5 w-8 h-8 rounded-full bg-muted/40 hover:bg-muted flex items-center justify-center text-muted-foreground transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <h3 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Registrar Gasto</h3>
                <p className="text-xs text-muted-foreground">Añade los detalles del egreso a continuación.</p>
              </div>

              {successMessage ? (
                <div className="flex flex-col items-center justify-center py-10 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-500">
                    <Check className="w-6 h-6 animate-bounce" />
                  </div>
                  <p className="text-sm font-black text-green-500" style={premiumFontStyle}>{successMessage}</p>
                </div>
              ) : (
                <form onSubmit={handleAddExpenseSubmit} className="space-y-4">
                  {/* Amount Input */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Monto (CLP)</label>
                    <div className="relative group">
                      <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/40 group-focus-within:text-primary transition-colors" />
                      <input
                        type="text"
                        required
                        value={amount}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^0-9]/g, "");
                          setAmount(val ? parseInt(val, 10).toLocaleString("es-CL") : "");
                        }}
                        className="w-full bg-muted/20 border-none rounded-2xl pl-12 pr-4 py-4 text-lg font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground/25"
                        placeholder="Monto gastado"
                        style={premiumFontStyle}
                      />
                    </div>
                  </div>

                  {/* Description Input */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Descripción</label>
                    <input
                      type="text"
                      required
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full bg-muted/20 border-none rounded-2xl px-4 py-4 text-sm font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground/25"
                      placeholder="Ej: Panadería la esquina"
                      style={premiumFontStyle}
                    />
                  </div>

                  {/* Category Selector */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Categoría</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-muted/20 border-none rounded-2xl px-4 py-4 text-sm font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all text-foreground"
                      style={premiumFontStyle}
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Date Input */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Fecha</label>
                    <div className="relative group">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40 group-focus-within:text-primary transition-colors" />
                      <input
                        type="date"
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full bg-muted/20 border-none rounded-2xl pl-12 pr-4 py-4 text-sm font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all text-foreground"
                        style={premiumFontStyle}
                      />
                    </div>
                  </div>

                  {/* Recurring Check */}
                  <div className="p-4 rounded-2xl bg-muted/10 border border-border/40 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs font-black" style={premiumFontStyle}>¿Gasto Recurrente?</p>
                          <p className="text-[10px] text-muted-foreground">Se auto-creará todos los meses.</p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={isRecurring}
                        onChange={(e) => setIsRecurring(e.target.checked)}
                        className="w-4 h-4 text-primary bg-muted rounded border-border focus:ring-primary/20"
                      />
                    </div>

                    {isRecurring && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-1.5 pt-2 border-t border-border/20"
                      >
                        <label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Día de cobro mensual (1-31)</label>
                        <input
                          type="number"
                          min={1}
                          max={31}
                          value={recurringDay}
                          onChange={(e) => setRecurringDay(parseInt(e.target.value, 10) || 1)}
                          className="w-full bg-muted/20 border-none rounded-xl px-3 py-2 text-xs font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all text-foreground"
                          style={premiumFontStyle}
                        />
                      </motion.div>
                    )}
                  </div>

                  {/* Submit button */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-14 bg-foreground text-background rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50 cursor-pointer shadow-lg shadow-foreground/15 mt-6"
                  >
                    {isSubmitting ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-background" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        Guardar Gasto
                      </>
                    )}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CATEGORIES MANAGEMENT MODAL */}
      <AnimatePresence>
        {isCategoriesOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCategoriesOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            
            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="relative w-full max-w-md bg-card border border-border/40 rounded-[2.5rem] shadow-2xl p-6 lg:p-8 space-y-6 overflow-hidden z-10 text-foreground"
            >
              <button
                onClick={() => setIsCategoriesOpen(false)}
                className="absolute top-5 right-5 w-8 h-8 rounded-full bg-muted/40 hover:bg-muted flex items-center justify-center text-muted-foreground transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <h3 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Mis Categorías</h3>
                <p className="text-xs text-muted-foreground">Administra las etiquetas personalizadas para tus gastos.</p>
              </div>

              {/* Add New Category Form */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Nueva categoría..."
                  className="flex-1 bg-muted/20 border-none rounded-xl px-4 py-3 text-xs font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all text-foreground"
                  style={premiumFontStyle}
                />
                <button
                  onClick={handleAddCategory}
                  className="px-4 py-3 rounded-xl bg-foreground text-background font-black text-xs uppercase tracking-widest hover:bg-foreground/90 transition-all cursor-pointer shrink-0"
                >
                  Agregar
                </button>
              </div>

              {/* Categories list */}
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {categories.map((cat, index) => (
                  <div
                    key={cat}
                    className="p-3 rounded-2xl bg-muted/10 border border-border/25 flex items-center justify-between gap-3 text-xs font-black"
                  >
                    {editingCategoryIndex === index ? (
                      <input
                        type="text"
                        value={editingCategoryValue}
                        onChange={(e) => setEditingCategoryValue(e.target.value)}
                        className="flex-1 bg-background border border-border/50 rounded-lg px-2 py-1 outline-none font-black text-foreground"
                        style={premiumFontStyle}
                        autoFocus
                      />
                    ) : (
                      <span style={premiumFontStyle}>{cat}</span>
                    )}

                    <div className="flex items-center gap-1 shrink-0">
                      {editingCategoryIndex === index ? (
                        <>
                          <button
                            onClick={() => handleEditCategory(index)}
                            className="w-7 h-7 rounded-lg bg-green-500/10 text-green-500 flex items-center justify-center hover:bg-green-500/20 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingCategoryIndex(null)}
                            className="w-7 h-7 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-500/20 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => {
                              setEditingCategoryIndex(index);
                              setEditingCategoryValue(cat);
                            }}
                            className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 cursor-pointer"
                          >
                            <Settings className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteCategory(index)}
                            className="w-7 h-7 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-500/20 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setIsCategoriesOpen(false)}
                  className="w-full py-3 bg-muted/40 hover:bg-muted text-foreground font-black text-xs uppercase tracking-widest rounded-xl transition-all cursor-pointer"
                >
                  Cerrar
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
