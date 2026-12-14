import { Shell } from "@/components/Shell";
import { SubNav } from "@/components/SubNav";
import { Card } from "@/components/ui";
import { record, requireCtx } from "@/core/guard";
import { can } from "@/core/rbac";
import { PAST_ESTIMATES } from "@/demos/civil/data";
import { CIVIL_NAV } from "../nav";
import { EstimateTool } from "./EstimateTool";

export default async function EstimatePage() {
  const ctx = await requireCtx();
  record(ctx, "閲覧", "見積の下書き", "");
  return (
    <Shell ctx={ctx} active="civil" title="見積の下書き" lead="案件の説明を入れると、社内の過去の工事から似ているものを探し、その単価を根拠に下書きを作ります。">
      <SubNav items={CIVIL_NAV} active="/demo/civil/estimate" />
      <Card title={`社内の過去の見積（サンプル ${PAST_ESTIMATES.length}件）を根拠にします`}>
        <EstimateTool key={ctx.role} canEdit={can(ctx.role, "edit")} canUseAi={can(ctx.role, "use_ai")} />
      </Card>
    </Shell>
  );
}
