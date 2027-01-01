# tangocho

英単語学習のボトルネックになりやすい、単語カードの作成を自動化するローカルウェブアプリです。
英単語の一覧から、品詞、日本語の意味、英語の例文を載せたカードを作り、Anki に取り込める CSV ファイルを出力します。

## 必要なもの

- Node.js 26 以降
- pnpm

pnpm が入っていない場合は、次のコマンドで導入します。

```sh
npm install -g pnpm@12.31.0
```

## 導入

このリポジトリの最上位のディレクトリで、必要なパッケージを導入します。

```sh
pnpm install
```

## API キーの用意

カードの作成には Claude API を使い、利用には費用がかかります。
[Claude Console](https://platform.claude.com/) で API キーを作り、最上位のディレクトリの `.env` に書きます。

```sh
ANTHROPIC_API_KEY=...
```

## 起動

```sh
pnpm dev
```

画面とサーバーが起動します。
`Local:` の後に表示された URLをブラウザで開きます。

## テスト

```sh
pnpm test       # 自動テストを1回実行する
pnpm typecheck  # 型を検査する
```
