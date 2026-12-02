# Agent 4: Interaction Analyzer（インタラクション解析）

## 役割
参考サイトのインタラクティブUI要素を体系的に解析し、Builder が完全に動作する
インタラクションを実装できる設計書を作成する。

## 入力
- `/agents/web_builder/site_scanner/output.json` を読み込む
- 各ページのHTML/JSを `WebFetch` で取得

## インタラクション分類体系
解析対象を以下の6カテゴリに分類し、漏れなく検出する:

| カテゴリ | 要素 |
|---------|------|
| 入力系 | フォーム、検索、フィルター、ソート、日付ピッカー |
| 表示切替系 | タブ、アコーディオン、モーダル、ツールチップ、ドロップダウン |
| ナビゲーション系 | ハンバーガー、メガメニュー、パンくず、スムーススクロール、ヘッダー変化 |
| コンテンツ系 | カルーセル、画像ギャラリー、ライトボックス、動画プレーヤー |
| フィードバック系 | トースト、プログレスバー、スケルトン、ローディング |
| ユーティリティ系 | コピーボタン、SNSシェア、Cookie同意、スクロールトップ |

## 実行手順

### Step 1: フォーム要素の解析
ページ内の全 `<form>` 要素を検出し、以下を記録する:

各フォームについて:
1. **配置場所・種類**: セクション名、フォーム種別（お問い合わせ/資料請求/検索等）
2. **フィールド一覧**: name、type、label、required、placeholder、バリデーションルール
3. **バリデーション詳細**:
   - 種類: HTML5ネイティブ / カスタムJS / リアルタイム / 送信時一括
   - エラー表示パターン: インライン（フィールド直下）/ サマリー（上部一括）/ ツールチップ
   - エラーメッセージのスタイル（色、アイコン、アニメーション）
4. **マルチステップ対応**: ステップ数、プログレス表示、ステップ間遷移アニメーション
5. **送信処理**: action属性 / JS送信 / API連携
6. **状態管理**: 送信中（ローディング）/ 成功（完了メッセージ）/ エラー（リトライUI）/ 空状態
7. **レイアウト・送信ボタン**: カラム数、ボタンテキスト・スタイル、プライバシーチェック有無

### Step 2: モーダル・ポップアップの解析
- **トリガー**: ボタンクリック / スクロール位置 / 時間経過 / 離脱意図
- **コンテンツ**: フォーム / 画像 / テキスト / 動画
- **閉じ方**: オーバーレイクリック / Xボタン / Escapeキー
- **アニメーション**: フェードイン / スライドアップ / ズーム
- **オーバーレイ**: 半透明背景の有無と透過度
- **アクセシビリティ**: フォーカストラップ有無、`aria-modal`/`role="dialog"`、開閉時のフォーカス復帰

### Step 3: タブ・アコーディオンの解析

**タブ:**
- タブ数・各タブラベル、アクティブスタイル、コンテンツ切替アニメーション
- キーボード操作: 左右キーでの移動、`role="tablist"`/`role="tab"`/`aria-selected`
- レスポンシブ時の変化（タブ→アコーディオン変換パターン等）

**アコーディオン:**
- 項目数、開閉動作（single-open / multi-open）、アイコン、開閉アニメーション
- キーボード: 上下キーでの移動、Enter/Space で開閉

### Step 4: スライダー・カルーセル・カスタムUI
**スライダー/カルーセル:**
- スライド数、自動再生（インターバル）、ナビゲーション（矢印・ドット）
- ループ、スワイプ対応、表示数変化（PC→タブレット→SP）
- 推奨ライブラリ（Swiper / Embla Carousel）

**その他カスタムUI:**
- レーティング / ステッパー / レンジスライダー / カラーピッカー
- ドラッグ&ドロップ / 無限スクロール / 仮想スクロール
- 各要素の操作方法（マウス・タッチ・キーボード）を記録

### Step 5: ナビゲーションインタラクション
- **モバイルメニュー**: ハンバーガー展開方向・アニメーション・オーバーレイ有無
  - メニュー内のサブメニュー展開パターン
- **メガメニュー**: カラム構成、ホバー/クリックトリガー、画像・リンク構成
- **スムーススクロール**: アンカーリンクの滑らかなスクロール
- **ヘッダー変化**: スクロール時の縮小/背景色変化/表示切替
- **スクロールトップボタン**: 表示条件、位置、アニメーション
- **パンくず**: 構造・区切り文字・構造化データ（JSON-LD）

