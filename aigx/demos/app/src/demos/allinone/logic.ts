import type { Deal, Invoice, Stage } from "./data";
import { STAGES } from "./data";

export function byStage(deals: Deal[]) {
  return STAGES.map((stage: Stage) => {
    const list = deals.filter((d) => d.stage === stage);
    return { stage, list, amount: list.reduce((n, d) => n + d.amount, 0) };
  });
}

export function marginRate(d: Pick<Deal, "amount" | "cost">): number {
  return d.amount ? (d.amount - d.cost) / d.amount : 0;
}

/** 期日を過ぎても入金がない請求 */
export function overdue(invoices: Invoice[], today: string): Invoice[] {
  return invoices.filter((i) => !i.paid && i.dueAt < today);
}

export function receivable(invoices: Invoice[]): number {
  return invoices.filter((i) => !i.paid).reduce((n, i) => n + i.amount, 0);
}
