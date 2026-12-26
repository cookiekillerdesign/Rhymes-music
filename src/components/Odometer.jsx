import { formatExact } from "../lib/format";

const DIGITS = "0123456789".split("");

/**
 * Механический счётчик: каждая цифра — барабан, который докручивается до нужной.
 * length — число барабанов: у чисел короче ведущие нули остаются на месте, но гаснут,
 * поэтому ширина счётчика не прыгает. Скринридер читает обычное число.
 */
export default function Odometer({ value, length = String(value).length, className = "" }) {
  const digits = String(value).padStart(length, "0").split("");
  const lead = length - String(value).length;
  return (
    <span className={`odo ${className}`}>
      <span className="sr-only">{formatExact(value)}</span>
      <span className="odo__drums" aria-hidden="true">
        {digits.map((d, i) => (
          <span key={length - i} className={`odo__digit ${i < lead ? "is-lead" : ""} ${i && (length - i) % 3 === 0 ? "is-group" : ""}`}>
            <span className="odo__strip" style={{ transform: `translateY(${-Number(d) * 10}%)`, transitionDelay: `${(length - i) * 35}ms` }}>
              {DIGITS.map((n) => <i key={n}>{n}</i>)}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
