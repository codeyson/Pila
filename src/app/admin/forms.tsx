"use client";

import { useActionState } from "react";
import type { AdminFormState } from "./actions";

type Action = (prev: AdminFormState, formData: FormData) => Promise<AdminFormState>;
const empty: AdminFormState = { error: null, ok: null };

function Feedback({ state }: { state: AdminFormState }) {
  if (state.error) return <p className="field-error" role="alert">{state.error}</p>;
  if (state.ok) return <p className="field-ok" role="status">{state.ok}</p>;
  return null;
}

export function AdminSignInForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, empty);
  return (
    <form action={formAction} className="form">
      <label htmlFor="password" className="field-label">Admin password</label>
      <input id="password" name="password" type="password" autoComplete="current-password" className="input input-text" required />
      <Feedback state={state} />
      <button className="button" type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

export function ResetPasswordForm({ action, slug }: { action: Action; slug: string }) {
  const [state, formAction, pending] = useActionState(action, empty);
  return (
    <form action={formAction} className="form">
      <label htmlFor={`reset-${slug}`} className="field-label">New Owner password</label>
      <input id={`reset-${slug}`} name="password" type="text" minLength={8} autoComplete="off" className="input input-text" required />
      <Feedback state={state} />
      <button className="button button-secondary" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Reset password"}
      </button>
    </form>
  );
}

export function DeleteBusinessForm({ action, slug }: { action: Action; slug: string }) {
  const [state, formAction, pending] = useActionState(action, empty);
  return (
    <form action={formAction} className="form">
      <label htmlFor={`delete-${slug}`} className="field-label">
        Type <strong>{slug}</strong> to delete this Business and all its data. This can&apos;t be undone.
      </label>
      <input id={`delete-${slug}`} name="confirm" autoComplete="off" autoCapitalize="none" className="input input-text" required />
      <Feedback state={state} />
      <button className="button button-danger" type="submit" disabled={pending}>
        {pending ? "Deleting…" : "Delete Business"}
      </button>
    </form>
  );
}
