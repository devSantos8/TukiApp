"use client";

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText: string;
  icon: React.ComponentType<{ className?: string }>;
  danger?: boolean;
}

export function ConfirmationModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title, 
  description, 
  confirmText, 
  icon: Icon,
  danger = true 
}: ConfirmationModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            onClick={onClose}
            className="fixed inset-0 z-[200] bg-black/40 backdrop-blur-sm"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed bottom-0 left-0 right-0 z-[201] bg-card rounded-t-[2.5rem] border-t border-border p-6 pb-[max(2rem,env(safe-area-inset-bottom))] shadow-2xl flex flex-col items-center gap-2 lg:max-w-md mx-auto"
          >
            <div className="w-12 h-1.5 bg-muted rounded-full mb-4 opacity-50" />
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-2 ${danger ? "bg-red-500/10 text-red-500" : "bg-primary/10 text-primary"}`}>
              <Icon className="w-8 h-8" />
            </div>
            <div className="text-center space-y-1 mb-6">
              <h3 className="text-2xl font-black tracking-tight text-foreground">{title}</h3>
              <p className="text-sm text-muted-foreground font-medium px-4 leading-relaxed">{description}</p>
            </div>
            <div className="flex flex-col w-full gap-3">
              <button onClick={onConfirm} className={`w-full py-4 rounded-2xl text-white font-bold text-lg active:scale-95 transition-all shadow-lg ${danger ? "bg-red-500 shadow-red-500/20 hover:bg-red-600" : "bg-primary shadow-primary/20 hover:bg-primary/90"}`}>
                {confirmText}
              </button>
              <button onClick={onClose} className="w-full py-4 rounded-2xl bg-muted/50 text-foreground font-bold text-lg active:scale-95 transition-all hover:bg-muted">
                Cancelar
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
