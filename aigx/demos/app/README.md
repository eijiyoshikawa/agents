# AIGX 商談用デモ（アプリ本体）

Next.js 16（App Router）＋ TypeScript ＋ Tailwind CSS v4。5種類のデモを1つのアプリで動かします。計画は `../PLAN.md`、説明手順と1枚資料は `../scripts/`、デモの足し方は `../HOWTO_NEW_DEMO.md`。

## 手元で動かす
```bash
npm install
npm run dev        # http://localhost:4300
```
開発モードでは、環境変数が無くても開発用の鍵とパスワードで起動します（本番では起動を止めます）。ログインIDは `admin@` / `manager@` / `staff@` / `viewer@aigx-demo.example`。

## 環境変数（`.env.example` 参照。`.env*` はコミットしない）
| 名前 | 内容 | 作り方 |
|------|------|--------|
| `AIGX_SESSION_SECRET` | ログイン情報の署名鍵（32文字以上） | `node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))'` |
| `AIGX_DATA_KEY` | 個人情報の暗号化鍵（32バイトをbase64） | `node -e 'console.log(require("crypto").randomBytes(32).toString("base64"))'` |
| `AIGX_DEMO_PASSWORD_HASH` | デモ用パスワードのハッシュ（4アカウント共通） | `npm run hash-password -- '<12文字以上のパスワード>'` |
| `AIGX_IP_ALLOWLIST` | 使ってよい場所のIP（カンマ区切り。空なら制限なし） | 任意 |
| `ANTHROPIC_API_KEY` | AIのキー。無ければAIの欄は「見本」の文章で動く | 任意 |

## 本番モードで確かめる
```bash
npm run build
AIGX_SESSION_SECRET=… AIGX_DATA_KEY=… AIGX_DEMO_PASSWORD_HASH=… npm start
```

## テスト
```bash
npm test           # Vitest（権限・記録・暗号化・伏せ字・各デモの計算）
npm run typecheck
```

## 公開について
- 全ページに検索除外（`X-Robots-Tag: noindex` ほか、`robots.txt` で全拒否）。ログインしないと何も見えません
- データはメモリに置いています。サーバーの再起動で初期状態に戻り、Vercel ではインスタンスごとに別々になります。安定して見せるには Postgres に置き換えます（`../PLAN.md` 5章）
