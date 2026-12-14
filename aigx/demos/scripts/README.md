# デモの説明手順（3分）と1枚資料

| No. | デモ | 説明手順 | 1枚資料 |
|---|---|---|---|
| #2 | セキュリティ対策版 | [security.md](security.md) | [security-onepager.html](security-onepager.html) |
| #1 | 土木 日報・報告書・見積 | [civil.md](civil.md) | [civil-onepager.html](civil-onepager.html) |
| #5 | 人材・採用 応募管理 | [recruit.md](recruit.md) | [recruit-onepager.html](recruit-onepager.html) |
| #3 | 土木 全部入り | [all-in-one.md](all-in-one.md) | [all-in-one-onepager.html](all-in-one-onepager.html) |
| #4 | 不動産 反響・追客 | [realestate.md](realestate.md) | [realestate-onepager.html](realestate-onepager.html) |

## 共通の準備（商談の前に）
1. 管理者（`admin@aigx-demo.example`）でログインしておく。パスワードは社内で別に共有（ここには書かない）
2. トップ画面（デモの一覧）の下にある「デモのデータを最初に戻す」で、前の商談で触ったデータを消す
3. 役割の切り替え（画面上部の「〇〇で見る」→「切替」）は管理者のときだけ出る。見せ終わったら「管理者」に戻す
4. AIのキーが入っていない環境では、AIの欄に「見本」と出る。そのときは「本番ではここに御社のデータでAIが書きます」と言い換える

## 共通で守ること
- 画面のデータはすべて架空（社名・人名・現場・物件）。「実在の事例」とは言わない
- 削減時間は「目安」。前提（件数・1件あたりの時間）を必ず添える。「導入前に御社の実際の時間を一緒に測ります」と言う
- セキュリティは「絶対」「完全」と言わない。守る範囲と守らない範囲を分けて話す
- 価格は1枚資料の「価格帯（案）」まで。確定値として約束しない（社内で決裁前）

1枚資料は `python3 build_onepagers.py` で作り直せる。ブラウザで開き「印刷 → PDFに保存」（A4縦）で配布用になる。
