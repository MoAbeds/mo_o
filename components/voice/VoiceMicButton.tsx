"use client";

import { Mic, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface VoiceMicButtonProps {
  onClick: () => void;
  isListening: boolean;
  isProcessing?: boolean;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function VoiceMicButton({
  onClick,
  isListening,
  isProcessing = false,
  disabled = false,
  className,
  size = "md",
}: VoiceMicButtonProps) {
  // Sizing adjustments
  const sizes = {
    sm: "w-8 h-8",
    md: "w-10 h-10",
    lg: "w-16 h-16",
  };

  const iconSizes = {
    sm: 14,
    md: 18,
    lg: 28,
  };

  return (
    <div className="relative inline-flex items-center justify-center">
      {/* Pulsing ring animation when listening */}
      {isListening && !isProcessing && (
        <>
          <div
            className="absolute inset-0 rounded-full bg-red-500/30 animate-ping"
            style={{ animationDuration: "2s" }}
          />
          <div className="absolute inset-m2 rounded-full border border-red-500/50 animate-pulse" />
        </>
      )}

      <button
        type="button"
        onClick={onClick}
        disabled={disabled || isProcessing}
        className={cn(
          "rounded-full flex items-center justify-center transition-all z-10 shrink-0",
          sizes[size],

          // Idle state
          !isListening &&
            !isProcessing &&
            "bg-white/5 hover:bg-white/10 text-white/60 hover:text-white border border-white/10",

          // Listening state
          isListening &&
            !isProcessing &&
            "bg-red-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.5)] border-transparent scale-110",

          // Processing state
          isProcessing && "bg-indigo-500 text-white opacity-80 cursor-wait",

          disabled && "opacity-50 cursor-not-allowed",

          className,
        )}
        title={
          isListening ? "Listening... Click to stop" : "Start Voice Dictation"
        }
      >
        {isProcessing ? (
          <Loader2 size={iconSizes[size]} className="animate-spin" />
        ) : (
          <Mic
            size={iconSizes[size]}
            className={cn(isListening && "animate-pulse")}
          />
        )}
      </button>
    </div>
  );
}
