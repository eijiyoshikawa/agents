#!/usr/bin/env python3
"""デモごとの1枚資料（A4縦・印刷用HTML）を作る。

使い方: python3 build_onepagers.py
→ 同じフォルダに <key>-onepager.html を出力。ブラウザで開いて「印刷 → PDFに保存」。

数字の決まり（社内ルール）:
- 削減時間は「目安」と書き、前提（件数・1件あたりの時間）を必ず添える
- 価格は市場調査（aigx/market-research/2026-12-14_market_research.md 4-1）のたたき台。確定は役員判断
- 画面・資料のデータはすべて架空
"""
from html import escape
from pathlib import Path

OUT = Path(__file__).parent

# 価格のたたき台（市場調査 4-1）。全デモ共通
PRICE_STEPS = [
    ("無料", "業務の聞き取り＋セキュリティ自己診断（20項目）"),
    ("30万円・1か月", "1業務スプリント：このデモを御社のデータ・様式で動く形にし、1業務を実際に回す"),
    ("月30万円×5か月", "本体：対象業務を広げ、社内で回る形に（入口と合わせて6か月・180万円）"),
    ("月5万円〜", "継続：保守ライト（障害対応・相談）／セキュリティ運用は月10〜15万円"),
]
PRICE_NOTE = (
    "価格はたたき台です（確定前）。参考にした相場：相談中心のAI顧問 月4〜10万円、"
    "業界特化のAI業務代行・小型の伴走 月10〜30万円、FDE・コンサル 人月80〜300万円"
    "（各社の公開情報・2026年12月時点。出典は市場調査資料に記載）。"
)

