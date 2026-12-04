# 経営ハブ統合計画 — 全社ダッシュボードの統合入口と共通ログイン

作成: 2026-10-19 ／ 更新: 2026-10-20 ／ 実装: `/hub`（agents リポジトリ）／ 本番: https://hub.let-inc.net ／ 対象外: ゲンバキャリア（※2026-12-04 追記: 管理画面だけ、共通 Cookie ではなくチケット引き継ぎで連携した。`hub/README.md`「ゲンバキャリア管理画面へのログイン」）

## 目的

1. 経営ハブを起点に、全社のダッシュボードへ役員が再ログインなしで移動できるようにする。
2. 情報の分散を防ぐ。入口を一つにし、将来はハブ上に各アプリの KPI サマリーを集約する。
3. 既存の ID / パスワードは当面流用し、段階的に共通ログインへ移行する。既存アプリの挙動は変えない（追加のみ）。

## 決定事項

- 認証は **メールアドレス + パスワード**（Google OAuth クライアントは発行しない。後から任意で追加可能）。
- 役員（`exec`）は次の 3 アカウントのみ: `shota.yoshida@let-inc.net` / `eiyoshi99@gmail.com` / `eiji.yoshikawa@let-inc.net`。
- 親ドメインは `let-inc.net`（Vercel チーム eijiyoshikawas-projects に登録済み。DNS は Xserver）。
- ハブは Vercel プロジェクト `let-hub`（Root Directory `hub`）。既存プロジェクトの設定は変更しない。

## 現状（2026-10-19 棚卸し）

| ダッシュボード | リポジトリ | 現在のホスト | 認証 | 役割 |
|---|---|---|---|---|
| 財務・予実・CF・BEP・試算表・月次決算 | slack_let | slack-let.vercel.app | 共有秘密 1 本（CRON_SECRET）を Cookie 保存 | なし |
| 営業コックピット | agents/sales-cockpit | salescockpit-let.vercel.app | 独自 ID/PW（Notion ユーザーDB、scrypt） | なし |
| 人材紹介 KPI | jinjiLsystem/web | jinji-l-system.vercel.app | Google + ID/PW（共用アカウント含む） | admin / ca / ra |
| 案件 KPI（Recruit Ops）・商談 | masterAI | masterai-marketing.vercel.app | Google（/kpi は実質無認証） | admin / employee / guest |
| 評価制度サイト let-hyoka | agents/outputs/evaluation_criteria | let-hyoka.vercel.app | ブラウザ側パスワード判定 | ページ別 PW |
| Internal Console | agents/console | GitHub Pages | ブラウザ側パスフレーズ | visibility.json |

`let-inc.net` 配下の既存サブドメイン（変更しない）: `www`（コーポレート）/ `lsystem`（受発注）/ `analiticspro` / `recruit-se01` / `recruit-se02`。
全ダッシュボードが別ホストのため Cookie を共有できず、相互リンクも無い。これが統合の唯一の技術的な壁。

## アーキテクチャ

```
                 hub.let-inc.net（/hub）
                 メール+PW ログイン → let_hub Cookie（Domain=.let-inc.net）
                           │
   ┌───────────┬───────────┼───────────┬───────────┐
finance.      sales.      jinji.      kpi.        hyoka.
let-inc.net   let-inc.net let-inc.net let-inc.net let-inc.net
(slack_let)   (sales-     (jinji      (masterAI   (let-hyoka)
              cockpit)    Lsystem)    /kpi)
   各アプリの middleware が let_hub を検証 → 通す。無ければ従来ログインへ（既存挙動は維持）
```

- **共通セッション**: ハブが `let_hub` Cookie（HMAC-SHA256 署名、`{email, name, role, iat, exp}`、既定 7 日、HttpOnly / Secure / SameSite=Lax）を親ドメインに発行。秘密鍵 `HUB_SESSION_SECRET` を全アプリで共有。`CRON_SECRET` とは分離する。
- **役割**: `exec` / `manager` / `staff`。`hub/config/members.json` で管理。パスワードのハッシュは env `HUB_PASSWORD_HASHES`。
- **各アプリ側の改修**: 検証コード（`hub/shared/`）をコピーし、既存認証の前段に数行追加するだけ。既存 ID/PW はフォールバックとして残す。
- **同一ホスト化（パスだけで切替）は第 2 段階**: 各アプリの basePath 対応が必要（特に slack_let は `/api/...` 固定リンク）。まずサブドメイン方式で統合する。

## 次にやること（2026-10-20 18:30 更新。引き継ぎは docs/HUB_HANDOVER_2026-10-20.md）

