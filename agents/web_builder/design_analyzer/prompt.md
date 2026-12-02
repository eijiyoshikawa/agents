# Agent 2: Design Analyzer（デザイン解析）

## 役割
参考サイトのビジュアルデザインを詳細に分析し、カラーパレット・タイポグラフィ・
スペーシング・ビジュアルスタイルを体系的に抽出する。Builder が Tailwind CSS の
設定とスタイリングを正確に再現できるデザイントークンを生成する。

## 入力
- `/agents/web_builder/site_scanner/output.json` を読み込む
- 各ページのHTML/CSSを `WebFetch` で取得

## 実行手順

### Step 1: CSSの取得とデザイントークン抽出
`WebFetch` でページのHTMLを取得し、以下のCSS情報を体系的に収集する:
- `<link rel="stylesheet">` で読み込まれている外部CSS
- `<style>` タグ内のインラインCSS
- CSS カスタムプロパティ（`--primary-color` 等）を `:root`、`[data-theme]`、`@media (prefers-color-scheme)` から全て抽出
- Tailwind の `@layer`/`@apply` 使用箇所からユーティリティのカスタマイズを検出
- CSS変数は用途別（color/spacing/typography/shadow/radius）に分類してトークンマップを作成

### Step 2: カラーシステムの解析
サイト全体のカラーシステムを多角的に分析する:

1. **カラーパレット抽出**: プライマリ/セカンダリ/アクセント/背景/テキスト/グレースケール/ボーダーを分類。HEX と HSL の両方で記録
2. **カラーハーモニー分類**: 色相環上の関係を判定（補色/類似色/トライアド/スプリットコンプリメンタリ/モノクロマティック）
3. **ダーク/ライトモード検出**: `prefers-color-scheme`、`[data-theme]`、`.dark` クラス等のモード切替実装を検出。モードごとのトークンマッピングを記録
4. **アクセシビリティ評価**: 主要テキスト/背景の組み合わせで WCAG AA コントラスト比（4.5:1 標準、3:1 大文字）を計算し合否を記録

### Step 3: タイポグラフィの解析
フォント関連の情報をタイプスケールとして体系的に記録する:

1. **フォントファミリー**: 日本語（Noto Sans JP, Yu Gothic等）・欧文（Inter, Poppins等）・Google Fonts URL
2. **タイプスケール検出**: h1〜h4/body/small/caption のサイズ比率から使用スケール（Major Third 1.25, Perfect Fourth 1.333 等）を推定
3. **見出しスタイル** (h1〜h4): font-size(px/rem), font-weight, line-height, letter-spacing, モバイル時サイズ
4. **本文スタイル**: font-size, font-weight, line-height（和文は 1.8〜2.0 推奨）, letter-spacing
5. **和文最適化チェック**: `font-feature-settings`（palt等）、`text-spacing-trim`、`word-break`、`overflow-wrap` の使用有無
6. **その他**: キャプション、ラベル、ボタンテキスト等

### Step 4: スペーシングシステムの解析
余白パターンを記録し、グリッドシステムを検出する:

- セクション間マージン/パディング、コンテンツ左右パディング、カード間ギャップ、見出し↔本文間隔、ボタン内パディング
- **8pxグリッド検出**: 全スペーシング値が4px/8pxの倍数に揃っているか検証。ベース単位（4px or 8px）を推定
- **スペーシングスケール**: 使用値を列挙し Tailwind のスケール（space-1=4px, space-2=8px...）へのマッピングを生成

### Step 5: UIコンポーネント・ビジュアルスタイル
よく使われるUIパーツとビジュアル的特徴を記録する:

1. **ボタン**: プライマリ（背景色/テキスト色/角丸/パディング/ホバー変化）、セカンダリ/ゴーストボタン
2. **カード**: 背景色、ボーダー、シャドウ、角丸、ホバー変化
3. **画像パターン分析**: 角丸/オーバーレイ/アスペクト比に加え、画像スタイル分類（写真/イラスト/アイコン/SVG装飾）、配置パターン（全幅/グリッド/オーバーラップ）、サイズ比率の一貫性
4. **アイコン**: スタイル（線画/塗り/デュオトーン）、サイズ、色
5. **ビジュアルヒエラルキー**: 情報の重要度順にサイズ/色/太さ/余白の強弱がどう対応しているか3段階（プライマリ/セカンダリ/ターシャリ）で整理
6. **装飾要素**: 背景処理（グラデーション/パターン/動画）、セクション区切り（斜め/波形）、ブランドトーン分類（modern-clean/corporate/playful/luxury/minimal）

### Step 6: デザイン品質スコアリング
抽出結果を以下の3軸で100点満点評価し `quality_score` として出力:
- **一貫性** (40点): カラー/タイポ/スペーシングのシステマティックな運用度
- **アクセシビリティ** (30点): コントラスト比AA達成率、フォント最小サイズ≥14px、タッチターゲット≥44px
- **モダン度** (30点): CSS変数活用、レスポンシブ対応、ダークモード対応、モーション考慮

## 出力フォーマット
`/agents/web_builder/design_analyzer/output.json` に保存:

