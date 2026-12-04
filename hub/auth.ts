import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "./auth.config";
import { clearFailures, clientKey, isBlocked, recordFailure } from "@/lib/login-limiter";
import { applyMemberCheck, needsRevalidation } from "@/lib/member-status";
import { checkMember, findMember, normalizeEmail, resolveMember, type Member } from "@/lib/members";
import { findMemberRecord } from "@/lib/member-store";
import { loadPasswordHashes, verifyPassword } from "@/lib/password";
import { isRole } from "@/lib/roles";

/**
 * メールアドレス + パスワード。
 * 1) DB（hub_member）に登録されたメンバー: DB のハッシュで検証（無効化されたメンバーは拒否）
 * 2) config/members.json のメンバー（役員）: HUB_PASSWORD_HASHES（env）のハッシュで検証
 */
const credentials = Credentials({
  id: "credentials",
  name: "メールアドレスとパスワード",
  credentials: { email: { label: "メールアドレス" }, password: { label: "パスワード", type: "password" } },
  async authorize(raw, req) {
    const key = clientKey(req);
    if (isBlocked(key)) return null;
    const email = normalizeEmail(typeof raw?.email === "string" ? raw.email : null);
    const password = typeof raw?.password === "string" ? raw.password : "";
    if (!email) return null;
    // DB は 1 回だけ読む。照合済みのメンバー情報を返し、signIn / jwt コールバックで同じ行を読み直さない（ログイン時の DB 往復 3 回 → 1 回）
    const rec = await findMemberRecord(email).catch(() => undefined);
    let ok = false;
    let member: Member | null = null;
    if (rec) {
      ok = rec.active && verifyPassword(password, rec.passwordHash ?? undefined);
      member = { email: rec.email, name: rec.name, role: rec.role, allow: rec.allow, mustChangePassword: rec.mustChangePassword };
    } else {
      // DB に無い（または DB に届かない）ときは設定ファイルのメンバー（findMember の DB 以外の分岐と同じ）
      member = resolveMember(email);
      ok = member !== null && verifyPassword(password, loadPasswordHashes()[member.email]);
    }
    if (!ok || !member) {
      recordFailure(key);
      return null;
    }
    clearFailures(key);
    return { id: email, email, name: member.name, role: member.role, allow: member.allow ?? null, mustChangePassword: Boolean(member.mustChangePassword) };
  },
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [...authConfig.providers, credentials],
  callbacks: {
    ...authConfig.callbacks,
    // DB のメンバーも許可する（Edge 用の auth.config は設定ファイルのみ）
    async signIn({ user, account }) {
      // パスワードログインは authorize で有効なメンバーと確認済み
      if (account?.provider === "credentials" && isRole(user.role)) return true;
      return (await findMember(user.email, user.name)) !== null;
    },
    async jwt({ token, user, trigger }) {
      // ログイン時に加え、5 分ごとにメンバー情報（氏名・役割・見られる項目）を確かめ直す。
      // 設定ファイルや管理画面で直した氏名・権限が、再ログインなしで反映されるようにする。
      // 無効化・削除されたメンバーは null を返す（トークンを残さない＝ログインが切れる）。
      // 画面表示（サーバーコンポーネント）からは Cookie を書き戻せないので、Cookie の更新と破棄は middleware が行う。
      const now = Math.floor(Date.now() / 1000);
      if (user && isRole(user.role) && user.email) {
        // パスワードログイン直後: authorize が読んだばかりの内容をそのまま使う
        token.email = user.email;
        token.name = user.name;
        token.role = user.role;
        token.allow = user.allow ?? null;
        token.mustChange = Boolean(user.mustChangePassword);
        token.refreshedAt = now;
        return token;
      }
      if (user) {
        // Google ログイン直後: DB を直接読む。メンバーと確認できなければトークンを作らない
        const member = await findMember(user.email, user.name);
        return member ? applyMemberCheck(token, { status: "active", member }, now) : null;
      }
      if (trigger === "update" || needsRevalidation(token, now)) {
        // 定期の確認はキャッシュ経由（管理画面での変更は即時に無効化される）。明示更新時は DB を直接読む
        const check = await checkMember(token.email, token.name, { cached: trigger !== "update" });
        return applyMemberCheck(token, check, now);
      }
      return token;
    },
  },
});
