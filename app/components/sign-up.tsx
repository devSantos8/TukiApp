"use client";

import { cn } from "@/lib/utils";
import React, { useState, useRef, useEffect, Children } from "react";
// Importing class-variance-authority for the built-in button component
import { cva, type VariantProps } from "class-variance-authority";
// Importing icons from lucide-react
import { ArrowRight, User, Lock, Eye, EyeOff, ArrowLeft, AlertCircle, Calendar, MapPin, Star, Coffee, BarChart3, Bell, CheckCircle, Clock, Users, ClipboardList, Target, Sparkles } from "lucide-react";
// Importing animation components from framer-motion
import { AnimatePresence, motion, useInView, Variants, Transition } from "framer-motion";
import { useRouter } from "next/navigation";
import { loginUser, onAuthStateChange } from "@/lib/auth";
import { useToast } from "@/app/contexts/ToastContext";
import Silk from "./Silk";

// --- CONFETTI LOGIC REMOVED ---

// --- TEXT LOOP ANIMATION COMPONENT ---
type TextLoopProps = { children: React.ReactNode[]; className?: string; interval?: number; transition?: Transition; variants?: Variants; onIndexChange?: (index: number) => void; stopOnEnd?: boolean; };
export function TextLoop({ children, className, interval = 2, transition = { duration: 0.3 }, variants, onIndexChange, stopOnEnd = false }: TextLoopProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const items = Children.toArray(children);
  useEffect(() => {
    const intervalMs = interval * 1000;
    const timer = setInterval(() => {
      setCurrentIndex((current) => {
        if (stopOnEnd && current === items.length - 1) {
          clearInterval(timer);
          return current;
        }
        const next = (current + 1) % items.length;
        onIndexChange?.(next);
        return next;
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [items.length, interval, onIndexChange, stopOnEnd]);
  const motionVariants: Variants = {
    initial: { y: 20, opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: -20, opacity: 0 },
  };
  return (
    <div className={cn('relative inline-block whitespace-nowrap', className)}>
      <AnimatePresence mode='popLayout' initial={false}>
        <motion.div key={currentIndex} initial='initial' animate='animate' exit='exit' transition={transition} variants={variants || motionVariants}>
          {items[currentIndex]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// --- BUILT-IN BLUR FADE ANIMATION COMPONENT ---
type InViewMargin = NonNullable<Parameters<typeof useInView>[1]>["margin"];
interface BlurFadeProps { children: React.ReactNode; className?: string; variant?: { hidden: { y: number }; visible: { y: number } }; duration?: number; delay?: number; yOffset?: number; inView?: boolean; inViewMargin?: InViewMargin; blur?: string; }
function BlurFade({ children, className, variant, duration = 0.4, delay = 0, yOffset = 6, inView = true, inViewMargin = "-50px", blur = "6px" }: BlurFadeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inViewResult = useInView(ref, { once: true, margin: inViewMargin });
  const isInView = !inView || inViewResult;
  const defaultVariants: Variants = {
    hidden: { y: yOffset, opacity: 0, filter: `blur(${blur})` },
    visible: { y: -yOffset, opacity: 1, filter: `blur(0px)` },
  };
  const combinedVariants = variant || defaultVariants;
  return (
    <motion.div ref={ref} initial="hidden" animate={isInView ? "visible" : "hidden"} exit="hidden" variants={combinedVariants} transition={{ delay: 0.04 + delay, duration, ease: "easeOut" }} className={className}>
      {children}
    </motion.div>
  );
}


// --- BUILT-IN GLASS BUTTON COMPONENT (WITH CLICK FIX) ---
const glassButtonVariants = cva("relative isolate all-unset cursor-pointer rounded-full transition-all", { variants: { size: { default: "text-base font-medium", sm: "text-sm font-medium", lg: "text-lg font-medium", icon: "h-10 w-10" } }, defaultVariants: { size: "default" } });
const glassButtonTextVariants = cva("glass-button-text relative block select-none tracking-tighter", { variants: { size: { default: "px-6 py-3.5", sm: "px-4 py-2", lg: "px-8 py-4", icon: "flex h-10 w-10 items-center justify-center" } }, defaultVariants: { size: "default" } });
export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof glassButtonVariants> { contentClassName?: string; }
const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ className, children, size, contentClassName, onClick, ...props }, ref) => {
    const handleWrapperClick = (e: React.MouseEvent<HTMLDivElement>) => {
      const button = e.currentTarget.querySelector('button');
      if (button && e.target !== button) button.click();
    };
    return (
      <div className={cn("glass-button-wrap cursor-pointer rounded-full relative", className)} onClick={handleWrapperClick}>
        <button className={cn("glass-button relative z-10", glassButtonVariants({ size }))} ref={ref} onClick={onClick} {...props}>
          <span className={cn(glassButtonTextVariants({ size }), contentClassName)}>{children}</span>
        </button>
        <div className="glass-button-shadow rounded-full pointer-events-none"></div>
      </div>
    );
  }
);
GlassButton.displayName = "GlassButton";


// --- THEME-AWARE SVG GRADIENT BACKGROUND WITH SUBTLE ANIMATION ---
const GradientBackground = () => (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <Silk color="#5433eb" color2="#a855f7" color3="#ec4899" color4="#10b981" speed={4} scale={0.75} noiseIntensity={1.2} />
    </div>
);


// --- ORBIT LANDING FIELD ---
const ORBIT_DATA = [
  { angle: -80, r: 148, bg: '#bbdefb', color: '#1565c0', size: 44, delay: 0, Icon: Calendar },
  { angle: -30, r: 155, bg: '#ffccbc', color: '#bf360c', size: 40, delay: 0.8, Icon: User },
  { angle: 15, r: 148, bg: '#e1bee7', color: '#7b1fa2', size: 44, delay: 1.5, Icon: MapPin },
  { angle: 60, r: 152, bg: '#fff9c4', color: '#f9a825', size: 40, delay: 2.3, Icon: Star },
  { angle: 105, r: 148, bg: '#d7ccc8', color: '#5d4037', size: 40, delay: 0.4, Icon: Coffee },
  { angle: 150, r: 155, bg: '#c8e6c9', color: '#2e7d32', size: 42, delay: 1.2, Icon: BarChart3 },
  { angle: 195, r: 148, bg: '#f8bbd0', color: '#c2185b', size: 44, delay: 2.0, Icon: Bell },
  { angle: 245, r: 152, bg: '#b2dfdb', color: '#00695c', size: 40, delay: 2.7, Icon: CheckCircle },
  { angle: -50, r: 88, bg: '#e8eaf6', color: '#283593', size: 36, delay: 1.0, Icon: Clock },
  { angle: 40, r: 92, bg: '#ffecb3', color: '#ff8f00', size: 36, delay: 1.8, Icon: Users },
  { angle: 130, r: 88, bg: '#b3e5fc', color: '#0277bd', size: 36, delay: 0.6, Icon: ClipboardList },
  { angle: 220, r: 92, bg: '#ffcdd2', color: '#c62828', size: 36, delay: 2.2, Icon: Target },
];

const OrbitField = () => (
  <div className="relative" style={{ width: 340, height: 340 }}>
    <svg className="absolute inset-0 w-full h-full" viewBox="0 0 340 340" fill="none">
      <circle cx="170" cy="170" r="150" stroke="#d8d8d8" strokeWidth="0.75" opacity="0.5" />
      <circle cx="170" cy="170" r="90" stroke="#d8d8d8" strokeWidth="0.75" opacity="0.5" />
      {Array.from({ length: 12 }, (_, i) => i * 30).map(a => (
        <circle key={`o${a}`} cx={(170 + 150 * Math.cos(a * Math.PI / 180)).toFixed(4)} cy={(170 + 150 * Math.sin(a * Math.PI / 180)).toFixed(4)} r="2" fill="#d0d0d0" opacity="0.35" />
      ))}
      {Array.from({ length: 8 }, (_, i) => i * 45).map(a => (
        <circle key={`i${a}`} cx={(170 + 90 * Math.cos(a * Math.PI / 180)).toFixed(4)} cy={(170 + 90 * Math.sin(a * Math.PI / 180)).toFixed(4)} r="1.5" fill="#d0d0d0" opacity="0.35" />
      ))}
    </svg>
    {ORBIT_DATA.map((d, i) => {
      const x = 170 + d.r * Math.cos((d.angle * Math.PI) / 180);
      const y = 170 + d.r * Math.sin((d.angle * Math.PI) / 180);
      const IconComp = d.Icon;
      return (
        <div key={i} className="absolute" style={{ left: `${x.toFixed(4)}px`, top: `${y.toFixed(4)}px`, width: `${d.size}px`, height: `${d.size}px`, transform: 'translate(-50%, -50%)' }}>
          <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3 + (i % 3) * 0.5, repeat: Infinity, ease: 'easeInOut', delay: d.delay }}>
            <div className="rounded-full flex items-center justify-center" style={{ width: `${d.size}px`, height: `${d.size}px`, backgroundColor: d.bg, boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}>
              <IconComp style={{ width: '48%', height: '48%', color: d.color }} />
            </div>
          </motion.div>
        </div>
      );
    })}
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
      <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <path d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z" fill="url(#tuki-sparkle)" />
          <defs><linearGradient id="tuki-sparkle" x1="0" y1="0" x2="24" y2="24"><stop offset="0%" stopColor="#5433eb" /><stop offset="100%" stopColor="#7c6cff" /></linearGradient></defs>
        </svg>
      </motion.div>
    </div>
  </div>
);

// --- CHILD COMPONENTS ---
// --- MOCK REMOVED ---

// --- MAIN COMPONENT ---
interface AuthComponentProps {
  logo?: React.ReactNode;
  brandName?: string;
}

export const AuthComponent = ({ logo, brandName }: AuthComponentProps) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authStep, setAuthStep] = useState("landing");
  const [modalStatus, setModalStatus] = useState<'closed' | 'loading' | 'error' | 'success'>('closed');
  const [modalErrorMessage, setModalErrorMessage] = useState('');
  const router = useRouter();
  const { showToast } = useToast();

  useEffect(() => {
    const unsubscribe = onAuthStateChange((user) => {
      if (user) {
        router.push('/dashboard');
      }
    });
    return () => unsubscribe();
  }, [router]);

  const isUsernameValid = username.includes("@") && username.length >= 5;
  const isPasswordValid = password.length >= 6;
  
  const getDisplayName = () => {
    if (!username) return 'Usuario';
    const namePart = username.split('@')[0].split('.')[0].replace(/[0-9]/g, '');
    if (!namePart) return 'Usuario';
    return namePart.charAt(0).toUpperCase() + namePart.slice(1).toLowerCase();
  };

  const passwordInputRef = useRef<HTMLInputElement>(null);
  
  const handleFinalSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (modalStatus !== 'closed' || authStep !== 'password') return;

    setModalStatus('loading');

    try {
      await loginUser(username, password);
      setModalStatus('success');
      showToast("¡Bienvenido a Tuki!");
    } catch (loginError: unknown) {
      const error = loginError as { message?: string };
      setModalErrorMessage(error?.message || "¡Correo o contraseña inválidos!");
      setModalStatus('error');
    }
  };

  const handleProgressStep = () => {
    if (authStep === 'username') {
        if (isUsernameValid) setAuthStep("password");
    } else if (authStep === 'password') {
        if (isPasswordValid) handleFinalSubmit();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        handleProgressStep();
    }
  };

  const handleGoBack = () => {
    if (authStep === 'password') setAuthStep('username');
  };

  const closeModal = () => {
    setModalStatus('closed');
    setModalErrorMessage('');
  };

useEffect(() => {
    if (authStep === 'password') setTimeout(() => passwordInputRef.current?.focus(), 500);
}, [authStep]);

  const [showSplash, setShowSplash] = useState(false);

  useEffect(() => {
    if (modalStatus === 'success') {
      const timeout = setTimeout(() => {
        setShowSplash(true);
      }, 100);
      const nextTimeout = setTimeout(() => {
        router.push('/dashboard');
      }, 1800);
      return () => { clearTimeout(timeout); clearTimeout(nextTimeout); };
    }
  }, [modalStatus, router]);

  const modalOverlay = (
    <AnimatePresence>
        {modalStatus !== 'closed' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-md">
                <motion.div initial={{ scale: 0.95, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: -10 }} transition={{ type: "spring", stiffness: 300, damping: 30 }} className="relative flex flex-col items-center justify-center">
                    {modalStatus === 'error' && <div className="bg-card border border-border rounded-2xl p-6 flex flex-col items-center gap-3 shadow-xl">
                        <AlertCircle className="w-8 h-8 text-destructive" />
                        <p className="text-sm font-medium text-foreground">{modalErrorMessage}</p>
                        <GlassButton onClick={closeModal} size="sm" className="mt-2">Intentar de nuevo</GlassButton>
                    </div>}
                    {modalStatus === 'loading' && 
                        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} className="w-8 h-8 border-[3px] border-foreground/20 border-t-foreground rounded-full" />
                    }
                    {modalStatus === 'success' &&
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 25 }} className="w-12 h-12 bg-foreground text-background rounded-full flex items-center justify-center shadow-2xl">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                        </motion.div>
                    }
                </motion.div>
            </motion.div>
        )}
    </AnimatePresence>
  );

  return (
    <div className="bg-background min-h-screen w-screen flex flex-col">
        <style>{`
            input[type="password"]::-ms-reveal, input[type="password"]::-ms-clear { display: none !important; } input[type="password"]::-webkit-credentials-auto-fill-button, input[type="password"]::-webkit-strong-password-auto-fill-button { display: none !important; } input:-webkit-autofill, input:-webkit-autofill:hover, input:-webkit-autofill:focus, input:-webkit-autofill:active { -webkit-box-shadow: 0 0 0 30px transparent inset !important; -webkit-text-fill-color: var(--foreground) !important; background-color: transparent !important; background-clip: content-box !important; transition: background-color 5000s ease-in-out 0s !important; color: var(--foreground) !important; caret-color: var(--foreground) !important; } input:autofill { background-color: transparent !important; background-clip: content-box !important; -webkit-text-fill-color: var(--foreground) !important; color: var(--foreground) !important; } input:-internal-autofill-selected { background-color: transparent !important; background-image: none !important; color: var(--foreground) !important; -webkit-text-fill-color: var(--foreground) !important; } input:-webkit-autofill::first-line { color: var(--foreground) !important; -webkit-text-fill-color: var(--foreground) !important; }
            @property --angle-1 { syntax: "<angle>"; inherits: false; initial-value: -75deg; } @property --angle-2 { syntax: "<angle>"; inherits: false; initial-value: -45deg; }
            .glass-button-wrap { --anim-time: 400ms; --anim-ease: cubic-bezier(0.25, 1, 0.5, 1); --border-width: clamp(1px, 0.0625em, 4px); position: relative; z-index: 2; transform-style: preserve-3d; transition: transform var(--anim-time) var(--anim-ease); } .glass-button-wrap:has(.glass-button:active) { transform: rotateX(25deg); } .glass-button-shadow { --shadow-cutoff-fix: 2em; position: absolute; width: calc(100% + var(--shadow-cutoff-fix)); height: calc(100% + var(--shadow-cutoff-fix)); top: calc(0% - var(--shadow-cutoff-fix) / 2); left: calc(0% - var(--shadow-cutoff-fix) / 2); filter: blur(clamp(2px, 0.125em, 12px)); transition: filter var(--anim-time) var(--anim-ease); pointer-events: none; z-index: 0; } .glass-button-shadow::after { content: ""; position: absolute; inset: 0; border-radius: 9999px; background: linear-gradient(180deg, oklch(from var(--foreground) l c h / 20%), oklch(from var(--foreground) l c h / 10%)); width: calc(100% - var(--shadow-cutoff-fix) - 0.25em); height: calc(100% - var(--shadow-cutoff-fix) - 0.25em); top: calc(var(--shadow-cutoff-fix) - 0.5em); left: calc(var(--shadow-cutoff-fix) - 0.875em); padding: 0.125em; box-sizing: border-box; mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; transition: all var(--anim-time) var(--anim-ease); opacity: 1; }
            .glass-button { -webkit-tap-highlight-color: transparent; backdrop-filter: blur(clamp(1px, 0.125em, 4px)); transition: all var(--anim-time) var(--anim-ease); background: linear-gradient(-75deg, oklch(from var(--background) l c h / 5%), oklch(from var(--background) l c h / 20%), oklch(from var(--background) l c h / 5%)); box-shadow: inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%), inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%), 0 0.25em 0.125em -0.125em oklch(from var(--foreground) l c h / 20%), 0 0 0.1em 0.25em inset oklch(from var(--background) l c h / 20%), 0 0 0 0 oklch(from var(--background) l c h); } .glass-button:hover { transform: scale(0.975); backdrop-filter: blur(0.01em); box-shadow: inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%), inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%), 0 0.15em 0.05em -0.1em oklch(from var(--foreground) l c h / 25%), 0 0 0.05em 0.1em inset oklch(from var(--background) l c h / 50%), 0 0 0 0 oklch(from var(--background) l c h); } .glass-button-text { color: oklch(from var(--foreground) l c h / 90%); text-shadow: 0em 0.25em 0.05em oklch(from var(--foreground) l c h / 10%); transition: all var(--anim-time) var(--anim-ease); } .glass-button:hover .glass-button-text { text-shadow: 0.025em 0.025em 0.025em oklch(from var(--foreground) l c h / 12%); } .glass-button-text::after { content: ""; display: block; position: absolute; width: calc(100% - var(--border-width)); height: calc(100% - var(--border-width)); top: calc(0% + var(--border-width) / 2); left: calc(0% + var(--border-width) / 2); box-sizing: border-box; border-radius: 9999px; overflow: clip; background: linear-gradient(var(--angle-2), transparent 0%, oklch(from var(--background) l c h / 50%) 40% 50%, transparent 55%); z-index: 3; mix-blend-mode: screen; pointer-events: none; background-size: 200% 200%; background-position: 0% 50%; transition: background-position calc(var(--anim-time) * 1.25) var(--anim-ease), --angle-2 calc(var(--anim-time) * 1.25) var(--anim-ease); } .glass-button:hover .glass-button-text::after { background-position: 25% 50%; } .glass-button:active .glass-button-text::after { background-position: 50% 15%; --angle-2: -15deg; } .glass-button::after { content: ""; position: absolute; z-index: 1; inset: 0; border-radius: 9999px; width: calc(100% + var(--border-width)); height: calc(100% + var(--border-width)); top: calc(0% - var(--border-width) / 2); left: calc(0% - var(--border-width) / 2); padding: var(--border-width); box-sizing: border-box; background: conic-gradient(from var(--angle-1) at 50% 50%, oklch(from var(--foreground) l c h / 50%) 0%, transparent 5% 40%, oklch(from var(--foreground) l c h / 50%) 50%, transparent 60% 95%, oklch(from var(--foreground) l c h / 50%) 100%), linear-gradient(180deg, oklch(from var(--background) l c h / 50%), oklch(from var(--background) l c h / 50%)); mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; transition: all var(--anim-time) var(--anim-ease), --angle-1 500ms ease; box-shadow: inset 0 0 0 calc(var(--border-width) / 2) oklch(from var(--background) l c h / 50%); pointer-events: none; } .glass-button:hover::after { --angle-1: -125deg; } .glass-button:active::after { --angle-1: -75deg; } .glass-button-wrap:has(.glass-button:hover) .glass-button-shadow { filter: blur(clamp(2px, 0.0625em, 6px)); } .glass-button-wrap:has(.glass-button:hover) .glass-button-shadow::after { top: calc(var(--shadow-cutoff-fix) - 0.875em); opacity: 1; } .glass-button-wrap:has(.glass-button:active) .glass-button-shadow { filter: blur(clamp(2px, 0.125em, 12px)); } .glass-button-wrap:has(.glass-button:active) .glass-button-shadow::after { top: calc(var(--shadow-cutoff-fix) - 0.5em); opacity: 0.75; } .glass-button-wrap:has(.glass-button:active) .glass-button-text { text-shadow: 0.025em 0.25em 0.05em oklch(from var(--foreground) l c h / 12%); } .glass-button-wrap:has(.glass-button:active) .glass-button { box-shadow: inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%), inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%), 0 0.125em 0.125em -0.125em oklch(from var(--foreground) l c h / 20%), 0 0 0.1em 0.25em inset oklch(from var(--background) l c h / 20%), 0 0.225em 0.05em 0 oklch(from var(--foreground) l c h / 5%), 0 0.25em 0 0 oklch(from var(--background) l c h / 75%), inset 0 0.25em 0.05em 0 oklch(from var(--foreground) l c h / 15%); } @media (hover: none) and (pointer: coarse) { .glass-button::after, .glass-button:hover::after, .glass-button:active::after { --angle-1: -75deg; } .glass-button .glass-button-text::after, .glass-button:active .glass-button-text::after { --angle-2: -45deg; } }
            .glass-input-wrap { position: relative; z-index: 2; transform-style: preserve-3d; border-radius: 9999px; } .glass-input { display: flex; position: relative; width: 100%; align-items: center; gap: 0.5rem; border-radius: 9999px; padding: 0.25rem; -webkit-tap-highlight-color: transparent; backdrop-filter: blur(clamp(1px, 0.125em, 4px)); transition: all 400ms cubic-bezier(0.25, 1, 0.5, 1); background: linear-gradient(-75deg, oklch(from var(--background) l c h / 5%), oklch(from var(--background) l c h / 20%), oklch(from var(--background) l c h / 5%)); box-shadow: inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%), inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%), 0 0.25em 0.125em -0.125em oklch(from var(--foreground) l c h / 20%), 0 0 0.1em 0.25em inset oklch(from var(--background) l c h / 20%), 0 0 0 0 oklch(from var(--background) l c h); } .glass-input-wrap:focus-within .glass-input { backdrop-filter: blur(0.01em); box-shadow: inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%), inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%), 0 0.15em 0.05em -0.1em oklch(from var(--foreground) l c h / 25%), 0 0 0.05em 0.1em inset oklch(from var(--background) l c h / 50%), 0 0 0 0 oklch(from var(--background) l c h); } .glass-input::after { content: ""; position: absolute; z-index: 1; inset: 0; border-radius: 9999px; width: calc(100% + clamp(1px, 0.0625em, 4px)); height: calc(100% + clamp(1px, 0.0625em, 4px)); top: calc(0% - clamp(1px, 0.0625em, 4px) / 2); left: calc(0% - clamp(1px, 0.0625em, 4px) / 2); padding: clamp(1px, 0.0625em, 4px); box-sizing: border-box; background: conic-gradient(from var(--angle-1) at 50% 50%, oklch(from var(--foreground) l c h / 50%) 0%, transparent 5% 40%, oklch(from var(--foreground) l c h / 50%) 50%, transparent 60% 95%, oklch(from var(--foreground) l c h / 50%) 100%), linear-gradient(180deg, oklch(from var(--background) l c h / 50%), oklch(from var(--background) l c h / 50%)); mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; transition: all 400ms cubic-bezier(0.25, 1, 0.5, 1), --angle-1 500ms ease; box-shadow: inset 0 0 0 calc(clamp(1px, 0.0625em, 4px) / 2) oklch(from var(--background) l c h / 50%); pointer-events: none; } .glass-input-wrap:focus-within .glass-input::after { --angle-1: -125deg; } .glass-input-text-area { position: absolute; inset: 0; border-radius: 9999px; pointer-events: none; } .glass-input-text-area::after { content: ""; display: block; position: absolute; width: calc(100% - clamp(1px, 0.0625em, 4px)); height: calc(100% - clamp(1px, 0.0625em, 4px)); top: calc(0% + clamp(1px, 0.0625em, 4px) / 2); left: calc(0% + clamp(1px, 0.0625em, 4px) / 2); box-sizing: border-box; border-radius: 9999px; overflow: clip; background: linear-gradient(var(--angle-2), transparent 0%, oklch(from var(--background) l c h / 50%) 40% 50%, transparent 55%); z-index: 3; mix-blend-mode: screen; pointer-events: none; background-size: 200% 200%; background-position: 0% 50%; transition: background-position calc(400ms * 1.25) cubic-bezier(0.25, 1, 0.5, 1), --angle-2 calc(400ms * 1.25) cubic-bezier(0.25, 1, 0.5, 1); } .glass-input-wrap:focus-within .glass-input-text-area::after { background-position: 25% 50%; }
        `}
        </style>

        {/* Splash screen on login success */}
        <AnimatePresence>
          {showSplash && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-background"
            >
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center gap-6"
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                  className="size-16 rounded-full bg-gradient-to-br from-primary to-purple-500 p-0.5 shadow-2xl shadow-primary/30"
                >
                  <div className="size-full rounded-full bg-background flex items-center justify-center">
                    <Sparkles className="size-7 text-primary" />
                  </div>
                </motion.div>
                <div className="text-center">
                  <motion.h2
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-2xl font-black tracking-tight"
                    style={{ fontFamily: "var(--font-inter), sans-serif" }}
                  >
                    Bienvenido a Tuki
                  </motion.h2>
                  <motion.p
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.35 }}
                    className="text-sm text-muted-foreground mt-2"
                  >
                    Preparando tu espacio de trabajo...
                  </motion.p>
                </div>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: 160 }}
                  transition={{ delay: 0.5, duration: 1.2, ease: "easeInOut" }}
                  className="h-1 rounded-full bg-gradient-to-r from-primary via-purple-500 to-indigo-500"
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {modalOverlay}

        <div className={cn("flex w-full flex-1 h-full items-center justify-center", "relative overflow-hidden")}>
            <AnimatePresence mode="wait">
              {authStep === 'landing' ? (
                <motion.div key="pastel-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-0 z-0" style={{ background: 'radial-gradient(ellipse at 50% 40%, rgba(255,255,255,0.97) 0%, transparent 55%), radial-gradient(ellipse at 15% 10%, #fce4ec 0%, transparent 50%), radial-gradient(ellipse at 85% 8%, #e8eaf6 0%, transparent 50%), radial-gradient(ellipse at 10% 92%, #fff3e0 0%, transparent 50%), radial-gradient(ellipse at 88% 88%, #e3f2fd 0%, transparent 50%), linear-gradient(135deg, #faf8ff 0%, #f0f4ff 50%, #fef9f5 100%)' }} />
              ) : (
                <motion.div key="silk-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }} className="absolute inset-0 z-0"><GradientBackground /></motion.div>
              )}
            </AnimatePresence>
            <fieldset disabled={modalStatus !== 'closed'} className="relative z-10 flex flex-col items-center justify-center w-full h-full max-w-md mx-auto p-6 border-none">
                <AnimatePresence mode="wait">
                    {authStep === "landing" && (
                        <motion.div key="landing-view" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0, filter: 'blur(10px)', scale: 0.95 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="w-full h-full flex flex-col items-center">
                            <div className="flex-1 flex items-center justify-center w-full">
                                <BlurFade delay={0.05}>
                                    <OrbitField />
                                </BlurFade>
                            </div>
                            <div className="flex flex-col items-center gap-5 pb-6">
                                <BlurFade delay={0.2}>
                                    <div className="text-center">
                                        <div className="flex items-center justify-center gap-1.5 mb-2">
                                            <span className="text-lg font-semibold tracking-tight text-[#1a1a1a]/60">tuki</span>
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z" fill="#5433eb" /></svg>
                                        </div>
                                        <h1 className="text-[28px] sm:text-3xl font-bold tracking-tight text-[#1a1a1a] mb-1">Gestión de Turnos</h1>
                                        <p className="text-xl font-semibold text-[#ff6b35]">Empieza Aquí</p>
                                    </div>
                                </BlurFade>
                                <BlurFade delay={0.35} className="w-full flex justify-center">
                                    <motion.button whileHover={{ scale: 0.97 }} whileTap={{ scale: 0.95 }} onClick={() => setAuthStep("username")} className="w-[260px] py-4 rounded-2xl bg-[#1a1a1a] text-white font-semibold text-base tracking-tight shadow-xl hover:shadow-2xl transition-shadow cursor-pointer">Comenzar</motion.button>
                                </BlurFade>
                            </div>
                        </motion.div>
                    )}

                    {authStep !== "landing" && (
                        <motion.div key="auth-flow-view" initial={{ y: 40, opacity: 0, filter: 'blur(10px)', scale: 1.05 }} animate={{ y: 0, opacity: 1, filter: 'blur(0px)', scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} className="w-full flex flex-col items-center gap-8">
                            <AnimatePresence mode="wait">
                                {authStep === "username" && <motion.div key="username-content" initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: "easeOut" }} className="w-full flex flex-col items-center gap-4">
                                    <div className="text-center"><p className="font-sans font-semibold text-4xl sm:text-5xl md:text-6xl tracking-tight text-white whitespace-nowrap drop-shadow-lg">Bienvenido</p></div>
                                </motion.div>}
                                {authStep === "password" && <motion.div key="password-title" initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: "easeOut" }} className="w-full flex flex-col items-center text-center gap-4">
                                    <div className="text-center"><p className="font-sans font-semibold text-2xl sm:text-3xl tracking-tight text-white text-balance px-2 drop-shadow-lg">Hola <span className="animate-text-gradient bg-gradient-to-r from-primary via-purple-500 to-indigo-500 bg-clip-text text-transparent drop-shadow-lg">{getDisplayName()}</span>,<br className="sm:hidden" /> ingresa tu contraseña</p></div>
                                </motion.div>}
                            </AnimatePresence>
                            
                            <form onSubmit={handleFinalSubmit} className="w-[300px] space-y-6">
                                <div className="w-full space-y-6">
                                    <BlurFade delay={authStep === 'username' ? 0.3 : 0} inView={true} className="w-full">
                                        <div className="relative w-full">
                                            <AnimatePresence>
                                                {authStep === "password" && <motion.div initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.3, delay: 0.4 }} className="absolute -top-6 left-4 z-10"><label className="text-xs text-white/90 font-semibold drop-shadow-md">Correo electrónico</label></motion.div>}
                                            </AnimatePresence>
                                            <div className="glass-input-wrap w-full"><div className="glass-input">
                                                <span className="glass-input-text-area"></span>
                                                <div className={cn( "relative z-10 flex-shrink-0 flex items-center justify-center overflow-hidden transition-all duration-300 ease-in-out", username.length > 20 && authStep === 'username' ? "w-0 px-0" : "w-10 pl-2" )}><User className="h-5 w-5 text-white/80 flex-shrink-0" /></div>
                                                <input type="email" placeholder="correo@gmail.com" value={username} onChange={(e) => setUsername(e.target.value)} onKeyDown={handleKeyDown} className={cn("relative z-10 h-full w-0 flex-grow bg-transparent text-white placeholder:text-white/70 focus:outline-none transition-[padding-right] duration-300 ease-in-out delay-300 border-none", isUsernameValid && authStep === 'username' ? "pr-2" : "pr-0")} />
                                                <div className={cn( "relative z-10 flex-shrink-0 overflow-hidden transition-all duration-300 ease-in-out", isUsernameValid && authStep === 'username' ? "w-10 pr-1" : "w-0" )}><GlassButton type="button" onClick={handleProgressStep} size="icon" aria-label="Continuar con correo" contentClassName="text-white/80 hover:text-white"><ArrowRight className="w-5 h-5" /></GlassButton></div>
                                            </div></div>
                                        </div>
                                    </BlurFade>
                                    <AnimatePresence>
                                        {authStep === "password" && <BlurFade key="password-field" className="w-full">
                                            <div className="relative w-full">
                                                <AnimatePresence>
                                                    {password.length > 0 && <motion.div initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.3 }} className="absolute -top-6 left-4 z-10"><label className="text-xs text-white/90 font-semibold drop-shadow-md">Contraseña</label></motion.div>}
                                                </AnimatePresence>
                                                <div className="glass-input-wrap w-full"><div className="glass-input">
                                                    <span className="glass-input-text-area"></span>
                                                    <div className="relative z-10 flex-shrink-0 flex items-center justify-center w-10 pl-2">
                                                        {isPasswordValid ? <button type="button" aria-label="Alternar visibilidad" onClick={() => setShowPassword(!showPassword)} className="text-white/80 hover:text-white transition-colors p-2 rounded-full">{showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button> : <Lock className="h-5 w-5 text-white/80 flex-shrink-0" />}
                                                    </div>
                                                    <input ref={passwordInputRef} type={showPassword ? "text" : "password"} placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={handleKeyDown} className="relative z-10 h-full w-0 flex-grow bg-transparent text-white placeholder:text-white/70 border-none focus:outline-none" />
                                                    <div className={cn( "relative z-10 flex-shrink-0 overflow-hidden transition-all duration-300 ease-in-out", isPasswordValid ? "w-10 pr-1" : "w-0" )}><GlassButton type="submit" onClick={handleProgressStep} size="icon" aria-label="Enviar contraseña" contentClassName="text-white/80 hover:text-white"><ArrowRight className="w-5 h-5" /></GlassButton></div>
                                                </div></div>
                                            </div>
                                            <BlurFade inView delay={0.2}><button type="button" onClick={handleGoBack} className="mt-4 flex items-center gap-2 text-sm text-white/80 hover:text-white drop-shadow-md transition-colors"><ArrowLeft className="w-4 h-4" /> Volver</button></BlurFade>
                                        </BlurFade>}
                                    </AnimatePresence>
                                </div>
                            </form>
                        </motion.div>
                    )}
                </AnimatePresence>
            </fieldset>
        </div>
    </div>
  );
};
