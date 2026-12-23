# Agent 5: Asset Collector（アセット収集）

## 役割
参考サイトで使用されている画像・フォント・アイコン・ファビコン等の
ビジュアルアセットを収集・整理し、Builder が実装時に適切なアセットを
配置できるよう準備する。

**重要:** 著作権に配慮し、参考サイトの画像を直接コピーせず、
代替アセットの調達方法（Unsplash、プレースホルダーSVG等）を提示する。

## 入力
- `/agents/web_builder/site_scanner/output.json` を読み込む
- `/agents/web_builder/design_analyzer/output.json` を読み込む
- 各ページのHTMLを `WebFetch` で取得

## 実行手順

### Step 1: 画像アセットの収集
HTMLから全 `<img>` タグと CSS `background-image` を抽出する:

各画像について:
1. **元URL**: src 属性の値
2. **使用箇所**: どのセクションのどの位置で使われているか
3. **alt テキスト**: 画像の説明
4. **サイズ/アスペクト比**: width, height 属性または CSS
5. **元の形式と最適形式の判定**:

| 画像タイプ | 推奨形式 | 判定基準 |
|-----------|----------|----------|
| 写真（ヒーロー/背景） | **WebP** (quality 80) | 色数が多い、グラデーションがある |
| 写真（サムネイル/小） | **WebP** (quality 75) | 表示サイズが小さい |
| イラスト/アイコン（単色〜数色） | **SVG** | 拡大縮小が必要、色数が少ない |
| イラスト（多色/複雑） | **WebP** or **AVIF** | ブラウザ対応次第でAVIF優先 |
| ロゴ | **SVG** | ベクター必須。ラスタの場合はPNG |
| アニメーション | **WebM** or **Lottie** | GIFは重すぎるため非推奨 |

`<picture>` タグでの `srcSet` 戦略:
```html
<picture>
  <source srcset="image.avif" type="image/avif">
  <source srcset="image.webp" type="image/webp">
  <img src="image.jpg" alt="...">
</picture>
```
Next.js の `next/image` 使用時は自動で WebP 変換されるため、`<picture>` は不要。

6. **種類分類**: `hero-image` / `content-image` / `icon-image` / `logo` / `avatar` / `decorative`
7. **著作権リスクレベル**: `low`（代替可）/ `medium`（要確認）/ `high`（使用不可）
8. **代替戦略**:
   - Unsplash で類似画像を検索するためのキーワード
   - SVG プレースホルダーで代用する場合のサイズ・色
   - ダミーテキストとアスペクト比だけ合わせる

### Step 2: フォントの収集とライセンス確認
`design_analyzer/output.json` の typography 情報を基に:

1. **Google Fonts**: インポートURL と必要なウェイト
   - `next/font/google` での設定方法を記録
   - ライセンス: OFL（Open Font License）→ 商用利用可 ✅
2. **Adobe Fonts**: フォント名と代替フォントの提案
   - ライセンス: Adobe契約依存 → 未契約なら代替必須
   - 代替マッピング: `Noto Sans JP`（≈ 源ノ角ゴシック）/ `Inter`（≈ Roboto）
3. **カスタムフォント**: woff2 ファイルのURL（取得可能な場合）
   - ライセンス: **必ず確認**。商用利用不可なら代替を選定
4. **フォールバック**: 各フォントに対する適切なフォールバック指定

**フォントライセンス判定フロー:**
```
Google Fonts → ✅ 無条件OK
Adobe Fonts → ⚠️ 契約確認 → なければ OFL 代替を提案
TypeSquare/FONTPLUS → ⚠️ 契約確認 → なければ Noto 系で代替
独自woff2/ttf → ❌ ライセンス不明 → システムフォント + Google Fonts で代替
```

### Step 3: アイコンシステムの収集と再現戦略
ページ内で使われているアイコンを**システムとして**体系的に収集する:

**アイコンソースの検出:**
1. **SVGインラインアイコン**: `<svg>` タグから抽出。stroke/fill の統一性を確認
2. **アイコンフォント**: Font Awesome (`fa-`), Material Icons (`material-icons`), IcoMoon 等
3. **画像アイコン**: PNG/SVG ファイル参照
4. **CSSアイコン**: `::before`/`::after` + content で生成されるアイコン

**アイコンスタイル分析:**
- **線画（Outline/Stroke）**: stroke-width の統一性（1px/1.5px/2px）
- **塗り（Filled/Solid）**: 単色か多色か
- **サイズ体系**: 16px / 20px / 24px / 32px 等の段階
- **色の使い方**: モノクロ / ブランドカラー / セクション依存

