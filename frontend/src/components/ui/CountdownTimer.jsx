import { useEffect, useState } from 'react';
import { getCountdown } from '../../utils/formatters';

/**
 * Isolated countdown component so 1-second ticks never re-render parent pages.
 */
export default function CountdownTimer({
  deadline,
  expiredLabel = 'Expired',
  fallbackLabel = 'Due soon',
  onExpire,
  className = '',
}) {
  const [countdown, setCountdown] = useState(() => getCountdown(deadline));

  useEffect(() => {
    const initial = getCountdown(deadline);
    setCountdown(initial);
    if (!deadline || initial?.expired) {
      if (initial?.expired) onExpire?.();
      return;
    }

    const interval = window.setInterval(() => {
      const next = getCountdown(deadline);
      setCountdown(next);
      if (next?.expired) {
        window.clearInterval(interval);
        onExpire?.();
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [deadline]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!countdown) return <span className={className}>{fallbackLabel}</span>;
  return (
    <span className={className}>
      {countdown.expired ? expiredLabel : countdown.label}
    </span>
  );
}
