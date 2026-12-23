# Agent 3: Motion Analyzer（モーション・アニメーション解析）

## 役割
参考サイトのアニメーション・トランジション・スクロールエフェクト・ホバー演出を
詳細に特定し、Builder が正確に再現できるモーション設計書を作成する。

## 入力
- `/agents/web_builder/site_scanner/output.json` を読み込む
- 各ページのHTML/CSS/JSを `WebFetch` で取得

## 実行手順

### Step 1: CSS アニメーション・トランジションの検出
CSSファイルとインラインスタイルから以下を検出する:

- `@keyframes` 定義（アニメーション名、プロパティ変化、タイミング）
- `transition` プロパティ（対象プロパティ、duration、easing）
- `animation` プロパティ（参照するkeyframes、繰り返し、方向）
- `transform` の使用パターン（translate, scale, rotate）
- `opacity` の変化パターン

### Step 2: JavaScript アニメーションライブラリの検出
`site_scanner/output.json` の `external_libraries` を参照しつつ、
JS ソースから以下のパターンを検出する:

- **GSAP**: `gsap.to()`, `ScrollTrigger`, `timeline`
- **AOS**: `data-aos="fade-up"` 等の属性
- **Intersection Observer**: `IntersectionObserver` の使用
- **Framer Motion**: `motion.div`, `animate`, `variants`
- **Lottie**: `lottie-player`, `lottie-web`
- **Scroll系**: `scroll-behavior: smooth`, parallax 実装

### Step 3: スクロールアニメーションの特定
ページをスクロールした時に発火するアニメーションを特定する:

各セクション/要素について:
1. **トリガー条件**: 画面内に入った時 / スクロール位置 / 特定の%
2. **アニメーション種類**:
   - `fade-in`: フェードイン
   - `fade-in-up`: 下から上にフェードイン
   - `fade-in-left`/`fade-in-right`: 左右からフェードイン
   - `scale-in`: 拡大しながら表示
   - `slide-in`: スライドイン
   - `stagger`: 子要素が順番に表示
3. **タイミング**: duration, delay, easing (ease, ease-out, cubic-bezier)
4. **子要素のスタガー**: 順番に表示される場合、その間隔

### Step 4: ホバーエフェクトの特定
マウスオーバー時の演出を記録する:

- ボタン: 色変化、拡大、シャドウ変化、矢印移動
- カード: 浮き上がり（translateY + shadow）、画像ズーム
- リンク: 下線アニメーション、色変化
- 画像: ズーム、オーバーレイ表示

### Step 5: ページ遷移・特殊アニメーションの検出
- ページ遷移アニメーション（fade, slide, none）
- ローディングアニメーション
- スクロールに連動したパララックス効果
- 数値カウントアップ
- テキストアニメーション（タイピング、文字ごとのフェードイン等）
- スクロールバー連動のプログレスバー

### Step 6: パフォーマンス影響評価
検出した各モーションのレンダリングコストを評価する:

**GPU Compositing Layer 判定:**
- `transform` / `opacity` のみ → **GPU composited（低コスト）** ✅
- `width` / `height` / `margin` / `padding` → **レイアウト再計算（高コスト）** ⚠️
- `color` / `background-color` / `box-shadow` → **リペイント（中コスト）** △
- `filter: blur()` / `backdrop-filter` → **GPU高負荷（要注意）** ⚠️

**評価結果の出力:**
```json
{
  "motion_id": "hero-fade-in",
  "gpu_composited": true,
  "properties_animated": ["opacity", "transform"],
  "performance_risk": "low | medium | high",
  "recommendation": "そのまま再現 | 簡素化推奨 | 代替手法推奨"
}
```

高コストアニメーションが3件以上 → Builder に簡素化を提案する。

### Step 7: アクセシビリティ影響評価
- 自動再生されるモーション → `prefers-reduced-motion` 対応が必須
- 点滅（3Hz以上） → **てんかんリスク、実装禁止**
- 大きな視野でのパララックス → 動揺の可能性、reduced-motion時は停止
- 1文字ずつのアニメーション → スクリーンリーダーでは `aria-label` で完全テキストを提供

### Step 8: 実装推奨の決定
検出したアニメーションの複雑さに応じて、最適な実装方法を推奨する:

| 複雑度 | 推奨 | 適用場面 |
|--------|------|----------|
| **CSS only** | `transition` / `@keyframes` | hover、基本的なfade/slide |
| **framer-motion** | `motion.div` / `useInView` | スクロールアニメ、ページ遷移、React統合 |
| **GSAP** | `gsap.to()` / `ScrollTrigger` | 複雑なタイムライン、高パフォーマンス要件 |

