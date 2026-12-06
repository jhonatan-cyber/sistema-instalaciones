import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/format-utils";
import { cn } from "@/lib/utils";

interface StatWidgetProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color: string;
  bgColor: string;
  borderColor?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  /** When true the card subtly pulses to indicate a background refresh. */
  isRefreshing?: boolean;
}

/**
 * Animated counter that transitions from old value to new over `duration` ms.
 * Only used for numeric values; strings are displayed instantly.
 */
function AnimatedNumber({
  value,
  format,
  duration = 400,
}: {
  value: number;
  format: (n: number) => string;
  duration?: number;
}) {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);
  const mountedRef = useRef(false);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const from = fromRef.current;
    const to = value;
    // First render: show final value immediately (no animation)
    if (!mountedRef.current) {
      mountedRef.current = true;
      fromRef.current = to;
      setDisplay(to);
      return;
    }
    if (from === to) return;

    const start = performance.now();
    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        fromRef.current = to;
      }
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, duration]);

  return <>{format(display)}</>;
}

export function StatWidget({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  bgColor,
  borderColor,
  trend,
  isRefreshing,
}: StatWidgetProps) {
  const formatValue = (val: string | number) => {
    if (typeof val === "string") return val;
    if (typeof val === "number") {
      const isCurrency =
        title.toLowerCase().includes("total") ||
        title.toLowerCase().includes("balance") ||
        title.toLowerCase().includes("ingreso") ||
        title.toLowerCase().includes("gasto") ||
        title.toLowerCase().includes("compra");
      return isCurrency ? formatCurrency(val) : formatNumber(val);
    }
    return val;
  };

  const derivedBorderColor =
    borderColor || (color ? color.replace("text-", "border-") + "/50" : "border-border/80");

  const isNumericValue = typeof value === "number";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <Card
        className={cn(
          "hover:shadow-md transition-all duration-200 border shadow-sm sm:shadow-none",
          derivedBorderColor,
          isRefreshing && "ring-1 ring-blue-200 dark:ring-blue-800",
        )}
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 px-3 sm:px-6 pt-3 sm:pt-6">
          <CardTitle className="text-[10px] sm:text-sm font-medium text-muted-foreground uppercase tracking-tight sm:normal-case sm:tracking-normal leading-tight">
            {title}
          </CardTitle>
          <div
            className={cn(
              "p-1 sm:p-2 rounded-lg flex-shrink-0 transition-colors duration-200",
              bgColor,
              isRefreshing && "animate-pulse",
            )}
          >
            <Icon className={cn("h-3 w-3 sm:h-4 sm:w-4", color)} />
          </div>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
          <div className="text-base sm:text-2xl font-bold leading-tight tracking-tight min-h-[1.5rem]">
            <AnimatePresence mode="wait">
              {isNumericValue ? (
                <motion.span
                  key={value as number}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                >
                  <AnimatedNumber
                    value={value as number}
                    format={formatValue as (n: number) => string}
                  />
                </motion.span>
              ) : (
                <motion.span
                  key={String(value)}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {formatValue(value)}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          {subtitle && (
            <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 leading-tight truncate">
              {subtitle}
            </p>
          )}
          {trend && (
            <div
              className={cn(
                "text-[10px] sm:text-xs mt-1 flex items-center gap-1",
                trend.isPositive ? "text-green-600" : "text-red-600",
              )}
            >
              <span>{trend.isPositive ? "↗" : "↘"}</span>
              <span className="truncate">
                {Math.abs(trend.value)}% vs mes anterior
              </span>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}