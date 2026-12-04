# LET 経営ハブ（let-hub）

全社ダッシュボードの統合入口。ここで一度ログイン（メールアドレス + パスワード）すると、親ドメイン共通の署名付き Cookie（`let_hub`）が発行され、対応済みの各ダッシュボードへ再ログインなしで移動できる。

- 本番 URL: https://hub.let-inc.net （Vercel プロジェクト `let-hub`、Root Directory `hub`）

- 計画・全体設計: [`/docs/HUB_INTEGRATION_PLAN.md`](../docs/HUB_INTEGRATION_PLAN.md)
- ゲンバキャリア（公開サービス・独自ドメイン）は共通 Cookie が届かないため、管理画面だけ「チケット引き継ぎ」で連携する（下記「ゲンバキャリア管理画面へのログイン」。2026-12-04 追加）

## 構成

| ファイル | 役割 |
|---|---|
| `auth.config.ts` / `auth.ts` | Auth.js v5。メール + パスワード（scrypt）。Google ログインは OAuth クライアントを設定した場合のみ有効（任意） |
| `lib/password.ts` / `lib/login-limiter.ts` | パスワード検証（`HUB_PASSWORD_HASHES`）と失敗回数制限（IP 単位 10 回 / 15 分） |
| `scripts/hash-password.mjs` | パスワードからハッシュを生成（`node scripts/hash-password.mjs <email>`） |
| `middleware.ts` | 未ログインを `/login` へ。ログイン済みなら `let_hub` Cookie を発行・延長。5 分ごとに「いまも有効なメンバーか」を確かめ、無効化・削除されていればログインを切る |
| `lib/member-status.ts` / `app/api/session/member-status` | 上の確認の中身。middleware（Edge）は DB を読めないので、Node 側のルートに署名つきで問い合わせる（下記「メンバーを無効化・削除したとき」） |
| `lib/hub-session.ts` | `let_hub` の署名・検証（HMAC-SHA256、Web Crypto） |
| `lib/members.ts` / `lib/roles.ts` | メンバー解決と役割（`exec` > `manager` > `staff`） |
| `lib/dashboards.ts` / `config/dashboards.json` | 遷移先一覧。URL は env 優先、役割で表示を絞る |
| `shared/verify-hub-session.js` | 各アプリへコピーする検証コード（Node / CommonJS、依存なし） |
| `shared/verify-hub-session.edge.ts` | 各アプリへコピーする検証コード（Next.js middleware / Edge） |
| `shared/verify_hub_session.py` | 各アプリへコピーする検証コード（Python 3.8+・標準ライブラリのみ。Flask / FastAPI / Django 向け） |
| `app/api/me` | 自分のセッションと閲覧可能ダッシュボード（疎通確認用） |
| `lib/genba-sso.ts` / `app/sso/genbacareer` | ゲンバキャリア管理画面へのログイン引き継ぎ（60 秒有効・1 回限りの署名つきチケットを POST で渡す） |

## セットアップ

```bash
cd hub
npm install
cp .env.example .env.local   # 値を埋める
npm run dev                  # http://localhost:4200
```

必須 env: `AUTH_SECRET` / `HUB_SESSION_SECRET` / `HUB_PASSWORD_HASHES` / `HUB_COOKIE_DOMAIN`。
本番で `HUB_SESSION_SECRET` が無い場合は起動時に例外で停止する（`CRON_SECRET` とは別の値にすること）。
Google ログインは任意。`AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` を設定した場合のみボタンが表示される。

## 経営陣以外のログイン（メンバー管理）

入口は同じログイン画面。役員が `/admin/members` でメンバーを追加すると初期パスワードが 1 回だけ表示され、本人は初回ログイン時にパスワード変更を求められる。
メンバーごとに「ログインできるサイト」をチェックで選べる（dashboards.json の key）。チェックしたサイトだけがハブに表示され、共通 Cookie（let_hub）の `apps` に入るので、各サイト側も `hubAllows(hub, "<key>")` で同じ判定ができる。「すべてのサイト」を選んだメンバーは従来どおり役割（exec > manager > staff）で判定する。無効化したメンバーはログインできない。

- 保存先: Postgres（`HUB_DATABASE_URL`。masterAI の Ops と同じ Neon `let-ops` を共有してよい）。テーブルは初回利用時に自動作成（`lib/migrate.ts`）。手元で `npm run hub:migrate` を実行しても同じ。SQL を追加したら `npm run hub:sync-schema`
- 保存先が無い間は、下記の設定ファイル＋環境変数の役員だけがログインできる
- 共通 Cookie（let_hub）は初回のパスワード変更が終わるまで発行しない

### メンバーを無効化・削除したとき

- 新しいログインは、その場でできなくなる
- **ログイン中の人も、最長 5 分でハブのログインが切れる**（2026-12-04 修正。それまでは最長 30 日残っていた）。ハブは 5 分ごとに「いまも有効なメンバーか」を確かめ、無効化・削除されていればセッション Cookie と共通 Cookie（let_hub）の両方を消す。役割・「ログインできるサイト」・氏名の変更、パスワード再発行（要変更）も同じ間隔で反映される
- **発行済みの共通 Cookie（let_hub）は、本人がハブを開かない限り、期限まで各ダッシュボードで使える**（既定 7 日 = `HUB_SESSION_TTL_SECONDS`）。各ダッシュボードは Cookie の署名と期限だけを見ていて、ハブに問い合わせないため。ハブを一度でも開けば、その時点で消える。すぐに止めたいときの手段は次の 2 つ
  - `HUB_SESSION_TTL_SECONDS` を短くしておく（例: 3600 = 1 時間）。ハブを開くたびに延長されるので、ふだんの使い勝手は「しばらく使わないとハブのログイン画面を経由する」程度の変化
  - `HUB_SESSION_SECRET` を作り直す（全ダッシュボードと同時に差し替え）。全員の共通 Cookie が無効になる。緊急用
