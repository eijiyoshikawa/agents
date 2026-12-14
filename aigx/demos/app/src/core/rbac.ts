// 役割と権限の一覧。画面・操作・項目の出し分けはすべてここを見る
export const ROLES = ["admin", "manager", "staff", "viewer"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  admin: "管理者",
  manager: "責任者",
  staff: "担当者",
  viewer: "閲覧のみ",
};

export const PERMISSIONS = {
  view_cost: "原価・利益を見る",
  view_pii: "個人情報（電話・メール・住所）を見る",
  edit: "登録・変更する",
  use_ai: "AIで下書きを作る",
  export: "書類を出力・印刷する",
  view_audit: "操作の記録を見る",
  manage_security: "アクセス制限などの設定を変える",
} as const;
export type Permission = keyof typeof PERMISSIONS;

const MATRIX: Record<Role, Permission[]> = {
  admin: ["view_cost", "view_pii", "edit", "use_ai", "export", "view_audit", "manage_security"],
  manager: ["view_cost", "view_pii", "edit", "use_ai", "export"],
  staff: ["edit", "use_ai"],
  viewer: [],
};

export function isRole(v: unknown): v is Role {
  return typeof v === "string" && (ROLES as readonly string[]).includes(v);
}

export function can(role: Role, permission: Permission): boolean {
  return MATRIX[role].includes(permission);
}

export function permissionsOf(role: Role): Permission[] {
  return [...MATRIX[role]];
}
