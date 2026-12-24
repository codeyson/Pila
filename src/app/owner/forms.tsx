"use client";

import { useActionState } from "react";
import { PasswordInput } from "@/components/password-input";
import { NO_CONNECTION, orOffline } from "@/lib/connection";
import type { FormState } from "./actions";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;
const empty: FormState = { error: null, ok: null };
/** Keeps what was typed in the form's first field, except a PIN. */
const offline = (_prev: FormState, formData: FormData): FormState => {
  const typed = formData.get("email") ?? formData.get("threshold") ?? formData.get("slug");
  return { error: NO_CONNECTION, ok: null, value: typed === null ? undefined : String(typed) };
};

function Feedback({ state, id }: { state: FormState; id: string }) {
  if (state.error)
    return (
      <p id={id} className="field-error" role="alert">
        {state.error}
      </p>
    );
  if (state.ok)
    return (
      <p id={id} className="field-ok" role="status">
        {state.ok}
      </p>
    );
  return null;
}

export function SignInForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(orOffline(action, offline), empty);
  return (
    <form action={formAction} className="form">
      <label htmlFor="email" className="field-label">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="username"
        className="input input-text"
        defaultValue={state.value}
        key={state.value}
        required
      />
      <label htmlFor="password" className="field-label">Password</label>
      <PasswordInput id="password" name="password" autoComplete="current-password" required />
      <Feedback state={state} id="signin-feedback" />
      <button className="button" type="submit" disabled={pending} aria-busy={pending}>
        {pending && <span className="spinner" aria-hidden="true" />}
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="field-help">
        Forgot your password? Message the PilaPilot team on the number you used to sign up, and we&apos;ll reset it.
      </p>
    </form>
  );
}

export function ThresholdForm({ action, current }: { action: Action; current: number }) {
  const [state, formAction, pending] = useActionState(orOffline(action, offline), empty);
  return (
    <form action={formAction} className="form">
      <label htmlFor="threshold" className="field-label">Send the SMS when this many people are ahead</label>
      <input
        id="threshold"
        name="threshold"
        type="number"
        min={0}
        max={20}
        step={1}
        defaultValue={state.value ?? current}
        key={state.value ?? current}
        className="input input-text"
        aria-describedby="threshold-help threshold-feedback"
        required
      />
      <p id="threshold-help" className="field-help">
        3 works for most shops. Use a bigger number if each customer takes long.
      </p>
      <Feedback state={state} id="threshold-feedback" />
      <button className="button button-secondary" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}

export function StaffPinForm({ action, isSet }: { action: Action; isSet: boolean }) {
  const [state, formAction, pending] = useActionState(orOffline(action, offline), empty);
  return (
    <form action={formAction} className="form">
      <label htmlFor="pin" className="field-label">{isSet ? "New Staff PIN" : "Choose a Staff PIN"}</label>
      <input
        id="pin"
        name="pin"
        className="input"
        inputMode="numeric"
        pattern="[0-9]*"
        minLength={6}
        maxLength={8}
        autoComplete="off"
        aria-describedby="pin-help pin-feedback"
        required
      />
      <p id="pin-help" className="field-help">
        {isSet
          ? "6 to 8 digits. Changing it signs out every staff phone."
          : "6 to 8 digits. Your workers type it once on their phone to run the line."}
      </p>
      <Feedback state={state} id="pin-feedback" />
      <button className="button button-secondary" type="submit" disabled={pending}>
        {pending ? "Saving…" : isSet ? "Change Staff PIN" : "Set Staff PIN"}
      </button>
    </form>
  );
}

export function SlugForm({ action, current, host }: { action: Action; current: string; host: string }) {
  const [state, formAction, pending] = useActionState(orOffline(action, offline), empty);
  return (
    <form action={formAction} className="form">
      <label htmlFor="slug" className="field-label">Your link</label>
      <input
        id="slug"
        name="slug"
        className="input input-text"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        defaultValue={state.value ?? current}
        key={state.value ?? current}
        aria-describedby="slug-help slug-feedback"
        required
      />
      <p id="slug-help" className="field-help">
        Customers open {host}/q/<strong>{current}</strong>. If you change it, print a new QR poster. Your old poster,
        Staff link and TV display keep working.
      </p>
      <Feedback state={state} id="slug-feedback" />
      <button className="button button-secondary" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Change link"}
      </button>
    </form>
  );
}

export function PrintButton() {
  return (
    <button className="button no-print" type="button" onClick={() => window.print()}>
      Print
    </button>
  );
}
