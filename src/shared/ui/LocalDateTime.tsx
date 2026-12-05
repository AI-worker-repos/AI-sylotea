"use client";

import { useEffect, useState } from "react";
import {
  formatDateTimeBd,
  formatDateTimeLocal,
  toDateTimeAttr,
} from "@/shared/lib/datetime";

type Props = {
  value: Date | string | number | null | undefined;
  /** Longer date on success/receipt surfaces */
  dateStyle?: "full" | "long" | "medium" | "short";
  timeStyle?: "full" | "long" | "medium" | "short";
  className?: string;
};

/**
 * Shows the viewer's local timezone after mount.
 * SSR / first paint uses BD (GMT+6) with an explicit "BD time" label
 * so hydration stays stable and server logs stay honest.
 */
export default function LocalDateTime({
  value,
  dateStyle = "medium",
  timeStyle = "short",
  className,
}: Props) {
  const [label, setLabel] = useState(() =>
    formatDateTimeBd(value, { dateStyle, timeStyle }),
  );

  useEffect(() => {
    setLabel(formatDateTimeLocal(value, { dateStyle, timeStyle }));
  }, [value, dateStyle, timeStyle]);

  const dateTime = toDateTimeAttr(value);

  return (
    <time dateTime={dateTime || undefined} className={className} suppressHydrationWarning>
      {label}
    </time>
  );
}
