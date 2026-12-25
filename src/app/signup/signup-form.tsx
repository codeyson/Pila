"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { PasswordInput } from "@/components/password-input";
import { NO_CONNECTION, orOffline } from "@/lib/connection";
import { slugify } from "@/queue/slug";
import type { SignUpField } from "@/owner/owner";
import type { SignUpState } from "./actions";

const empty: SignUpState = { error: null, field: null, values: { businessName: "", email: "", mobile: "", slug: "" } };

export function SignUpForm({
  action,
  baseUrl,
}: {
  action: (prev: SignUpState, formData: FormData) => Promise<SignUpState>;
  baseUrl: string;
}) {
  const [state, formAction, pending] = useActionState(
    orOffline<SignUpState>(action, (_prev, formData) => {
      const typed = (name: string) => String(formData.get(name) ?? "");
      return {
        error: NO_CONNECTION,
        field: null,
        values: { businessName: typed("businessName"), email: typed("email"), mobile: typed("mobile"), slug: typed("slug") },
      };
    }),
    empty,
  );
  // Keyed on what the server sent back, so the form shows the values (and any suggested Slug) after a submit.
  return <Fields key={JSON.stringify(state.values) + state.error} state={state} formAction={formAction} pending={pending} baseUrl={baseUrl} />;
}

function Fields({
  state,
  formAction,
  pending,
  baseUrl,
}: {
  state: SignUpState;
  formAction: (formData: FormData) => void;
  pending: boolean;
  baseUrl: string;
}) {
  const [name, setName] = useState(state.values.businessName);
  const [slug, setSlug] = useState(state.values.slug);
  // The Slug follows the name until the Owner edits it themselves.
  const [slugEdited, setSlugEdited] = useState(state.values.slug !== "" && state.values.slug !== slugify(state.values.businessName));
  const shownSlug = slugEdited ? slug : slugify(name);
  const host = baseUrl.replace(/^https?:\/\//, "");

  // After an error, start again at the field that needs fixing.
  useEffect(() => {
    if (state.field) document.getElementById(state.field)?.focus();
  }, [state.field]);
  const errorAt = (field: SignUpField | null) =>
    state.error !== null &&
    state.field === field && (
      <p id="signup-error" className="field-error" role="alert">
        {state.error}
        {state.emailTaken && (
          <>
            {" "}
            <Link href="/owner">Sign in</Link>
          </>
        )}
      </p>
    );

  const invalid = (field: SignUpField) => state.field === field;
  const described = (field: SignUpField, help?: string) =>
    [help, invalid(field) ? "signup-error" : null].filter(Boolean).join(" ") || undefined;

  return (
    <form action={formAction} className="form">
      <label htmlFor="businessName" className="field-label">Business name</label>
      <input
        id="businessName"
        name="businessName"
        className="input input-text"
        autoComplete="organization"
        value={name}
        onChange={(e) => setName(e.target.value)}
        aria-invalid={invalid("businessName") || undefined}
        aria-describedby={described("businessName")}
        required
      />
      {errorAt("businessName")}

      <label htmlFor="slug" className="field-label">Your link</label>
      <input
        id="slug"
        name="slug"
        className="input input-text"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={shownSlug}
        onChange={(e) => {
          setSlugEdited(true);
          setSlug(e.target.value.toLowerCase());
        }}
        aria-invalid={invalid("slug") || undefined}
        aria-describedby={described("slug", "slug-help")}
        required
      />
      <p id="slug-help" className="field-help">
        Customers open <strong>{host}/q/{shownSlug || "your-shop"}</strong> from your QR poster. Lowercase letters,
        numbers and dashes.
      </p>
      {errorAt("slug")}

      <label htmlFor="email" className="field-label">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        className="input input-text"
        defaultValue={state.values.email}
        aria-invalid={invalid("email") || undefined}
        aria-describedby={described("email")}
        required
      />
      {errorAt("email")}

      <label htmlFor="password" className="field-label">Password</label>
      <PasswordInput
        id="password"
        name="password"
        autoComplete="new-password"
        minLength={8}
        aria-invalid={invalid("password") || undefined}
        aria-describedby={described("password", "password-help")}
        required
      />
      <p id="password-help" className="field-help">At least 8 characters.</p>
      {errorAt("password")}

      <label htmlFor="mobile" className="field-label">Mobile number</label>
      <input
        id="mobile"
        name="mobile"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="0917 123 4567"
        className="input input-text"
        defaultValue={state.values.mobile}
        aria-invalid={invalid("mobile") || undefined}
        aria-describedby={described("mobile", "mobile-help")}
        required
      />
      <p id="mobile-help" className="field-help">So we can reach you about payment and help.</p>
      {errorAt("mobile")}

      {errorAt(null)}
      <button className="button" type="submit" disabled={pending} aria-busy={pending}>
        {pending && <span className="spinner" aria-hidden="true" />}
        {pending ? "Creating your queue…" : "Start free trial"}
      </button>
    </form>
  );
}