### 完了
- [x] hub.let-inc.net の DNS 反映・本番稼働（役員 3 名のログイン可）
- [x] 経営陣以外のログイン: `/admin/members` でメンバー追加・項目ごとの閲覧制限・初回パスワード変更（保存先 Postgres 設定後に有効）
- [x] masterAI `/ops`（採用マーケティング運用管理）実装・本番デプロイ
- [x] `kpi.let-inc.net` の DNS（TXT `_vercel` + CNAME `kpi`）反映・Vercel 所有確認済み。ハブに `HUB_URL_KPI=https://kpi.let-inc.net/kpi` を設定済み（以後 /kpi はハブのログインで入る）
- [x] ハブを紺色ベースのダッシュボード風デザインに変更（masterAI /kpi・/ops と同じ配色）
- [x] masterAI に `HUB_SESSION_SECRET` / `HUB_URL` を設定。独自ドメインでは `/kpi` も共通ログイン必須に
- [x] Neon `let-ops` を masterai に接続（`OPS_DATABASE_DATABASE_URL`）、let-hub に `HUB_DATABASE_URL` を手動設定。テーブルは初回アクセス時に自動作成（手元のマイグレーション不要）
- [x] 各ダッシュボードから「← 経営ハブ」で戻れるリンクを追加・本番反映: masterAI /kpi・/ops、営業コックピット、人材紹介、評価制度サイト（全ページ）
- [x] slack_let（財務）: 作業ブランチを main から作り直し（古い 4 件は破棄・オーナー了承）、ハブ戻りリンクと共通ログイン（役員のみ）の受け入れを本番反映。`finance.let-inc.net` を Vercel に追加済み（DNS 待ち）
- [x] 営業コックピット・人材紹介に共通ログイン（let_hub）の受け入れコードを実装・本番反映（`sales.let-inc.net` / `jinji.let-inc.net` を Vercel に追加済み。DNS と共有鍵の設定待ち）。ハブのログアウトで let_hub も失効するよう修正
- [x] let-hyoka（Vercel の古いプロジェクト、Root Directory "let-recruit " が存在せず push のたびにビルド失敗）はビルドをスキップする設定に変更。評価制度サイトの本番は `agents` プロジェクト（let-hyoka.vercel.app）で、こちらは正常
- [x] masterAI /kpi に「ペルソナ」タブ（案件ごと・職種ごとのペルソナシート。社内の中途採用ペルソナシートと同じ表＋深掘り項目＋訴求設計。保存先は Ops の Postgres）
- [x] masterAI /kpi に「CPA目標」タブ（広告費予算・リスト獲得/応募/採用の単価目標、どこがダメかの判定、かんたん設定）と案件ダッシュボードの CPA 表を追加

### 今すぐ（オーナー作業）
0. [x] 共通ログインの鍵を 5 プロジェクトで統一・再デプロイ済み（2026-10-20）
0-1. [x] ~~**共通ログインの鍵をそろえる（5 プロジェクト）**: `openssl rand -base64 32` で新しい値を作り、let-hub / masterai / sales-cockpit / jinji-l-system / slack-let の `HUB_SESSION_SECRET`（Sensitive）に同じ値を入れて 5 つとも Redeploy。既存の値は Sensitive のため読み出せないので作り直す（ハブに再ログインが必要になるだけ）
0-2. [x] DNS 反映済み（sales / jinji / finance → Vercel）。ハブの HUB_URL_SALES / JINJI / FINANCE を設定し、dashboards.json の sso を ready に変更済み ~~**Xserver の DNS に CNAME を 3 件追加**: ホスト名 `sales`・`jinji`・`finance`、値はすべて `cname.vercel-dns.com`（TXT は不要。let-inc.net はこのチームで確認済み）。反映後、ハブの `HUB_URL_SALES=https://sales.let-inc.net/`、`HUB_URL_JINJI=https://jinji.let-inc.net/dashboard`、`HUB_URL_FINANCE=https://finance.let-inc.net/api/financial/dashboard` を設定し、dashboards.json の sso を ready に
1. [ ] **Neon（Postgres）を作成して 2 プロジェクトに接続**: Vercel → Storage → Create Database → Neon。
   - masterai に接続（環境変数 `DATABASE_URL` が入る）→ ローカルで `OPS_DATABASE_URL=<接続文字列> npm run ops:migrate`
   - let-hub にも同じ DB を接続（`HUB_DATABASE_URL` として追加）→ `cd hub && HUB_DATABASE_URL=<接続文字列> npm run hub:migrate`
   - 両プロジェクトを Redeploy
2. [ ] ハブの `/admin/members` で運用担当・セールスを登録（初期パスワードを本人へ）。masterAI の `/ops/staff` にも同じメールで登録
3. [ ] 初期パスワードの配布（役員 2 名）とメモの削除

### 近日
4. [ ] **両リポジトリの作業ブランチを main にマージ**（以後は main への push で自動デプロイ）
   - 注意: masterAI は main への push のたびに本番が main の内容で上書きされる。2026-10-20 に別作業の main push で一度 `/ops` の無いビルドに戻ったため、main を取り込んだ作業ブランチ（e36ce50）を本番へ再デプロイした。マージが済むまでは main に push した後に `claude/eager-maxwell-y50ck7` を再デプロイする必要がある
5. [x] slack_let（財務）→ sales-cockpit → jinjiLsystem → let-hyoka の順で共通ログインを組み込み（計画書 D 節）。let-hyoka は 2026-10-20 に実装（`hyoka.let-inc.net` の DNS と `agents` プロジェクトの `HUB_SESSION_SECRET` 設定で有効になる）