DEMOS = [
    {
        "key": "security", "no": 2, "accent": "#3a5a87",
        "title": "セキュリティ対策版",
        "target": "全業種（建設・不動産で、AIを使いたいが情報の扱いが心配な会社）",
        "catch": "AIを使っても、誰が・何を・どこまで見られるかを決めて、記録を残せます。",
        "pains": [
            "AIに顧客の名前や電話番号を入れてよいのか、社内で判断できない",
            "誰がいつ何を見たか、あとから確かめる方法がない",
            "退職者や外部からのアクセスを止められているか不安",
        ],
        "features": [
            ("役割ごとの権限", "管理者・責任者・担当者・閲覧のみの4つ。原価や個人情報の見え方を分けます"),
            ("AIに送る前の伏せ字", "名前・電話・メール・住所を記号に置き換えてから送り、返事は戻して表示"),
            ("操作の記録", "ログイン・閲覧・変更・AIへの送信を記録。あとから書き換えると検知できます"),
            ("暗号化と場所の制限", "個人情報は暗号化して保存。許可した場所（IP）以外からは使えない設定も可能"),
        ],
        "estimates": [],
        "estimate_text": "この版は時間を減らすためではなく、他のデモ（#1・#3〜#5）を安心して使うための土台です。どのデモにも同じ仕組みが入っています。",
        "scope": {
            "守る": "この仕組みの中のデータと操作（ログイン、権限、記録、暗号化、AIへの送信内容）",
            "守らない（対象外）": "社員のパソコンやスマホのウイルス対策、メールの誤送信、紙の書類、他社サービス側の障害",
        },
        "price_extra": "継続のセキュリティ運用（月10〜15万円）：操作の記録の月次報告・権限の棚卸し・更新対応",
    },
    {
        "key": "civil", "no": 1, "accent": "#9a5b13",
        "title": "土木 日報・報告書・見積",
        "target": "建設業（土木）20〜30人規模の会社",
        "catch": "現場の日報から、発注者に出す工事週報と、見積の下書きまで作ります。",
        "pains": [
            "現場代理人が夜に事務所で週報を書いている",
            "見積のたびに過去の似た工事をファイルから探している",
            "日報・写真・報告書がバラバラで、集計に手間がかかる",
        ],
        "features": [
            ("声で日報", "現場で話すだけで日報になります（ブラウザが音声入力に対応している場合）"),
            ("工事週報を自動作成", "御社の様式で出力。数量・人数は日報から集計し、文章だけAIが下書き。写真台帳付き"),
            ("見積の下書き", "社内の過去の見積から似た工事を探し、数量を直した下書きを作成。根拠の工事名も表示"),
            ("原価は権限で隠す", "担当者には原価と粗利を見せない設定"),
        ],
        "estimates": [
            ("工事週報", "週 約5.1時間 → 約0.9時間", "3現場×週1回。1件1.7時間→0.3時間（確認・修正のみ）"),
            ("見積の下書き", "1件 約3時間 → 約1時間", "過去の類似工事を探して数量を直す作業"),
            ("月にすると", "約25時間", "週報＋見積月4件。事務員・現場代理人の合計"),
        ],
    },
    {
        "key": "recruit", "no": 5, "accent": "#7a3e8f",
        "title": "人材・採用 応募管理",
        "target": "人材紹介・派遣の会社／自社の採用に困っている建設・不動産会社",
        "catch": "バラバラに来る応募を1か所に集め、5分以内に最初の連絡を出せるようにします。",
        "pains": [
            "求人サイト・LINE・電話・紹介と、応募の入口がバラバラ",
            "最初の連絡が遅れて、他社に先を越される",
            "自社に合わない応募者を、そのまま見送ってしまっている",
        ],
        "features": [
            ("応募の取り込み", "各サイトの書き出し（CSV）を貼るだけ。同じ人の重複は自動で除外"),
            ("5分以内の通知", "担当者へすぐ知らせます（デモでは実際には送りません）"),
            ("AIで要約と連絡文", "応募内容を短くまとめ、最初の連絡文を下書き"),
            ("合う求人へ振り分け", "自社の求人と紹介先の求人から、合いそうなものを表示"),
        ],
        "estimates": [
            ("応募の転記・集約", "月 約8時間 → ほぼ0", "月40件×4経路。1件12分の手入力をなくす"),
            ("最初の連絡まで", "半日 → 5分以内", "通知を自動化。夜間・休日は翌朝の一番に"),
            ("要約と連絡文", "1件15分 → 3分", "AIの下書きを確認して送る"),
        ],
    },
    {
        "key": "all-in-one", "no": 3, "accent": "#9a5b13",
        "title": "土木 全部入り",
        "target": "建設業（土木）の社長・経営者",
        "catch": "引合から入金まで1つにつながるので、粗利と遅れが毎週一目で分かります。",
        "pains": [
            "案件・見積・請求がExcelや紙に分かれていて、全体が見えない",
            "粗利が分かるのは工事が終わってから",
            "入金の遅れに気づくのが遅い",
        ],
        "features": [
            ("案件の流れ", "引合→見積提出→受注・施工中→完成・請求の4段階を一画面で"),
            ("日報とつながる", "#1の日報を入れると、工事の進み具合がこちらにも反映"),
            ("請求・入金", "支払期日を過ぎた未入金に印。未入金の合計も表示"),
            ("AIで今週のまとめ", "社内会議用に、急いで対応すること・数字・来週の予定を1枚に"),
        ],
        "estimates": [
            ("月次の集計", "月 約6時間 → 約1時間", "案件10件前後。Excelへの転記と粗利・入金の集計"),
            ("会議資料", "週 約1時間 → 約15分", "AIのまとめを確認して直すだけ"),
            ("月にすると", "約8時間", "上の2つの合計（社長・事務員）"),
        ],
    },
    {
        "key": "realestate", "no": 4, "accent": "#2f6f5e",
        "title": "不動産 反響・追客",
        "target": "不動産業（賃貸仲介・管理）の店長・営業責任者",
        "catch": "反響に数分で返し、自社在庫から提案し、追客の日を忘れません。",
        "pains": [
            "反響への返信が遅れ、他社に流れている",
            "問い合わせの物件が埋まっていたとき、代わりを探すのに時間がかかる",
            "2回目以降の連絡（追客）が担当者まかせ",
        ],
        "features": [
            ("待ち時間が見える", "反響ごとに、受信からの経過時間と未返信の件数を表示"),
            ("自社在庫から提案", "希望条件（エリア・家賃・間取り・ペット）から空室の物件を選び、合う理由も表示"),
            ("AIで返信文", "提案物件を入れた返信文を下書き。送るのは担当者"),
            ("追客の予定", "反響日から当日・翌日・3日後・1週間後・2週間後の連絡を自動で組む"),
        ],
        "estimates": [
            ("返信文と物件探し", "1件 約20分 → 約5分", "在庫から条件に合う物件を探し、文面を作る作業"),
            ("初回返信まで", "数時間 → 数分", "受信と同時に下書きができ、確認して送るだけ"),
            ("月にすると", "約25時間", "月100件の反響。営業2名分の合計"),
        ],
    },
]

