import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert } from "@/integrations/supabase/types";

type AuditLogType = "admin_action" | "subscription_change" | "auth_event" | "error" | "conversion";
type AuditLogStatus = "success" | "warning" | "error";

interface LogAuditParams {
  type: AuditLogType;
  action: string;
  actor?: string;
  target?: string;
  status?: AuditLogStatus;
  metadata?: string;
}

export async function logAudit({ type, action, actor, target, status = "success", metadata }: LogAuditParams) {
  const { data: { user } } = await supabase.auth.getUser();
  const insert: TablesInsert<"audit_logs"> = {
    type,
    action,
    actor: actor || user?.email || "System",
    target: target || "",
    status,
    metadata: metadata || "",
  };
  await supabase.from("audit_logs").insert(insert);
}
