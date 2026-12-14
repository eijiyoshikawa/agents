import { Shell } from "@/components/Shell";
import { Card } from "@/components/ui";
import { record, requireCtx } from "@/core/guard";
import { SAMPLE_INQUIRY, customers } from "@/demos/security/data";
import { can } from "@/core/rbac";
import { MaskDemo } from "./MaskDemo";
import { AuditSection, CryptoSection, IpSection, RoleSection, ScopeSection, SessionSection } from "./sections";

export default async function SecurityDemo() {
  const ctx = await requireCtx();
  const rows = customers();
  record(ctx, "閲覧", "セキュリティ対策版", "取引先一覧");
  return (
    <Shell ctx={ctx} active="security" title="#2 セキュリティ対策版"
      lead="作ったシステムが、どう守られているかを順に見せます。どのデモにも同じ仕組みが入っています。">
      <ScopeSection />
      <RoleSection ctx={ctx} rows={rows} />
      <CryptoSection ctx={ctx} rows={rows} />
      <Card title="AIに送る前の伏せ字" id="mask">
        <p className="mb-3 text-sm text-muted">生成AIに顧客情報をそのまま入れるのは、よくある事故の入口です。送る前に自動で伏せ字にします。</p>
        <MaskDemo key={ctx.role} initial={SAMPLE_INQUIRY} canUseAi={can(ctx.role, "use_ai")} />
      </Card>
      <AuditSection ctx={ctx} />
      <IpSection ctx={ctx} />
      <SessionSection />
    </Shell>
  );
}
