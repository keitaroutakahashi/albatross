# Albatross

野球チーム管理 Web アプリケーション

詳細は `docs/product-requirements.md` を参照。

## 技術スタック

| カテゴリ             | 技術                         |
| -------------------- | ---------------------------- |
| フレームワーク       | Next.js 16.x (App Router)    |
| UI                   | React 19.x, Tailwind CSS 4.x |
| 言語                 | TypeScript 5.x               |
| DB                   | PostgreSQL, Prisma 7.x       |
| リンター             | Biome, Knip                  |
| テスト               | Vitest, Testing Library      |
| パッケージマネージャ | pnpm                         |

## コマンド

```bash
# 開発
pnpm dev              # 開発サーバー起動（DB起動・マイグレーション含む）
pnpm build            # ビルド
pnpm start            # 本番サーバー起動

# コード品質
pnpm lint             # Biome + Knip でリント
pnpm typecheck        # 型チェック
pnpm test             # テスト実行（Vitest）

# データベース
pnpm db:up            # Docker で PostgreSQL 起動
pnpm db:migrate       # マイグレーション実行
pnpm db:seed          # シードデータ投入
pnpm db:reset         # DB リセット
pnpm db:studio        # Prisma Studio 起動
pnpm generate:client  # Prisma Client 生成

# 公開ページへの反映
pnpm site:revalidate:production  # 本番の公開ページを作り直す（本番の DB を直接直したときなど）

# 認証（パスキー）
pnpm auth:invite <email>                          # パスキー登録用の招待リンクを発行（開発）
pnpm auth:invite <email> --create --role admin    # ユーザーを作成して発行（最初の管理者など）
pnpm auth:invite:production <email>               # 本番 DB 向け（.env.production を使用）
```

## ディレクトリ構成

```
src/
├── app/                    # Next.js App Router
│   ├── (public)/          # 公開ページ
│   │   └── games/
│   │       ├── _components/  # games 専用コンポーネント
│   │       ├── _data/        # データ取得関数
│   │       └── [id]/         # 試合詳細ページ
│   ├── (private)/         # 認証が必要なページ
│   ├── _actions/          # Server Actions
│   ├── _components/       # 共通コンポーネント（header, footer）
│   ├── _features/         # 機能別コンポーネント
│   ├── _hooks/            # カスタムフック
│   └── _utils/            # ユーティリティ関数
├── generated/prisma/      # Prisma 生成ファイル（編集不可）
└── lib/                   # ライブラリ設定
prisma/
├── schema.prisma          # DB スキーマ定義
├── seed.ts                # シードデータ実行エントリ
├── seeds/                 # シードデータ（テーブル毎）
└── migrations/            # マイグレーションファイル
docs/                      # ドキュメント
```

## ブレークポイント

Tailwind CSS の `md`（768px）を基準にレスポンシブ対応を行う。

| デバイス | 条件                 |
| -------- | -------------------- |
| SP       | `md` 未満（< 768px） |
| PC       | `md` 以上（≥ 768px） |

## コーディング規約

### 共通

- コメントやドキュメントは日本語で記述
- 相対パス (`./`, `../`) ではなく絶対パス (`@/`) を使用
- スペースインデント、行幅 80 文字（Biome）

### FrontEnd

- コンポーネント名は、LowerCase、プライベートは `_` プレフィックス
- className の結合に `${}`を使わずに、tailwind-merge を利用すること
- 実装時は既存の実装との生合成を保ちながら、global にある、`vercel-react-best-practices`と`next-best-practices`を適宜参考にすること

### Database

- enum を使う場合は小文字にする
- seed データは各テーブル毎にファイルを分けて作成する
- 本番（Vercel）の環境変数は、アプリ用の `DATABASE_URL` をプール経由（`pooled.db.prisma.io`）、マイグレーション用の `DIRECT_URL` を直接接続（`db.prisma.io`）にする。直接接続の上限は、無料・Starter プランで 45 本。`DIRECT_URL` が無ければ `DATABASE_URL` を使う
- 本番の DB は東京（`ap-northeast-1`）にある。Vercel の関数も `vercel.json` の `regions` で東京（`hnd1`）に置き、離さない。1 ページで DB と何度も往復するため、離れるとその回数だけ表示が遅れる
- `DIRECT_URL` は `.env.local` に書かない。`DATABASE_URL` より優先されるため、本番の値を書くと `pnpm db:reset` が本番の DB を消す

