"use client";

import { motion } from "framer-motion";

export default function SoftAurora() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0 opacity-40 dark:opacity-20 mix-blend-normal">
      <motion.div
        animate={{
          scale: [1, 1.1, 1],
          x: ["0%", "5%", "0%"],
          y: ["0%", "5%", "0%"],
        }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] rounded-full bg-[#5433eb] blur-[100px] sm:blur-[140px]"
      />
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          x: ["0%", "-5%", "0%"],
          y: ["0%", "10%", "0%"],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        className="absolute top-[10%] -right-[10%] w-[50%] h-[50%] rounded-full bg-[#a855f7] blur-[100px] sm:blur-[140px]"
      />
      <motion.div
        animate={{
          scale: [1, 1.1, 1],
          x: ["0%", "10%", "0%"],
          y: ["0%", "-5%", "0%"],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut", delay: 4 }}
        className="absolute -bottom-[20%] left-[10%] w-[55%] h-[55%] rounded-full bg-[#ec4899] blur-[100px] sm:blur-[140px]"
      />
      <motion.div
        animate={{
          scale: [1, 1.3, 1],
          x: ["0%", "-10%", "0%"],
          y: ["0%", "-10%", "0%"],
        }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut", delay: 6 }}
        className="absolute bottom-[10%] right-[10%] w-[45%] h-[45%] rounded-full bg-[#10b981] blur-[100px] sm:blur-[140px]"
      />
    </div>
  );
}
