/** ★★★★☆ redondeado, como en el boceto. */
export default function Stars({ value, className = "" }: { value: number; className?: string }) {
  const n = Math.round(value);
  return (
    <span className={`tracking-[1px] whitespace-nowrap text-accent ${className}`} aria-label={`${value.toFixed(1)} de 5 estrellas`}>
      {"★".repeat(n)}
      {"☆".repeat(5 - n)}
    </span>
  );
}
