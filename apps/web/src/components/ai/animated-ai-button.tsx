"use client";
import * as React from "react";
import { motion, type HTMLMotionProps } from "motion/react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
export interface AnimatedAIButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
    children: React.ReactNode;
    variant?: "default" | "glow" | "particles" | "gradient" | "teal";
    size?: "default" | "sm" | "lg" | "icon";
    showIcon?: boolean;
    glowIntensity?: "low" | "medium" | "high";
}
const AnimatedAIButton = React.forwardRef<HTMLButtonElement, AnimatedAIButtonProps>(({ className, children, variant = "default", size = "default", showIcon = true, glowIntensity = "medium", disabled, ...props }, ref) => {
    const [isHovered, setIsHovered] = React.useState(false);
    const [mousePosition, setMousePosition] = React.useState({ x: 0, y: 0 });
    const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setMousePosition({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        });
    };
    const sizeClasses = {
        default: "h-10 px-6 py-2 text-sm",
        sm: "h-8 px-4 text-xs",
        lg: "h-12 px-8 text-base",
        icon: "h-10 w-10",
    };
    const glowClasses = {
        low: "shadow-[0_0_15px_rgba(99,102,241,0.3)]",
        medium: "shadow-[0_0_25px_rgba(99,102,241,0.5)]",
        high: "shadow-[0_0_40px_rgba(99,102,241,0.7)]",
    };
    return (<motion.button ref={ref} className={cn("relative inline-flex items-center justify-center gap-2", "rounded-lg font-medium overflow-hidden", "transition-all duration-300", "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50", "disabled:pointer-events-none disabled:opacity-50", variant === "default" && [
            "bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600",
            "text-white",
            "hover:from-indigo-500 hover:via-purple-500 hover:to-pink-500",
        ], variant === "glow" && [
            "bg-gradient-to-r from-blue-600 to-violet-600",
            "text-white",
            isHovered && glowClasses[glowIntensity],
        ], variant === "particles" && [
            "bg-gradient-to-br from-indigo-600 via-purple-600 to-fuchsia-600",
            "text-white",
        ], variant === "gradient" && [
            "bg-[length:200%_200%]",
            "bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-600",
            "text-white animate-gradient",
        ], variant === "teal" && [
            "bg-gradient-to-r from-teal-600 via-emerald-500 via-cyan-500 to-teal-600",
            "bg-[length:300%_100%]",
            "text-white",
            isHovered && "shadow-[0_0_35px_rgba(20,184,166,0.6)]",
        ], sizeClasses[size], className)} onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)} onMouseMove={handleMouseMove} disabled={disabled} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} initial={{ opacity: 0, y: 10 }} animate={{
            opacity: 1,
            y: 0,
            backgroundPosition: variant === "teal" ? ["0% 50%", "100% 50%", "0% 50%"] : undefined,
        }} transition={{
            duration: 0.3,
            ease: "easeOut",
            backgroundPosition: variant === "teal" ? {
                duration: 20,
                times: [0, 0.25, 0.75],
                repeat: Infinity,
                ease: "easeInOut",
            } : undefined,
        }} {...props}>
        
        {isHovered && (<motion.div className="absolute inset-0 pointer-events-none rounded-lg overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <motion.div className="absolute inset-0" style={{
                background: "linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.6) 50%, transparent 60%)",
                backgroundSize: "200% 100%",
            }} animate={{
                backgroundPosition: ["-100% 0%", "200% 0%"],
            }} transition={{
                duration: 1.2,
                ease: "easeInOut",
            }}/>
          </motion.div>)}

        
        {isHovered && variant !== "gradient" && (<motion.div className="absolute inset-0 pointer-events-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{
                background: `radial-gradient(circle 100px at ${mousePosition.x}px ${mousePosition.y}px, rgba(255,255,255,0.2), transparent 80%)`,
            }}/>)}

        
        <motion.div className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-500" style={{
            background: "linear-gradient(45deg, transparent 30%, rgba(255,255,255,0.1) 50%, transparent 70%)",
            backgroundSize: "200% 200%",
        }} animate={{
            backgroundPosition: ["0% 0%", "100% 100%", "100% 100%", "0% 0%"],
        }} transition={{
            duration: 23,
            times: [0, 0.13, 0.565, 0.695],
            repeat: Infinity,
            ease: "easeInOut",
        }}/>

        
        {variant === "particles" && isHovered && (<>
            {[...Array(8)].map((_, i) => (<motion.div key={i} className="absolute w-1 h-1 bg-white rounded-full" initial={{
                    x: mousePosition.x,
                    y: mousePosition.y,
                    opacity: 1,
                }} animate={{
                    x: mousePosition.x + (Math.random() - 0.5) * 100,
                    y: mousePosition.y + (Math.random() - 0.5) * 100,
                    opacity: 0,
                }} transition={{
                    duration: 1,
                    ease: "easeOut",
                }}/>))}
          </>)}

        
        <motion.div className="absolute inset-0 rounded-lg" style={{
            background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)",
            backgroundSize: "200% 100%",
        }} animate={{
            backgroundPosition: ["-100% 0%", "200% 0%", "200% 0%", "-100% 0%"],
        }} transition={{
            duration: 24,
            times: [0, 0.167, 0.583, 0.75],
            repeat: Infinity,
            ease: "easeInOut",
        }}/>

        
        {showIcon && size !== "icon" && (<motion.div animate={{
                rotate: isHovered ? 360 : 0,
            }} transition={{
                duration: 0.6,
                ease: "easeInOut",
            }}>
            <Sparkles className="w-4 h-4 relative z-10"/>
          </motion.div>)}

        
        {children}

        
        <motion.div className="absolute inset-0 rounded-lg bg-white" initial={{ scale: 0, opacity: 0.5 }} whileTap={{
            scale: 2,
            opacity: 0,
        }} transition={{
            duration: 0.6,
        }}/>
      </motion.button>);
});
AnimatedAIButton.displayName = "AnimatedAIButton";
export { AnimatedAIButton };
