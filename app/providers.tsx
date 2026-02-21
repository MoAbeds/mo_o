"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { NextIntlClientProvider } from "next-intl";
import { DirectionProvider } from "@radix-ui/react-direction";
import { useUIStore } from "@/lib/stores/uiStore";

// Static imports for client bundles
import enMessages from "@/messages/en.json";
import arMessages from "@/messages/ar.json";

export function Providers({ children }: { children: React.ReactNode }) {
  const { language } = useUIStore();
  const [mounted, setMounted] = useState(false);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent hydration mismatch for directional rendering
  if (!mounted) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  }

  const direction = language === "ar" ? "rtl" : "ltr";
  const messages = language === "ar" ? arMessages : enMessages;

  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale={language} messages={messages}>
        <DirectionProvider dir={direction}>
          <div
            dir={direction}
            className={direction === "rtl" ? "font-arabic" : ""}
          >
            {children}
          </div>
        </DirectionProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
