"use client";

import { useState } from "react";
import Link from "next/link";
import { ShareIcon } from "@/components/icons";
import { rethrowUnlessOffline } from "@/lib/connection";
import { posterImage } from "@/lib/poster-image";

/** Print the poster, or save or send it as a picture. Any of them ticks the Get started step. */
export function PosterActions({ slug, shop, onReady }: { slug: string; shop: string; onReady: () => Promise<void> }) {
  const [message, setMessage] = useState("");
  const [working, setWorking] = useState(false);

  // The poster is already out, so a dropped connection only leaves the step unticked.
  const ready = () => void onReady().catch(rethrowUnlessOffline);

  async function saveOrSend() {
    setMessage("");
    setWorking(true);
    try {
      const sheet = document.querySelector<HTMLElement>(".poster-sheet");
      if (!sheet) return;
      const file = new File([await posterImage(sheet)], `${slug}-qr-poster.png`, { type: "image/png" });
      if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: `${shop} QR poster` });
          ready();
          return;
        } catch (error) {
          // Closing the share sheet isn't an error. Anything else falls back to a download.
          if (error instanceof DOMException && error.name === "AbortError") return;
        }
      }
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setMessage("Poster saved as a picture. Look in your downloads.");
      ready();
    } catch (error) {
      console.error("Poster image failed", error);
      setMessage("Couldn't make the picture on this device. Take a screenshot of the poster instead.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="poster-actions no-print">
      <button
        className="button"
        type="button"
        onClick={() => {
          window.print();
          ready();
        }}
      >
        Print
      </button>
      <button className="button button-secondary" type="button" onClick={saveOrSend} disabled={working} aria-busy={working}>
        <ShareIcon />
        {working ? "Making the picture…" : "Save or send poster"}
      </button>
      <p className="field-ok" role="status">
        {message}
      </p>
      <p className="field-help">
        No printer? Send the picture to a print shop, or{" "}
        <Link href={`/display/${encodeURIComponent(slug)}`} onClick={ready}>
          show the QR on a TV or tablet
        </Link>
        .
      </p>
    </div>
  );
}