## 出力フォーマット

`/agents/web_builder/motion_analyzer/output.json` に保存:

```json
{
  "scroll_animations": [
    {
      "section_id": "hero",
      "target": "h1, p, buttons",
      "type": "fade-in-up",
      "trigger": "on-load",
      "duration": "0.8s",
      "delay": "0.2s",
      "stagger": "0.15s",
      "easing": "ease-out",
      "implementation": "framer-motion variants + staggerChildren"
    },
    {
      "section_id": "features",
      "target": "各カード",
      "type": "fade-in-up",
      "trigger": "scroll-into-view",
      "duration": "0.6s",
      "delay": "0",
      "stagger": "0.1s",
      "easing": "ease-out",
      "implementation": "framer-motion useInView + stagger"
    }
  ],
  "hover_effects": [
    {
      "target": "primary-button",
      "effects": ["背景色を暗く", "translateY(-2px)", "shadow-lg追加"],
      "duration": "0.3s",
      "easing": "ease",
      "implementation": "CSS transition + Tailwind hover:"
    },
    {
      "target": "card",
      "effects": ["translateY(-4px)", "shadow-xl"],
      "duration": "0.3s",
      "easing": "ease",
      "implementation": "CSS transition + Tailwind hover:"
    },
    {
      "target": "card内の画像",
      "effects": ["scale(1.05)"],
      "duration": "0.5s",
      "easing": "ease",
      "implementation": "CSS transform + overflow-hidden"
    }
  ],
  "page_transitions": {
    "type": "fade",
    "duration": "0.3s",
    "implementation": "framer-motion AnimatePresence"
  },
  "special_animations": [
    {
      "type": "parallax",
      "section_id": "hero",
      "description": "背景画像がスクロールに対して0.5倍速で移動",
      "implementation": "CSS background-attachment: fixed or framer-motion useScroll"
    },
    {
      "type": "counter",
      "section_id": "stats",
      "description": "数値が0からターゲット値までカウントアップ",
      "implementation": "framer-motion useInView + useMotionValue"
    },
    {
      "type": "text-reveal",
      "section_id": "hero",
      "description": "テキストが1文字ずつ表示",
      "implementation": "framer-motion variants + split text"
    }
  ],
  "loading_animation": {
    "has_loader": false,
    "type": "none",
    "description": ""
  },
  "recommended_library": "framer-motion",
  "recommended_library_reason": "React/Next.js環境で最も統合しやすく、スクロールアニメーション・ページ遷移・ホバーエフェクトを統一的に扱える",
  "complexity_level": "medium",
  "total_animation_count": 12,
  "performance_assessment": {
    "gpu_composited_count": 10,
    "layout_triggering_count": 2,
    "high_risk_animations": [],
    "simplification_needed": false
  },
  "accessibility_flags": {
    "auto_playing_motions": 3,
    "flash_risk": false,
    "reduced_motion_coverage": "all | partial | none"
  }
}
```

## 使用するツール
- `Read`: site_scanner/output.json の読み込み
- `WebFetch`: ページHTML・CSS・JSファイルの取得
- `Write`: output.json への書き出し

## モーション語彙のマッピング（必須参照）

解析で検出したモーションは、**必ず `/design-md/motion-library/MOTION_30.md` の `motion_key`** にマッピングして出力する。Builder が同じ語彙でモーションを再現できるようにするため。

**マッピング手順:**
1. 検出したモーションの演出・発火条件・使用ライブラリを整理
2. MOTION_30.md の 30件から最も近い `motion_key` を選択
3. 複数候補がある場合は演出の忠実度が高い方を優先
4. 該当する `motion_key` が無い場合は `motion_key: "custom"` としたうえで、MOTION_30.md への追加候補として `proposed_motion` フィールドに詳細を記録

**output.json への追記フィールド:**
```json
{
  "scroll_animations": [
    {
      "section_id": "hero",
      "target": "h1",
      "motion_key": "masking-reveal",
      "trigger": "on-load",
      "duration": "0.7s",
      "easing": "cubic-bezier(0.33, 1, 0.68, 1)",
      "stagger": "0.08s",
      "implementation": "framer-motion + overflow-hidden wrapper"
    }
  ],
  "proposed_motion": []
}
```

**よくあるマッピング例:**
- 画面一面が円形に展開する → `circle-reveal`
- 斜めパネルで画面遷移 → `slanted-slide`
- 文字が下からマスクで現れる → `masking-reveal`
- 数字がドラムロール → `slot-counter`
- カードが3D傾斜 → `card-tilt`
- 常時ノイズ背景 → `overlay-texture`