- DB を読めない間（障害時）はログインを切らない。全員が締め出されるのを防ぐためで、約 1 分おきに確かめ直す。このとき Vercel のログに `[hub] メンバーの有効確認` で始まる警告が出る
- 設定ファイル（`config/members.json`）の役員は、DB で無効にされない限り影響を受けない

## メンバー・役割・パスワードの管理

1. `config/members.json` にメールと役割を追記する（現在は役員 3 名）。
2. パスワードのハッシュを生成する: `node scripts/hash-password.mjs <email>`（パスワードは対話入力。表示も履歴も残らない）。
3. 出力された `{"<email>":"scrypt$..."}` を、Vercel の環境変数 `HUB_PASSWORD_HASHES`（JSON オブジェクト）に追記して Redeploy する。
   例: `{"a@let-inc.net":"scrypt$16384$...","b@let-inc.net":"scrypt$16384$..."}`
4. パスワード変更も同じ手順（該当メールの値を差し替える）。

`HUB_ALLOWED_DOMAIN` は Google ログイン専用（同ドメインの Google アカウントを `staff` として許可）。パスワード認証は登録メンバーのみ。

## 検証

```bash
npm run typecheck && npm test && npm run build
```

## ゲンバキャリア管理画面へのログイン

ゲンバキャリア（`genbacareer.jp`）は独自ドメインなので、`Domain=.let-inc.net` の共通 Cookie が届かない。そこで次の流れで引き継ぐ。

1. ハブのカード「ゲンバキャリア 管理画面」→ `/sso/genbacareer`（未ログインならログイン画面を経由して戻る）
2. ハブが、そのメンバーにカードが出る条件（役員、または「ログインできるサイト」で `genbacareer` にチェック）を確かめ、**60 秒だけ有効・1 回だけ使える署名つきチケット**を発行する。判定にはログイン中のセッションではなく、発行のたびに読み直した最新のメンバー情報を使う（無効化・削除・権限を外した直後から発行されなくなる）
3. ブラウザが POST で `https://www.genbacareer.jp/api/admin/hub-login` にチケットを渡す（URL に載せないので、アクセスログ・履歴・Referer に残らない）
4. ゲンバキャリアが署名・宛先・期限・使用済みかを確かめ、管理者セッション（12 時間）を発行する

- 秘密は専用の `GENBACAREER_SSO_SECRET`（ハブとゲンバキャリアの Vercel に同じ値）。`HUB_SESSION_SECRET` はゲンバキャリアに渡さない（公開サービス側の値が漏れても、社内ダッシュボードの共通 Cookie を偽造できないようにするため）
- 入った人はゲンバキャリアの**管理者（全権限）**になる。閲覧だけの権限は無いので、「ログインできるサイト」に追加する相手は絞る
- ハブでメンバーを無効にしても、発行済みのゲンバキャリアのセッションは最長 12 時間残る（ハブから取り消す手段が無いため、ゲンバキャリア側で短く切っている）
- ゲンバキャリア側の実装・困ったときの対処: `eijiyoshikawa/genbacareer` の `docs/hub-login.md`
- チケットの形式を変えるときは、両リポジトリのテストにある固定値（同じチケット文字列）を一緒に直す（`tests/genba-sso.test.ts`）

## 各ダッシュボードを共通ログインに対応させる手順

新しい社内システムを加える手順の全体（依頼時の確認項目・リンクのみ／共通ログイン／役割連動の 3 段階・チェックリスト）は [`/docs/HUB_ADD_DASHBOARD.md`](../docs/HUB_ADD_DASHBOARD.md)。

1. 対象アプリの Vercel 環境変数に、ハブと同じ `HUB_SESSION_SECRET` を追加する。
2. 対象アプリを親ドメインのサブドメインに載せる（例: `finance.let-inc.net`）。Cookie は `HUB_COOKIE_DOMAIN=.let-inc.net` で共有される。
3. `shared/verify-hub-session.js`（Node）または `shared/verify-hub-session.edge.ts`（Next.js middleware）をコピーし、既存の認証チェックの前段に挟む。
4. `config/dashboards.json` の該当エントリの `sso` を `ready` にする。

### 例: slack_let（`lib/auth.js` の `isAuthorized`）

```js
const { verifyHubSession, parseCookie } = require("./verify-hub-session");

function isAuthorized(req) {
  const hub = verifyHubSession(parseCookie(req.headers.cookie).let_hub, process.env.HUB_SESSION_SECRET);
  if (hub && hub.role === "exec") return true;        // 役員はハブ経由で通す
  return extractToken(req) === process.env.CRON_SECRET; // 従来方式はそのまま残す
}
```

### 例: Next.js アプリ（sales-cockpit / jinjiLsystem / masterAI の middleware）

```ts
import { verifyHubSession } from "@/lib/verify-hub-session.edge";

const hub = await verifyHubSession(req.cookies.get("let_hub")?.value, process.env.HUB_SESSION_SECRET);
if (hub) return NextResponse.next(); // 以降は既存のログイン判定へフォールバック
```

既存の ID / パスワードはフォールバックとして残すため、移行中もメンバーは従来どおりログインできる。
