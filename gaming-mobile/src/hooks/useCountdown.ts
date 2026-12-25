import { useEffect, useState } from 'react';

export function useCountdown(targetIso: string): string {
  const [label, setLabel] = useState(() => formatRemaining(targetIso));

  useEffect(() => {
    const interval = setInterval(() => setLabel(formatRemaining(targetIso)), 1000);
    return () => clearInterval(interval);
  }, [targetIso]);

  return label;
}

function formatRemaining(targetIso: string): string {
  const diffMs = new Date(targetIso).getTime() - Date.now();
  if (diffMs <= 0) return 'now';

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}