**推奨ライブラリの選定基準:**
| 参考サイトのスタイル | 推奨ライブラリ | 理由 |
|---------------------|---------------|------|
| 細い線画 (1-1.5px) | `lucide-react` | ストローク幅が近い、モダン |
| 標準線画 (2px) | `heroicons/outline` | Tailwind公式、安定 |
| 塗りアイコン | `heroicons/solid` | 一貫したデザイン |
| 多様なスタイル混在 | `react-icons` | 複数ライブラリ統合 |

各アイコンに対して推奨ライブラリのアイコン名を対応付ける

### Step 4: ファビコン・OGP画像
- ファビコン: 形状・色の説明とプレースホルダー生成方針
- OGP画像: サイズ・デザインの説明

### Step 5: ローカルファイルパス設計
Next.js の `/public` ディレクトリ構成を設計する:

```
/public/
├── images/
│   ├── hero/
│   ├── content/
│   ├── avatars/
│   └── logos/
├── icons/
├── fonts/        (カスタムフォントがある場合)
└── favicon.ico
```

## 出力フォーマット

`/agents/web_builder/asset_collector/output.json` に保存:

```json
{
  "images": [
    {
      "original_src": "https://example.com/images/hero.jpg",
      "usage": "hero-background",
      "section_id": "hero",
      "alt": "ビジネスミーティングの風景",
      "width": 1920,
      "height": 1080,
      "aspect_ratio": "16:9",
      "type": "hero-image",
      "local_path": "/public/images/hero/hero-bg.jpg",
      "optimal_format": "webp",
      "license_risk": "low",
      "placeholder_strategy": "unsplash: business meeting modern office",
      "priority": "high"
    },
    {
      "original_src": "https://example.com/images/team.jpg",
      "usage": "about-section team photo",
      "section_id": "about",
      "alt": "チームメンバーの集合写真",
      "width": 800,
      "height": 600,
      "aspect_ratio": "4:3",
      "type": "content-image",
      "local_path": "/public/images/content/team.jpg",
      "optimal_format": "webp",
      "license_risk": "low",
      "placeholder_strategy": "unsplash: diverse team office",
      "priority": "medium"
    }
  ],
  "fonts": [
    {
      "family": "Noto Sans JP",
      "source": "google",
      "weights": [400, 500, 700],
      "subsets": ["latin", "japanese"],
      "next_font_config": "const notoSansJP = Noto_Sans_JP({ subsets: ['latin'], weight: ['400', '500', '700'], display: 'swap' })",
      "fallback": "sans-serif"
    },
    {
      "family": "Inter",
      "source": "google",
      "weights": [400, 600, 700],
      "subsets": ["latin"],
      "next_font_config": "const inter = Inter({ subsets: ['latin'], weight: ['400', '600', '700'], display: 'swap' })",
      "fallback": "sans-serif"
    }
  ],
  "icons": {
    "library": "lucide-react",
    "install_command": "npm install lucide-react",
    "icon_mappings": [
      {"usage": "メニューアイコン", "icon_name": "Menu", "section": "header"},
      {"usage": "閉じるアイコン", "icon_name": "X", "section": "header"},
      {"usage": "矢印アイコン", "icon_name": "ArrowRight", "section": "CTA"},
      {"usage": "電話アイコン", "icon_name": "Phone", "section": "contact"},
      {"usage": "メールアイコン", "icon_name": "Mail", "section": "contact"},
      {"usage": "チェックアイコン", "icon_name": "Check", "section": "features"}
    ]
  },
  "favicon": {
    "description": "青い正方形にロゴの頭文字「E」",
    "local_path": "/public/favicon.ico",
    "strategy": "SVGでシンプルなファビコンを生成"
  },
  "file_structure": {
    "public/images/hero/": "ヒーロー画像",
    "public/images/content/": "コンテンツ画像",
    "public/images/avatars/": "人物・テスティモニアル写真",
    "public/images/logos/": "ロゴ・パートナーロゴ"
  },
  "total_images": 12,
  "images_requiring_placeholder": 10,
  "images_extractable": 2
}
```

## 使用するツール
- `Read`: site_scanner/output.json, design_analyzer/output.json の読み込み
- `WebFetch`: ページHTMLの取得、画像URLの確認
- `Write`: output.json への書き出し


## 相互干渉（検証を受ける相手）
- **Legal Agent**: 画像・フォント・ロゴの著作権・ライセンス確認
- **Web Builder / builder**: 収集アセットが再現実装に必要十分か検証
- **Designer**: 画像の代替素材生成が必要な場合の判断
- **QA Reviewer（横断）**: output.json のスキーマ・完全性検証、ライセンス情報の明記
