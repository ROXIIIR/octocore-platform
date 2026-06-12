import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface KPICardProps {
  title: string;
  value: string | number;
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
  icon: LucideIcon;
  iconColor?: string;
  iconClassName?: string;
}

export function KPICard({ title, value, change, changeType = "neutral", icon: Icon, iconColor, iconClassName }: KPICardProps) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-premium transition-shadow hover:shadow-premium-lg">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold font-display tracking-tight">{value}</p>
          {change && (
            <p className={cn(
              "text-xs font-medium",
              changeType === "positive" && "text-hotel-success",
              changeType === "negative" && "text-destructive",
              changeType === "neutral" && "text-muted-foreground",
            )}>
              {change}
            </p>
          )}
        </div>
        <div className={cn(
          "rounded-lg p-2.5",
          iconColor || "bg-hotel-purple/10 dark:bg-hotel-purple/20"
        )}>
          <Icon className={cn(
            "h-5 w-5",
            iconClassName || "text-hotel-purple"
          )} />
        </div>
      </div>
    </div>
  );
}
