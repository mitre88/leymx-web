"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copies the citation of the article and the address of its page. */
export function CopyCite({ cite }: { cite: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${cite} ${window.location.href.split("#")[0]}`);
      setState("done");
    } catch {
      setState("failed");
    }
    window.setTimeout(() => setState("idle"), 2400);
  }

  return (
    <button type="button" onClick={copy} className="tool-btn">
      {state === "done" ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      <span aria-live="polite">
        {state === "done" ? "Cita copiada" : state === "failed" ? "No se pudo copiar" : "Copiar cita"}
      </span>
    </button>
  );
}