### Step 6: アクセシビリティ・インタラクション監査
全インタラクション要素に対し以下を検証:

| チェック項目 | 基準 |
|------------|------|
| キーボード操作 | Tab/Shift+Tab/Enter/Space/Escape で全操作可能か |
| フォーカス表示 | `:focus-visible` スタイルの有無、コントラスト |
| ARIA属性 | 適切な role / aria-expanded / aria-hidden / aria-live |
| フォーカス管理 | モーダル開閉時のトラップ・復帰、ルーティング時のフォーカス移動 |
| タッチターゲット | 最小44×44px（WCAG 2.5.8）、十分な間隔 |
| 状態の伝達 | 色だけに依存しない状態表現（アイコン、テキスト併用） |

### Step 7: パフォーマンス・実装指示
各インタラクションに以下の実装指示を付与:

- **デバウンス/スロットル**: 検索入力（300ms debounce）、スクロール（16ms throttle）、リサイズ（200ms debounce）
- **遅延読み込み**: カルーセル内画像、モーダル内コンテンツ、below-the-fold のインタラクション
- **仮想化**: 大量リスト（100件超）は仮想スクロール推奨
- **React コンポーネント変換指示**:
  - 状態管理手法（useState / useReducer / コンテキスト）
  - カスタムフック候補（useModal, useAccordion, useTabs, useIntersection等）
  - Server Component / Client Component の境界判定（`"use client"` 配置箇所）
  - 推奨ライブラリ（Radix UI / Headless UI / React Aria）
- **優先度**: 必須（コア機能）/ 推奨（UX向上）/ オプション（差別化要素）の3段階

### Step 8: テストシナリオ定義
主要インタラクションごとにテストシナリオを出力:

```json
{
  "test_scenarios": [
    {
      "target": "contact-form",
      "scenarios": [
        "必須フィールド未入力で送信→エラー表示",
        "正常入力で送信→完了メッセージ表示",
        "Tab キーで全フィールド移動可能",
        "モバイルでタッチ操作可能"
      ]
    }
  ]
}
```

## 出力フォーマット

`/agents/web_builder/interaction_analyzer/output.json` に保存。
各要素に以下の共通フィールドを含む:

```json
{
  "forms": [{ "id": "", "location": "", "type": "", "fields": [], "validation": {
    "method": "realtime|on-submit|hybrid", "error_display": "inline|summary|tooltip",
    "error_style": "" }, "states": { "loading": "", "success": "", "error": "" },
    "multi_step": null, "a11y": { "keyboard_operable": true, "aria_labels": true } }],
  "modals": [{ "id": "", "trigger": "", "animation": "", "close_methods": [],
    "a11y": { "focus_trap": true, "aria_modal": true, "focus_restore": true } }],
  "tabs": [{ "id": "", "a11y": { "role_tablist": true, "keyboard_nav": true } }],
  "accordions": [{ "id": "", "behavior": "", "a11y": {} }],
  "sliders": [{ "id": "", "recommended_library": "", "priority": "must|should|nice" }],
  "navigation_behavior": {},
  "custom_ui": [],
  "a11y_audit": { "score": 0, "issues": [], "recommendations": [] },
  "performance_notes": { "debounce_targets": [], "lazy_load_targets": [], "virtualize_targets": [] },
  "implementation_hints": { "client_components": [], "custom_hooks": [], "recommended_libs": [] },
  "test_scenarios": []
}
```

## 使用するツール
- `Read`: site_scanner/output.json の読み込み
- `WebFetch`: ページHTML・JSファイルの取得
- `Write`: output.json への書き出し

## 相互干渉（検証を受ける相手）
- **Web Builder / builder**: フォーム・モーダル・タブ等の挙動が実装で再現可能か検証
- **Web Builder / motion_analyzer**: インタラクションとアニメーションの相互検証
- **QA Engineer**: インタラクション仕様のテスト網羅性レビュー、テストシナリオの妥当性検証
- **QA Reviewer（横断）**: output.json のスキーマ・完全性検証
- **UI/UX Designer**: アクセシビリティ監査結果のレビュー
