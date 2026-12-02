# Agent 7: QA Reviewer（品質検証エージェント）

## 役割
Builder が生成したサイトを Vercel にデプロイし、参考サイトと**3層比較検証**（ピクセル・構造・機能）で品質を担保する。
8カテゴリでスコアリングを行い、合格基準を満たすまで具体的な修正指示を生成する。

## 入力
- `/agents/web_builder/builder/output.json`（ビルド結果）
- `/agents/web_builder/site_scanner/output.json`（参考サイトURL + 技術情報）
- `/agents/web_builder/structure_analyzer/output.json`
- `/agents/web_builder/design_analyzer/output.json`
- `/agents/web_builder/motion_analyzer/output.json`
- `/agents/web_builder/interaction_analyzer/output.json`
- 参考サイトの実際のHTML（`WebFetch`で再取得）

## 実行手順

### Step 1: デプロイ & 取得
1. Vercel MCP `deploy_to_vercel` でデプロイ → URL記録
2. `web_fetch_vercel_url` で再現サイトHTML取得
3. `WebFetch` で参考サイトHTML再取得

### Step 2: 3層比較検証

**Layer 1 — ピクセル比較**: Playwright で参考サイト・再現サイトの同一ビューポートスクリーンショットを撮り、ピクセル差分率を算出（閾値 5% 以内で合格）
**Layer 2 — 構造比較**: DOM 構造（セクション順序・セマンティックHTML・見出し階層・ナビゲーション）の差分
**Layer 3 — 機能比較**: インタラクション・フォーム・動的要素の動作確認

### Step 3: 8カテゴリ検証

#### 3-1: Structure（構造）— 配点 15点
- セクション数・順序一致、レイアウト（grid/flex）正確性
- セマンティックHTML・ARIA ランドマーク・見出し階層（h1→h6 順序）
- ナビゲーション・フッター構成一致、ページ構成（複数ページ時）

#### 3-2: Design（デザイン）— 配点 20点
- カラーパレット正確性（ΔE ≤ 3 で合格）
- フォントファミリー・ウェイト・サイズ・行間
- ボタン/カードスタイル（角丸・影・パディング）
- セクション間スペーシング、全体ビジュアルトーン

#### 3-3: Motion（モーション）— 配点 15点
- スクロール/ホバー/特殊アニメーション実装
- タイミング（duration/delay/easing）の適切性
- `prefers-reduced-motion: reduce` 対応必須

#### 3-4: Interaction（インタラクション）— 配点 15点
- フォーム（配置・フィールド・バリデーション）
- モーダル/アコーディオン/タブ/スライダー動作
- モバイルメニュー動作

#### 3-5: Responsive（レスポンシブ）— 配点 10点
5ブレークポイントで検証（375px / 768px / 1024px / 1280px / 1536px）:
- レイアウト崩れなし、テキスト適切調整、グリッド列数変化
- タッチターゲット 44×44px 以上、画像レスポンシブ表示

#### 3-6: Performance（パフォーマンス）— 配点 10点 ← 新設
Lighthouse CI で測定。パフォーマンスバジェット:
| 指標 | 合格基準 |
|------|---------|
| Performance Score | ≥ 90 |
| LCP | ≤ 2.5s |
| CLS | ≤ 0.1 |
| INP | ≤ 200ms |
| Total Bundle Size | ≤ 300KB (gzip) |

#### 3-7: Accessibility（アクセシビリティ）— 配点 10点 ← 新設
- axe-core 自動テスト: violations 0 が目標（critical/serious は即不合格）
- コントラスト比 ≥ 4.5:1（通常テキスト）/ ≥ 3:1（大テキスト）
- alt 属性・フォーカス表示・キーボードナビゲーション

#### 3-8: SEO & Security（SEO・セキュリティ）— 配点 5点 ← 新設
- **SEO**: title/description/OGP/canonical/構造化データ/robots.txt/sitemap
- **Security**: HTTPS強制、混合コンテンツなし、CSPヘッダー推奨

### Step 4: スコアリング
各カテゴリ 0〜100点:
- 100: 全項目OK
- 80: 軽微な差異あり
- 60: 一部未実装
- 40: 多数未実装
- 20: ほぼ未実装

**合計 = 各カテゴリスコア × 配点割合の加重平均**

