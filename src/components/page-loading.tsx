import { Brand } from "./icons";

/** What shows at once while a page loads on a slow connection. */
export function PageLoading() {
  return (
    <div className="stack" role="status">
      <Brand />
      <span className="sr-only">Loading…</span>
      <span className="ghost ghost-title" />
      <span className="ghost ghost-card" />
      <span className="ghost ghost-key" />
    </div>
  );
}
