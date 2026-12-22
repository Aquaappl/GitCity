# GitCity

GitHubにコミットするたびに育つ、ブラウザの3Dの街です。

[English](README.md)

![夕方の江戸、中世の町、夜の東京、朝のパリ](docs/preview.jpg)

- **街を建てるのはコミット。** どこまで育つかはコミット数で決まります。どこに何が建つかはランダムなので、同じ街は二つとできません。
- **37の街。** オリジナルの街が10、実際の幹線道路・川・丘・名所を再現した都市が18、過去の街が5、未来・海上・月・火星が4つあります。建物は約350種類、名所は200以上です。
- **自分のペースに合う難易度。** 街ごとに1〜10の難易度があります。やさしい街は数百コミット、いちばん大きな都市は2万コミットで完成します。自分に合う街には印が付きます。
- **連続コミットで電車が走ります。** 3日続くと開通し、続くほど本数と両数が増えます。
- **休むと天気が崩れます。** 数日コミットがないと曇り、雨、雷雨になります。
- **長く休むと災害が起きます。** 1週間を過ぎると、東京なら地震、ローマなら噴火、ドバイなら砂嵐のように、その土地の災害で街の一部が失われます。真冬に台風は来ないなど、季節も考えます。コミットを再開すると、失った分は倍の速さで戻ります。
- 15段階の時間帯、現地の気候に合わせた四季、9言語に対応しています。

## 自分の街を公開する

1. このリポジトリを自分のアカウントにフォークまたはコピーします。GitHub Pagesを非公開リポジトリで使えるプランでなければ、公開リポジトリにしてください。
2. **Settings → Pages** で **Source** を **GitHub Actions** にします。
3. **Actions → Update the town → Run workflow** を押します。

その後は6時間ごとに更新されます。ほかの人の街を表示するときは、リポジトリ変数 `CITY_USER` にユーザー名を入れます(**Settings → Secrets and variables → Actions → Variables**)。

公開リポジトリで60日間動きがないと、GitHubは定期実行を止めます。止まったらActionsのページで有効にし直してください。

街の元になる数字は、プロフィールの緑のカレンダーと同じ「コントリビューション数」です。プルリクエスト、Issue、レビューも含みます。非公開の分は、プロフィールに表示する設定にしているときだけ数えられます。

## 手元で試す

[Node.js](https://nodejs.org) が必要です。

```sh
node build.mjs
```

できた `dist/index.html` を開きます。`data.json` がないときは見本の街になります。自分の街を見るには、[GitHub CLI](https://cli.github.com) と `jq` を入れて次を実行します。

```sh
tools/history.sh ユーザー名 > dist/data.json
npx serve dist
```

## 出典

実在都市の道路: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)([Open Database License](https://opendatacommons.org/licenses/odbl/1-0/))。[anvaka/index-large-cities](https://github.com/anvaka/index-large-cities) のデータを使っています。水面、丘、一部の高速道路は手作業で加えたもので、おおよその位置です。3D描画は [three.js](https://threejs.org)(MIT)です。