CSS = """
@page { size: A4 portrait; margin: 12mm; }
:root { --ink:#1a1a1a; --muted:#6b6b6b; --line:#e7e2d8; --surface:#fcfbfa; --cream:#fff9ef; --brand:#3a5a87; }
* { box-sizing: border-box; }
body { margin:0; background:var(--cream); color:var(--ink); font-family:"Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif; font-size:12.5px; line-height:1.6; }
.sheet { max-width:186mm; margin:16px auto; background:#fff; border:1px solid var(--line); padding:12mm; }
header { border-bottom:3px solid var(--accent); padding-bottom:8px; display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap; align-items:flex-end; }
.brand { font-size:11px; color:var(--muted); margin:0; }
h1 { font-size:22px; margin:2px 0 0; }
.target { font-size:11px; color:var(--muted); margin:0; text-align:right; }
.catch { font-size:15px; font-weight:700; margin:12px 0; padding:8px 12px; background:var(--surface); border-left:4px solid var(--accent); }
h2 { font-size:13px; margin:14px 0 6px; color:var(--accent); }
.grid2 { display:grid; grid-template-columns:1fr 1fr; gap:8px 16px; }
ul { margin:0; padding-left:1.2em; }
.feat { border:1px solid var(--line); border-radius:6px; padding:6px 8px; }
.feat b { display:block; }
.est { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; }
.est div { border:1px solid var(--line); border-radius:6px; padding:6px 8px; background:var(--surface); }
.est .v { font-size:15px; font-weight:700; }
.small { font-size:10.5px; color:var(--muted); }
table { width:100%; border-collapse:collapse; }
td { border-top:1px solid var(--line); padding:5px 6px; vertical-align:top; }
td:first-child { white-space:nowrap; font-weight:700; width:9em; }
footer { margin-top:12px; border-top:1px solid var(--line); padding-top:6px; }
.sample { display:inline-block; font-size:10px; border:1px solid #c0392b; color:#c0392b; border-radius:3px; padding:0 4px; margin-left:6px; vertical-align:middle; }
@media (max-width:600px) { .grid2, .est { grid-template-columns:1fr; } .sheet { margin:0; padding:16px; border:0; } .target { text-align:left; } }
@media print { body { background:#fff; } .sheet { margin:0; border:0; padding:0; max-width:none; } }
"""


def li(items):
    return "".join(f"<li>{escape(x)}</li>" for x in items)


def render(d):
    feats = "".join(f'<div class="feat"><b>{escape(t)}</b>{escape(s)}</div>' for t, s in d["features"])
    if d["estimates"]:
        est = '<div class="est">' + "".join(
            f'<div><span class="small">{escape(l)}（目安）</span><div class="v">{escape(v)}</div>'
            f'<span class="small">前提：{escape(b)}</span></div>' for l, v, b in d["estimates"]
        ) + '</div><p class="small">※実績ではなく、上記の前提で計算した目安です。導入前に御社の実際の時間を一緒に測ります。</p>'
    else:
        est = f"<p>{escape(d['estimate_text'])}</p>"
    est_head = "減らせる時間（目安）" if d["estimates"] else "この版の位置づけ"
    scope = ""
    if "scope" in d:
        rows = "".join(f"<tr><td>{escape(k)}</td><td>{escape(v)}</td></tr>" for k, v in d["scope"].items())
        scope = f"<h2>守る範囲と、守らない範囲</h2><table>{rows}</table><p class='small'>「絶対に安全」とは言いません。守る範囲を決め、守れているかを記録で確かめられる仕組みです。</p>"
    prices = "".join(f"<tr><td>{escape(a)}</td><td>{escape(b)}</td></tr>" for a, b in PRICE_STEPS)
    if "price_extra" in d:
        prices += f"<tr><td>この版のおすすめ</td><td>{escape(d['price_extra'])}</td></tr>"
    return f"""<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>#{d['no']} {escape(d['title'])}｜AI GROWTH X</title>
<style>{CSS}</style></head>
<body style="--accent:{d['accent']}"><main class="sheet">
<header><div><p class="brand">AI GROWTH X（株式会社LET）｜デモ #{d['no']}<span class="sample">サンプル</span></p>
<h1>{escape(d['title'])}</h1></div><p class="target">対象：{escape(d['target'])}</p></header>
<p class="catch">{escape(d['catch'])}</p>
<div class="grid2"><section><h2>こんなお悩みに</h2><ul>{li(d['pains'])}</ul></section>
<section><h2>できること</h2><div style="display:grid;gap:6px">{feats}</div></section></div>
<h2>{est_head}</h2>{est}
{scope}
<h2>進め方と価格帯（たたき台）</h2><table>{prices}</table>
<p class="small">{escape(PRICE_NOTE)}</p>
<footer class="small">デモの画面・データ（社名・人名・現場・物件・数字）はすべて架空のサンプルです。実在の導入事例ではありません。
AIの出力は下書きで、最終的な判断と送信は御社の担当者が行います。</footer>
</main></body></html>
"""


def main():
    for d in DEMOS:
        path = OUT / f"{d['key']}-onepager.html"
        path.write_text(render(d), encoding="utf-8")
        print("wrote", path.name)


if __name__ == "__main__":
    main()
