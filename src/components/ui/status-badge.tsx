"use client";

import { useTranslations } from "next-intl";
import {
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
  Ban,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ResearchStatus } from "@/types/api";

const STATUS_CONFIG: Record<
  ResearchStatus,
  {
    variant: "success" | "secondary" | "warning" | "error" | "outline";
    icon: typeof Clock;
    spin?: boolean;
  }
> = {
  pending: {
    variant: "warning",
    icon: Clock,
  },
  running: {
    variant: "secondary",
    icon: Loader2,
    spin: true,
  },
  completed: {
    variant: "success",
    icon: CheckCircle2,
  },
  failed: {
    variant: "error",
    icon: XCircle,
  },
  cancelled: {
    variant: "outline",
    icon: Ban,
  },
};

export function StatusBadge({ status }: { status: ResearchStatus }) {
  const t = useTranslations("common.status");
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  return (
    <Badge variant={cfg.variant}>
      <Icon className={cfg.spin ? "h-3 w-3 animate-spin" : "h-3 w-3"} />
      {t(status)}
    </Badge>
  );
}