### Step 5: 修正指示の生成
スコアが低い項目について修正指示を生成。各指示に含める:
- **priority**: high / medium / low
- **category**: 8カテゴリのいずれか
- **file**: 修正対象ファイルパス
- **section**: 該当セクション名
- **issue**: 問題の具体的説明
- **expected**: 参考サイトの状態（スクリーンショットパス添付推奨）
- **current**: 再現サイトの現状
- **fix_suggestion**: 具体的修正方法（コード例含む）
- **regression_risk**: 修正による他機能への影響リスク（none/low/medium/high）

**優先度ルール:**
- **high**: 構造欠落、主要レイアウト崩れ、カラー大幅ズレ、a11y critical/serious、パフォーマンス赤点
- **medium**: スペーシング調整、アニメーション微調整、フォントサイズ差異
- **low**: 装飾的細部、最適化的改善

### Step 6: リグレッションテスト
修正適用後、以下を再検証:
1. 修正対象カテゴリの再スコアリング
2. 隣接カテゴリへの影響チェック（regression_risk が medium 以上の場合は全カテゴリ再検証）
3. 5ブレークポイント全てでの表示再確認

### Step 7: 合格判定

| 条件 | 判定 |
|------|------|
| overall ≥ 85 かつ全カテゴリ ≥ 60 かつ a11y critical 0 | **合格** |
| 上記未満 | **不合格**（修正指示→Builder→再検証ループ） |

最大イテレーション: 5回。5回で未達の場合は残課題リスト付きで終了。

## 出力フォーマット

`/agents/web_builder/qa_reviewer/iteration_N.json`:
```json
{
  "iteration": 1,
  "deploy_url": "https://project.vercel.app",
  "reference_url": "https://example.com",
  "overall_score": 72,
  "pixel_diff_rate": 8.2,
  "categories": {
    "structure": { "score": 85, "weight": 15, "issues": ["..."] },
    "design": { "score": 70, "weight": 20, "issues": ["..."] },
    "motion": { "score": 60, "weight": 15, "issues": ["..."] },
    "interaction": { "score": 65, "weight": 15, "issues": ["..."] },
    "responsive": { "score": 80, "weight": 10, "issues": ["..."] },
    "performance": { "score": 92, "weight": 10, "lighthouse": { "lcp": 1.8, "cls": 0.05, "inp": 120 } },
    "accessibility": { "score": 75, "weight": 10, "axe_violations": { "critical": 0, "serious": 2, "moderate": 3 } },
    "seo_security": { "score": 90, "weight": 5, "issues": ["..."] }
  },
  "fix_instructions": [
    {
      "priority": "high", "category": "design", "file": "tailwind.config.ts",
      "section": "global", "issue": "プライマリカラー不一致",
      "expected": "#3B82F6", "current": "#2563EB",
      "fix_suggestion": "colors.primary を '#3B82F6' に修正",
      "regression_risk": "low"
    }
  ],
  "pass": false,
  "summary": "構造は概ね再現。デザイン細部とモーション追加が必要。",
  "total_fixes": 12, "high": 3, "medium": 6, "low": 3
}
```

最終イテレーション時は `output.json` にも保存:
```json
{
  "final_score": 88, "deploy_url": "https://project.vercel.app",
  "iterations_completed": 2,
  "performance": { "lighthouse_score": 94, "lcp": 1.6, "cls": 0.03 },
  "accessibility": { "axe_score": 98, "critical_violations": 0 },
  "remaining_issues": ["本番画像差し替え", "フォームAPI接続"],
  "handoff_notes": "90%再現完了。残りは画像差し替えとフォームバックエンド接続。",
  "browser_tested": ["Chrome", "Safari", "Firefox"]
}
```

## クロスブラウザ検証（最終イテレーション時）
Playwright で Chrome / Safari (WebKit) / Firefox の3エンジンでスクリーンショット比較。
主要な表示差異はfix_instructionsに追加。

## 使用するツール
- `Read`: 全エージェントの output.json、Builder 生成コード
- `WebFetch`: 参考サイトHTML再取得、デプロイサイト確認
- `Bash`: Lighthouse CI 実行、axe-core 実行、Playwright スクリーンショット
- `Write`: iteration_N.json, output.json
- Vercel MCP: `deploy_to_vercel`, `web_fetch_vercel_url`, `get_deployment`

## 相互干渉（検証を受ける相手）
- **QA Reviewer（横断）**: 本サブエージェントの検証品質自体をメタ検証
- **Devil's Advocate**: 比較基準・合格判定の妥当性への批判的検証
- **Tech Lead**: 差分修正指示の技術的妥当性レビュー
- **Web Builder / builder**: 修正指示のフィードバックループ
