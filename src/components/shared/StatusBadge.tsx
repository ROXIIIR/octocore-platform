import { cn } from "@/lib/utils";

type BadgeVariant = "success" | "warning" | "error" | "info" | "neutral" | "purple" | "orange";

const variantStyles: Record<BadgeVariant, string> = {
  success: "bg-hotel-success/10 text-hotel-success border-hotel-success/20",
  warning: "bg-hotel-warning/10 text-hotel-warning border-hotel-warning/20",
  error: "bg-destructive/10 text-destructive border-destructive/20",
  info: "bg-hotel-info/10 text-hotel-info border-hotel-info/20",
  neutral: "bg-muted text-muted-foreground border-border",
  purple: "bg-hotel-purple-light text-hotel-purple border-hotel-purple/20",
  orange: "bg-hotel-orange-light text-hotel-orange border-hotel-orange/20",
};

const statusMap: Record<string, BadgeVariant> = {
  active: "success", paid: "success", confirmed: "success", checked_in: "purple", checked_out: "info",
  trialing: "info", pending: "warning", partial: "warning", past_due: "warning",
  suspended: "error", canceled: "error", failed: "error", error: "error", refunded: "neutral",
  available: "success", occupied: "purple", reserved: "orange", maintenance: "warning",
  success: "success", warning: "warning",
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const variant = statusMap[status] || "neutral";
  const label = status.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());

  return (
    <span className={cn(
      "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize",
      variantStyles[variant],
      className,
    )}>
      {label}
    </span>
  );
}
