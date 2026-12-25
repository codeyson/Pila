"use client";

import { useState } from "react";
import { ShareIcon } from "@/components/icons";
import { BRAND } from "@/lib/brand";

/** Sends workers the Staff link: the phone's share sheet (Messenger, Viber), or a copy on a computer. */
export function ShareStaffLink({ url, shop }: { url: string; shop: string }) {
  const [message, setMessage] = useState("");

  async function share() {
    setMessage("");
    const data = { title: `${shop} on ${BRAND}`, text: `Run the line at ${shop}. Ask me for the Staff PIN.`, url };
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      await navigator.share(data).catch(() => {}); // Closing the share sheet isn't an error.
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied. Paste it in a message to your staff.");
    } catch {
      setMessage(`Copy this link: ${url}`);
    }
  }

  return (
    <div className="share">
      <button className="button button-secondary" type="button" onClick={share}>
        <ShareIcon />
        Send the Staff link
      </button>
      <p className="field-ok" role="status">
        {message}
      </p>
    </div>
  );
}
