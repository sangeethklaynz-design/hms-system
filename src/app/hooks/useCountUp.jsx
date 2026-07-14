import { useState, useEffect, useRef } from "react";

/**
 * useCountUp — animates a number from 0 to `target` using requestAnimationFrame
 * with an ease-out curve for a smooth, premium feel.
 *
 * @param {number} target   - The final value to count up to
 * @param {number} duration - Animation duration in ms (default 1200)
 * @param {number} delay    - Delay before animation starts in ms (default 0)
 * @returns {number}        - The current animated value
 */
export function useCountUp(target, duration = 1200, delay = 0) {
  const [current, setCurrent] = useState(0);
  const rafRef = useRef(null);
  const startTimeRef = useRef(null);

  useEffect(() => {
    if (target === 0) { setCurrent(0); return; }

    const timeout = setTimeout(() => {
      startTimeRef.current = null;

      const animate = (timestamp) => {
        if (!startTimeRef.current) startTimeRef.current = timestamp;
        const elapsed = timestamp - startTimeRef.current;
        const progress = Math.min(elapsed / duration, 1);
        // Ease-out cubic: decelerates towards the end
        const eased = 1 - Math.pow(1 - progress, 3);
        setCurrent(Math.round(eased * target));

        if (progress < 1) {
          rafRef.current = requestAnimationFrame(animate);
        } else {
          setCurrent(target);
        }
      };

      rafRef.current = requestAnimationFrame(animate);
    }, delay);

    return () => {
      clearTimeout(timeout);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration, delay]);

  return current;
}

/**
 * AnimatedValue — renders a value card number with count-up animation.
 * Handles both plain numbers and currency formatted strings.
 *
 * @param {number}  value      - The final number value
 * @param {string}  prefix     - Optional prefix e.g. "$", "Rs."
 * @param {string}  suffix     - Optional suffix e.g. "%", "k"
 * @param {boolean} isCurrency - If true, formats with toLocaleString()
 * @param {number}  duration   - Animation duration in ms
 * @param {number}  delay      - Delay before animation starts in ms
 * @param {string}  className  - Extra CSS classes
 */
export function AnimatedValue({ value = 0, prefix = "", suffix = "", isCurrency = false, duration = 1200, delay = 0, className = "" }) {
  const animated = useCountUp(Number(value) || 0, duration, delay);
  const display = isCurrency ? animated.toLocaleString() : animated;
  return (
    <span className={className}>
      {prefix}{display}{suffix}
    </span>
  );
}
