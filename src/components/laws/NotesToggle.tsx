"use client";

import { useEffect, useState } from "react";

const KEY = "leymx-notes-off";

/** Hides the amendment notes ("Párrafo reformado DOF…") for an uninterrupted read. Remembered on the device. */
export function NotesToggle() {
  const [off, setOff] = useState(false);

  useEffect(() => {
    setOff(window.localStorage.getItem(KEY) === "1");
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("notes-off", off);
    return () => document.documentElement.classList.remove("notes-off");
  }, [off]);

  return (
    <label className="tool-btn">
      <input
        type="checkbox"
        className="size-4 accent-[var(--accent)]"
        checked={off}
        onChange={(e) => {
          setOff(e.target.checked);
          window.localStorage.setItem(KEY, e.target.checked ? "1" : "0");
        }}
      />
      Ocultar notas de reforma
    </label>
  );
}
