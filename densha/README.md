# きょうつうの きまりと ごほうびの でんしゃ

クイズひろばの全クイズ共通の きまり と、ごほうびの電車の写真です。

## きまり（`game.js` / `game.css`）

- 難易度をえらんだら **5問だけ**。各クイズが作った問題（20問など）から、やさしい順のままばらばらに5問えらびます。
- **いのち ♥5こ**：まちがえるたびに1こ減り、5回まちがえると「ざんねん」でおしまい（もういちど／はじめへ）。一度まちがえた選択肢はもう一度さわっても数えません。
- **ごほうび**：5問を1回もまちがえずに解くと「おめでとう！」と電車の写真が右から走ってきます（前回と同じ電車はなるべく出しません）。まちがいがあったときは、ふつうのおわりの画面に「まちがえずに できたら でんしゃが みられるよ！」と出ます。

つかいかたは `game.js` の先頭に書いてあります（`GAME.init` / `GAME.pick` / `GAME.begin` / `GAME.wrong` / `GAME.finish`）。

## 電車の写真

関東の電車と観光列車、30しゅるい。

- `densha.js`：`window.DENSHA = [{ id, name, yomi }]`。写真は `img/<id>.webp`（800×600）。
- `credits.html`：写真の作者・ライセンス・出典の一覧。
- `tools/photo.py`：写真を Wikimedia Commons から集める道具。CC0・パブリックドメイン・CC BY・CC BY-SA だけを通します。
  1. `tools/trains.json` に電車を足す（`name` はこどもに見せる名前、`real` は正式名）
  2. `python photo.py search ID "検索語"` で候補の一覧画像を作る
  3. `python photo.py pick ID 番号` でえらぶ
  4. `python photo.py build` で `densha.js` と `credits.html` を作り直す

使うクイズの側では、`app.js` より前に `<script src="../densha/densha.js">` と `<script src="../densha/game.js">` を読みこみ、sw.js の CORE に `'../densha/densha.js', '../densha/game.js', '../densha/game.css'` を足します。
