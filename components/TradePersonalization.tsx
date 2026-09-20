"use client";

import { createContext, useContext } from "react";
import type { Personalization } from "@/lib/personalization";

const PersonalizationContext = createContext<Personalization | null>(null);

export function PersonalizationProvider({
  value,
  children,
}: {
  value: Personalization;
  children: React.ReactNode;
}) {
  return (
    <PersonalizationContext.Provider value={value}>
      {children}
    </PersonalizationContext.Provider>
  );
}

/** Profile-derived defaults/options for any client trade form. */
export function usePersonalization(): Personalization | null {
  return useContext(PersonalizationContext);
}
