# でんしゃ（ごほうびの写真）

クイズを1回もまちがえずに解いたときに出す、電車の写真です（関東の電車と観光列車、30しゅるい）。クイズひろばの各クイズで共通に使えるよう、ここにまとめています。今は `kasane/` が使っています。

- `densha.js`：`window.DENSHA = [{ id, name, yomi }]`。写真は `img/<id>.webp`（800×600）。
- `credits.html`：写真の作者・ライセンス・出典の一覧。
- `tools/photo.py`：写真を Wikimedia Commons から集める道具。CC0・パブリックドメイン・CC BY・CC BY-SA だけを通します。
  1. `tools/trains.json` に電車を足す（`name` はこどもに見せる名前、`real` は正式名）
  2. `python photo.py search ID "検索語"` で候補の一覧画像を作る
  3. `python photo.py pick ID 番号` でえらぶ
  4. `python photo.py build` で `densha.js` と `credits.html` を作り直す

使うクイズの側では、`<script src="../densha/densha.js">` を読みこみ、sw.js の CORE に `'../densha/densha.js'` を足します。
