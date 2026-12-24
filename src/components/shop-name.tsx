/** The shop's name as the page title. Long names (up to 80 letters) are set smaller so they don't push the page down. */
export function ShopName({ name, className = "business" }: { name: string; className?: string }) {
  return (
    <h1 className={className} data-long={name.length > 28 || undefined}>
      {name}
    </h1>
  );
}