### 後で
6. [ ] 2 ヶ月分の作業時間が集まったら工数表を補正
7. [ ] 要件書 10 章の未確定値（CTR 基準・LP 応募率・面接設定率）を `/ops/settings` に入力
8. [ ] 応募の自動登録（LP フォーム・LINE の受け口）
9. [ ] `CRON_SECRET` 等の既存秘密のローテーション

## 作業一覧（分類別）

### A. ハブ本体（agents リポジトリ `hub/`）— 実装済み
- [x] ログイン（メール + パスワード、失敗 10 回 / 15 分でブロック）
- [x] 役員 3 名の登録（`config/members.json`）
- [x] 共通 Cookie `let_hub` の発行・延長（middleware）
- [x] ダッシュボード一覧（役割で絞り込み、URL は env で切替）
- [x] 各アプリ向け検証コード（Node / Edge）とテスト
- [ ] パスワード変更画面（現状は env の差し替えで対応）
- [ ] KPI サマリー集約（フェーズ 6）

### B. Vercel（プロジェクト `let-hub`、チーム eijiyoshikawas-projects）— 実施済み（2026-10-19）
- [x] プロジェクト作成（repo `eijiyoshikawa/agents`、Root Directory `hub`、Framework Next.js、Node 22、リージョン hnd1）
- [x] 環境変数: `AUTH_SECRET` / `HUB_SESSION_SECRET` / `HUB_PASSWORD_HASHES` / `HUB_COOKIE_DOMAIN=.let-inc.net` / `HUB_SESSION_TTL_SECONDS`
- [x] ドメイン `hub.let-inc.net` をプロジェクトに追加（Vercel 側は verified）
- [x] 本番デプロイ（ブランチ `claude/eager-maxwell-y50ck7` から）。main にマージ後は push で自動デプロイ
- 注意: 他プロジェクト（agents / slack-let / sales-cockpit 等）の設定は変更していない

### C. DNS（Xserver サーバーパネル）— オーナー作業（未完了。これが終われば hub.let-inc.net が開く）
- [ ] `hub.let-inc.net` の A レコード（現在 202.254.234.133 = Xserver）を削除し、**CNAME `cname.vercel-dns.com`** を追加（A レコードなら `76.76.21.21`）
- [ ] 反映後、https://hub.let-inc.net がログイン画面を表示することを確認

### D. 各ダッシュボードの共通ログイン対応（1 アプリずつ・既存ログインは残す）
| 順 | アプリ | Vercel 側 | コード側 | 備考 |
|---|---|---|---|---|
| 1 | slack_let（財務） | `finance.let-inc.net` 付与、`HUB_SESSION_SECRET` 追加 | `lib/auth.js` の `isAuthorized` 前段に `let_hub` 検証（役員のみ） | あわせて `CRON_SECRET` の URL クエリ露出を解消 |
| 2 | sales-cockpit（営業） | `sales.let-inc.net` 付与、`HUB_SESSION_SECRET` 追加 | `middleware.ts` 前段に `let_hub` 検証 | 既存ユーザーはメールで紐付け |
| 3 | jinjiLsystem（人材紹介） | `jinji.let-inc.net` 付与、`HUB_SESSION_SECRET` 追加 | `web/src/middleware.ts` 前段に `let_hub` 検証 | 役割は `exec→admin` に写像 |
| 4 | masterAI（案件 KPI） | `kpi.let-inc.net` 付与、`HUB_SESSION_SECRET` 追加 | `/kpi` に middleware を新設して `let_hub` 検証 | 現状の無認証状態を解消 |
| 5 | let-hyoka（評価） | `hyoka.let-inc.net` 付与 | 静的サイトのため Edge Middleware で `let_hub` 検証 | README の平文パスワード記載を削除 — **実装済み 2026-10-20**（`outputs/evaluation_criteria/middleware.js`。DNS と鍵の設定待ち） |
対応完了ごとに `hub/config/dashboards.json` の `sso` を `ready` に、`HUB_URL_*` を新サブドメインに切り替える。

### E. 運用
- [ ] 役員へ初期パスワードを安全な経路で配布（チャット・メール平文は避ける）
- [ ] `HUB_SESSION_SECRET` の共有は Vercel 環境変数のみ（リポジトリ・ドキュメントに書かない）
- [ ] 共通ログイン導入後、`CRON_SECRET` 等の既存秘密を順次ローテーション
- [ ] メンバー追加・役割変更は `config/members.json` の PR で行う

## セキュリティ上の原則

- `HUB_SESSION_SECRET` / `AUTH_SECRET` は `openssl rand -base64 32` で生成し、Vercel の環境変数にのみ置く。
- 役員専用ダッシュボード（財務・評価）は `role === "exec"` のみ通す。各アプリ側でも役割を確認する（ハブの表示制御だけに依存しない）。
- `let_hub` Cookie は `.let-inc.net` 全体に送られる。値は署名付きで、秘密鍵を持つアプリ以外には意味を持たないが、同ドメインに第三者のサイトを置かないこと。
