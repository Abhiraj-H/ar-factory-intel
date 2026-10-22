"use client";

import { Printer } from "lucide-react";

export function PrintButton({ children }: { children: React.ReactNode }) {
  return (
    <button type="button" className="button button-primary" onClick={() => window.print()}>
      <Printer size={18} aria-hidden="true" />
      {children}
    </button>
  );
}
