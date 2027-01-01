"use client";

import React, { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "@/context/AuthContext";
import { LocaleProvider } from "@/context/LocaleContext";
import { createQueryClient } from "@/lib/queryClient";

export const RootProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [queryClient] = useState(() => createQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <AuthProvider>
          {children}
          <Toaster
            position="top-center"
            reverseOrder={false}
            toastOptions={{
              duration: 4000,
              style: {
                fontFamily: "var(--font-app, var(--font-cairo)), 'Cairo', sans-serif",
                fontSize: "14px",
              },
            }}
          />
        </AuthProvider>
      </LocaleProvider>
    </QueryClientProvider>
  );
};
