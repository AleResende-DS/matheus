"use client";
import { motion } from "motion/react";
interface DocumentGenerationSkeletonProps {
    templateName?: string;
}
export function DocumentGenerationSkeleton({ templateName, }: DocumentGenerationSkeletonProps) {
    const label = templateName ? `Gerando ${templateName}` : "Gerando documento";
    return (<div className="flex h-full min-h-0 w-full flex-1 flex-col items-center justify-center gap-4">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary"/>

      <span className="relative flex items-baseline text-sm font-medium text-primary">
        
        <span className="relative overflow-hidden">
          {label}
          
          <motion.span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent" animate={{ x: ["-100%", "200%"] }} transition={{
            duration: 1.8,
            repeat: Infinity,
            repeatDelay: 1.2,
            ease: "easeInOut",
        }}/>
        </span>

        
        {[0, 1, 2].map((i) => (<motion.span key={i} className="inline-block text-base ml-[2px]" animate={{ y: [0, -5, 0] }} transition={{
                duration: 0.4,
                repeat: Infinity,
                repeatDelay: 2.2,
                delay: 1.6 + i * 0.18,
                ease: "easeInOut",
            }}>
            .
          </motion.span>))}
      </span>
    </div>);
}
