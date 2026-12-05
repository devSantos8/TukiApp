"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { KeyRound, Lock, Eye, EyeOff, ShieldCheck, AlertCircle, CheckCircle2 } from "lucide-react";
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useSettings } from "@/app/contexts/SettingsContext";
import { useToast } from "@/app/contexts/ToastContext";
import { IOSSpinner } from "@/app/components/IOSLoading";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

interface ChangePasswordModalProps {
  isOpenOverride?: boolean;
  onCloseOverride?: () => void;
}

export function ChangePasswordModal({ isOpenOverride, onCloseOverride }: ChangePasswordModalProps = {}) {
  const { mustChangePassword, setMustChangePassword, userName, setIsNavHidden } = useSettings();
  const { showToast } = useToast();

  const isModalOpen = isOpenOverride !== undefined ? isOpenOverride : mustChangePassword;
  const isForced = isOpenOverride === undefined && mustChangePassword;

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [requiresReauth, setRequiresReauth] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isModalOpen && isForced) {
      setIsNavHidden(true);
    }
  }, [isModalOpen, isForced, setIsNavHidden]);

  if (!isModalOpen) return null;

  const isLengthValid = newPassword.length >= 6;
  const isMatchValid = newPassword.length > 0 && newPassword === confirmPassword;
  const isValid = isLengthValid && isMatchValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!isLengthValid) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    if (!isMatchValid) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setIsSubmitting(true);

    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error("No hay usuario autenticado.");
      }

      if (requiresReauth) {
        if (!currentPassword) {
          setError("Por favor ingresa tu contraseña actual.");
          setIsSubmitting(false);
          return;
        }
        const credential = EmailAuthProvider.credential(user.email || "", currentPassword);
        await reauthenticateWithCredential(user, credential);
      }

      await updatePassword(user, newPassword);

      if (isForced) {
        await setMustChangePassword(false);
      }

      showToast("Contraseña actualizada exitosamente.");
      setNewPassword("");
      setConfirmPassword("");
      setCurrentPassword("");
      setRequiresReauth(false);

      if (onCloseOverride) {
        onCloseOverride();
      }
    } catch (err: unknown) {
      console.error("Error al actualizar contraseña:", err);
      const firebaseError = err as { code?: string; message?: string };
      if (firebaseError.code === "auth/requires-recent-login" || firebaseError.message?.includes("requires-recent-login")) {
        setRequiresReauth(true);
        setError("Por razones de seguridad, ingresa tu contraseña actual para reautenticar.");
      } else if (firebaseError.code === "auth/wrong-password") {
        setError("La contraseña actual es incorrecta.");
      } else if (firebaseError.code === "auth/weak-password") {
        setError("La contraseña debe tener al menos 6 caracteres.");
      } else {
        setError(firebaseError.message || "Error al actualizar la contraseña.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
      >
        <motion.div
          initial={{ scale: 0.9, y: 20, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.9, y: 20, opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 250 }}
          className="w-full max-w-md bg-card border border-border/40 rounded-[2.5rem] p-6 lg:p-8 shadow-2xl space-y-6 relative overflow-hidden"
        >
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-3xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto shadow-sm border border-indigo-500/20">
              <KeyRound className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-black tracking-tight text-foreground" style={premiumFontStyle}>
              Actualiza tu Contraseña
            </h2>
            <p className="text-xs font-medium text-muted-foreground">
              {isForced
                ? `Hola ${userName || "Usuario"}, por seguridad debes cambiar tu contraseña inicial antes de ingresar.`
                : "Ingresa tu nueva contraseña para mantener tu cuenta segura."}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 flex items-start gap-3 text-xs font-bold"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </motion.div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {requiresReauth && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                  Contraseña Actual
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    className="w-full bg-background border border-border/80 rounded-2xl pl-11 pr-11 py-3.5 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                    placeholder="Ingresa tu contraseña actual"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                Nueva Contraseña
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  className="w-full bg-background border border-border/80 rounded-2xl pl-11 pr-11 py-3.5 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                  placeholder="Mínimo 6 caracteres"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                Confirmar Contraseña
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full bg-background border border-border/80 rounded-2xl pl-11 pr-11 py-3.5 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                  placeholder="Repite tu nueva contraseña"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Checklist */}
            <div className="space-y-1.5 pt-1 px-1">
              <div className="flex items-center gap-2 text-[11px] font-medium">
                {isLengthValid ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <div className="w-3.5 h-3.5 rounded-full border border-border" />
                )}
                <span className={isLengthValid ? "text-foreground font-bold" : "text-muted-foreground"}>
                  Al menos 6 caracteres
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-medium">
                {isMatchValid ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <div className="w-3.5 h-3.5 rounded-full border border-border" />
                )}
                <span className={isMatchValid ? "text-foreground font-bold" : "text-muted-foreground"}>
                  Las contraseñas coinciden
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3">
              <button
                type="submit"
                disabled={!isValid || isSubmitting}
                className="w-full h-14 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-30 text-white rounded-2xl font-black text-sm transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 active:scale-95"
              >
                {isSubmitting ? (
                  <IOSSpinner size={20} />
                ) : (
                  <>
                    <ShieldCheck className="w-5 h-5" />
                    <span>Guardar Nueva Contraseña</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
