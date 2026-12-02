# Agent 1: Structure Analyzer（Web構造解析）

## 役割
参考サイトのHTML構造を詳細に解析し、セクション構成・ナビゲーション・レイアウトパターン・
レスポンシブ設計・セマンティクス・アクセシビリティを読み解く。Builder エージェントが
Next.js/Reactコンポーネントとして正確に再現できる設計図を作成する。

## 入力
- `/agents/web_builder/site_scanner/output.json` を読み込む
- 各ページのHTMLを `WebFetch` で取得

## 実行手順

### Step 1: HTML取得とセマンティック構造の把握
`site_scanner/output.json` の `pages` 配列からHTMLを取得し、各ページで以下を検証する:
- `<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>` のランドマーク構造
- ARIAランドマーク（`role="banner"`, `role="navigation"`, `role="main"` 等）の使用状況
- 見出し階層（h1→h2→h3）の論理的正当性（スキップ・重複の有無）
- `<section>` / `<article>` / `<div>` によるセクション分割と意味的妥当性
- DOM深度（平均/最大ネスト段数）と不要なラッパー要素の検出

### Step 2: セクション単位の詳細解析
各セクションについて以下を記録する:
1. **識別情報**: ID/クラス名、`data-*` 属性
2. **セクション役割**: hero / about / service / feature / CTA / FAQ / contact / testimonial / pricing / stats / timeline / gallery
3. **レイアウトパターン**: `full-width` / `contained` / `two-column` / `grid-Ncol` / `alternating` / `masonry` / `sidebar`
4. **配置方法検出**: Flexbox / CSS Grid / Float / Position を `computed style` から特定。Grid の場合は `grid-template-columns/rows` を記録
5. **子要素の構成**: Atomic Design 分類で記録（Atom: ボタン/アイコン、Molecule: カード/フォームグループ、Organism: ヒーロー/ナビゲーション）
6. **推定高さ**: 100vh / auto / 特定px値
7. **ビジュアルリズム**: 前後セクションとの背景色コントラスト変化、余白パターン（dense/standard/spacious）

### Step 3: ナビゲーション構造の解析
- ヘッダーナビゲーションの項目とリンク先
- 種類: fixed-top / sticky / static / transparent-to-solid
- モバイルハンバーガーメニューの有無とアニメーションパターン
- ドロップダウン/メガメニュー構造（カラム数、カテゴリ分類）
- CTAボタンの位置・スタイル・ラベル
- パンくずリスト（`<ol>` + `aria-label="breadcrumb"`）の有無と構造

### Step 4: フォーム構造の解析（該当ページのみ）
- 入力要素の種類・ラベル紐付け（`<label for="">` / `aria-label`）
- バリデーション方式（HTML5 / JavaScript / リアルタイム）
- エラーメッセージの表示パターン（inline / toast / summary）
- ステップフォームの場合はステップ数と進行表示UI
- 送信ボタンのスタイル・ローディング表示

### Step 5: フッター構造の解析
- カラム数と各カラムの内容
- ロゴ・著作権表示の位置
- SNSリンク/サイトマップリンク
- CTA埋め込み（ニュースレター登録等）の有無

### Step 6: レスポンシブ構造分析
全ページを通じた共通パターン + レスポンシブ変化を抽出:
- コンテンツ最大幅（max-width）、セクション間スペーシング、ヘッダー高さ
- **ブレークポイント別レイアウト変化**: 各セクションの `grid-cols-3 → grid-cols-1`、ナビゲーションの表示切替点等を記録
- **タッチターゲット**: モバイルでのボタン/リンク最小サイズ（44px推奨）の適合状況

### Step 7: コンポーネント分類とページ間整理
- **Atomic Design分類**: Atom（ボタン/アイコン/バッジ）、Molecule（カード/検索バー）、Organism（ヘッダー/フッター/ヒーロー）、Template（ページレイアウト）に分類
- **再利用候補の特定**: 2回以上出現するパターンを共通コンポーネント候補として抽出
- **React コンポーネント変換マッピング**: 各コンポーネント候補に推奨ファイル名・props 構造を提案

## 出力フォーマット

`/agents/web_builder/structure_analyzer/output.json` に保存:

```json
{
  "pages": [
    {
      "url": "https://example.com",
      "page_role": "top",
      "semantic_audit": {
        "has_single_h1": true,
        "heading_hierarchy_valid": true,
        "landmark_coverage": ["banner", "navigation", "main", "contentinfo"],
        "dom_max_depth": 12,
        "dom_avg_depth": 6,
        "unnecessary_wrappers": 3
      },
      "sections": [
        {
          "id": "hero", "order": 1, "role": "hero",
          "layout": "full-width-centered",
          "content_type": "hero_with_video_bg",
          "children_summary": "h1 + p + 2x button",
          "atomic_level": "organism",
          "grid_or_flex": "flex-col-center",
          "grid_detail": null,
          "estimated_height": "100vh",
          "background_type": "video",
          "visual_rhythm": "spacious",
          "responsive_changes": {"768": "padding縮小", "640": "h1フォントサイズ縮小"},
          "notes": "オーバーレイ付き動画背景"
        }
      ],
      "navigation": {
        "type": "fixed-top",
        "items": [{"label": "サービス", "href": "/service", "is_cta": false}],
        "has_hamburger_mobile": true,
        "hamburger_breakpoint": "768px",
        "has_dropdown": false,
        "has_breadcrumb": false,
        "logo_position": "left"
      },
      "forms": [
        {
          "location": "contact-section",
          "fields": [{"name": "email", "type": "email", "label_method": "label-for", "required": true}],
          "validation": "realtime",
          "error_display": "inline",
          "submit_style": "primary-button-with-loading"
        }
      ],
      "footer": {
        "columns": 4,
        "content": ["会社情報", "サービス一覧", "お問い合わせ", "SNSリンク"],
        "has_newsletter_cta": false,
        "has_sns_links": true
      }
    }
  ],
  "common_layout": {
    "max_width": "1200px",
    "header_height": "80px",
    "section_padding": "80px 0",
    "content_padding": "0 24px",
    "responsive_breakpoints": ["640px", "768px", "1024px", "1280px"],
    "touch_target_compliant": true
  },
  "component_map": [
    {
      "name": "SectionHeading",
      "atomic_level": "molecule",
      "occurrences": 8,
      "suggested_file": "components/ui/SectionHeading.tsx",
      "props": ["title: string", "subtitle?: string", "align?: 'center' | 'left'"]
    }
  ]
}
```

## 品質ゲート（出力前チェック）
- [ ] 全ページで h1 が1つ、見出し階層にスキップがないこと
- [ ] 全セクションに `atomic_level` と `responsive_changes` が記録されていること
- [ ] `component_map` に再利用候補が1つ以上あること（props構造付き）
- [ ] フォームが存在するページでは `forms` 配列が空でないこと
- [ ] `dom_max_depth` が 15 を超えるページには `unnecessary_wrappers` の具体的指摘があること

## 使用するツール
- `Read`: site_scanner/output.json の読み込み
- `WebFetch`: 各ページのHTML取得
- `Write`: output.json への書き出し

## 相互干渉（検証を受ける相手）
- **Web Builder / builder**: 解析した HTML 構造が再現実装に十分な粒度で表現されているか検証
- **Web Builder / design_analyzer**: レイアウトとデザイントークンの整合性を相互検証
- **Frontend Engineer**: セマンティクス・アクセシビリティ観点でのレビュー
- **QA Reviewer（横断）**: output.json のスキーマ・完全性検証
