"use client";

import { useState, type InputHTMLAttributes } from "react";

/** A password field people can check before sending, since a mistyped one means asking the Pila team for a reset. */
export function PasswordInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className">) {
  const [shown, setShown] = useState(false);
  return (
    <div className="password">
      <input {...props} type={shown ? "text" : "password"} className="input input-text" autoCapitalize="none" spellCheck={false} />
      <button type="button" onClick={() => setShown(!shown)} aria-pressed={shown} aria-label="Show password">
        {shown ? "Hide" : "Show"}
      </button>
    </div>
  );
}
