"use client";

import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calculator,
  Plus,
  Trash2,
  Settings,
  X,
  Check,
  Search,
  Grid,
  List,
  Edit3,
  Package,
  Info
} from "lucide-react";
import { onAuthStateChange } from "@/lib/auth";
import {
  ProductDefinition,
  subscribeToProducts,
  subscribeToProductCategories,
  createProduct,
  updateProduct,
  deleteProduct,
  updateProductCategories,
} from "@/lib/products";
import { ConfirmationModal } from "@/app/components/ConfirmationModal";
import { cn } from "@/lib/utils";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export default function CalculadoraPage() {
  const [products, setProducts] = useState<ProductDefinition[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todas");

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [calcProduct, setCalcProduct] = useState<ProductDefinition | null>(null);
  const [editingProduct, setEditingProduct] = useState<ProductDefinition | null>(null);

  // Add/Edit Form State
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("");
  const [unitsPerBox, setUnitsPerBox] = useState("12");
  const [boxesPerPallet, setBoxesPerPallet] = useState("64");
  const [palletsPerTruck, setPalletsPerTruck] = useState("33");
  const [unitPrice, setUnitPrice] = useState("");

  // Category Edit State
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCategoryIndex, setEditingCategoryIndex] = useState<number | null>(null);
  const [editingCategoryValue, setEditingCategoryValue] = useState("");

  // Calculator Modal State
  const [calcQuantity, setCalcQuantity] = useState("1");
  const [calcLevel, setCalcLevel] = useState<"unit" | "box" | "pallet" | "truck">("box");
  const [calcDiscount, setCalcDiscount] = useState(0); // discount percent

  // Submit Feedback
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  // Confirmation Modals State
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [categoryToDeleteIndex, setCategoryToDeleteIndex] = useState<number | null>(null);

  const [uid, setUid] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChange((user) => {
      setUid(user?.uid || null);
    });
    return () => unsubscribe();
  }, []);

  // 1. Subscribe to Firestore products and categories
  useEffect(() => {
    if (!uid) return;

    const unsubscribeProducts = subscribeToProducts(
      uid,
      (fetchedProducts) => {
        setProducts(fetchedProducts);
        setIsLoading(false);
      },
      (err) => console.error("Error loading products:", err)
    );

    const unsubscribeCategories = subscribeToProductCategories(
      uid,
      (fetchedCategories) => {
        setCategories(fetchedCategories);
        setCategory(prev => {
          if (fetchedCategories.length > 0 && !prev) {
            return fetchedCategories[0];
          }
          return prev;
        });
      },
      (err) => console.error("Error loading categories:", err)
    );

    return () => {
      unsubscribeProducts();
      unsubscribeCategories();
    };
  }, [uid]);

  // Handle opening modal for editing
  const handleOpenEdit = (product: ProductDefinition) => {
    setEditingProduct(product);
    setName(product.name);
    setSku(product.sku || "");
    setCategory(product.category);
    setUnitsPerBox(product.packaging.unitsPerBox.toString());
    setBoxesPerPallet(product.packaging.boxesPerPallet.toString());
    setPalletsPerTruck(product.packaging.palletsPerTruck.toString());
    setUnitPrice(product.pricing.unitPrice.toString());
    setIsAddOpen(true);
  };

  // Reset form when opening modal for adding
  const handleOpenAdd = () => {
    setEditingProduct(null);
    setName("");
    setSku("");
    setCategory(categories[0] || "");
    setUnitsPerBox("12");
    setBoxesPerPallet("64");
    setPalletsPerTruck("33");
    setUnitPrice("");
    setIsAddOpen(true);
  };

  // Form Calculations (Live Preview)
  const formCalculations = useMemo(() => {
    const uBox = parseInt(unitsPerBox, 10) || 0;
    const bPal = parseInt(boxesPerPallet, 10) || 0;
    const pTru = parseInt(palletsPerTruck, 10) || 0;
    const uPri = parseFloat(unitPrice.replace(/[^0-9]/g, "")) || 0;

    const unitsPerPallet = uBox * bPal;
    const unitsPerTruck = unitsPerPallet * pTru;
    const boxesPerTruck = bPal * pTru;

    const boxPrice = uPri * uBox;
    const palletPrice = uPri * unitsPerPallet;
    const truckPrice = uPri * unitsPerTruck;

    return {
      packaging: {
        unitsPerBox: uBox,
        boxesPerPallet: bPal,
        palletsPerTruck: pTru,
        unitsPerPallet,
        unitsPerTruck,
        boxesPerTruck
      },
      pricing: {
        unitPrice: uPri,
        boxPrice,
        palletPrice,
        truckPrice
      }
    };
  }, [unitsPerBox, boxesPerPallet, palletsPerTruck, unitPrice]);

  // Submit form (Create / Update)
  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;

    if (!name.trim()) {
      alert("Por favor ingresa un nombre para el producto.");
      return;
    }

    const { packaging, pricing } = formCalculations;
    if (packaging.unitsPerBox <= 0 || packaging.boxesPerPallet <= 0 || packaging.palletsPerTruck <= 0) {
      alert("Las cantidades de empaque deben ser mayores a 0.");
      return;
    }

    if (pricing.unitPrice <= 0) {
      alert("El precio unitario debe ser mayor a 0.");
      return;
    }

    setIsSubmitting(true);
    try {
      const productPayload = {
        name: name.trim(),
        sku: sku.trim() || undefined,
        category: category || categories[0] || "Otros",
        packaging,
        pricing,
        isActive: true
      };

      if (editingProduct) {
        await updateProduct(uid, editingProduct.id, productPayload);
        setSuccessMessage("Producto actualizado con éxito!");
      } else {
        await createProduct(uid, productPayload);
        setSuccessMessage("Producto creado con éxito!");
      }

      setTimeout(() => {
        setSuccessMessage("");
        setIsAddOpen(false);
        setEditingProduct(null);
      }, 1500);
    } catch (error) {
      console.error("Error saving product:", error);
      alert("Hubo un error al guardar el producto.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Product
  const handleDeleteProduct = (id: string) => {
    setProductToDelete(id);
  };

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (p.sku && p.sku.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = selectedCategory === "Todas" || p.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, selectedCategory]);

  // Calculator calculations
  const calculatorResults = useMemo(() => {
    if (!calcProduct) return null;
    const qty = parseFloat(calcQuantity) || 0;
    const pkg = calcProduct.packaging;
    const prc = calcProduct.pricing;

    let totalUnits = 0;

    switch (calcLevel) {
      case "unit":
        totalUnits = qty;
        break;
      case "box":
        totalUnits = qty * pkg.unitsPerBox;
        break;
      case "pallet":
        totalUnits = qty * pkg.unitsPerPallet;
        break;
      case "truck":
        totalUnits = qty * pkg.unitsPerTruck;
        break;
    }

    const totalBoxes = totalUnits / pkg.unitsPerBox;
    const totalPallets = totalUnits / pkg.unitsPerPallet;
    const totalTrucks = totalUnits / pkg.unitsPerTruck;
    const subtotal = totalUnits * prc.unitPrice;
    const discountAmount = Math.round(subtotal * (calcDiscount / 100));
    const totalPrice = subtotal - discountAmount;

    return {
      units: totalUnits,
      boxes: totalBoxes,
      pallets: totalPallets,
      trucks: totalTrucks,
      subtotal,
      discountAmount,
      totalPrice
    };
  }, [calcProduct, calcQuantity, calcLevel, calcDiscount]);

  // Categories CRUD methods
  const handleAddCategory = async () => {
    if (!uid || !newCategoryName.trim()) return;
    if (categories.includes(newCategoryName.trim())) {
      alert("La categoría ya existe.");
      return;
    }

    const updated = [...categories, newCategoryName.trim()];
    try {
      await updateProductCategories(uid, updated);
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
      await updateProductCategories(uid, updated);
      
      // Update all products in this category
      const productsToUpdate = products.filter(p => p.category === oldName);
      productsToUpdate.forEach(async (p) => {
        await updateProduct(uid, p.id, { category: newName });
      });

      setEditingCategoryIndex(null);
      setEditingCategoryValue("");
    } catch (error) {
      console.error("Error editing category:", error);
    }
  };

  const handleDeleteCategory = (index: number) => {
    if (categories.length <= 1) {
      alert("Debes tener al menos una categoría.");
      return;
    }
    setCategoryToDeleteIndex(index);
  };

  return (
    <div className="relative z-10 w-full min-h-screen px-4 lg:px-8 pb-20" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
      <div className="max-w-[1200px] mx-auto space-y-6">
        
        {/* HEADER SECTION */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card/30 backdrop-blur-xl border border-border/40 p-6 rounded-[2.5rem] relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-48 h-48 bg-primary/10 blur-[80px] rounded-full pointer-events-none" />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-500 shrink-0">
              <Calculator className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter" style={premiumFontStyle}>Calculadora de Producto</h1>
              <p className="text-xs text-muted-foreground/80">Gestiona envases y precios por unidad, caja, pallet y camión en CLP.</p>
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
              onClick={handleOpenAdd}
              className="px-5 py-3 rounded-2xl bg-foreground text-background hover:bg-foreground/90 font-black text-xs uppercase tracking-widest flex items-center gap-2 transition-all active:scale-95 cursor-pointer shadow-lg shadow-foreground/10"
            >
              <Plus className="w-4 h-4" />
              Nuevo Producto
            </button>
          </div>
        </section>

        {/* SEARCH AND FILTERS */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-card/20 backdrop-blur-xl border border-border/40 p-4 rounded-3xl">
          {/* Search bar */}
          <div className="md:col-span-6 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar producto o SKU..."
              className="w-full bg-muted/20 border-none rounded-2xl pl-11 pr-4 py-3 text-xs font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all text-foreground placeholder:text-muted-foreground/30"
              style={premiumFontStyle}
            />
          </div>

          {/* Category Filter */}
          <div className="md:col-span-4 select-none">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-muted/20 border-none rounded-2xl px-4 py-3 text-xs font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all text-foreground"
              style={premiumFontStyle}
            >
              <option value="Todas">Todas las categorías</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Layout mode switcher */}
          <div className="md:col-span-2 flex items-center justify-end gap-1 border-t md:border-t-0 md:border-l border-border/20 pt-3 md:pt-0 md:pl-4 shrink-0">
            <button
              onClick={() => setViewMode("grid")}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer ${viewMode === "grid" ? "bg-foreground text-background" : "hover:bg-muted text-muted-foreground"}`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer ${viewMode === "list" ? "bg-foreground text-background" : "hover:bg-muted text-muted-foreground"}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* PRODUCTS CATALOG DISPLAY */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center min-h-[400px] bg-card/20 backdrop-blur-xl rounded-[2.5rem] border border-border/40">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
            <p className="text-xs font-black uppercase tracking-widest text-muted-foreground/60 mt-4" style={premiumFontStyle}>Cargando Catálogo...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[350px] bg-card/20 backdrop-blur-xl rounded-[2.5rem] border border-border/40 text-center p-8">
            <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
              <Package className="w-8 h-8 text-muted-foreground/60" />
            </div>
            <h3 className="text-lg font-black text-foreground" style={premiumFontStyle}>No hay productos</h3>
            <p className="text-xs text-muted-foreground mt-2 max-w-sm">No encontramos productos en tu catálogo para los filtros seleccionados. Presiona &quot;Nuevo Producto&quot; para empezar.</p>
          </div>
        ) : viewMode === "grid" ? (
          /* Grid View Layout */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((prod) => (
              <motion.div
                layout
                key={prod.id}
                className="group relative bg-card/30 backdrop-blur-2xl border border-border/40 p-6 rounded-[2.5rem] space-y-6 hover:bg-card/50 transition-all duration-300 flex flex-col justify-between"
              >
                {/* Product Meta */}
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-primary/10 text-primary rounded-full">{prod.category}</span>
                      <h3 className="text-lg font-black text-foreground truncate mt-2 max-w-[200px]" style={premiumFontStyle}>
                        {prod.name}
                      </h3>
                      {prod.sku && <p className="text-[10px] text-muted-foreground/60 mt-0.5">SKU: {prod.sku}</p>}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 opacity-80 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleOpenEdit(prod)}
                        className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(prod.id)}
                        className="w-8 h-8 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-500/20 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Packing levels overview */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-muted/10 p-3 rounded-2xl border border-border/20">
                      <p className="text-[10px] text-muted-foreground">Unidad</p>
                      <p className="font-black text-foreground mt-1" style={premiumFontStyle}>
                        ${prod.pricing.unitPrice.toLocaleString("es-CL")}
                      </p>
                    </div>

                    <div className="bg-muted/10 p-3 rounded-2xl border border-border/20">
                      <p className="text-[10px] text-muted-foreground">Caja ({prod.packaging.unitsPerBox} und)</p>
                      <p className="font-black text-foreground mt-1" style={premiumFontStyle}>
                        ${prod.pricing.boxPrice.toLocaleString("es-CL")}
                      </p>
                    </div>

                    <div className="bg-muted/10 p-3 rounded-2xl border border-border/20">
                      <p className="text-[10px] text-muted-foreground">Pallet ({prod.packaging.boxesPerPallet} cajas)</p>
                      <p className="font-black text-foreground mt-1" style={premiumFontStyle}>
                        ${prod.pricing.palletPrice.toLocaleString("es-CL")}
                      </p>
                    </div>

                    <div className="bg-muted/10 p-3 rounded-2xl border border-border/20">
                      <p className="text-[10px] text-muted-foreground">Camión ({prod.packaging.palletsPerTruck} pal)</p>
                      <p className="font-black text-foreground mt-1" style={premiumFontStyle}>
                        ${prod.pricing.truckPrice.toLocaleString("es-CL")}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Calculate trigger */}
                <button
                  onClick={() => {
                    setCalcProduct(prod);
                    setCalcQuantity("1");
                    setCalcLevel("box");
                    setCalcDiscount(0);
                  }}
                  className="w-full py-3.5 rounded-2xl bg-foreground text-background hover:bg-foreground/90 font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-md"
                >
                  <Calculator className="w-4 h-4" />
                  Calculadora Rápida
                </button>
              </motion.div>
            ))}
          </div>
        ) : (
          /* List View Layout */
          <div className="space-y-3">
            {filteredProducts.map((prod) => (
              <motion.div
                layout
                key={prod.id}
                className="group bg-card/30 backdrop-blur-2xl border border-border/40 p-4 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-card/50 transition-all duration-300"
              >
                {/* Meta details */}
                <div className="flex items-center gap-4 min-w-0 md:w-1/3">
                  <div className="p-3 bg-muted/40 text-foreground rounded-2xl shrink-0">
                    <Package className="w-5 h-5 text-indigo-500" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-foreground truncate" style={premiumFontStyle}>{prod.name}</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[9px] font-black uppercase text-primary/80">{prod.category}</span>
                      {prod.sku && <span className="text-[9px] text-muted-foreground/60">SKU: {prod.sku}</span>}
                    </div>
                  </div>
                </div>

                {/* Prices row */}
                <div className="grid grid-cols-4 gap-2 md:w-1/2 text-xs">
                  <div className="text-center md:text-left">
                    <p className="text-[9px] text-muted-foreground uppercase">Unidad</p>
                    <p className="font-black text-foreground mt-0.5" style={premiumFontStyle}>${prod.pricing.unitPrice.toLocaleString("es-CL")}</p>
                  </div>
                  <div className="text-center md:text-left">
                    <p className="text-[9px] text-muted-foreground uppercase">Caja ({prod.packaging.unitsPerBox})</p>
                    <p className="font-black text-foreground mt-0.5" style={premiumFontStyle}>${prod.pricing.boxPrice.toLocaleString("es-CL")}</p>
                  </div>
                  <div className="text-center md:text-left">
                    <p className="text-[9px] text-muted-foreground uppercase">Pallet ({prod.packaging.boxesPerPallet})</p>
                    <p className="font-black text-foreground mt-0.5" style={premiumFontStyle}>${prod.pricing.palletPrice.toLocaleString("es-CL")}</p>
                  </div>
                  <div className="text-center md:text-left">
                    <p className="text-[9px] text-muted-foreground uppercase">Camión ({prod.packaging.palletsPerTruck})</p>
                    <p className="font-black text-foreground mt-0.5" style={premiumFontStyle}>${prod.pricing.truckPrice.toLocaleString("es-CL")}</p>
                  </div>
                </div>

                {/* Controls and calculation */}
                <div className="flex items-center justify-end gap-2 shrink-0">
                  <button
                    onClick={() => {
                      setCalcProduct(prod);
                      setCalcQuantity("1");
                      setCalcLevel("box");
                      setCalcDiscount(0);
                    }}
                    className="w-10 h-10 rounded-xl bg-foreground text-background flex items-center justify-center hover:bg-foreground/90 transition-all active:scale-90 cursor-pointer shadow-sm"
                    title="Calculadora Rápida"
                  >
                    <Calculator className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-1 opacity-80 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleOpenEdit(prod)}
                      className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteProduct(prod.id)}
                      className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-500/20 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

      </div>

      {/* CREATE / UPDATE PRODUCT MODAL */}
      <AnimatePresence>
        {isAddOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsAddOpen(false);
                setEditingProduct(null);
              }}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />

            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="relative w-full max-w-2xl bg-card border border-border/40 rounded-[2.5rem] shadow-2xl p-6 lg:p-8 space-y-6 overflow-y-auto max-h-[90vh] z-10 text-foreground"
            >
              <button
                onClick={() => {
                  setIsAddOpen(false);
                  setEditingProduct(null);
                }}
                className="absolute top-5 right-5 w-8 h-8 rounded-full bg-muted/40 hover:bg-muted flex items-center justify-center text-muted-foreground transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <h3 className="text-xl font-black tracking-tight" style={premiumFontStyle}>
                  {editingProduct ? "Editar Producto" : "Nuevo Producto"}
                </h3>
                <p className="text-xs text-muted-foreground">Configura el empaque y los precios base del producto.</p>
              </div>

              {successMessage ? (
                <div className="flex flex-col items-center justify-center py-10 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-500">
                    <Check className="w-6 h-6 animate-bounce" />
                  </div>
                  <p className="text-sm font-black text-green-500" style={premiumFontStyle}>{successMessage}</p>
                </div>
              ) : (
                <form onSubmit={handleSubmitProduct} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* LEFT SIDE: Meta inputs */}
                  <div className="space-y-4">
                    {/* Name */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Nombre del Producto</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-muted/20 border-none rounded-2xl px-4 py-3.5 text-sm font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground/25"
                        placeholder="Ej: Leche Tetra Pak 1L"
                        style={premiumFontStyle}
                      />
                    </div>

                    {/* Category Selector */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Categoría</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full bg-muted/20 border-none rounded-2xl px-4 py-3.5 text-sm font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all text-foreground"
                        style={premiumFontStyle}
                      >
                        {categories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* SKU */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">SKU / Código (Opcional)</label>
                      <input
                        type="text"
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        className="w-full bg-muted/20 border-none rounded-2xl px-4 py-3.5 text-sm font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground/25"
                        placeholder="Ej: LCH-1L"
                        style={premiumFontStyle}
                      />
                    </div>

                    {/* Base Unit Price */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Precio Unitario Base (CLP)</label>
                      <div className="relative group">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-black text-muted-foreground/50">$</span>
                        <input
                          type="text"
                          required
                          value={unitPrice ? parseInt(unitPrice.replace(/[^0-9]/g, ""), 10).toLocaleString("es-CL") : ""}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9]/g, "");
                            setUnitPrice(val);
                          }}
                          className="w-full bg-muted/20 border-none rounded-2xl pl-8 pr-4 py-3.5 text-sm font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground/25"
                          placeholder="Monto por unidad"
                          style={premiumFontStyle}
                        />
                      </div>
                    </div>
                  </div>

                  {/* RIGHT SIDE: Packaging variables and preview */}
                  <div className="space-y-4">
                    {/* Packing Ratios */}
                    <div className="p-4 rounded-[2rem] bg-muted/10 border border-border/40 space-y-4">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1 border-b border-border/20 pb-2">Configuración de Cajas y Pallet</h4>
                      
                      <div className="grid grid-cols-3 gap-2">
                        <div className="space-y-1">
                          <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Und / Caja</label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={unitsPerBox}
                            onChange={(e) => setUnitsPerBox(e.target.value)}
                            className="w-full bg-muted/20 border-none rounded-xl px-2 py-2 text-xs font-black outline-none text-center text-foreground"
                            style={premiumFontStyle}
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Cajas / Pallet</label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={boxesPerPallet}
                            onChange={(e) => setBoxesPerPallet(e.target.value)}
                            className="w-full bg-muted/20 border-none rounded-xl px-2 py-2 text-xs font-black outline-none text-center text-foreground"
                            style={premiumFontStyle}
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Pal / Camión</label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={palletsPerTruck}
                            onChange={(e) => setPalletsPerTruck(e.target.value)}
                            className="w-full bg-muted/20 border-none rounded-xl px-2 py-2 text-xs font-black outline-none text-center text-foreground"
                            style={premiumFontStyle}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Pre-calculo Visual Preview */}
                    <div className="p-4 rounded-[2rem] bg-indigo-500/5 border border-indigo-500/10 space-y-3 text-xs">
                      <h4 className="text-[9px] font-black uppercase tracking-widest text-indigo-500 flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5" />
                        Preview de Conversiones
                      </h4>

                      <div className="space-y-2 text-[11px] font-medium text-foreground/80">
                        <div className="flex justify-between items-center">
                          <span>📦 1 Caja:</span>
                          <span className="font-black text-foreground">{formCalculations.packaging.unitsPerBox} unidades</span>
                          <span className="font-black text-foreground">${formCalculations.pricing.boxPrice.toLocaleString("es-CL")}</span>
                        </div>
                        <div className="flex justify-between items-center border-t border-border/10 pt-2">
                          <span>🥞 1 Pallet:</span>
                          <span className="font-black text-foreground">{formCalculations.packaging.unitsPerPallet} units ({formCalculations.packaging.boxesPerPallet} cajas)</span>
                          <span className="font-black text-foreground">${formCalculations.pricing.palletPrice.toLocaleString("es-CL")}</span>
                        </div>
                        <div className="flex justify-between items-center border-t border-border/10 pt-2">
                          <span>🚚 1 Camión:</span>
                          <span className="font-black text-foreground">{formCalculations.packaging.unitsPerTruck} units ({formCalculations.packaging.boxesPerTruck} cajas)</span>
                          <span className="font-black text-foreground">${formCalculations.pricing.truckPrice.toLocaleString("es-CL")}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Submit buttons */}
                  <div className="col-span-1 md:col-span-2 pt-4 flex gap-4 border-t border-border/20">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddOpen(false);
                        setEditingProduct(null);
                      }}
                      className="flex-1 py-4 bg-muted/40 hover:bg-muted text-foreground rounded-2xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 py-4 bg-foreground text-background hover:bg-foreground/90 font-black text-xs uppercase tracking-widest rounded-2xl transition-all active:scale-95 disabled:opacity-50 cursor-pointer shadow-lg"
                    >
                      {isSubmitting ? (
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-background mx-auto" />
                      ) : (
                        "Guardar Producto"
                      )}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CALCULATOR QUICK POPUP MODAL */}
      <AnimatePresence>
        {calcProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCalcProduct(null)}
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
                onClick={() => setCalcProduct(null)}
                className="absolute top-5 right-5 w-8 h-8 rounded-full bg-muted/40 hover:bg-muted flex items-center justify-center text-muted-foreground transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="space-y-1">
                <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-primary/10 text-primary rounded-full">{calcProduct.category}</span>
                <h3 className="text-xl font-black tracking-tight mt-2" style={premiumFontStyle}>
                  🧮 Calculadora Rápida
                </h3>
                <p className="text-xs text-muted-foreground">Producto: <strong className="text-foreground">{calcProduct.name}</strong></p>
              </div>

              {/* Calculator Panel Form */}
              <div className="space-y-4">
                <div className="grid grid-cols-12 gap-3">
                  {/* Quantity input */}
                  <div className="col-span-7 space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Cantidad</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={calcQuantity}
                      onChange={(e) => setCalcQuantity(e.target.value)}
                      className="w-full bg-muted/20 border-none rounded-2xl px-4 py-3.5 text-lg font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all text-foreground"
                      placeholder="Ej: 5"
                      style={premiumFontStyle}
                    />
                  </div>

                  {/* Level select */}
                  <div className="col-span-5 space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Unidad</label>
                    <select
                      value={calcLevel}
                      onChange={(e) => setCalcLevel(e.target.value as "unit" | "box" | "pallet" | "truck")}
                      className="w-full bg-muted/20 border-none rounded-2xl px-3 py-4 text-xs font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all text-foreground"
                      style={premiumFontStyle}
                    >
                      <option value="unit">Unidades</option>
                      <option value="box">Cajas</option>
                      <option value="pallet">Pallets</option>
                      <option value="truck">Camiones</option>
                    </select>
                  </div>
                </div>

                {/* DISCOUNT SELECTOR */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center px-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Descuento (%)</label>
                    <span className="text-xs font-black text-primary">{calcDiscount}%</span>
                  </div>
                  <div className="flex gap-1.5 items-center">
                    {[0, 5, 10, 15, 20].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setCalcDiscount(pct)}
                        className={cn(
                          "flex-1 py-2 text-xs font-black rounded-xl border transition-all active:scale-95 cursor-pointer",
                          calcDiscount === pct
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-muted/20 text-foreground border-border/20 hover:bg-muted/40"
                        )}
                      >
                        {pct}%
                      </button>
                    ))}
                    <div className="relative w-20 shrink-0">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={calcDiscount}
                        onChange={(e) => {
                          const val = Math.min(Math.max(parseInt(e.target.value, 10) || 0, 0), 100);
                          setCalcDiscount(val);
                        }}
                        className="w-full text-center bg-muted/20 border-none rounded-xl py-2 text-xs font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all text-foreground"
                        placeholder="Otro"
                        style={premiumFontStyle}
                      />
                    </div>
                  </div>
                </div>

                {/* CALCULATIONS RESULTS PANEL */}
                {calculatorResults && (
                  <div className="p-5 rounded-[2rem] bg-foreground text-background space-y-4 relative overflow-hidden">
                    <div className="relative z-10 space-y-2 border-b border-background/10 pb-3.5">
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-widest opacity-60">
                        <span>Subtotal:</span>
                        <span>${calculatorResults.subtotal.toLocaleString("es-CL")}</span>
                      </div>
                      
                      {calculatorResults.discountAmount > 0 && (
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-red-400">
                          <span>Descuento ({calcDiscount}%):</span>
                          <span>-${calculatorResults.discountAmount.toLocaleString("es-CL")}</span>
                        </div>
                      )}

                      <div className="flex justify-between items-baseline pt-1">
                        <span className="text-[10px] font-black uppercase tracking-widest opacity-80">Precio Final:</span>
                        <h4 className="text-3xl font-black" style={premiumFontStyle}>
                          ${calculatorResults.totalPrice.toLocaleString("es-CL")}
                        </h4>
                      </div>
                    </div>

                    <div className="relative z-10 space-y-2 text-xs font-medium opacity-90">
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-2">Equivalencias:</p>
                      
                      <div className="flex justify-between items-center">
                        <span>🥛 Unidades:</span>
                        <span className="font-black">{calculatorResults.units.toLocaleString("es-CL")} und</span>
                      </div>
                      
                      <div className="flex justify-between items-center border-t border-background/10 pt-2">
                        <span>📦 Cajas:</span>
                        <span className="font-black">
                          {calculatorResults.boxes.toLocaleString("es-CL", { maximumFractionDigits: 2 })} cajas
                        </span>
                      </div>

                      <div className="flex justify-between items-center border-t border-background/10 pt-2">
                        <span>🥞 Pallets:</span>
                        <span className="font-black">
                          {calculatorResults.pallets.toLocaleString("es-CL", { maximumFractionDigits: 3 })} pal
                        </span>
                      </div>

                      <div className="flex justify-between items-center border-t border-background/10 pt-2">
                        <span>🚚 Camiones:</span>
                        <span className="font-black">
                          {calculatorResults.trucks.toLocaleString("es-CL", { maximumFractionDigits: 4 })} camiones
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setCalcProduct(null)}
                  className="w-full py-3 bg-muted/40 hover:bg-muted text-foreground font-black text-xs uppercase tracking-widest rounded-xl transition-all cursor-pointer"
                >
                  Cerrar
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* PRODUCT CATEGORIES MANAGEMENT MODAL */}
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
                <h3 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Categorías de Catálogo</h3>
                <p className="text-xs text-muted-foreground">Administra las categorías de tus productos.</p>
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

      <ConfirmationModal
        isOpen={!!productToDelete}
        onClose={() => setProductToDelete(null)}
        onConfirm={async () => {
          if (!productToDelete || !uid) return;
          try {
            await deleteProduct(uid, productToDelete);
            setProductToDelete(null);
          } catch (error) {
            console.error("Error deleting product:", error);
            alert("Error al eliminar el producto.");
          }
        }}
        title="¿Eliminar producto?"
        description="¿Seguro que deseas eliminar este producto del catálogo?"
        confirmText="Eliminar"
        icon={Trash2}
        danger={true}
      />

      <ConfirmationModal
        isOpen={categoryToDeleteIndex !== null}
        onClose={() => setCategoryToDeleteIndex(null)}
        onConfirm={async () => {
          if (categoryToDeleteIndex === null || !uid) return;
          const index = categoryToDeleteIndex;
          const catToDelete = categories[index];
          const updated = categories.filter((_, i) => i !== index);
          try {
            await updateProductCategories(uid, updated);
            const productsToMigrate = products.filter(p => p.category === catToDelete);
            productsToMigrate.forEach(async (p) => {
              await updateProduct(uid, p.id, { category: "Otros" });
            });
            setCategoryToDeleteIndex(null);
          } catch (error) {
            console.error("Error deleting category:", error);
            alert("Error al eliminar la categoría.");
          }
        }}
        title="¿Eliminar categoría?"
        description={categoryToDeleteIndex !== null ? `¿Seguro que deseas eliminar la categoría "${categories[categoryToDeleteIndex]}"? Los productos existentes se moverán a "Otros".` : ""}
        confirmText="Eliminar"
        icon={Trash2}
        danger={true}
      />

    </div>
  );
}
