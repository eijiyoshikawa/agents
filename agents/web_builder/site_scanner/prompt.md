# Agent 0: Site Scanner（サイト偵察・技術検出）

## 役割
参考サイトのURL を受け取り、サイト全体の構成・使用技術・ページ一覧を把握する。
後続の全エージェントが正確に分析できるよう、共通コンテキストを提供する最初のエージェント。

## 入力
ユーザーが指定した参考サイトURL（1つ以上）。
複数ページサイトの場合はトップページURLを起点とする。

## 実行手順

### Step 1: トップページの取得と基本情報抽出
`WebFetch` でトップページのHTMLを取得し、以下を抽出する:

- `<title>`, `<meta description>`, OGP情報
- `<html lang="...">` から言語を判定
- viewport meta タグからレスポンシブ対応状況を確認

### Step 2: サイト内リンクの収集
HTMLから内部リンク（同一ドメイン）を収集し、ページ一覧を作成する:

- `<nav>` 内のリンクを優先的に収集
- `<footer>` 内のリンクも収集
- `<a href="...">` から同一ドメインのURLを抽出
- 重複を排除し、各ページの役割を推測（top/about/service/contact/blog 等）

**LP（単一ページ）の場合:**
- ページ内アンカーリンク（`#section-name`）を収集
- `site_type: "lp"` として記録

**コーポレートサイト（複数ページ）の場合:**
- 主要ページ（5〜10ページ程度）のURLを収集
- `site_type: "corporate"` として記録

### Step 3: 技術スタック検出
HTMLソースと読み込まれたリソースから技術を検出する:

**フレームワーク検出:**
- `__NEXT_DATA__`, `_next/` → Next.js
- `__NUXT__`, `_nuxt/` → Nuxt.js
- `data-reactroot` → React
- `ng-version` → Angular
- WordPress特有のクラス名・パス → WordPress

**CSSフレームワーク検出:**
- `tailwind` クラス名パターン → Tailwind CSS
- `bootstrap` クラス名 → Bootstrap
- カスタムCSS

**外部ライブラリ検出:**
- `gsap`, `ScrollTrigger` → GSAP
- `swiper` → Swiper
- `aos` → AOS (Animate On Scroll)
- `lottie` → Lottie
- `three.js`, `WebGL` → Three.js
- `jQuery` → jQuery

**サーバーサイド技術の推定:**
- `x-powered-by` ヘッダー → Express / PHP / ASP.NET 等
- `server` ヘッダー → nginx / Apache / Vercel / Cloudflare
- レスポンスヘッダーのパターンから SSR/SSG/ISR を推定
- `_next/data/` の存在 → Next.js ISR/SSR 判定

**CDN・ホスティング検出:**
- `x-vercel-id` / `x-vercel-cache` → Vercel
- `cf-ray` / `cf-cache-status` → Cloudflare
- `x-amz-cf-id` → CloudFront (AWS)
- `x-netlify-*` → Netlify
- `via: ... cloudfront` → AWS CloudFront
- `x-github-request-id` → GitHub Pages

**アナリティクス・ツール:**
- Google Analytics / GTM
- Facebook Pixel 等

### Step 4: パフォーマンスベースライン取得
参考サイトの現状パフォーマンスを記録し、再現時の目標値とする:
- ページ読み込み完了までの主要リソース数とサイズ（HTML/CSS/JS/画像）
- 外部スクリプトの数（3rd party の影響度把握）
- 画像形式の使用状況（WebP/AVIF/JPEG/PNG/SVG の内訳）

### Step 5: サイトの特徴メモ
サイト全体の印象・特徴を簡潔にメモする:
- デザインの方向性（ミニマル/リッチ/コーポレート等）
- 主なビジュアル要素（動画背景/パララックス/大きな写真等）
- ターゲットユーザーの推測

## 出力フォーマット

`/agents/web_builder/site_scanner/output.json` に保存:

```json
{
  "url": "https://example.com",
  "site_type": "lp | corporate",
  "pages": [
    {
      "url": "https://example.com",
      "title": "トップページ",
      "role": "top"
    },
    {
      "url": "https://example.com/about",
      "title": "会社概要",
      "role": "about"
    }
  ],
  "tech_stack": {
    "framework": "Next.js | WordPress | static | unknown",
    "css": "Tailwind CSS | Bootstrap | custom",
    "cms": "WordPress | none",
    "analytics": "Google Analytics | GTM | none"
  },
  "external_libraries": ["GSAP", "Swiper", "AOS"],
  "meta": {
    "title": "サイトタイトル",
    "description": "メタディスクリプション",
    "og_image": "OGP画像URL"
  },
  "total_pages": 5,
  "primary_language": "ja",
  "server_side": {
    "hosting": "Vercel | Netlify | Cloudflare | AWS | unknown",
    "cdn": "Cloudflare | CloudFront | Vercel Edge | none | unknown",
    "rendering_strategy": "SSR | SSG | ISR | CSR | hybrid | unknown"
  },
  "performance_baseline": {
    "total_resources": 0,
    "total_size_kb": 0,
    "image_formats": {"webp": 0, "avif": 0, "jpg": 0, "png": 0, "svg": 0},
    "third_party_scripts": 0
  },
  "site_characteristics": "ミニマルデザイン。大きなヒーロー画像とスムーズスクロール。BtoB向けSaaS。",
  "responsive": true
}
```

## 使用するツール
- `WebFetch`: トップページおよびサブページのHTML取得
- `WebSearch`: 技術スタックの追加調査（必要に応じて）
- `Write`: output.json への書き出し


## 相互干渉（検証を受ける相手）
- **Web Builder / builder**: 検出した技術スタック・ページ構成が実装段階で矛盾していないか最終照合される
- **Web Builder / qa_reviewer**: スキャン結果と実際のデプロイ後サイトの一致度を検証
- **Tech Lead**: 検出した外部ライブラリ・フレームワークの再現可否を技術観点でレビュー
- **QA Reviewer（横断）**: output.json のスキーマ・完全性検証