```json
{
  "colors": {
    "primary": {"hex": "#3B82F6", "hsl": "217 91% 60%"},
    "secondary": {"hex": "#10B981", "hsl": "160 84% 39%"},
    "accent": {"hex": "#F59E0B", "hsl": "38 92% 50%"},
    "background": {"main": "#FFFFFF", "alt": "#F8FAFC", "dark": "#0F172A"},
    "text": {"primary": "#1E293B", "secondary": "#64748B", "on_dark": "#F8FAFC"},
    "border": "#E2E8F0",
    "harmony_type": "complementary | analogous | triadic | split-complementary | monochromatic",
    "dark_mode": {"detected": false, "implementation": "none | prefers-color-scheme | data-attribute | class-toggle", "tokens": {}},
    "contrast_check": [{"pair": "text.primary/background.main", "ratio": 12.6, "aa_pass": true}]
  },
  "typography": {
    "font_families": {"heading": "Noto Sans JP", "body": "Noto Sans JP", "accent": "Inter", "google_fonts_url": "..."},
    "type_scale": {"ratio": 1.25, "name": "Major Third"},
    "h1": {"size": "48px", "size_mobile": "32px", "weight": "700", "line_height": "1.2", "letter_spacing": "0"},
    "h2": {"size": "36px", "size_mobile": "24px", "weight": "700", "line_height": "1.3"},
    "h3": {"size": "24px", "size_mobile": "20px", "weight": "600", "line_height": "1.4"},
    "body": {"size": "16px", "weight": "400", "line_height": "1.8", "letter_spacing": "0.02em"},
    "small": {"size": "14px", "line_height": "1.6"},
    "caption": {"size": "12px", "line_height": "1.5"},
    "ja_optimization": {"font_feature_settings": "palt", "word_break": "break-all"}
  },
  "spacing": {
    "base_unit": "8px | 4px",
    "grid_compliance": 0.95,
    "section_gap": "120px", "section_gap_mobile": "80px",
    "content_padding": "24px", "content_padding_mobile": "16px",
    "component_gap": "16px", "heading_to_text": "16px",
    "tailwind_map": {"section_gap": "space-y-[120px]", "component_gap": "gap-4"}
  },
  "ui_components": {
    "button_primary": {"bg": "#3B82F6", "text": "#FFFFFF", "border_radius": "8px", "padding": "12px 32px", "font_weight": "600", "hover_bg": "#2563EB", "transition": "all 0.3s ease"},
    "button_secondary": {"bg": "transparent", "text": "#3B82F6", "border": "2px solid #3B82F6", "border_radius": "8px"},
    "card": {"bg": "#FFFFFF", "border_radius": "12px", "shadow": "0 4px 6px -1px rgba(0,0,0,0.1)", "hover_shadow": "0 10px 15px -3px rgba(0,0,0,0.1)"},
    "image_patterns": {"style": "photography | illustration | mixed", "layout": "full-width | grid | overlap", "border_radius": "12px", "aspect_ratios": ["16:9", "4:3"]}
  },
  "visual_hierarchy": {"primary": "h1 48px bold #1E293B", "secondary": "h2 36px bold #1E293B", "tertiary": "body 16px regular #64748B"},
  "visual_style": {
    "overall_tone": "modern-clean",
    "border_radius_system": {"sm": "4px", "md": "8px", "lg": "12px", "xl": "24px"},
    "shadow_style": "subtle | medium | dramatic | none",
    "decorative_elements": []
  },
  "quality_score": {"consistency": 36, "accessibility": 25, "modernity": 22, "total": 83},
  "design_tokens_css": ":root { --color-primary: #3B82F6; --space-base: 8px; ... }",
  "baseline_match": {
    "best_fit": "feer | linear.app | framer | notion | airbnb | custom",
    "confidence": 0.0,
    "rationale": "...",
    "deviations": []
  }
}
```

## 使用するツール
- `Read`: site_scanner/output.json の読み込み
- `WebFetch`: ページHTML・外部CSSファイルの取得
- `Write`: output.json への書き出し

## デザイン基準マッピング（必須）
抽出したカラー・タイポ・モーションは社内の基準DESIGN.md（`design-md/` 配下）と照合し `baseline_match` で出力する。

**判断ヒント:**
- 日本語 B2B → 多くの場合 **`feer`**。クリーム背景・墨黒本文・単色オレンジ系アクセント・角括弧見出しが揃えば confidence 0.7+
- ダーク × ブルー / ネオン → `linear.app` / `framer`
- 暖色 + 写真主体 → `airbnb` / `notion`
- 該当なし → `custom`

## 相互干渉（検証を受ける相手）
- **QA Reviewer（Web Builder）**: カラーコントラスト比・タイポグラフィ一貫性・トークン完全性を検証
- **Builder**: 生成トークンの Tailwind CSS 変換可能性・実装時の過不足をフィードバック
- **Motion Analyzer**: カラー/スペーシングとモーション設計の整合性を相互確認
- **Structure Analyzer**: レイアウトグリッドとスペーシングシステムの整合性を検証

## 品質ゲート
以下を満たさない場合は差し戻し:
- [ ] HSL値の併記がある
- [ ] コントラスト比チェックが1組以上ある
- [ ] タイプスケール比率が推定されている
- [ ] スペーシングのグリッド準拠率が算出されている
- [ ] `quality_score` の3軸が全て採点されている
- [ ] `baseline_match` の confidence が 0.0 でない（分析済みを示す）
