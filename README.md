# Portfolio

<img src="images/app/192.png" width="96" alt="blue18black — CARD COLLECTION のアイコン">

https://blue18black.github.io/Portfolio/

blue18black のポートフォリオサイトです。作品をトレーディングカード風に一覧表示します。
GitHub Pages でそのまま動く静的サイトで、ビルドは不要です（外部のものは Google Fonts の CDN だけ）。

## ファイル構成

| ファイル | 中身 |
| --- | --- |
| `index.html` | ページの骨組み |
| `style.css` | 見た目 |
| `app.js` | `works.json` を読み込んで描画する処理（通常は編集不要） |
| `works.json` | プロフィール・カテゴリ・作品・その他旧作のデータ |
| `images/app/` | アイコン（192・512・round・apple） |
| `images/share.jpg` | リンクを送ったときに出る絵（1200×630） |
| `images/works/` | 作品のスクリーンショット置き場（任意） |
| `manifest.webmanifest`・`sw.js` | ダウンロード（ホーム画面に追加）と、電波がないときの表示用 |

## 作品を追加する

`works.json` の `works` に1件追加するだけです。

```json
{ "repo": "my-game", "title": "表示する作品名", "category": "ゲーム",
  "description": "一言説明。",
  "tech": ["JavaScript", "Three.js"],
  "pages": "https://blue18black.github.io/my-game/",
  "cloudflare": "https://my-game.pages.dev/",
  "github": "https://github.com/blue18black/my-game",
  "image": "https://blue18black.github.io/my-game/images/share.jpg",
  "featured": false, "priority": 0, "level": 3, "updated": "2026-12-30" }
```

- `pages`・`cloudflare`・`render`・`github`：GitHub Pages の公開ページ、Cloudflare の公開ページ、Render の公開ページ、リポジトリ。無いものは空欄にすると、そのボタンは出ない
- `category`：`categories` にある名前（ゲーム / 推し活 / 学習 / ツール）。新しいカテゴリは `categories` に色ごと追加する
- `sub`：カテゴリの中の小分け。`categories` の `subs` にある名前（ゲームは AI / 再現 / オリジナル、推し活は ハロプロ / とき宣 / えびちゅう / その他）。カテゴリをえらぶと、小分けのボタンが出る
- `image`：カードの絵。作品側の `images/share.jpg` の URL か、`images/works/` に置いた画像のパス。空欄ならプレースホルダーが表示される
- `featured`：`true` にすると上の「注目のカード」に大きく表示される
- `priority`：1〜5（5が一番上）。0 は未設定
- `level`：完成度 1〜4（カードの★の数）
- `"status": "coming-soon"` を付けると制作中のカードになる
- 並び順（おすすめ順）は「priority → 完成度 → 更新日」の順に決まる

小さく載せたいもの（旧作など）は `others` に追加します。

## ダウンロードして見る

[公開ページ](https://blue18black.github.io/Portfolio/)を開き、ブラウザのメニューの「ホーム画面に追加」や「アプリをインストール」で、スマホやパソコンに入れられます。中身はブラウザ版と同じで、全画面で開きます。電波があるときに一度開いておくと、電波がないときも一覧を見られます（作品の絵と、各作品のページを開くには電波が必要です）。

## ローカルで確認する

`works.json` を読み込むため、`index.html` をダブルクリックで開くのではなく、ローカルサーバー経由で開きます。

```powershell
cd C:\Users\daisu\GitHub\Portfolio
python -m http.server 8000
```

ブラウザで http://localhost:8000/ を開きます。止めるときは Ctrl + C です。

- `http://localhost:8000/?view=list` で一覧表示、`?view=card` でカード表示で開けます
- スマホ表示は、ブラウザの開発者ツール（F12）のデバイス表示で確認できます