### 公開ページへの反映

- 公開ページの多くは作成済みのものを使い回し、データが変わったときに作り直す。管理画面の Server Action は `revalidateAll`、本番の DB を直接書き換えるスクリプトは `reflectToSite`（`scripts/site/revalidate.ts`）を、保存の後に必ず呼ぶ。`pnpm db:seed:production` は呼ばないため、実行した後に `pnpm site:revalidate:production` を実行する
- スクリプトからの反映は `POST /api/revalidate` で受け、環境変数 `REVALIDATE_SECRET` で確かめる。Vercel と `.env.production` に同じ値を設定する。送り先は `WEBAUTHN_ORIGIN`
- `export const revalidate`（1 時間ごとの作り直し）を付けるのは、データが同じでも日時で「次の試合」などが変わるトップと記録。シーズンまとめにも、反映に失敗したときの保険として付けている
- 成績ページ（打者・投手・チーム・貢献度）の既定の年度は 3 月 1 日に変わるが、`revalidate` が無いため、次にデータを更新するかデプロイするまで前の年度のまま

### 成績計算

- 打率・防御率・WHIP・OPS など、選手成績に関わる計算ロジックは `src/app/_utils/stats/` に置き、各 API・コンポーネントから呼び出す（同じ計算式を複数箇所に実装しない）
- 規定打席・規定投球回などの資格判定も同様に `src/app/_utils/stats/` に置く
- 投球回（アウト数）は少数第2位以下で丸め誤差が出るため、途中経過はアウト数（整数）で保持し、表示直前にフォーマットする

## 認証

- 管理画面（`/admin`）とアカウント画面（`/account`）はパスキーでログインする。ログインできるのは管理者・運営のみ
- DB を作り直すとユーザーのパスキーも消えるため、`pnpm auth:invite` で招待リンクを発行して登録し直す
- 環境変数 `WEBAUTHN_ORIGIN`（例: `https://example.com`）と `WEBAUTHN_RP_ID`（例: `example.com`）は本番で必須。RP ID を変えると登録済みのパスキーがすべて使えなくなる
- ローカル開発でパスキー登録を省くときは、`.env.local` に `AUTH_DISABLED_FOR_DEV=true` を書く。`pnpm dev` でだけ有効で、最初の管理者（無ければ開発用の管理者）としてログイン済みになる。本番では、この環境変数を設定しても無視して認証が有効のまま（`src/lib/auth/dev-bypass.ts`）。認証まわりの動作確認をするときは外す
- 権限の確認は `proxy.ts` では行わない（Cookie の有無だけ見る）。各ページ・Server Action・データ取得関数で `requireAccess` などを必ず呼ぶ

## アクセス解析

- 公開ページのアクセスは Google アナリティクス（GA4）で測る。環境変数 `GA_MEASUREMENT_ID`（例: `G-XXXXXXXXXX`）が無ければ何も読み込まない
- `GA_MEASUREMENT_ID` は Vercel の Production にだけ設定する。Preview・`.env.local`・`.env.production` に書くと、開発中のアクセスが混ざる。公開ページは作成済みのものを使い回すため、設定を変えたらデプロイし直す
- タグは `src/app/(public)/layout.tsx` で読み込み、root layout には置かない。招待リンクの URL に入っているトークンが Google に送られるため
- 一度読み込んだタグは、再読み込みするまで動き続ける。管理画面・ログイン・招待の画面から公開ページへは、同じタブで移動するリンクを置かない（`target="_blank" rel="noopener noreferrer"` で開く）
- ページ間の移動は、GA の「拡張計測機能」の「ブラウザの履歴イベントに基づくページの変更」で数える。コードから `page_view` を送ると二重に数えられる

## 注意事項

- `src/generated/` 配下は自動生成ファイルのため編集禁止
- DB 操作前に `pnpm db:up` で Docker コンテナを起動すること
