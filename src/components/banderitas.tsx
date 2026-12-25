/** Fiesta bunting along the top of a call: the one moment in the app worth a party. Decorative. */
export function Banderitas() {
  return (
    <div className="banderitas" aria-hidden="true">
      {Array.from({ length: 11 }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  );
}
