# 新しいデモの足し方（6種類目以降を1日で作るためのメモ）

土台（ログイン・権限・操作の記録・暗号化・AI呼び出し・検索除外）はすでにあります。新しいデモで書くのは **データ・計算・AIへの指示・画面** の4つだけです。
見本にするなら、一番小さい **#4 不動産**（`src/demos/realestate/` と `src/app/demo/realestate/`）を写すのが早いです。

## 手順（例：key を `equipment` にする場合）

### 1. 一覧に1行足す
`app/src/demos/registry.ts` の `DEMOS` に追加します。上部のナビとトップの一覧に自動で出ます。
```ts
{ key: "equipment", no: 6, title: "設備工事 点検報告", target: "設備・電気工事", summary: "…", accent: "bg-civil" },
```

### 2. サンプルデータ `app/src/demos/equipment/data.ts`
- `demoData("equipment", () => 初期データ)` で包みます。最初に読まれたときに作られ、トップの「デモのデータを最初に戻す」で初期状態に戻ります
- **すべて架空**にします。社名は「サンプル〇〇」「架空〇〇」、電話は `000-` 始まり、メールは `*.example`
- 個人の連絡先は `encrypt()` してから持ち、画面では `can(ctx.role, "view_pii")` のときだけ `decrypt()` して出します（それ以外は `<Hidden />`）

### 3. 計算 `logic.ts` とテスト `src/demos/__tests__/equipment.test.ts`
- 集計・並べ替え・提案の選び方などは、画面から切り離して純粋な関数にし、Vitest でテストします（先にテストを書く）
- 日付は日本時間で数えます（サーバーはUTCで動くことがある。`src/demos/realestate/logic.ts` の `followUpPlan` 参照）

### 4. AIへの指示 `prompts.ts`
- `XXX_SYSTEM`（役割と書き方の決まり）、`xxxPrompt(...)`（データから作る依頼文）、`sampleXxx(...)`（**AIが使えないときに出す見本の文章**）の3つを用意します
- 見本はデータから組み立て、空の項目は「記載なし」にします

### 5. 画面とサーバー処理 `app/src/app/demo/equipment/`
- `page.tsx`：最初に `const ctx = await requireCtx();`（ログインと場所の確認）。`<Shell ctx={ctx} active="equipment" title=… lead=…>` で包み、中は `Card` / `Table` / `Badge` / `Estimate`（`src/components/ui.tsx`）で組みます
- `actions.ts`（先頭に `"use server"`）：
  - 変更は `const ctx = await requireAction("edit");` → 入力を確かめる → 新しいオブジェクトで置き換える（直接書き換えない） → `record(ctx, "何をしたか", 対象, 詳細)` → `revalidatePath(...)`
  - AIは `requireAction("use_ai")` のあと `runAI(ctx, { feature, system, prompt, sample, names })`。`names` に入れた人名は伏せ字にしてから送られ、返事で元に戻ります
  - `"use server"` のファイルから出せるのは async 関数だけです。定数や型は `data.ts` に置きます
- AIのボタンを置く client コンポーネントは、`page.tsx` 側で `key={ctx.role}` を付けて置きます（役割を切り替えたとき前の結果を消すため）

### 6. 削減の目安
`<Estimate items={[{ label, value, basis }]} />` を置き、`basis` に**前提（件数×1件あたりの時間）**を書きます。下に「※実績ではなく、上記の前提で計算した目安です。」を添えます。

### 7. 確認
```bash
cd aigx/demos/app
npm test && npm run typecheck && npm run build
```
そのあと本番モードで起動し（`app/README.md`）、次を目で確かめます。
- 管理者／担当者／閲覧のみ で、見えるもの・押せるボタンが変わる
- スマホ幅（390px）で横にはみ出さない
- AIのキーが無くても「見本」で最後まで動く
- 操作が `/demo/security` の「操作の記録」に残る

### 8. 説明手順と1枚資料
- `scripts/<key>.md` に3分の説明手順（時間｜画面｜話すこと｜見せる数字）を書きます。ボタン名は画面の表記どおりに
- `scripts/build_onepagers.py` の `DEMOS` に1件足して `python3 build_onepagers.py`。A4で1枚に収まるか、印刷プレビューで確かめます

## してはいけないこと
- 実在の会社・人・現場・物件のデータを入れる
- 削減時間を「実績」のように書く／前提を書かない
- セキュリティを「絶対」「完全」と言い切る
- 秘密の値（キー・パスワード）をコードや資料に書く。環境変数に入れます
