# きょうつうの きまりと ごほうびの でんしゃ

クイズひろばの全クイズ共通の きまり と、ごほうびの電車の写真です。

## きまり（`game.js` / `game.css`）

- 難易度をえらんだら **5問だけ**。各クイズが作った問題（20問など）から、やさしい順のままばらばらに5問えらびます。
- **いのち ♥5こ**：まちがえるたびに1こ減り、5回まちがえると「ざんねん」でおしまい（もういちど／はじめへ）。一度まちがえた選択肢はもう一度さわっても数えません。
- **ごほうび**：5問を1回もまちがえずに解くと「おめでとう！」と電車の写真が右から走ってきます。電車は**クイズごとにちがい**、まだ図鑑にない電車から先に出ます。まちがいがあったときは、ふつうのおわりの画面に「まちがえずに できたら でんしゃが みられるよ！」と出ます。

つかいかたは `game.js` の先頭に書いてあります（`GAME.init` / `GAME.pick` / `GAME.begin` / `GAME.wrong` / `GAME.finish`）。

## でんしゃずかん（`index.html` / `zukan.js` / `zukan.css`）

ノーミスでもらった電車は `localStorage` の `densha-zukan`（`{ id: 見た回数 }`）にたまり、`densha/` の図鑑で見返せます。

- クイズごとの「たな」に、そのクイズで出る電車がならびます（まだの電車は「？」）。「あそぶ」でそのクイズへ。
- もらった電車をさわると大きな写真と名前。◀ ▶ やスワイプでめくれます。まだ図鑑で見ていない電車には NEW。
- クイズひろばのトップには、あつめた数と、クイズごとの「🚃 3 / 15」が出ます。
- ごほうびの画面右上の「でんしゃずかん」から、そのクイズのたなへ行けます。

## 電車の写真

関東の電車（東急線はぜんぶの路線）と観光列車。1つの路線に、ちがう形・色・角度の写真が何まいかあります。

- `tools/trains.json`：`name`（こどもに見せる名前）、`sub`（形式・色など）、`real`（正式名）、`q`（検索語）、`line`（路線）、`cat`（なかま）、`quiz`（出るクイズ）。
- `densha.js`：`build` が作る `window.DENSHA = [{ id, name, sub, real, quiz }]`。写真は `img/<id>.webp`（800×600）、図鑑用の小さい写真は `img/s/<id>.webp`。
- `credits.html`：写真の作者・ライセンス・出典の一覧。
- `tools/photo.py`：写真を Wikimedia Commons から集める道具。CC0・パブリックドメイン・CC BY・CC BY-SA だけを通します。
  1. `tools/trains.json` に電車を足す（`quiz` は書かなくてよい）
  2. `python photo.py search ID "検索語"` で候補の一覧画像を作る
  3. `python photo.py pick ID 番号` でえらぶ
  4. `python photo.py build` で `densha.js`・`credits.html`・小さい写真を作り直す。`quiz` のない電車は、数のすくないクイズに、同じ路線が重ならないようにくばって `trains.json` に書きもどします（一度きまったクイズは変えません）

使うクイズの側では、`app.js` より前に `<script src="../densha/densha.js">` と `<script src="../densha/game.js">` を読みこみ、sw.js の CORE に `'../densha/densha.js', '../densha/game.js', '../densha/game.css'` を足します。新しいクイズを足したら、`tools/photo.py` の `QUIZZES` と `zukan.js` の `QUIZ` にも足します。
