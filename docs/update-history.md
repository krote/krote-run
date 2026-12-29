# 更新履歴

作業完了時に追記してください。形式: `## YYYY-MM-DD タイトル`

---

## 2026-03-21 コースプロフィール機能（GPX→地図+高低差チャート）

- `scripts/gpx-to-profile.js` を新規作成: `public/gpx/*.gpx` を読み込み、累積距離・獲得標高を計算して `public/course-profiles/*.json` に出力。標高が GPX にない場合は国土地理院 標高 API から取得
- `public/gpx/nagano-marathon-2026.gpx` を新規作成（長野マラソン 概略ルート 45ウェイポイント）
- `src/components/course/CourseProfileSection.tsx` を新規作成: クライアントで `/course-profiles/{raceId}.json` を fetch し、`CourseMapLoader`（Leaflet地図）と `ElevationChartLoader`（Recharts高低差チャート）を描画
- `src/app/[locale]/races/[id]/page.tsx`: コースセクションに `CourseProfileSection` を追加（`race.course_gpx_file` が設定されている場合のみ表示）
- `package.json` に `course:generate` スクリプトを追加
- `CLAUDE.md` に `course:generate` コマンドを追記

## 2026-03-20 lintエラー対応

- `eslint.config.mjs` に `.open-next/**`・`.wrangler/**`・`scripts/**` を `globalIgnores` に追加（ビルド成果物・Node.js CJSスクリプトを除外）
- `src/app/[locale]/calendar/page.tsx`: 未使用の `formatDate` インポートを削除
- `src/components/access/AccessChecker.tsx`: 未使用の `locale` state を削除

## 2026-03-20 スキーマドキュメント整備

- `docs/schema.md` を新規作成（全テーブルのカラム定義・インデックス一覧・マイグレーション履歴）
- `docs/er-diagram.drawio` に `race_series`・`race_results` テーブルを追加し、1:1リレーション線を追加
- `CLAUDE.md` にスキーマ変更時の手順（`schema.md` と `er-diagram.drawio` の更新）を追記

## 2026-03-20 CLAUDE.md を日本語化

- `CLAUDE.md` の全文を日本語に書き換え（内容は維持）

## 2026-03-20 全52大会JSONを最新型定義に正規化

- `scripts/normalize-race-json.js` を新規作成
- 全52件のJSONファイルに対して実行し、`result`・`entry_fee_by_category`・`course_info.notes_ja/en`・カテゴリサブフィールドを補完、キー順序を型定義に合わせて整列
- `scripts/generate-seed-races.js` を更新（`race_results` テーブルへの INSERT 対応）
- `migrations/seed-races-all.sql` を再生成（50件）

## 2026-03-20 レースシリーズ・結果機能の追加

- `src/lib/db/schema.ts` に `race_series`・`race_results` テーブルを追加
- `migrations/0002_race_series_results.sql` を作成・適用（ローカル）
- `scripts/generate-seed-series.js` を新規作成、`migrations/seed-series.sql` を生成・適用（ローカル）
- `src/lib/data.ts` に `toSeriesId()`・`getSeriesById()`・`getSeriesRaces()` を追加
- `src/lib/types.ts` に `RaceSeries`・`RaceResult` 型を追加、`Race` に `result` フィールド追加
- `src/app/[locale]/races/[id]/page.tsx` にシリーズ過去大会・レース結果セクションを追加

## 2026-03-20 参加賞フィルター多重選択対応 / デザイン統一

- `src/lib/types.ts`: `GiftCategoryId` に `certificate` を追加、`RaceFilter.giftCategory` を `giftCategories: GiftCategoryId[]`（配列）に変更
- `src/lib/utils.ts`: `filterRaces()` を OR 条件の複数選択に対応
- `src/components/races/RaceFilter.tsx`: 月フィルター・参加賞カテゴリ複数選択に対応したデザインへ全面刷新
- `src/components/races/RaceList.tsx`: マガジン / エクスペリエンス表示切り替えを追加
- `src/app/[locale]/races/page.tsx`: エディトリアルヘッダーを追加、`giftCategories` を取得して `RaceList` に渡す
- `src/app/[locale]/races/[id]/page.tsx`: Travel Magazine デザインへ全面刷新、チェックポイント・エイドステーション・近隣スポット・天気履歴セクションを追加

## 2026-03-23 管理ツール（Admin UI）作成

- `tools/admin-server.js`: Node.js HTTPサーバー（ポート4000）
  - `GET /api/races` — 大会一覧
  - `GET/PUT /api/races/:id` — JSON読み書き
  - `POST /api/translate` — Claude API で日本語→英語翻訳
  - `POST /api/upload/:id` — 画像アップロード（`public/images/races/`）
- `tools/admin/index.html` / `style.css` / `app.js`: 管理UI
  - 左ペイン: 大会一覧＋検索、右ペイン: 編集フォーム
  - 翻訳ボタン（名前・説明文・受付メモの英語フィールド）
  - カテゴリの追加／削除、タグのチェックボックス選択
  - アイキャッチ画像アップロード＆プレビュー
  - Ctrl/Cmd+S で保存、未保存時の離脱警告
- `package.json`: `"admin": "node tools/admin-server.js"` 追加
- `.env.local` 新規作成（`ANTHROPIC_API_KEY` を設定）

## 2026-03-23 レースカード情報・操作の見直し

- `src/components/races/RaceCard.tsx`:
  - 画像エリアを 150px に戻す
  - カード全体を `<Link>` でラップ（クリックで詳細ページへ）、「詳細を見る」ボタンを廃止
  - 距離：全カテゴリを長い順にカンマ区切りで表示
  - エントリー期間（開始〜終了）を表示
  - 制限時間・定員を削除
  - 開催地を都道府県＋市区町村で表示
  - ホバーアニメーション（浮き上がり・画像ズーム）を削除

## 2026-03-23 デザイン全面刷新（ヒーロー・レースカード）

- `src/app/[locale]/layout.tsx`: Montserrat フォント追加（数字専用）
- `src/app/globals.css`: `--font-number` トークン追加
- `src/app/[locale]/page.tsx`: ヒーローをフルワイド・センタリングに刷新、右側コラージュを廃止、アンビエントライトグラデーション、ステータス行を追加
- `src/components/races/RaceCard.tsx`: 全面リデザイン（200px画像エリア、ID連動グラデーション6色、ホバーアニメーション、ステータスバッジ4種、数字をMontserrat、タグ表示）
- `src/components/home/HomeRaceSection.tsx`: カード間余白 gap-5 → gap-8
- `src/components/races/RaceList.tsx`: カード間余白 gap-5 → gap-8

## 2026-03-23 About・プライバシーポリシーページ作成

- `src/app/[locale]/about/page.tsx` を新規作成（サイト説明・掲載大会・免責事項、ja/en対応）
- `src/app/[locale]/privacy/page.tsx` を新規作成（GA4・アフィリエイト・第三者提供・Cookie、ja/en対応）
- `src/components/layout/Footer.tsx`: Infoセクションに `/about`・`/privacy` リンクを追加
- `src/messages/ja.json` / `en.json`: `about`・`privacy` フッターラベルを追加

## 2026-03-23 SEO / OGP / JSON-LD 実装

- `src/app/[locale]/races/[id]/page.tsx`:
  - `generateMetadata` を拡充（title・description・alternates・openGraph・twitter）
  - `SportsEvent` JSON-LD（`application/ld+json`）をページに埋め込み
- `src/app/[locale]/races/page.tsx`:
  - `generateMetadata` に description・alternates・openGraph・twitter を追加
- `src/app/[locale]/layout.tsx`:
  - `metadataBase: https://hashiru.run` を設定済み（サイト名変更時に追加）

## 2026-03-23 Google Analytics 4 導入

- `src/app/[locale]/layout.tsx`: `next/script` で GA4 スクリプト（`G-9975BX8LXR`）を `afterInteractive` で追加

## 2026-03-23 サイト名を HASHIRU に変更

- `src/messages/ja.json` / `en.json`: `siteName` を `HASHIRU`、`siteDescription` を更新
- `src/components/layout/Header.tsx`: ロゴ表記を `HASHIRU JAPAN` に変更
- `src/components/layout/Footer.tsx`: ブランド名・コピーライト表記を `HASHIRU` に変更
- `src/app/[locale]/layout.tsx`: `metadataBase` に `https://hashiru.run` を設定

## 2026-03-23 タグフィルターUI追加

- `src/components/races/RaceList.tsx`: `availableTags` を全レースのタグから `useMemo` で生成し、`RaceFilter` に渡すように変更
- `src/components/races/RaceFilter.tsx`: `availableTags: string[]` プロップを追加、タグ複数選択UI（ピル形式、AND条件）を「参加賞・完走証」と「都道府県」の間に追加

## 2026-03-23 管理ツール（Admin UI）作成

- `tools/admin-server.js`: Node.js HTTPサーバー（ポート4000）
  - `GET /api/races` — 大会一覧
  - `GET/PUT /api/races/:id` — JSON読み書き
  - `POST /api/translate` — Claude API（claude-haiku-4-5-20251001）で日本語→英語翻訳
  - `POST /api/upload/:id` — 画像アップロード（`public/images/races/`）、Base64形式
- `tools/admin/index.html` / `style.css` / `app.js`: 管理UI
  - 左ペイン: 大会一覧＋検索、右ペイン: 編集フォーム
  - 翻訳ボタン（名前・説明文・受付メモの英語フィールド）
  - カテゴリの追加／削除、タグのチェックボックス選択
  - アイキャッチ画像アップロード＆プレビュー
  - Ctrl/Cmd+S で保存、未保存時の離脱警告
- `package.json`: `"admin": "node tools/admin-server.js"` 追加
- `.env.local` 新規作成（`ANTHROPIC_API_KEY` を設定）
- `src/components/races/RaceCard.tsx`: `public/images/races/{id}.jpg` が存在する場合に実画像を表示（onErrorでグラデーションにフォールバック）

## 2026-03-24 管理ツール：参加費・定員をカテゴリ別管理に変更

- `tools/admin/index.html`: エントリー情報セクションから「参加費」「定員」フィールドを削除
- `tools/admin/style.css`: カテゴリ行のグリッドを 6列 → 7列に拡張（参加費列を追加）
- `tools/admin/app.js`:
  - カテゴリ行に「参加費 (円)」「定員」入力欄を追加（種別・距離の右隣に配置）
  - `buildRaceData()`: 各カテゴリから `entry_fee` / `capacity` を読み取るよう変更。race レベルの `entry_fee` を null・`entry_fee_by_category` を true に設定
  - `populateForm()`: 不要になった `entry_fee` / `entry_capacity` の setVal 呼び出しを削除

## 2026-03-24 管理ツール：公式サイトプレビュー・正式名称表示

- `tools/admin/index.html`: 右側に公式サイト iframe パネル（`.preview-pane`）を追加。トップバーに「🌐 公式サイト」トグルボタンを追加
- `tools/admin/style.css`: 3ペインレイアウト対応（sidebar / editor / preview-pane）、`.preview-pane` / `.preview-topbar` / `.preview-iframe` のスタイルを追加
- `tools/admin/app.js`:
  - サイドバーの大会名表示を `full_name_ja ?? name_ja` に変更
  - 大会選択時に公式サイト URL を iframe に読み込む `updatePreview()` を実装
  - 「🌐 公式サイト」ボタンで iframe パネルのトグル表示
  - `↗ 開く` ボタンで新しいタブに公式サイトを開く
  - `full_name_ja / full_name_en` が未入力の場合、`name_ja / name_en` を初期値として設定
- `tools/admin-server.js`: 大会一覧 API のレスポンスに `full_name_ja` を追加

## 2026-03-23 正式名称・回次フィールド追加

- `src/lib/types.ts`: `Race` に `full_name_ja / full_name_en / edition` フィールドを追加（すべて NULL 許容）
- `src/lib/db/schema.ts`: `races` テーブルに同3カラムを追加
- `migrations/0003_race_full_name_edition.sql`: ALTER TABLE マイグレーション作成・ローカル適用
- `src/data/races/*.json`（53件）: 全JSONに `full_name_ja / full_name_en / edition` フィールドを追加（値は null）
- `src/lib/data.ts`: `buildRace()` のマッピングに新フィールドを追加
- `src/app/[locale]/races/[id]/page.tsx`: 詳細ページのH1を `full_name` 優先表示に変更。`full_name` がある場合はシリーズ名をサブテキストで表示
- `tools/admin/index.html`: 基本情報セクションに「正式名称（日本語/英語）」「開催回次」フォームフィールドを追加
- `tools/admin/app.js`: `populateForm` / `buildRaceData` に新フィールドのread/write処理を追加
- `docs/schema.md`: races テーブルの定義・マイグレーション履歴を更新

## 2026-03-20 CLAUDE.md 作成 / README 更新

- `/init` スキルで `CLAUDE.md` を新規作成（コマンド・アーキテクチャ・i18n・データフロー・スタイリング等を記載）
- `README.md` を現在の構成（52大会・新デザイン・フィルター機能・シリーズ/結果モデル）に合わせて全面刷新

## 2026-03-24 カレンダーに申し込み期間を表示

- `src/app/[locale]/calendar/page.tsx`: 申込開始日・申込締切日もカレンダーに表示するよう実装。イベントを `CalendarEvent`（race / entry_start / entry_end）に統一し、各日付セルに色分けバッジを表示（赤: 大会当日、緑: 申込開始、オレンジ: 申込締切）。1セルあたり最大3件表示、超過分は "+N件" で省略。カレンダー下部に凡例を追加
- `src/messages/ja.json`: `calendar` 名前空間に `raceDay`・`entryStart`・`entryEnd`・`legend` キーを追加
- `src/messages/en.json`: 同上（英語訳）

## 2026-03-25 カレンダーの申込期間を帯表示に変更

- `src/app/[locale]/calendar/page.tsx`: 申込期間を帯（バンド）形式で表示するよう改修。セルの水平パディングを帯ゾーンから除去し、開始日は左角丸＋ラベル、終了日は右角丸＋ラベル、中間日は全幅グリーン帯（ラベルなし）、週をまたぐ場合は日曜セルで大会名を再表示
- `src/messages/ja.json` / `en.json`: 凡例キーを `entryPeriod` に更新

## 2026-03-25 管理ツール：公式サイト更新チェック機能

- `src/lib/db/schema.ts`: `races` テーブルに `series_id TEXT FK→race_series.id` を追加
- `migrations/0004_races_series_id.sql`: `series_id` 追加マイグレーション（既存データは SUBSTR(id,1,LENGTH(id)-5) で自動埋め）
- `src/lib/data.ts`: `getSeriesRaces()` の LIKE クエリを `eq(series_id)` に変更、不要な `like` import を削除
- `package.json`: `@aws-sdk/client-bedrock-runtime` を追加（Bedrock経由でClaude呼び出し）
- `tools/admin-server.js`:
  - `GET /api/series` — JSONファイルからシリーズ一覧（最新大会情報付き）を返す
  - `POST /api/series-check` — 公式URL を fetch → 開催概要リンクを自動探索 → BedrockでJSON抽出 → DB差分を返す
  - `POST /api/series-apply` — `mode: update` で既存JSON上書き / `mode: new` で新規JSONを作成
  - AWS Bedrock (claude-3-5-haiku) による HTML→構造化データ抽出（開催日・申込期間・参加費・定員）
- `tools/admin/index.html`: 「更新チェック」タブ・シリーズリスト・差分レビューパネルを追加
- `tools/admin/style.css`: タブ・シリーズリスト・差分テーブル・ステータスバッジ等のスタイルを追加
- `tools/admin/app.js`: タブ切り替え・シリーズ一覧読み込み・チェック実行・差分レンダリング・適用ロジックを追加
- `docs/schema.md`: races テーブルに `series_id` カラムを追記

## 2026-03-25 管理画面（大会追加・削除）を追加

- `src/lib/data.ts`: `getAllSeries()`・`getAllPrefectures()`・`getAdminRaces()` を追加
- `src/lib/admin-actions.ts`: Server Actions `createRace`・`deleteRace` を新規作成。既存シリーズへの大会追加・新シリーズ作成の両フローに対応
- `src/app/[locale]/admin/page.tsx`: 管理ダッシュボード（大会一覧＋削除ボタン・年度グループ）
- `src/app/[locale]/admin/DeleteRaceButton.tsx`: 削除確認ダイアログ付きClient Component
- `src/app/[locale]/admin/races/new/page.tsx`: 新規大会追加ページ
- `src/app/[locale]/admin/races/new/RaceForm.tsx`: フォームClient Component（シリーズ選択・基本情報・エントリー情報・カテゴリ追加/削除）

## 2026-03-28 ネットワークドライブ対応（wrangler ローカル状態をローカルドライブに移行）

- `next.config.ts`: `initOpenNextCloudflareForDev` に `persist: { path: join(homedir(), '.wrangler', 'states', 'krote-run', 'v3') }` を追加（SMB ネットワークドライブ上の SQLite WAL モード問題を回避）
- `package.json`: ローカル DB 操作スクリプト（`db:migrate:local`, `db:seed:local`, `db:seed-races:local`, `db:series:local`）に `--persist-to %USERPROFILE%/.wrangler/states/krote-run` を追加
- `CLAUDE.md`: Windows コマンド例のパスを `C:\Dev\krote-run` → `g:\Dev\krote-run` に更新
- ローカル D1 データを `C:\Users\krote\.wrangler\states\krote-run\v3\` に再マイグレーション・シード適用

## 2026-03-29 プロジェクトフォルダをCドライブに移動

- 作業フォルダを `G:\Dev\krote-run`（ネットワークドライブ）から `C:\Dev\krote-run`（ローカルドライブ）に移動
- `CLAUDE.md`: Windows コマンド例のパスを `g:\Dev\krote-run` → `C:\Dev\krote-run` に修正

## 2026-03-29 大会データ追加・修正（Runnet週間エントリー開始大会より）

- 新規追加（4件）:
  - `src/data/races/ichinoseki-half-marathon-2026.json`: 第45回一関国際ハーフマラソン（岩手、9/27）
  - `src/data/races/akita-nairiku-ultra-2026.json`: 北緯40°秋田内陸リゾートカップ100キロ（秋田、9/27）
  - `src/data/races/asahikawa-half-marathon-2026.json`: 旭川ハーフマラソン第18回（北海道、9/27）
  - `src/data/races/higashinipon-half-marathon-2026.json`: 第10回東日本ハーフマラソン（神奈川、10/4）
- 修正（2件）:
  - `hokkaido-marathon-2026.json`: 制限時間を300分→360分（6時間）に修正
  - `tazawako-marathon-2026.json`: 20km制限時間0→180分、10km制限時間0→120分に修正、誤ったGPXファイル参照を削除
- 参照元: https://runnet.jp/runtes/guide/weekly/260327.html および各大会公式サイト

## 2026-03-30 大会データ追加（公式サイトより5件）

- 新規追加（5件）:
  - `src/data/races/chiba-aqualine-marathon-2026.json`: ちばアクアラインマラソン2026（千葉、11/8、フル+ハーフ）
  - `src/data/races/tomisato-suikaroad-2026.json`: 第43回富里スイカロードレース大会（千葉、6/14、10km+7km）
  - `src/data/races/okushinano100-2026.json`: 奥信濃100トレイルランニングレース2026（長野、6/5-7、100km/50km/25km/8km）
  - `src/data/races/osj-ontake100-2026.json`: OSJ ONTAKE100 2026（長野、7/18-19、100マイル+100K）
  - `src/data/races/higashine-sakuranbo-marathon-2026.json`: さくらんぼマラソン大会2026（山形、6/7、ハーフ+10km+5km）
- 参照元: 各大会公式サイト

## 2026-03-31 大会一覧：ステータスフィルタ追加・デフォルト開催済み非表示

- `src/lib/types.ts`: `RaceStatus` 型（`open_entry` / `entry_not_open` / `entry_closed` / `past`）を追加。`RaceFilter` に `statuses: RaceStatus[]` フィールドを追加
- `src/lib/utils.ts`:
  - `getRaceStatus(race)` を追加（今日の日付と比較してステータスを判定）
  - `defaultFilter()` を追加（`statuses: ['open_entry', 'entry_not_open', 'entry_closed']` — 開催済み非表示がデフォルト）
  - `isDefaultFilter()` を追加（デフォルト状態との比較用）
  - `filterRaces()` にステータスフィルタロジックを追加
  - ソートは開催日昇順（`sortRacesByDate` 既存のまま維持）
- `src/components/races/RaceFilter.tsx`: フィルターパネル先頭にステータス選択ピル（受付中・受付前・受付終了・開催済み）を追加。クリアボタンは `defaultFilter()` へリセット
- `src/components/races/RaceList.tsx`: 初期フィルタを `emptyFilter()` → `defaultFilter()` に変更

## 2026-03-30 ホーム画面リニューアル（Hero縮小・3セクション化）

- `src/app/[locale]/page.tsx`:
  - Hero セクションの高さを縮小（min-h 560px→240px、py-16→py-10、H1フォントサイズ縮小）
  - statsRow（ハードコード数字）・MetaBar を削除
  - subtitle のハードコード件数（"52大会・47都道府県"）を汎用テキストに変更
  - 「近日開催」「エントリー受付中」「まもなく受付開始」の3グループをフェッチして `HomeSections` に渡す
- `src/components/home/HomeSections.tsx` を新規作成:
  - 3セクション共通のマガジン/体験トグルを上部に配置
  - 各セクションが空の場合は非表示
  - 受付中は緑、まもなく受付開始は青のアクセントカラー
- `src/lib/data.ts`:
  - `getOpenEntryRaces(limit)` を追加（entry_start_date ≤ 今日 ≤ entry_end_date、締切順）
  - `getSoonOpeningEntryRaces(limit)` を追加（今日〜30日以内にエントリー開始）
  - drizzle-orm の `lte`, `and`, `isNotNull` をインポートに追加
- `src/messages/ja.json` / `en.json`: subtitle・sections キーを更新・追加

## 2026-03-31 Issue #1: 複数エントリー期間対応

- `src/lib/db/schema.ts`: `race_entry_periods` テーブルを追加（nullable `category_id` でレース全体 or 種目別対応）、relations を更新
- `migrations/0005_race_entry_periods.sql`: Drizzle マイグレーションファイルを追加
- `src/lib/types.ts`: `EntryPeriod` インターフェースを追加、`Race` に `entry_periods: EntryPeriod[]` フィールドを追加
- `src/lib/data.ts`: 全クエリ関数で `race_entry_periods` を一括取得。`getOpenEntryRaces`/`getSoonOpeningEntryRaces` を EXISTS サブクエリに変更
- `src/lib/utils.ts`: `getRaceStatus()` が `entry_periods` を優先使用し、旧フィールドにフォールバック
- `src/data/races/*.json` (62件): `entry_periods` 配列を追加（既存の `entry_start_date`/`entry_end_date` から変換）
- `scripts/add-entry-periods.js`: 一括 JSON 変換スクリプトを追加
- `src/app/[locale]/calendar/page.tsx`: `EntryBand` に `period: EntryPeriod` を追加、各エントリー期間を個別の帯として表示
- `src/app/[locale]/races/[id]/page.tsx`: エントリー期間セクションを更新。複数期間の場合はテーブル表示
- `src/components/races/RaceCard.tsx`: `entry_periods` を使用したステータス計算・期間表示に更新（複数期間は「他N件」表示）
- `src/components/races/RaceCardExp.tsx`: `entry_periods` を使用したステータス計算に更新
- `src/app/[locale]/admin/races/new/RaceForm.tsx`: 複数エントリー期間の動的 UI を追加（追加・削除ボタン付き）
- `src/lib/admin-actions.ts`: `race_entry_periods` テーブルへの保存処理を追加

## 2026-04-02 エントリー未発表表示対応・画像フォールバック改善

- `src/components/races/RaceCard.tsx`: 未発表表示を `useTranslations('races.detail')` 経由の i18n に変更。画像を `opacity-0` で初期化し `onLoad` で表示切替（壊れたアイコン防止）
- `src/components/races/RaceCardExp.tsx`: エントリー期間・日程が未設定かつ開催前の大会に「未発表」ハイライトを追加
- `src/messages/ja.json` / `en.json`: `races.detail.unpublished` キーを追加（「未発表」/「TBA」）
- `migrations/seed-races-all.sql`: 60件分を再生成（entry_periods 含む）

## 2026-04-02 Phase 1 自動テスト導入（ユーティリティ関数）

- `vitest` + `@vitest/coverage-v8` をインストール
- `vitest.config.ts` を作成（`@/` エイリアス、node 環境、coverage 設定）
- `package.json` に `test` / `test:watch` / `test:coverage` スクリプトを追加
- `src/lib/__tests__/fixtures.ts`: テスト用 makeRace / makeCategory / makeEntryPeriod ファクトリ
- `src/lib/__tests__/utils.format.test.ts`: 日付・距離・金額フォーマット系（24テスト）
- `src/lib/__tests__/utils.status.test.ts`: getRaceStatus（vi.setSystemTime で日付固定）（15テスト）
- `src/lib/__tests__/utils.filter.test.ts`: filterRaces / sortRacesByDate（19テスト）
- `src/lib/__tests__/utils.filter-state.test.ts`: defaultFilter / isDefaultFilter / isFilterEmpty / getMainCategory（14テスト）
- `.github/workflows/test.yml`: push / PR 時に自動テスト + lint を実行
- 合計 72テスト、全パス

## 2026-04-03 管理ツールに未整備フィールド可視化機能を追加

- `tools/admin-server.js`: `getMissingFields()` 純粋関数を追加（高優先3項目・中優先3項目を判定）、`/api/races` レスポンスに `missingCount: {high, medium}` を追加、`/api/completeness` エンドポイント新設（全大会の未整備フィールド詳細を返す）
- `tools/admin/index.html`: サイドバータブに「データチェック」ボタンを追加、`#data-check-list`・`#data-check-area` のHTML追加
- `tools/admin/app.js`: サイドバーの大会リストに未整備バッジ（高:N/中:N）を表示、`switchTab()` に `'data-check'` ケース追加、`loadDataCheck()` / `renderDcTable()` 関数を実装（年フィルタ・問題なし非表示・✗クリックで編集タブへ遷移）
- `tools/admin/style.css`: `.missing-badge` / `.missing-high` / `.missing-medium` バッジスタイル、`.data-check-area` / `.dc-table` / `.dc-ok` / `.dc-ng` テーブルスタイルを追加

## 2026-04-03 管理ツールのテスト追加・エラーハンドリング改善

- `tools/admin-server.js`: `require.main === module` で起動を条件分岐し、`module.exports = { getMissingFields }` でテスト用エクスポートを追加
- `tools/admin/app.js`: `loadDataCheck()` の fetch 後に `res.ok` チェックを追加（旧サーバー稼働時に "Unexpected token 'N'" が出る問題を修正し、「サーバーを再起動してください」と案内）
- `tools/admin-server.test.js`: Node.js 組み込み `node:test` による `getMissingFields` ユニットテスト（23件）+ HTTP統合テスト（4件）を新規作成（計28テスト全パス）
- `package.json`: `"test:admin": "node --test tools/admin-server.test.js"` スクリプト追加


## 2026-04-04 大会詳細ページにパンくずナビゲーション追加

- `src/app/[locale]/races/[id]/page.tsx`: ヒーロー上部の「← 大会一覧」ボタンをパンくずリストに置き換え（ホーム › 大会一覧 › 大会名）
- `src/messages/ja.json`, `src/messages/en.json`: `races.detail.breadcrumb.home` / `races.detail.breadcrumb.races` キーを追加
- パンくず「大会一覧」部分は既存の `BackButton` を流用（同一オリジンからの遷移時は `router.back()`、直リンク・外部からは `/races` へフォールバック）

## 2026-04-11 参加予定カテゴリ選択・エントリー期間別リマインド・ボタンUI改善

- `src/lib/types.ts`: `RaceCategory` に `id: number` フィールドを追加
- `src/lib/data.ts`: `rowToCategory` に `id` を追加
- `src/lib/db/schema.ts`: `user_races` テーブルを変更 — `entry_reminder`/`gcal_entry_event_id` を削除し、`planning_category_id`（FK to race_categories）・`entry_reminder_period_ids`（JSON: number[]）・`gcal_entry_event_ids`（JSON: {[periodId]: eventId}）を追加
- `migrations/0003_sloppy_jack_power.sql`: 上記スキーマ変更のマイグレーションSQL（手動修正）
- `src/app/api/races/index/route.ts`: `categories` 情報を含むレスポンスに拡張（マイページ表示用）
- `src/app/api/user/races/[raceId]/route.ts`: 新スキーマに対応 — カテゴリ選択保存、複数エントリー期間リマインド追加/削除、GCalイベント管理
- `src/components/races/RaceRegistrationButtons.tsx`: 全面改修 — カテゴリ複数時ドロップダウン選択、エントリー期間別リマインドドロップダウン、ダーク背景対応の白アウトラインボタンに視認性改善
- `src/components/mypage/UserRaceList.tsx`: 参加予定カテゴリ名・距離バッジを表示、リマインド件数表示
- `src/app/[locale]/races/[id]/page.tsx`: `RaceRegistrationButtons` に `categories` と `entryPeriods`（今日以降のみ）を渡すよう更新
- `src/components/__tests__/RaceRegistrationButtons.test.tsx`: 新 Props 構造に対応したテストに更新
- `src/components/__tests__/Header.test.tsx`: マイページがnav+ドロップダウンの両方に表示される状況に対応

## 2026-04-11 Google Calendar連携: リフレッシュトークン対応

- `src/lib/auth.ts`: Google OAuth に `accessType: 'offline'` を追加（初回ログイン時にリフレッシュトークンを取得）
- `src/app/api/user/races/[raceId]/route.ts`: `getGoogleAccessToken()` にトークン自動更新ロジックを追加 — `accessTokenExpiresAt` が30秒以内に切れる場合はリフレッシュトークンで更新し、DBの `accessToken`/`accessTokenExpiresAt` を上書き保存

## 2026-04-11 Google Calendar連携をURLスキーム方式に変更

- `src/lib/auth.ts`: Google OAuth スコープから `calendar.events` を削除し、基本スコープ（openid/email/profile）のみに戻す
- `src/app/api/user/races/[raceId]/route.ts`: GCal API ロジックを完全削除 — DB更新（is_planning, planning_category_id, entry_reminder_period_ids）のみのシンプルな実装に
- `src/lib/db/schema.ts`: `user_races` から `gcal_race_event_id`・`gcal_entry_event_ids` カラムを削除
- `migrations/0004_complex_justin_hammer.sql`: 上記カラム削除のマイグレーションSQL
- `src/components/races/RaceRegistrationButtons.tsx`: Google Calendar URLスキーム（`calendar.google.com/calendar/render?action=TEMPLATE`）を使った実装に変更。登録時に新タブでGCalイベント作成画面を開く。解除時はカレンダーから手動削除するよう案内テキストを表示
- `src/lib/gcal.ts`: 削除（GCal API連携廃止）
- `src/lib/__tests__/gcal.test.ts`: 削除（同上）
- `src/lib/__tests__/auth.test.ts`: calendar.events スコープのアサーションを削除し、基本スコープの確認に更新

## 2026-04-13 管理ツール DB即時投入機能追加（Issue #16）

- `tools/admin-server.js`
  - `syncLocalDb()`: `seed-races.sql` → `seed-races-all.sql` に修正
  - `syncLocalDb()` / `syncRemoteDb()`: `exec` パラメータを注入可能にしてテスト容易性を向上
  - `syncRemoteDb()` 関数を新規追加（`wrangler d1 execute --remote`）
  - `POST /api/sync-remote` エンドポイントを追加
  - `module.exports` に `syncLocalDb` / `syncRemoteDb` を追加
- `tools/admin/index.html`: 「☁ リモートDB登録」ボタン（`btn-sync-remote`）を追加
- `tools/admin/app.js`: `syncRemoteDb()` 関数を追加（確認ダイアログ・ステータス表示付き）
- `tools/admin/style.css`: `.btn-warning` スタイルを追加
- `tools/admin-server.test.js`: `syncLocalDb` / `syncRemoteDb` のユニットテストを追加（9件）

## 2026-04-14 カレンダー本日ハイライトのJST対応（Issue #11）

- `src/lib/utils.ts`: `getTodayJST()` 関数を追加（`Asia/Tokyo` タイムゾーンで YYYY-MM-DD を返す）
- `src/app/[locale]/calendar/page.tsx`: `isToday` 判定を `new Date()` の UTC 基準から `getTodayJST()` によるJST基準に変更
- `src/lib/__tests__/utils.date.test.ts`: `getTodayJST` のユニットテストを追加（UTC/JSTまたがり・年またぎを含む5件）

## 2026-04-15 静的コンテンツページの追加（Issue #22）

- `src/app/[locale]/terms/page.tsx`: 利用規約ページを追加（ja/en対応）
- `src/app/[locale]/guide/page.tsx`: 初めての方へページを追加（ログインのメリット含む、ja/en対応）
- `src/components/layout/Footer.tsx`: 「初めての方へ」「利用規約」リンクを追加
- `src/messages/ja.json`, `src/messages/en.json`: footer に `guide` / `terms` キーを追加
- `src/app/[locale]/terms/__tests__/page.test.ts`: generateMetadata テスト追加（4件）
- `src/app/[locale]/guide/__tests__/page.test.ts`: generateMetadata テスト追加（4件）

## 2026-04-15 管理ツールに周辺スポット編集機能を追加（Issue #19）

- `tools/admin/app.js`: `renderNearbySpots` / `addNearbySpotRow` / `collectNearbySpots` を追加。`populateForm` と `buildRaceData` に連携を追加
- `tools/admin/index.html`: 周辺スポットセクション（`#nearby-spots-container`）を追加
- `tools/admin/style.css`: `.nearby-spot-row` / `.nearby-spot-fields` スタイルを追加
- `tools/admin-server.js`: `getMissingFields()` に nearby_spots チェック（0件 → medium）を追加
- `tools/admin-server.test.js`: nearby_spots の getMissingFields テストを追加（3件）

## 2026-04-16 Cookie同意バナーとCookieポリシーページを追加（Issue #25）

- `src/components/analytics/CookieConsentBanner.tsx`: 新規作成。localStorage + gtag Consent Mode v2 連携バナー（同意/拒否）
- `src/app/[locale]/cookie-policy/page.tsx`: 新規作成。Cookieポリシー静的ページ（ja/en両対応）
- `src/app/[locale]/layout.tsx`: consent default（全denied）をGA4より先に設定。CookieConsentBanner を組み込み
- `src/messages/ja.json` / `src/messages/en.json`: `cookieConsent` / `cookiePolicy` ネームスペースを追加

## 2026-04-17 説明欄の改行表示を修正（Issue #29）

- `src/app/[locale]/races/[id]/page.tsx`: 概要・参加賞・周辺スポットの description に `whitespace-pre-line` を追加し、テキスト中の `\n` を改行として描画

## 2026-04-16 お問い合わせフォーム実装（Issue #24）

- `src/lib/db/schema.ts`: `contact_submissions` テーブルを追加（id, name, email, category, message, user_id, status, created_at）
- `migrations/0005_boring_corsair.sql`: 上記テーブルのDrizzleマイグレーションを生成
- `migrations/meta/0004_snapshot.json`: スナップショット衝突（prevId重複）を修正
- `src/lib/contact-actions.ts`: Server Action `submitContact` を新規作成。バリデーション・D1保存・Resend通知（APIキー未設定時はスキップ）
- `src/components/contact/ContactForm.tsx`: お問い合わせフォームのClient Component（useActionState使用）
- `src/components/contact/ContactFormWrapper.tsx`: useSession()でログイン情報を取得しContactFormに渡すラッパー
- `src/app/[locale]/contact/page.tsx`: `/contact` ページを新規作成
- `src/messages/ja.json` / `src/messages/en.json`: `contact` ネームスペース、`nav.contact` キーを追加
- `src/components/layout/Footer.tsx`: フッターのInfoセクションにお問い合わせリンクを追加
- `docs/schema.md`: contact_submissions テーブルの定義・マイグレーション履歴を追記
- `package.json`: `resend` パッケージを追加（メール通知用）

## 2026-05-01 サイトマップ追加（Issue #23）

- `src/app/sitemap.ts`: `/sitemap.xml` を自動生成（Next.js MetadataRoute API）。静的9ページ × ja/en + 全大会 × ja/en を出力。`force-dynamic` でD1取得に対応
- `src/app/[locale]/sitemap/page.tsx`: HTMLサイトマップページ新規作成（メインページ・サービス情報・全大会の3セクション）
- `src/components/layout/Footer.tsx`: サービス情報セクションにサイトマップリンクを追加
- `src/messages/ja.json` / `en.json`: `sitemap` 翻訳キー、フッター `sitemap` キーを追加

## 2026-05-02 カテゴリ別GPXファイル・地図拡大ボタン・参加資格テキストエリア化

- `migrations/0007_category_gpx.sql`: `race_categories.course_gpx_file` カラム追加
- `src/lib/db/schema.ts`: `race_categories` に `course_gpx_file` 追加
- `src/lib/types.ts`: `RaceCategory.course_gpx_file` 追加
- `src/lib/data.ts`: `rowToCategory` に `course_gpx_file` 追加
- `src/lib/__tests__/fixtures.ts`: `makeCategory` に `course_gpx_file: null` 追加
- `scripts/generate-seed-races.js`: categories INSERT に `course_gpx_file` 追加
- `src/components/course/CourseProfileSection.tsx`: prop を `raceId` → `profileKey` に変更（拡張子自動除去）
- `src/components/course/CourseMap.tsx`: 拡大/縮小トグルボタンを追加（`invalidateSize` 対応）
- `tools/admin/app.js`: カテゴリ行に GPX ファイル名入力フィールド追加、参加資格フィールドをテキストエリア化
- `src/app/[locale]/races/[id]/page.tsx`: カテゴリ別マップ表示（カテゴリ名を見出しに）、フォールバックとしてレース単位GPXを維持

## 2026-05-02 エントリー情報拡張（Issue #37）

- `migrations/0006_entry_info.sql`: DBマイグレーション追加（entry_closed、eligibility、race_entry_links）
- `src/lib/db/schema.ts`: `races.entry_closed`、`race_categories.eligibility_ja/en`、`race_entry_links` テーブルを追加
- `src/lib/types.ts`: `Race.entry_closed`、`Race.entry_links`、`RaceCategory.eligibility_ja/en`、`EntryLink` 型を追加
- `src/lib/data.ts`: `rowToCategory` に eligibility 追加、`rowToEntryLink`/`EntryLinkRow` 追加、`assembleRace` と `getRaceById` を更新
- `src/lib/utils.ts`: `getRaceStatus` で `entry_closed` フラグを優先判定するよう変更
- `src/lib/__tests__/fixtures.ts`: `makeRace`/`makeCategory`/`makeEntryLink` に新フィールドを追加
- `src/lib/__tests__/utils.status.test.ts`: `entry_closed` 判定のテストを追加（4件）
- `scripts/generate-seed-races.js`: `entry_closed`、`eligibility_ja/en`、`entry_links` をシードSQLに反映
- `tools/admin/index.html`: エントリー情報セクションに受付終了チェックボックス・エントリーリンク追加、カテゴリに参加資格フィールド追加
- `tools/admin/app.js`: `renderEntryLinks`/`addEntryLinkRow`/`collectEntryLinks` 追加、`populateForm`・`addCategoryRow`・`collectData` を更新
- `src/app/[locale]/races/[id]/page.tsx`: entry_closed バッジ表示、エントリーリンクボタン、カテゴリ参加資格表示を追加
- `docs/schema.md`: race_entry_links テーブル、entry_closed、eligibility を追記

## 2026-05-03 デザインリフレッシュ Phase 1（藍×生成り）

- `src/app/globals.css`: カラーパレットを藍（#1d4373）×生成り（#f7f2e7）に全面刷新。`--color-primary` を朱→藍に変更し、`--color-shu` / `--color-asagi` を追加
- `src/app/[locale]/layout.tsx`: `Playfair_Display` を `Noto_Serif_JP` に置換（`--font-noto-serif-jp` として注入）
- `src/components/layout/Header.tsx`: 走 HASHIRU ロゴ（セリフ+藍）、アクティブリンク下線、モノスペースJA/ENスイッチャー、ダークインクログインボタンに刷新
- `src/app/[locale]/page.tsx`: Hero を3カラムグリッド（英文h1＋CTA / 走カナロゴ / 統計）に再設計。WhySectionを濃墨背景＋漢字2×2グリッドに刷新
- `src/components/home/HomeSections.tsx`: OpenSection（受付中カード）・SoonSection（OPENS日リスト）・VisitorBand・UpcomingSection の4セクション構成に全面再設計
- `src/components/races/RaceCard.tsx`: 藍ストライプ背景＋季節タブ（春夏秋冬）＋ステータスバッジ＋Noto Serif タイトル＋Distance/Entry フッターのカードデザインに刷新
- `src/components/races/RaceCardExp.tsx`: 新パレット（藍）に合わせてカラートークンを更新
- `src/app/[locale]/races/page.tsx`: ページヘッダーをダーク背景から生成りの編集スタイルに変更

## 2026-05-04 デザインリフレッシュPhase2 スキーマ拡張（Issue #42）

- `src/lib/db/schema.ts`: `races` テーブルに `motif`/`motif_color`/`motif_romaji`/`tagline_ja`/`tagline_en`/`hero_image_url`/`hero_caption_ja`/`hero_caption_en` を追加、`race_results` テーブルに `avg_time` を追加
- `migrations/0008_phase2_motif_hero.sql`: Phase 2 スキーマ変更用マイグレーションを手動作成
- `src/lib/types.ts`: `Race` インターフェースに Phase 2 フィールドを追加、`RaceResult` に `avg_time` を追加
- `src/lib/data.ts`: `rowToResult` / `assembleRace` に Phase 2 フィールドのマッピングを追加
- `src/data/races/*.json`（78件）: Phase 2 フィールド（null）を全ファイルに追加
- `scripts/generate-seed-races.js`: `races` / `race_results` の INSERT 文に Phase 2 カラムを追加
- `migrations/seed-races-all.sql`: シードスクリプトを再生成
- `src/lib/__tests__/fixtures.ts`: `makeRace()` に Phase 2 フィールドを追加
- `tools/admin/index.html`: ビジュアルセクション（motif/tagline/hero_image 入力フォーム）を追加
- `tools/admin/app.js`: `populateForm()` / `buildJson()` に Phase 2 フィールドの読み書きを追加
- `docs/schema.md`: Phase 2 カラム定義とマイグレーション履歴を更新

## 2026-05-04 詳細ページPhase3 ギャラリー・参加者の声対応（Issue #43）

- `src/lib/db/schema.ts`: `race_gallery` / `race_voices` / `race_time_buckets` / `race_course_highlights` テーブルを追加、リレーション定義
- `migrations/0009_phase3_gallery_voices.sql`: Phase 3 テーブル追加用マイグレーションを手動作成
- `src/lib/types.ts`: `RaceGallery` / `RaceVoice` / `RaceTimeBucket` / `RaceCourseHighlight` インターフェースを追加、`Race` に配列フィールドを追加
- `src/lib/data.ts`: `getRaceById()` に4テーブルのクエリ・マッピングを追加、`assembleRace()` に引数追加
- `src/lib/__tests__/fixtures.ts`: `makeRace()` に4配列フィールドを追加、`makeGallery()` / `makeVoice()` / `makeTimeBucket()` / `makeCourseHighlight()` ファクトリを追加
- `scripts/generate-seed-races.js`: 4テーブルの DELETE/INSERT 処理を追加
- `tools/admin/index.html` / `tools/admin/app.js`: ギャラリー・参加者の声・タイム分布・コース見どころセクションを追加
- `src/components/races/detail/DetailHeader.tsx`: ヒーロービジュアル（motif カラー背景・ヒーロー画像・タグライン）コンポーネント（TDD）
- `src/components/races/detail/AnchorBar.tsx`: sticky セクションナビバーコンポーネント（TDD）
- `src/components/races/detail/OverviewSection.tsx`: 概要・タグ表示コンポーネント（TDD）
- `src/components/races/detail/EntrySection.tsx`: エントリー情報コンポーネント（TDD）
- `src/components/races/detail/LastEditionSection.tsx`: 前回大会実績コンポーネント（TDD）
- `src/components/races/detail/GallerySection.tsx`: ギャラリー・参加者の声コンポーネント（TDD）
- `src/app/[locale]/races/[id]/page.tsx`: 新コンポーネントで詳細ページを再構成

## 2026-05-05 カレンダーページPhase4 強化（Issue #44）

- `src/components/calendar/ControlBar.tsx`: STATUS/REGION フィルター UI（TDD）
- `src/components/calendar/HoverCard.tsx`: ホバー時ミニカード（TDD）
- `src/components/calendar/MonthGrid.tsx`: 月送りグリッド Client Component（TDD）
- `src/components/calendar/YearTimeline.tsx`: SVG ベース年間タイムライン（TDD）
- `src/components/calendar/CalendarView.tsx`: ビュー切替・フィルター統合ラッパー（TDD）
- `src/app/[locale]/calendar/page.tsx`: CalendarView で再構成、デザイントークン統一

## 2026-05-05 Phase 2/3 フィールドのデータ充填（Issue #49）

- `src/data/races/*.json`（77件）: Phase 2/3 フィールドを一括設定
  - `gallery` / `voices` / `time_buckets` / `course_highlights` を空配列としてフィールド追加
  - `motif` / `motif_color` / `motif_romaji` を各大会の特徴・地域から設定（全77件）
  - `tagline_ja` / `tagline_en` を各大会のキャッチコピーとして設定（全77件）
  - `course_highlights` を既存の `course_info.highlights_ja/en` から構造化（61件）
- `scripts/add-phase3-fields.js`: Phase 3 空配列フィールドを一括追加するスクリプト
- `scripts/set-motif-data.js`: motif/tagline データを全件に適用するスクリプト
- `scripts/build-course-highlights.js`: course_info から course_highlights を構造化するスクリプト
- `migrations/seed-races-all.sql`: シードSQL再生成（新フィールド反映）

## 2026-05-07 course_highlights をカテゴリ付随に変更・詳細ページデザイン刷新

- `src/lib/db/schema.ts`: `race_course_highlights.km` を nullable 化、`category_id` FK (nullable) 追加
- `src/lib/types.ts`: `RaceCourseHighlight` に `category_id` 追加・`km` nullable 化、`RaceCategory` に `course_highlights` 追加、`Race` から `course_highlights` 削除
- `src/lib/data.ts`: highlights をカテゴリ別に振り分けるロジックを追加
- `migrations/0006_high_mole_man.sql`: km nullable 化のテーブル再構築マイグレーション（手動修正）
- `migrations/0007_yielding_obadiah_stane.sql`: category_id カラム追加
- `scripts/generate-seed-races.js`: カテゴリレベルの course_highlights INSERT 追加、レースレベルも category_id=NULL で対応
- `migrations/seed-races-all.sql`: シードSQL再生成
- `src/components/races/detail/DetailHeader.tsx`: 詳細ページヘッダー全面刷新（モチーフバッジ・版次表示・メタ行）
- `src/app/[locale]/races/[id]/page.tsx`: セクション番号化（01–10）、コース地図とハイライト横並びレイアウト
- `src/components/course/CourseProfileSection.tsx`: sidebarContent prop 追加
- `src/components/races/RaceBreadcrumb.tsx`: 背景変更後の文字色修正
- `src/components/races/RaceRegistrationButtons.tsx`: クリーム背景向け色修正
- `src/lib/__tests__/fixtures.ts`: makeRace・makeCategory・makeCourseHighlight を新スキーマに合わせて更新

## 2026-05-09 i18n対応・VisitorBand・訪日ランナーガイドページ追加

- `src/messages/ja.json`: `home.hero`（findRaces・tagline・captionRaces）、`home.meta`（entryOpenLabel）、`home.sections`（openHeading・openHeadingEm・entryOpen・deadline・soonHeading・soonHeadingEm・soonHeadingSuffix・visitorBody・visitorCTA）、`home.why.body` を追加
- `src/messages/en.json`: 上記キーの英語訳を追加
- `src/app/[locale]/page.tsx`: CaptionBar・HeroSection統計・CTAボタン・タグライン・WhySectionの本文をすべて翻訳キー化
- `src/components/home/HomeSections.tsx`: OpenSection見出し・バッジ・締切ラベル、SoonSection見出し、VisitorBand本文・CTAをすべて翻訳キー化；VisitorBandリンク先を `/guide` → `/visitor` に変更
- `src/app/[locale]/visitor/page.tsx`: 訪日ランナー向けガイドページを新規作成（日英両対応）。5セクション構成（エントリー・前日受付・アクセス宿泊・当日の流れ・キーワード集）、注意書きを各所に配置
- `src/components/calendar/__tests__/YearTimeline.test.tsx`: `month` プロップ追加・ウィンドウロジックのテストを拡充
- `src/components/races/detail/__tests__/EntrySection.test.tsx`: `id="entry"` 移動に伴うテスト修正

## 2026-05-10 レースデータ追加・詳細ページにリザルトセクション追加

- `src/data/races/kasama-togeinosato-half-2025-2025.json`: かさま陶芸の里ハーフマラソン2025 新規追加（time_buckets・参加賞・近隣スポット含む）
- `src/data/races/mito-komon-manyu-marathon-2026.json`: course_highlights をカテゴリ付随に整理、course_gpx_file 追加
- `src/data/races/okushinano100-2026.json`: 4種目のカテゴリ詳細（資格・GPX・name_ja）・エントリーリンク・entry_fee null 修正
- `public/gpx/kasama-togeinosato-half-2025-2025.gpx` 他6件: GPXファイル追加
- `public/course-profiles/kasama-togeinosato-half-2025-2025.json` 他5件: コースプロファイルJSON追加
- `src/app/[locale]/races/[id]/page.tsx`: ナビゲーションに access/gifts/nearby/result タブを条件付きで追加；タイム分布バーチャート（time_buckets）セクションを追加
- `migrations/seed-races-all.sql`: 上記データを反映して再生成

## 2026-05-10 大会詳細ページ英語対応（未翻訳セクション修正）

- `src/lib/db/schema.ts`: `race_voices` に `quote_en` カラム追加
- `src/lib/types.ts`: `RaceVoice` に `quote_en: string | null` を追加
- `src/lib/data.ts`: `rowToVoice` に `quote_en` を追加
- `src/components/races/detail/GallerySection.tsx`: voices の引用文を locale 対応（`quote_en ?? quote_ja`）
- `src/components/races/RaceRegistrationButtons.tsx`: `locale` prop 追加、全 UI テキスト（参加予定・受付開始リマインド・登録解除・Googleカレンダー注記・ period ラベル）を英語対応
- `src/app/[locale]/races/[id]/page.tsx`: `RaceRegistrationButtons` に `locale` prop を渡すよう修正
- `src/lib/__tests__/fixtures.ts`: `makeVoice` に `quote_en: null` を追加
- `migrations/0008_stormy_reavers.sql`: `race_voices.quote_en` 追加マイグレーション（ローカル適用済み）
- `docs/schema.md`: `race_voices` テーブルに `quote_en` 行とマイグレーション履歴を追記

## 2026-05-10 カレンダーページに距離カテゴリフィルターを追加

- `src/components/calendar/ControlBar.tsx`: `DistanceFilter` 型・距離オプション定義・距離フィルターボタン行を追加
- `src/components/calendar/CalendarView.tsx`: `distance` state・距離によるフィルタリングロジック・ControlBar への props 追加

## 2026-05-13 本番サイトのアンカーバー欠落を修正（cf:deploy漏れ対応）

- **原因調査**: 本番サイト（hashiru.run）で参加賞・近隣情報のアンカーバーが表示されない問題を調査
- `scripts/generate-seed-races.js`: `last_insert_rowid()` を subquery に変更（FK constraint エラー修正）
- `migrations/seed-races-all.sql`: 上記修正後に再生成
- **根本原因**: Production deploy が commit `f462f2b` で止まっており、`c968458`（アンカーバー追加コミット）より前のコードが本番に配置されていた
- `npm run cf:deploy` を実行し commit `3b534af` を本番にデプロイ（deployment: `b820855f`）


## 2026-05-14 テスト追加: Issue #57〜#61

- `src/lib/__tests__/fixtures.ts`: `makeParticipationGift` ファクトリを追加
- `src/lib/__tests__/utils.filter.test.ts`: `filterRaces` の `giftCategories` フィルター（OR条件・複数gifts・除外）テストを追加（closes #57）
- `src/lib/__tests__/utils.format.test.ts`: `getCategoryLabel` / `getRaceName` / `getRaceCity` / `getRaceDescription` / `filterToSearchParams` / `searchParamsToFilter` のテストを追加（closes #58）
- `src/app/api/user/races/__tests__/route.test.ts`: `GET /api/user/races` の認証チェック・一覧取得テストを追加（closes #59）
- `src/app/api/user/races/[raceId]/__tests__/route.test.ts`: `GET/PATCH/DELETE /api/user/races/[raceId]` の upsert ロジック・parseIds・DELETE テストを追加（closes #59）
- `src/components/mypage/__tests__/UserRaceList.test.tsx`: セッション状態・データ表示・getCatLabel・raceMap フォールバックのテストを追加（closes #60）
- `src/components/races/__tests__/RaceBreadcrumb.test.tsx`: from props のバリアント・aria-label・router.back() のテストを追加（closes #61）

## 2026-05-16 FK修正・シード修正・新レース追加

### FK制約修正
- `migrations/0010_fix_course_highlights_fk.sql`: `race_course_highlights.category_id → race_categories.id` の FK を ON DELETE CASCADE に修正（`0007_yielding_obadiah_stane.sql` で ON DELETE 句が欠落していた schema.ts との不整合を解消）

### シード生成スクリプト修正 (`scripts/generate-seed-races.js`)
- 子テーブルの DELETE を `INSERT OR REPLACE INTO races` より**先に**実行するよう順序変更（race_course_highlights の NO ACTION FK によるカスケード削除エラーを回避）
- カテゴリレベルの `race_course_highlights` INSERT で `last_insert_rowid()` → サブクエリ `(SELECT id FROM race_categories WHERE race_id=... AND distance_type=... ORDER BY id DESC LIMIT 1)` に変更（複数ハイライト挿入時に `last_insert_rowid()` が上書きされ FK 違反になる問題を修正）

### 新レース追加
- `src/data/races/sapporo-marathon-2026.json`: 札幌マラソン 2026 を追加
- `src/data/races/tokyo-legacy-half-2026.json`: 東京レガシーハーフマラソン 2026 を追加（既存ファイル）
- `migrations/seed-races-all.sql`: 上記2件を含む 78 件分を再生成

### ドキュメント更新
- `docs/schema.md`: `race_course_highlights` テーブルに `category_id` カラムを追記、マイグレーション履歴に `0010` を追加
- `docs/er-diagram.drawio`: 全テーブル・全カラム・全FK関係を反映して全面再作成（旧版は多数のテーブル・カラムが欠落していた）

## 2026-05-16 パッケージマネージャーを npm → pnpm に移行

- `package-lock.json` を削除し `pnpm-lock.yaml` を生成（pnpm v11.1.2 / corepack 経由）
- `package.json`: `packageManager` フィールドに `pnpm@11.1.2` を追加
- `package.json`: `pnpm.onlyBuiltDependencies` で native addon のビルドスクリプトを許可（@parcel/watcher, @swc/core, better-sqlite3, esbuild, sharp, unrs-resolver, workerd）
- `package.json`: `db:series:local/remote` / `cf:build/preview/deploy` の `npm run` を `pnpm run` に変更
- `.npmrc` を新規作成（`shamefully-hoist=false`, `strict-peer-dependencies=false`）
- `CLAUDE.md`: 全コマンド例を `npm run` → `pnpm run` に更新

## 2026-05-24 大会情報の自動更新チェック機能を追加

### 管理ツール拡張
- `tools/admin/index.html`: 基本情報セクションに「情報取得URL」フィールドを追加（最大5件、ラベル付き）
- `tools/admin/app.js`: `renderInfoUrls` / `addInfoUrlRow` / `collectInfoUrls` を追加。`populateForm` と `buildRaceData` に統合
- `tools/admin-server.js`: `selectInfoSources()` を追加（`info_urls` 登録済みの場合は自動リンク探索より優先）。`fetchOfficialContent` に `infoUrls` 引数を追加し `/api/series-check` で読み込み

### 自動更新クローラー（新規）
- `tools/crawl/index.js`: チェックサムによる変更検知クローラー。`info_urls` 優先・`official_url` フォールバック。`--dry-run` オプション対応
- `tools/crawl/extractor.js`: `claude -p` を使って変更ページから大会情報を構造化抽出し race JSON を自動更新

### テスト
- `tools/admin-server.test.js`: `selectInfoSources` のユニットテスト5件を追加
- `tools/crawl/index.test.js`: `computeHash` / `hasChanged` / `buildUrlsToCheck` のユニットテスト13件
- `tools/crawl/extractor.test.js`: `buildExtractionPrompt` / `parseClaudeResponse` / `buildDiff` のユニットテスト17件

### CI・開発環境
- `.claude/settings.json`: PR作成前テスト自動実行フック（`PreToolUse` on Bash）を追加
- `tools/hooks/pre-pr.js`: `gh pr` コマンド検知 → vitest + node --test を実行してブロック
- `package.json`: `crawl` / `crawl:dry` / `test:tools` コマンドを追加
- `CLAUDE.md`: TDDルール（Red→Green順序・テストファイル置き場）を補強

### ドキュメント
- `README.md`: `tools/` ディレクトリ構成・クローラー使い方を更新

## 2026-06-07 管理ツール項目見直し (issue #73)

### バグ修正
- `tools/admin/app.js`: `bindEvents()` のセレクターを `.form-body` 内に限定し、サイドバー検索・データチェックフィルター操作で「未保存」ポップアップが誤表示される問題を修正

### 機能追加
- `tools/admin/index.html`: 「完走賞」セクションを「参加賞」の直後に追加
- `tools/admin/app.js`: `renderCompletionGifts` / `addCompletionGiftRow` / `collectCompletionGifts` を追加

### 機能削除
- `tools/admin/index.html`: 「コース」セクション（GPXファイル名フィールド）を削除（カテゴリ別GPXに統一）
- `tools/admin/app.js`: エントリー期間の「参加費（円）」フィールドを削除（カテゴリ別参加費に統一）

### データ移行
- `scripts/migrate-medal-gifts.js`: メダル移行スクリプトを追加
- `src/data/races/*.json`: 51件の `participation_gifts` からメダルを `completion_gifts` に移行
- `migrations/seed-races-all.sql`: 移行後のJSONから再生成

### 完走賞フルスタック対応（CodeRabbit対応）
- `src/lib/types.ts`: `CompletionGift` 型エイリアス追加、`Race` に `completion_gifts` フィールド追加
- `src/lib/db/schema.ts`: `completion_gifts` テーブル追加（`participation_gifts` と同構造）
- `migrations/0009_shallow_captain_stacy.sql`: `completion_gifts` テーブルのマイグレーション生成・適用
- `src/lib/data.ts`: 全クエリ関数に `completion_gifts` 取得・組み立てを追加
- `src/lib/utils.ts`: `filterRaces()` の `giftCategories` フィルタを `completion_gifts` も含めて検索するよう修正
- `src/app/[locale]/races/[id]/page.tsx`: 「参加賞・完走賞」セクションに `completion_gifts` 表示を追加
- `scripts/generate-seed-races.js`: `completion_gifts` のSQL生成を追加
- `migrations/seed-races-all.sql`: `completion_gifts` データを含めて再生成・ローカルDB適用
- `docs/schema.md`: `completion_gifts` テーブル定義・マイグレーション履歴を追記
- `scripts/migrate-medal-gifts.js`: `image: null` → `gift.image ?? null` バグ修正（CodeRabbit指摘）
- `src/lib/__tests__/fixtures.ts`: `makeCompletionGift` ファクトリ追加、`makeRace` に `completion_gifts: []` 追加
- `src/lib/__tests__/utils.filter.test.ts`: `completion_gifts` を含む `giftCategories` フィルタのテスト追加

## 2026-06-09 クロールツール拡張と自動クロール結果反映（PR #75）

### クロールツール拡張
- `tools/crawl/extractor.js`: `DIFF_FIELDS` を5フィールドから15フィールドに拡張（course_info, entry_periods, participation_gifts, completion_gifts, nearby_spots, motif/tagline等）
- `tools/crawl/extractor.js`: `buildDiff` を object/array 型対応（JSON.stringify比較）
- `tools/crawl/extractor.js`: `buildExtractionPrompt` に構造データの現在値・出力スキーマ例を追加
- `tools/crawl/index.js`: 複合フィールドのログ出力を件数表示に改善
- `tools/crawl/extractor.test.js`: 複合フィールド対応のテストを追加（計29テスト）

### 2026-06-08 自動クロール結果反映（12レース更新）
- `src/data/races/fujisan-marathon-2026.json`: entry_periods追加（5種）、completion_gifts修正
- `src/data/races/fukuchiyama-marathon-2026.json`: entry_periods更新
- `src/data/races/fukuoka-marathon-2026.json`: entry_periods更新
- `src/data/races/aomori-sakura-marathon-2026.json`: certification, completion_gifts更新
- `src/data/races/iwate-morioka-city-marathon-2026.json`: certification, course_info更新
- `src/data/races/mito-komon-manyu-marathon-2026.json`: certification更新
- `src/data/races/naha-marathon-2026.json`: certification, completion_gifts更新
- `src/data/races/nara-marathon-2026.json`: entry_periods, completion_gifts更新
- `src/data/races/osaka-yodo-river-citizens-marathon-2026.json`: certification更新
- `src/data/races/sapporo-marathon-2026.json`: entry_periods, certification更新
- `src/data/races/shonan-international-marathon-2026.json`: entry_periods更新
- `src/data/races/toyama-marathon-2026.json`: certification更新
- `tools/crawl/checksums.json`: チェックサム更新

### CodeRabbitレビュー対応
- `src/data/races/aomori-sakura-marathon-2026.json`, `iwate-morioka-city-marathon-2026.json`, `mito-komon-manyu-marathon-2026.json`: certification を `"jaaf"` → `"JAAF"` に大文字統一
- `src/data/races/shonan-international-marathon-2026.json`: entry_periods label_en `"General Entry"` → `"First Round Entry"`（一次募集の正確な翻訳）
- `migrations/seed-races-all.sql`: 上記修正を反映して再生成

## 2026-06-12 race_entry_periods.end_date を NULL 許容に変更

- `src/lib/db/schema.ts`: `race_entry_periods.end_date` から `.notNull()` を削除（終了日未定のエントリー期間を許容）
- `migrations/0010_loving_mister_fear.sql`: テーブル再作成によるマイグレーション生成
- `docs/schema.md`: マイグレーション履歴に追記
- ローカル・リモートDBへのマイグレーション適用・シード再適用完了


## 2026-07-06 クロール処理拡張・データ品質lint・GitHub Actions定期実行（Issue #81）

- `scripts/validate-races.js`: データ品質チェック（6ルール: label空文字禁止・certification大文字統一・start_date null禁止・entry_start_date整合・reception矛盾検知・座標日本国内チェック）
- `scripts/validate-races.test.js`: 32テスト
- `scripts/geocode-venues.js`: 国土地理院 API で venue_address → 座標取得（prefecture bounding box 検証付き・冪等設計）
- `scripts/geocode-venues.test.js`: 18テスト
- `tools/crawl/extractor.js`: DIFF_FIELDS に venue_name_ja/en / venue_address / access_points / reception_type / reception_note_ja/en を追加。callClaudeP を async + Messages API フォールバック対応
- `tools/crawl/extractor.test.js`: 新フィールド・API フォールバックの 17テスト追加（計 67件）
- `tools/crawl/index.js`: discoverInfoLinks() 追加（アクセス・受付ページリンクの自動発見）。--no-cli フラグ対応
- `tools/crawl/index.test.js`: discoverInfoLinks の 10テスト追加（計 29件）
- `.github/workflows/crawl.yml`: 週次 cron + workflow_dispatch → crawl → geocode → validate → 差分PR自動作成
- `package.json`: validate:races / geocode:venues / geocode:venues:dry スクリプト追加
- 既存17ファイルのデータ品質修正（entry_periods label空文字・certification小文字・entry_start_date不整合）

## 2026-07-06 装備管理テーブル追加（Issue #120）

- `src/lib/db/schema.ts`: `user_gear` / `user_race_gear` / `user_race_results` テーブルを追加。`user_races` に `gear_is_public` カラムを追加。各テーブルの Relations を追加
- `migrations/0013_old_rick_jones.sql`: Drizzle生成マイグレーション。ローカルD1に適用済み
- `src/lib/types.ts`: `GEAR_CATEGORIES`（12種）/ `GEAR_USAGE_TAGS`（3値）/ `RACE_RESULT_STATUSES`（3値）定数と `UserGear` / `UserRaceGear` / `UserRaceResult` 型を追加
- `src/lib/__tests__/gear-types.test.ts`: 型・定数のユニットテスト9件（全Pass）
- `docs/schema.md`: 新テーブル定義・マイグレーション履歴・インデックス一覧を更新

## 2026-07-05 会場・アクセスデータ基盤の整備（Issue #80）

- `src/lib/db/schema.ts`: `races` に `venue_name_ja` / `venue_name_en` / `venue_address` / `start_lat` / `start_lng` を追加。`access_points` に `walk_minutes` / `is_primary` を追加
- `migrations/0011_parallel_winter_soldier.sql`: Drizzle生成マイグレーション。ローカルD1に適用済み
- `src/lib/types.ts`: `Race` / `AccessPoint` 型に新フィールドを追加
- `src/lib/__tests__/fixtures.ts`: `makeRace` / `makeAccessPoint` に新フィールドを追加
- `src/lib/data.ts`: `rowToRace` / `rowToAccessPoint` に新フィールドを追加
- `scripts/add-venue-fields.js`: 全89 JSONに新フィールド（null）を一括追加するスクリプトを新規作成・実行済み
- `scripts/generate-seed-races.js`: races INSERT と access_points INSERT に新カラムを追加
- `migrations/seed-races-all.sql`: シード再生成済み。ローカルD1に適用済み
- `tools/admin-server.js`: `getMissingFields` に venue_address / start_coords / access_point_primary のチェックを追加。新規レーステンプレートに venue フィールドを追加
- `tools/admin-server.test.js`: 会場住所・座標・代表最寄駅チェックのテストを追加（53テスト全Pass）
- `docs/schema.md`: races / access_points テーブル定義とマイグレーション履歴を更新


## 2026-07-07 Issue #85 コア実装（reception_sessions + reception.ts ヘルパー）

- `src/lib/types.ts`: `ReceptionSession` 型を追加。`Race` に `reception_sessions: ReceptionSession[]` を追加
- `src/lib/reception.ts`: 新設。`canReceiveOnRaceDay` / `getRaceDayReceptionClose` / `getArrivalDeadline` ヘルパーを実装
- `src/lib/__tests__/reception.test.ts`: 新設。5系統17テスト全Pass
- `src/lib/__tests__/fixtures.ts`: `makeReceptionSession` ファクトリを追加。`makeRace` に `reception_sessions: []` を追加
- `src/lib/db/schema.ts`: `reception_sessions` テーブルを追加。`racesRelations` に `reception_sessions` を追加
- `migrations/0014_lowly_mentallo.sql`: 生成済み。ローカルD1に適用済み
- `src/lib/data.ts`: `rowToReceptionSession` 追加。`assembleRace` / `getRaces` / `getRaceById` で reception_sessions を取得
- `scripts/generate-seed-races.js`: reception_sessions の DELETE / INSERT を追加
- `migrations/seed-races-all.sql`: シード再生成済み。ローカルD1に適用済み
- `docs/schema.md`: reception_sessions テーブル定義・インデックス・マイグレーション履歴を追記

## 2026-07-08 日帰り検索UIを削除（データ層は保持）

APIの調査中にGoogle Routes API v2がTRANSITモードで日本に非対応であることが判明。
代替API選定まで日帰り検索機能（UI）を一時削除。travel_timesデータ層・scriptsは保持。

- `src/lib/types.ts`: `RaceFilter.dayTrip` フィールドを削除
- `src/lib/utils.ts`: `filterRaces` の `travelSettings` パラメータ・dayTripロジック削除。`defaultFilter`/`emptyFilter`/`isDefaultFilter`/`isFilterEmpty` から dayTrip 削除。URLパラメータ `daytrip` 削除。`TravelSettings`/`calcDayTripStatus` import 削除
- `src/components/races/RaceFilter.tsx`: `travelSettings` prop・日帰りトグルセクションを削除
- `src/components/races/RaceList.tsx`: `useTravelSettings` hook・travelSettings 関連を削除
- `src/components/races/RaceCard.tsx`: `travelSettings` prop・dayTripStatusバッジを削除
- `src/components/races/RaceCardExp.tsx`: 同上
- `src/app/[locale]/mypage/page.tsx`: 日帰り判定設定セクション・関連importを削除
- `src/lib/hooks/useTravelSettings.ts`: 削除（不要になったため）
- `src/lib/__tests__/utils.filter.test.ts`: dayTripフィルタテスト・関連importを削除
- `src/lib/__tests__/utils.filter-state.test.ts`: dayTrip関連テストを削除

## 2026-07-10 PR #129 CodeRabbitレビュー対応（reception_sessions）

- `src/lib/reception.ts`: `fromMinutes` の負値バグ修正（深夜スタート大会で `-1:-10` が返る問題）→ 24時間正規化。`findRaceDaySession` ヘルパー抽出（重複ロジック解消）
- `src/lib/data.ts`: `rowToReceptionSession` の冗長な `?? null` を削除
- `src/lib/db/schema.ts`: `reception_sessions` に `(race_id, date)` UNIQUE インデックスを追加
- `src/lib/__tests__/reception.test.ts`: 負値ケース（00:20スタート → 23:50）テストを追加（計22テスト）
- `migrations/0016_silky_shaman.sql`: UNIQUE インデックス作成マイグレーション（`IF NOT EXISTS` でローカルDB二重適用を回避）
- `docs/schema.md`: 0015_puzzling_wasp（race_travel_times）・0016_silky_shaman のマイグレーション履歴を追記

## 2026-07-11 テスト容易性リファクタリング（Issue #88）

- `src/lib/data-mappers.ts` 新設：`parseJson` / `toSeriesId` / `rowTo*` 15種 / `assembleRace` を DB 非依存純粋関数として分離。単体テスト可能に
- `assembleRace` の引数を 16 個の位置引数 → `RaceRelatedRows` オブジェクトに変更（型安全性・可読性向上）
- `src/lib/data.ts`：クエリ発行 + data-mappers 呼び出しのみに縮小
- `src/lib/utils/` ディレクトリ分割（`date.ts` / `format.ts` / `race.ts` / `filter.ts`）。`utils.ts` はバレル re-export（既存 import パス無変更）
- `src/lib/__tests__/data-mappers.test.ts`：特性化テスト 29 件追加（計 408 テスト全通過）

## 2026-07-11 セキュリティ強化（Issue #86）

- 依存パッケージ更新: next 16.1.6→16.2.10、drizzle-orm 0.44.7→0.45.2、better-auth 1.6.2→1.6.23、@opennextjs/cloudflare 1.7.0→1.20.1
- `src/proxy.ts`：`middleware.ts` → `proxy.ts` に改名（Next.js 16.2 廃止対応）
- `src/lib/auth.ts`：本番環境で BETTER_AUTH_SECRET 未設定時に即時 throw（fail-hard）
- `public/_headers`：Cloudflare Pages セキュリティヘッダー追加（HSTS、X-Frame-Options、CSP-Report-Only 等）
- `src/lib/contact-actions.ts`：スパム対策3層（honeypot・送信時間チェック・IP レート制限）追加。x-forwarded-for をカンマ区切りパースして最初のIPのみ使用
- `src/components/contact/ContactForm.tsx`：honeypot フィールドと form_loaded_at 追加
- `src/lib/db/schema.ts`：contact_submissions に ip_address・user_agent カラムとインデックスを追加
- `migrations/0017_perfect_boomer.sql`：ip_address・user_agent・インデックスのマイグレーション
- `src/app/[locale]/races/[id]/page.tsx`：JSON-LD の `<` を `\u003c` にエスケープ（XSS 対策）
- `tools/admin-server.js`：アップロード ID 正規化・拡張子許可リスト・パストラバーサル検証追加
- `.github/workflows/test.yml`：SHA ピン留め・permissions: contents: read・persist-credentials: false・セキュリティ監査ステップ追加
- `wrangler` を dependencies → devDependencies に移動（CLIツールのため）

## 2026-07-12 テストカバレッジ拡充（Issue #87）

- `src/app/api/races/index/__tests__/route.test.ts`：GET /api/races/index のユニットテスト5件追加
- `src/app/__tests__/sitemap.test.ts`：sitemap() のユニットテスト7件追加（静的ページ・レースURL・priority・alternates 検証）
- `vitest.config.ts`：coverage.include を `src/lib/**/*.ts` / `src/app/**/*.{ts,tsx}` に拡張
- `src/test-setup.ts`：window.open スタブ追加（jsdom 環境の警告抑制）

## 2026-07-13 マイギアCRUD API実装（Issue #122）

- `src/lib/gear-validation.ts`：validateCreateBody / validateUpdateBody を実装（バリデーション純関数）
  - category（GEAR_CATEGORIES）・name（1〜200文字）・brand（max 200）・memo（max 1000）・usage_tag（GEAR_USAGE_TAGS）のバリデーション
  - amazon_url 指定時は extractAsin でASIN抽出、非AmazonドメインやASIN不正は400
- `src/app/api/user/gear/route.ts`：GET（一覧・?categoryフィルタ）/ POST（登録・201）
- `src/app/api/user/gear/[gearId]/route.ts`：PATCH（部分更新）/ DELETE（物理削除・FK cascade）
  - 他人のギアは存在を秘匿（404）
- `src/lib/__tests__/gear-validation.test.ts`：バリデーション関数の単体テスト 47件
- `src/app/api/user/gear/__tests__/route.test.ts`：GET/POST APIテスト
- `src/app/api/user/gear/[gearId]/__tests__/route.test.ts`：PATCH/DELETE APIテスト
- 全体テスト 550件パス

## 2026-07-13 マイギア管理UIの実装（Issue #123）

- `src/messages/ja.json` / `en.json`：`gear` 名前空間を追加（カテゴリ・用途タグ・フォーム文言・削除確認文言など35キー）
- `src/components/mypage/GearList.tsx`：マイギア管理 Client Component を新規作成
  - カテゴリ別グルーピング表示
  - 用途タグバッジ（レース用/練習用/兼用）
  - Amazonリンク（buildAmazonUrl 経由、rel="sponsored noopener noreferrer"）
  - 引退ギアはデフォルト非表示、トグルで展開
  - 追加・編集フォーム（インラインモーダル）
  - 引退/復帰トグル（即時PATCH）
  - 削除確認ダイアログ（過去レース記録削除の旨を警告）
- `src/app/[locale]/mypage/page.tsx`：マイギアセクションを追加（ログイン時のみ）
- `src/components/mypage/__tests__/GearList.test.tsx`：コンポーネントテスト18件追加
- 全体テスト568件パス

## 2026-07-19 Amazon Creators API による商品情報自動取得（Issue #123追加）

- `src/lib/amazon-creators.ts`：Creators API クライアントを追加
  - OAuth2 クライアントクレデンシャルズ（Cognito）でトークン取得・キャッシュ
  - `getProductByAsin(asin)` で商品タイトル・ブランドを取得
- `src/app/api/amazon/product/route.ts`：`GET /api/amazon/product?asin=...` を追加
  - 認証必須（未ログイン → 401）、ASIN形式バリデーション（不正 → 400）
- `src/components/mypage/GearList.tsx`：Amazon URLフィールドの `onBlur` で商品情報を自動取得
  - ASIN抽出 → `/api/amazon/product` 呼び出し → brand・name フィールドを空の場合のみ自動入力
- `src/lib/__tests__/amazon-creators.test.ts`：APIクライアントテスト10件追加
- `src/app/api/amazon/product/__tests__/route.test.ts`：ルートテスト6件追加
- 全体テスト584件パス

## 2026-07-26 PR#136 CodeRabbitレビュー対応

- `src/lib/amazon-creators.ts`：`AmazonUpstreamError`クラスを追加、`process.env`→`env`引数に変更、30秒タイムアウト追加、上流エラー（認証失敗・5xx）をthrow・商品未検出のみnullに区別
- `src/app/api/amazon/product/route.ts`：`env`渡し対応、`AmazonUpstreamError`を502・その他例外を500に変換
- `src/lib/amazon.ts`：`extractAsin`のALLOWED_HOSTSからamazon.com（US）を削除しJPのみに限定
- `src/components/mypage/GearList.tsx`：useEffectでr.ok検証・配列確認追加、handleAmazonUrlBlurでAbortController導入（staleレスポンス防止）、closeForm()ヘルパー追加、ハードコード日本語エラーを翻訳キーに変更、メモ入力欄をフォームに追加、border-[var(--color-border)]をstyle propに変更
- `src/app/[locale]/mypage/page.tsx`：マイギア見出しをgear.titleキーに変更、gear sectionのborderをstyle propに変更
- `src/messages/ja.json` / `en.json`：`lookingUp`キー追加、`formAmazonUrlHint`をJP限定に更新
- テスト更新：amazon-creators・route・GearList・amazon各テストを追従修正、メモ欄テスト追加
- 全体テスト587件パス

## 2026-08-01 ぐんまマラソン エントリー期間修正 & クロールプロンプト強化

### 問題
クロールが毎回ぐんまマラソンを誤更新。一般エントリー(フルマラソン)の締切は5/13だが、
ジョギング(10km)の8/17締切をLLMが「一般エントリー」の締切として抽出していた。

### 変更内容
- `src/data/races/gunma-marathon-2026.json`：`entry_periods` を2件に分割
  - フルマラソン: start=2026-04-09, end=2026-05-13, fee=13500
  - ジョギング（10km）: start=2026-04-09, end=2026-08-17, fee=6500
- `tools/crawl/extractor.js`：`buildExtractionPrompt` に複数種目エントリー期間の指示を追加
  - 種目ごとに個別の entry_periods を作成すること
  - 既存の entry_periods が複数件の場合はその構造を維持すること
- `tools/crawl/extractor.test.js`：上記プロンプト変更のテスト2件追加
- `migrations/seed-races-all.sql`：シード再生成

## 2026-08-04 あいの土山マラソン情報入力

- `src/data/races/ainotuchiyama-2026.json`：公式サイトをクロールして以下の情報を入力
  - 基本情報：city_ja/en、description_ja/en、name_en
  - エントリー：entry_fee（7,000円）、entry_capacity（4,000名）、entry_start/end_date（2026-06-14〜08-10）
  - 種目：フルマラソン・ハーフマラソン・キッズ2.195km（3種目）
  - コース：JAAF公認、関門3箇所（15.8/25.6/40.2km）、エイド3箇所（2026年新設）
  - 会場：土山体育施設（滋賀県甲賀市土山町北土山414-2）
  - アクセス：JR貴生川駅からバス35分
  - 参加賞：オリジナルTシャツ
- `migrations/seed-races-all.sql`：シード再生成

## 2026-08-05 Issue #124: レース装備リスト実装

- `src/lib/race-gear-validation.ts`（新規）: `validatePutBody` / `validatePatchBody` バリデーション関数
- `src/lib/__tests__/race-gear-validation.test.ts`（新規）: バリデーション単体テスト 27件
- `src/app/api/user/races/[raceId]/gear/route.ts`（新規）: GET / PUT / PATCH APIルート
  - GET: レース装備リスト取得、`?source=candidates` でコピー元候補一覧
  - PUT: 装備リスト全置換（gear_id所有者確認、used/note引き継ぎ）
  - PATCH: 個別使用記録更新（used / used_quantity / note）
- `src/app/api/user/races/[raceId]/gear/__tests__/route.test.ts`（新規）: APIルートテスト 18件
- `src/components/mypage/RaceGearSection.tsx`（新規）: レース装備セクションUIコンポーネント
  - レース前: マイギアから追加、前のレースからコピー、数量編集、保存（PUT）
  - レース後: 使用/未使用/未記録トグル、使用数入力、メモ入力（PATCH）
  - マイギア0件時: ギア登録リンクを表示
- `src/components/mypage/__tests__/RaceGearSection.test.tsx`（新規）: UIコンポーネントテスト 17件
- `src/components/mypage/UserRaceList.tsx`（変更）: 各レース行に `RaceGearSection` を追加
- `src/components/mypage/__tests__/UserRaceList.test.tsx`（変更）: `next-intl` モックを追加
- `src/messages/ja.json` / `src/messages/en.json`（変更）: `gear` 名前空間に raceGear* キーを追加

## 2026-08-12 開催済み大会への参加済み登録・時系列ソート（Issue #144）

- `src/lib/db/schema.ts`（変更）: `user_races` テーブルに `is_participated` カラム追加（boolean, default false）
- `migrations/0018_open_lucky_pierre.sql`（新規）: `is_participated` カラム追加マイグレーション
- `src/app/api/user/races/[raceId]/route.ts`（変更）: PATCH で `is_participated` を受け取り保存するよう対応
- `src/components/races/RaceRegistrationButtons.tsx`（変更）:
  - `isPast?: boolean` prop 追加
  - `isPast=true` のとき「参加済み」トグルボタンを表示（リマインドボタンは非表示）
  - `UserRaceState` に `is_participated` フィールドを追加
- `src/app/[locale]/races/[id]/page.tsx`（変更）: `{!isPast && ...}` 条件を削除し、`isPast` prop を `RaceRegistrationButtons` に渡す（開催済みでもボタン表示）
- `src/components/mypage/UserRaceList.tsx`（変更）:
  - `UserRaceRow` に `is_participated` フィールド追加
  - 大会を日付昇順にソート（`raceMap` の `date` を基準）
  - 「参加済み」セクションを追加（`is_participated=true` の行を表示）
- `src/components/__tests__/RaceRegistrationButtons.test.tsx`（変更）: `isPast=true` シナリオのテスト追加（4件）
- `src/components/mypage/__tests__/UserRaceList.test.tsx`（変更）: 参加済みセクション・時系列ソートのテスト追加

## 2026-08-20 装備保存ボタン位置移動・パネル再表示時のデータ再取得（Issue #145）

- `src/components/mypage/RaceGearSection.tsx`（変更）:
  - pre-race ビュー: 保存ボタンを「追加/コピーボタン行」横から「追加パネル・コピーパネルの後（最下部）」に移動
  - post-race+isParticipated ビュー: 保存ボタンを「追加ボタン行」横から「追加パネルの後（最下部）」に移動
  - `handleToggle` 改善: close時に `showAddPanel`/`showCopyPanel` をリセット、re-open時に `setLoaded(false)` でロード状態をリセット（再取得保証）
- `src/components/mypage/__tests__/RaceGearSection.test.tsx`（変更）:
  - 「パネルを閉じて再度開くと最新のマイギアが取得される」テストの stale DOM reference 問題を修正
  - `screen.getByRole` を毎回呼び直すよう変更（`!open`→`open`のDOM再構築でボタンがリマウントされるため）
  - close後に `waitFor` でパネル消滅を確認してから2回目オープンする手順に変更
  - 全22テスト通過

## 2026-08-22 大会結果の自己記録機能（Issue #125）

- `src/lib/result-validation.ts`（新規）: PUT リクエストボディのバリデーション（status/finish_time_sec/category_id/note）
- `src/lib/__tests__/result-validation.test.ts`（新規）: バリデーション関数のテスト（正常系・異常系20件）
- `src/app/api/user/races/[raceId]/result/route.ts`（新規）: GET（結果取得）/PUT（upsert）/DELETE（削除）
- `src/app/api/user/races/[raceId]/result/__tests__/route.test.ts`（新規）: 各エンドポイントのテスト（未認証・404・400・正常系）
- `src/components/mypage/RaceResultSection.tsx`（新規）: 開催済み大会の結果（完走/DNF/DNS・タイム・カテゴリ・メモ）を記録・編集・削除するUI。走力帯（`derivePerformanceBucket`）を算出し翻訳済みラベルで表示
- `src/components/mypage/__tests__/RaceResultSection.test.tsx`（新規）: 表示・入力・保存・走力帯ラベル翻訳のテスト
- `src/components/mypage/UserRaceList.tsx`（変更）: 「参加済み」大会に `RaceResultSection` を組み込み（`is_participated=true` の場合のみ表示）
- `src/components/mypage/__tests__/UserRaceList.test.tsx`（変更）: 結果記録ボタンの表示条件（参加済みのみ）のテスト追加
- `src/messages/ja.json` / `src/messages/en.json`（変更）: `gear` 名前空間に raceResult* キーを追加

## 2026-08-22 大会結果記録機能のコードレビュー指摘修正（Issue #125）

`/code-review` で検出した5件を修正:

- `src/app/api/user/races/[raceId]/result/route.ts`（変更）: PUTのcheck-then-actがUNIQUE制約と非atomicで、同時リクエストで未捕捉の500になる問題を修正。insertがUNIQUE制約違反で失敗した場合はupdateにフォールバック
- `src/components/mypage/RaceResultSection.tsx`（変更）:
  - noteを空文字に編集して保存すると`if (note)`のfalsy判定で送信されず既存値が残る問題を修正（常に送信するよう変更）
  - 走力帯計算のカテゴリ未指定時フォールバックが`categories[0]`（並び順で先頭）だった問題を修正。`pickMainCategory()`を追加しフルマラソン優先・なければ最長距離を選択
  - `raceDate >= today`により大会当日は非表示になっていたオフバイワンを修正（`raceDate > today`に変更、当日から記録可能に）
  - `parseTimeToSec`が小数秒を許容し、サーバー側の整数チェックで弾かれた際に汎用エラーメッセージになる問題を修正（`Number.isInteger`で厳密化）
- `src/app/api/user/races/[raceId]/result/__tests__/route.test.ts` / `src/components/mypage/__tests__/RaceResultSection.test.tsx`（変更）: 上記5件に対応するテストを追加（TDD: Red確認後に実装）

## 2026-08-28 装備公開設定・みんなの装備集計・アソシエイト表記（Issue #126）

- `src/lib/gear-stats.ts`（新規）: 走力帯（フィニッシュタイム）別の装備集計を行う純粋関数群。`deriveResultBucket()`（result+categoriesから走力帯を算出）、`normalizeGearKey()`（ASINまたはbrand+nameで同一製品を判定）、`buildGearStats()`（走力帯×カテゴリ別にTOP5製品を集計。3人未満の走力帯は非表示、結果未記録は「未分類」バケットに集計）
- `src/lib/__tests__/gear-stats.test.ts`（新規）: 上記関数群のテスト（23件）
- `src/lib/data.ts`（変更）: `getRaceGearStats(raceId)` を追加。`user_races.gear_is_public=true` の行のみを対象に、装備・結果・カテゴリを取得し `buildGearStats()` に渡す
- `src/app/api/user/races/[raceId]/route.ts`（変更）: PATCHボディに `gear_is_public` を追加（既存値へのフォールバック付き）
- `src/app/api/user/races/[raceId]/__tests__/route.test.ts`（変更）: `gear_is_public` 更新のテストを3件追加。あわせて `update().set()` の実引数を検証しないモックの穴を修正（TDDが機能していなかった箇所）
- `src/components/mypage/RaceGearSection.tsx`（変更）: 参加済み大会の装備欄に「装備を公開する」トグルを追加。ON/OFFをPATCHで即時保存（失敗時はロールバック）
- `src/components/mypage/__tests__/RaceGearSection.test.tsx`（変更）: 公開トグルの表示条件・初期状態・PATCH呼び出しのテストを5件追加
- `src/components/mypage/UserRaceList.tsx`（変更）: `UserRaceRow` に `gear_is_public` を追加し `RaceGearSection` に伝播
- `src/components/races/detail/GearStatsTabs.tsx`（新規、Client Component）: 走力帯タブ切り替え＋カテゴリ別製品リスト（使用率バー・Amazonリンク）
- `src/components/races/detail/GearStatsSection.tsx`（新規、Server Component）: `getRaceGearStats()` の結果をラベル付け（走力帯・カテゴリの翻訳、Amazon URL生成）して `GearStatsTabs` に渡す
- `src/app/[locale]/races/[id]/page.tsx`（変更）: 「みんなの装備」セクションを追加（常時表示。データ0件時は案内メッセージ）、アンカーバーに項目追加
- `src/components/layout/Footer.tsx`（変更）: `NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG` 設定時のみAmazonアソシエイト表記を表示
- `src/components/__tests__/Footer.test.tsx`（新規）: 環境変数の有無による表記の表示切り替えテスト（2件）
- `src/messages/ja.json` / `src/messages/en.json`（変更）: `gear` 名前空間に `raceGearPublicToggle` / `raceGearPublicDescription` / `raceGearPublicUnclassifiedNote`、`home.footer` 名前空間に `amazonAssociateDisclosure` を追加

## 2026-08-29 「みんなの装備」しきい値の環境変数化・Amazonアソシエイトタグ環境変数の一本化

Issue #126のstg動作確認中に発見した2件の追加対応。

**しきい値の可変化:**
- `src/lib/gear-stats.ts`（変更）: `buildGearStats(rows, minUsersPerBucket)` にしきい値パラメータを追加（デフォルト3人 = `DEFAULT_MIN_USERS_PER_BUCKET`としてexport）
- `src/lib/data.ts`（変更）: `getGearStatsMinUsers()` を追加。`GEAR_STATS_MIN_USERS` 環境変数（Cloudflareバインディング優先、`process.env` フォールバック）から読み取り、未設定・不正値時はデフォルト3人
- `wrangler.jsonc`（変更）: `env.preview.vars.GEAR_STATS_MIN_USERS` を `"1"` に設定（stgのみ動作確認しやすくする。本番はデフォルト3人を維持）
- `src/lib/__tests__/gear-stats.test.ts`（変更）: しきい値可変のテストを2件追加

**Amazonアソシエイトタグ環境変数の一本化（バグ修正含む）:**
- 発見した既存バグ: `NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG` はローカルの `next build`（`pnpm run cf:deploy`）実行時に値が存在しないため、クライアントバンドルへのビルド時埋め込みが行われず、マイページの「Amazonで見る」リンク（`GearList.tsx`、Client Component）にアフィリエイトタグが本番含め一度も付与されていなかった
- `src/lib/amazon.ts`（変更）: `buildAmazonUrl(asin, tag)` を純粋関数化（`process.env` 直接参照を廃止し、呼び出し側でタグを解決させる）
- `src/app/api/user/gear/route.ts` / `src/app/api/user/gear/[gearId]/route.ts`（変更）: サーバー側（`env.AMAZON_PARTNER_TAG`、`process.env` フォールバック）でタグ付き購入URLを計算し、レスポンスに `purchase_url` フィールドとして追加
- `src/lib/types.ts`（変更）: `UserGear` に `purchase_url: string | null` を追加
- `src/components/mypage/GearList.tsx`（変更）: `buildAmazonUrl` の直接呼び出しをやめ、APIレスポンスの `purchase_url` を使用（既存の `NEXT_PUBLIC_` 依存バグを解消）
- `src/components/races/detail/GearStatsSection.tsx`（変更）: `buildAmazonUrl` 呼び出しに `AMAZON_PARTNER_TAG`（サーバー側 `process.env`）を明示的に渡すよう変更
- `src/components/layout/Footer.tsx`（変更）: アソシエイト表記の判定を `NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG` → `AMAZON_PARTNER_TAG` に変更（サーバー側実行のため`process.env`で確実に取得可能）
- テスト5ファイル（変更）: `amazon.test.ts` / `Footer.test.tsx` / `route.test.ts`（`gear`・`gear/[gearId]`）/ `GearList.test.tsx` / `gear-types.test.ts` を新シグネチャ・新フィールドに合わせて修正
- Cloudflare Pages: `NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG` のsecretは本番・stgとも今後不要（`AMAZON_PARTNER_TAG` に一本化。secret自体の削除は未実施、動作に影響なし）
- Cloudflare Pages: stg環境に `AMAZON_PARTNER_TAG` secret（本番と同値）を追加し、修正後の動作を実機確認

## 2026-08-30 「お知らせ」ページ新設（ユーザー獲得・告知の省力化）

新機能リリース時のアナウンスを省力化するための土台として、サイト内お知らせページを新設。今後、ユーザー向け機能の実装完了時（`docs/update-history.md`追記と同じタイミング）に、お知らせエントリの追加とX投稿ドラフトの用意を行う運用とする。

- `src/lib/types.ts`（変更）: `Announcement` 型を追加（slug/date/title_ja/title_en/body_ja/body_en/link_href/link_label_ja/link_label_en）
- `src/data/announcements.json`（新規）: お知らせデータ（既存の `src/data/races/*.json` と同じくgit管理・DB不使用の軽量な方式）。第1弾として「みんなの装備」公開機能（Issue #126）の告知を1件登録
- `src/lib/announcements.ts`（新規）: `sortAnnouncements()`（日付降順ソート、純粋関数）・`getAnnouncements()`（JSONを読み込みソートして返す）
- `src/lib/__tests__/announcements.test.ts`（新規）: ソート・必須フィールド・slug重複チェックのテスト
- `src/app/[locale]/news/page.tsx`（新規）: お知らせ一覧ページ（ja/en対応、日付・タイトル・本文・任意リンクを表示）
- `src/app/[locale]/news/__tests__/page.test.ts`（新規）: generateMetadataのテスト
- `src/components/layout/Footer.tsx`（変更）: 「お知らせ」リンクを追加（サイト情報セクション先頭）
- `src/components/__tests__/Footer.test.tsx`（変更）: `news` 翻訳キーをモックに追加
- `src/app/sitemap.ts`（変更）: `/news` を STATIC_PAGES に追加（優先度0.6、weekly）
- `src/app/__tests__/sitemap.test.ts`（変更）: STATIC_PAGE_COUNT を 9→10 に更新
- `src/app/[locale]/sitemap/page.tsx`（変更）: HTMLサイトマップの「メインページ」に「お知らせ」を追加
- `src/messages/ja.json` / `src/messages/en.json`（変更）: `news` 名前空間（title/eyebrow/empty）、`home.footer.news` キーを追加
- Xアカウントのプロフィールアイコンを設定（藍地に生成りの「走」、canvas生成→PNG書き出し）

## 2026-08-31 お知らせをHeaderナビに追加・お知らせページ自体の告知を追加

「フッターだけだと気づかれにくい」というフィードバックを受けて、お知らせへの導線を格上げ。あわせて複数件表示の動作確認を兼ねて2件目のお知らせを登録した。

- `src/components/layout/Header.tsx`（変更）: `NAV_LINKS` に「お知らせ」を追加（大会一覧・カレンダーの後、マイページの前）
- `src/components/__tests__/Header.test.tsx`（変更）: お知らせナビリンクの表示・href確認テストを追加
- `src/messages/ja.json` / `src/messages/en.json`（変更）: `nav.news` キーを追加
- `src/data/announcements.json`（変更）: 「お知らせページ追加」の告知を2件目として登録（`link_href: null` の例を兼ねる）

## 2026-08-31 定期crawl反映・新規大会10件追加・エラーURL修正

`pnpm run crawl` を実行し、あわせてユーザー指定のrunnet.jp掲載大会一覧（週間エントリー開始・エントリー終了間近の2ページ、計16件）を既存データと照合。

- 自動クロールで21大会のデータを更新（LLM抽出15件）。次年度大会を自動検出し新規ファイルを3件作成:
  - `katsuta-marathon-2027.json` / `nagano-marathon-2027.json` / `nagoya-womens-marathon-2027.json`
- runnet.jp掲載大会のうち未登録だった10大会を新規追加（`src/data/races/*.json`）:
  - `makomanai-marathon-2026.json`（真駒内マラソン。依頼時「第12回」表記だが公式サイト最新の「第13回」を採用、metadataに記録）
  - `isesaki-city-marathon-2026.json`（伊勢崎シティマラソン）
  - `kawaguchi-marathon-2026.json`（川口マラソン）
  - `minokamo-half-marathon-2027.json`（みのかもハーフマラソン）
  - `akabane-half-marathon-2027.json`（東京・赤羽ハーフマラソン）
  - `ishioka-tsukubane-half-marathon-2027.json`（石岡つくばねハーフマラソン）
  - `hamamatsu-city-marathon-2027.json`（浜松シティマラソン）
  - `shimosuwa-onbashira-trail-2026.json`（下諏訪御柱街道トレイル、43km/14.5km）
  - `sakai-kojo-marathon-2026.json`（坂井市古城マラソン）
  - `ise-marathon-2026.json`（中日三重お伊勢さんマラソン。既存の`mie-matsusaka-marathon-2026`とは別大会）
- crawlでエラーとなった参照URLを調査・修正:
  - `fukui-sakura-marathon-2027.json` / `higashinipon-half-marathon-2026.json`: サイトリニューアルで移動したページへURL修正
  - `saga-sakura-marathon-2027.json` / `katsuta-marathon-2026.json` / `katsuta-marathon-2027.json`: 廃止されたページのURLを現行ページへ修正
  - `aoshima-taiheyo-marathon-2026.json` / `sado-toki-marathon-2026.json`: URL自体は生存していたが、サーバーがTLS中間証明書を送出せずNode.jsの`fetch`のみが検証エラーになることを`openssl s_client`で確認。URLは変更せず原因を`_metadata`に記録
  - `tamba-sasayama-abc-marathon-2026.json` / `tokushima-marathon-2026.json`: 次回大会向けサイトが未公開（ティザーページのみ）のため現状維持、再確認時期を`_metadata`に記録
- `shizuoka-marathon-2026`（Nuxt.js製SPA、JS描画のためcrawlツールでは本文取得不可）・`sapporo-marathon-2026`（satumara.sapporo-sport.jp）・`nagoya-womens-marathon-2027`の一部URLエラーは実URLが生存していることを直接確認済み（一時的な取得失敗・クロールツールの既知の限界のため対応不要）
- `scripts/generate-seed-races.js` でシード再生成 → `migrations/seed-races-all.sql` 更新 → `pnpm run db:seed-races:local` でローカルD1に反映・件数確認
- `node scripts/validate-races.js`（エラー0件）、`pnpm run test:tools`（213件）、`pnpm vitest run`（767件）すべてパス

## 2026-08-31 妙高トレイルの距離データ修正（ユーザー指摘対応）

上記crawlで`myoko-trail-2026.json`がGTWS本部サイト（goldentrailseries.com、24.7km/2,020m）を情報源に誤って更新され、`categories[]`（23.6km）と`course_info.notes`（24.7km）で数値が矛盾していることをユーザーから指摘され調査。

- `src/data/races/myoko-trail-2026.json`（変更）: 大会主催者公式サイト（nature-scene.net/gtws/about/）で距離23.5km・定員500/400/300名・参加費18,000円（学割13,000円）を確認し修正。獲得標高は主催者サイトに記載が無いため従来値（約1,935m）を維持
- `info_urls`をGTWS本部サイトから主催者公式サイトの各ページ（大会概要・コースマップ・エントリー・FAQ）に差し替え、以後の自動クロールが同じ誤りを繰り返さないようにした
- `scripts/generate-seed-races.js` でシード再生成 → ローカル/stg/本番のD1すべてに反映・実機確認済み

## 2026-08-31 大会データ4件を新規追加（おきなわ・青梅・天草・横浜ノースドック）

ユーザー指定の4URLを調査し、いずれも未登録だったため新規登録。

- `src/data/races/okinawa-marathon-2027.json`（新規）: おきなわマラソン（2027-02-21、沖縄県総合運動公園、フル/10km、JAAF公認）。開催日は公式サイトのトップページに記載が無く、sportsentry.ne.jp・琉球新報等の複数ソースで裏付け
- `src/data/races/ohme-marathon-2027.json`（新規）: 青梅マラソン THE OHME 30&10km ROAD RACE（2027-02-21、東京都青梅市、第59回、JAAF公認）。市民優先・チャリティプレミアム・ふるさと納税・一般の4エントリー区分を記載
- `src/data/races/amakusa-marathon-2026.json`（新規）: 第21回天草マラソン大会（2026-11-15、熊本県天草市、ハーフ個人/団体・5km/3km）
- `src/data/races/yokohama-northdock-run-2026.json`（新規）: 横浜ノースドックラン2026（2026-11-07、神奈川県横浜市神奈川区、5km/10km/ハーフ〈5.275km×4周〉）
- `scripts/generate-seed-races.js` でシード再生成、`node scripts/validate-races.js`（エラー0件、127ファイル）、`pnpm run test:tools`（213件）パス、ローカルD1に反映確認

## 2026-09-01 松本マラソン（中止）の孤立データを削除

`matsumoto-marathon-2026` は2026-03-31のコミットでJSON削除時に本番DBの削除が漏れていた孤立データ（CLAUDE.md記載の既知事項）。ユーザーより「実際には大会が中止になった」との確認があり削除を実施。

- 対象は本番D1（`krote-run-db`）とローカルD1のみ（stgには元々存在せず対応不要）
- `races`本体および関連13テーブル（`race_categories`・`participation_gifts`等、`user_races`経由の子テーブル含む）から削除。`user_races`は0件（実ユーザーの参加予定登録なし）で影響なし
- 削除後、本番で `/ja/races/matsumoto-marathon-2026` が404になることを確認
- 一時SQL（`scripts/delete-matsumoto-marathon.sql`）は実行後に削除。ファイルベースのレースデータ（`src/data/races/`）には元々このIDのファイルが存在しないため、コード変更・PRは無し（DB操作のみ）

## 2026-09-02 calc-travel-times.js を Google Maps Routes API から OpenTripPlanner (OTP) に全面書き換え（Issue #82 一部）

GoogleのtransitモードはAPI経由で日本を対象外としているため使えないことが判明（Issue #82参照）。代わりにOTP（GraphQLサーバー、ローカルDocker等で使い捨て起動する想定）に問い合わせる実装に切り替えた。

- `scripts/calc-travel-times.js`: 全面書き換え。`buildRoutesApiUrl` 等のGoogle固有コードは削除
  - OTPの `plan` クエリ（`arriveBy: true` + `date`/`time`）で到着期限までに間に合う経路を問い合わせ、`itineraries` の最短 `duration`（秒）を分に変換
  - 到着期限は `src/lib/reception.ts` の `getArrivalDeadline()` と同等ロジックをJSに複製して算出（scripts/ はCommonJSでTSを直接requireできないため）。`start_time` 未整備で期限が計算できないレース、`start_lat`/`start_lng` 未設定のレースはスキップ
  - OTPが経路を見つけられない場合（`itineraries` 空・`plan` null・`errors` あり）は「不明」として扱い、該当レース×ハブの行を出力しない（誤った数値を出さない）
  - 出力先をレースJSON直接更新からSQLファイル生成に変更: `migrations/seed-travel-times.sql`（`race_travel_times` への `INSERT ... ON CONFLICT(race_id, hub_id) DO UPDATE` 形式）。DBには直接書き込まない
  - OTPサーバーURLは環境変数 `OTP_URL`（デフォルト `http://localhost:8080`）で設定可能
- `scripts/calc-travel-times.test.js`: TDDで先にRed → Green。`fetch` をモックしてOTPレスポンス形式（正常・経路なし・HTTPエラー・ハブ単位のエラー継続）と `getArrivalDeadline` の主要ケースをテスト
- `package.json` の `test:tools` に `scripts/calc-travel-times.test.js` を追加
- `pnpm run test:tools` 全249件パス確認
- 本Issueの残タスク（UI復元・`scripts/build-otp-graph.sh`・GitHub Actionsワークフロー）は未着手

## 2026-09-03 crawl実行時に会場座標の自動補完（ジオコーディング）を統合

これまで `pnpm run geocode:venues` は `crawl` とは独立した別コマンドで、実行を忘れがちだった（実際、#80/#81でスキーマ・ツールが揃って以降、一度も実行されておらず全127件中0件しか座標が入っていなかった）。crawlの一部として自動実行されるようにした。

- `scripts/geocode-venues.js`（変更）: `geocodeAll()` が `{ processed, skipped, failed }` の統計オブジェクトを返すよう変更（TDD: Red確認後に実装）
- `tools/crawl/index.js`（変更）: LLM抽出フェーズの後に `geocodeAll({ dryRun })` を呼び出すジオコーディングフェーズを追加。`summary.geocoded` として結果を保持し、最終サマリー出力にも件数を表示
- 既存の39件（`venue_address`はあるが座標未設定）に対して実際に実行し、全件座標を取得（エラー0件、日本国内bounding box範囲チェックも全件パス）。残り88件は`venue_address`自体が未取得のため、今後のcrawlで会場情報が抽出され次第、自動的に座標も埋まるようになる
- `migrations/seed-races-all.sql` を再生成し、ローカルD1に反映・件数確認（`start_lat IS NOT NULL` = 39件）

## 2026-09-06 calc-travel-times.js を OpenTripPlanner から NAVITIME API に全面書き換え（Issue #82 一部）

OTP + オープンデータ（ODPT等）による自前ホスト経路計算を検証したが、日本の主要鉄道（JR各社）のGTFSデータを無料で入手する手段が実質無いことが判明し断念（詳細: `docs/blog-transit-api-japan-investigation.md`）。代わりにNAVITIME API（`totalnavi`、RapidAPI経由）を採用する。経路計算自体をNAVITIME側で行うため、自前ホストのインフラ（OTPグラフビルド・GTFS収集）が丸ごと不要になった。

- OTPグラフビルドスクリプト・GitHub Actionsワークフローを追加していたPR #159はクローズ（マージせず破棄）
- `scripts/calc-travel-times.js`: OTP版から全面書き換え
  - NAVITIME `route_transit` エンドポイント（`https://navitime-route-totalnavi.p.rapidapi.com/route_transit`）に `start`/`goal`（`lat,lng`）・`goal_time`（到着期限、arrive-by相当）でGETリクエスト
  - レスポンスの `items[].summary.move.time`（分）から最短値を抽出。`items` が空・`summary.move.time` が無い場合は「不明」として扱い、該当レース×ハブの行を出力しない
  - 認証は `X-RapidAPI-Key` / `X-RapidAPI-Host` ヘッダー。環境変数 `RAPIDAPI_KEY`（未設定時はエラー終了）
  - 到着期限計算ロジック（`getArrivalDeadline`）・SQL生成（`migrations/seed-travel-times.sql` への出力、DB直接書き込みなし）は変更なし
- `scripts/calc-travel-times.test.js`: TDDで先にRed → Green。NAVITIMEレスポンス形式（正常・経路なし・HTTPエラー・ハブ単位のエラー継続・RapidAPIヘッダー）に合わせて全面書き換え
- `pnpm run test:tools` 全242件パス確認
- RapidAPIの`navitime-route-totalnavi`はNAVITIMEが公開する12種類のAPI（route-walk/route-car/route-bicycle/transport/reachable等）のうち、公共交通＋徒歩のドアtoドア経路検索に対応する唯一のもの。BASICプラン無料（500リクエスト/月）

## 2026-09-06 calc-travel-times.js のレート制限リトライ・ハング対策、および本番バッチ実行

実際のRAPIDAPI_KEYで全レース分（44件中、座標・スタート時刻とも整備済みの39件）をバッチ実行したところ2つの問題が発覚し、修正した上で再実行した。

- **レート制限（429）対応**: RapidAPI BASICプランの分間レート制限に、スロットリング無しの連続リクエストで抵触（312リクエスト中262件が429）。`fetchTravelMinutes` に429時は`sleepFn`で65秒待機してリトライする処理を追加（最大3回）。TDDでRed→Green
  - 429自体は月間クォータ（500件/月）を消費しないことをレスポンスヘッダー（`X-RateLimit-Requests-Remaining`）で確認
- **ハング対策**: `fetchTravelMinutes`の`AbortController`によるタイムアウト（30秒）が、`fetchFn()`が返った直後（レスポンスヘッダー受信時点）に`clearTimeout`されており、その後の`res.json()`（ボディ読み取り）には一切効いていなかったバグを発見。実際にバッチ実行中に1件のリクエストでボディ読み取りが無限にハングし、プロセスを手動で強制終了する事態が発生した。`clearTimeout`をレスポンスボディ読み取り完了後に移動し、タイムアウトがボディ読み取りにも及ぶよう修正。TDDでRed（ハングして`node --test`がタイムアウトすることを確認）→Green
- 上記バグにより最初の本番実行では全データを失う（`main()`が全レース処理完了後に一括でSQLファイル書き込みしていたため）。途中でハング・クラッシュしても収集済みデータを失わないよう、レース単位で `migrations/seed-travel-times.sql` に逐次追記（`fs.appendFileSync`）する方式に変更
- 修正後に再実行し、39レース×8ハブ＝312行すべて成功（エラー0件・経路不明0件）。`migrations/seed-travel-times.sql`を生成（未適用、レビュー待ち）
- 残り85件（129件中）は`start_lat`/`start_lng`未設定、または`categories[].start_time`未整備のためスキップ（会場情報のcrawl・ジオコーディングが進み次第、対象が増える）

## 2026-09-06 crawlで会場情報未設定レースを強制的にLLM抽出対象にする

会場座標が未設定の大会57件のうち55件（本番残数）は、実際には公式サイトのページ本文に会場情報が明記されているにもかかわらず、これまで一度もLLM抽出されていないことが判明。原因は`tools/crawl/index.js`の差分ゲート方式（ページのチェックサムが前回と一致すると無条件でLLM抽出をスキップする）にあり、`venue_name_ja`/`venue_address`等はIssue #80/81で後から追加されたフィールドのため、それ以前にチェックサムが確定済みの大会ページは、内容が変わらない限り永久にLLM抽出の対象から外れてしまっていた（実例: `abashiri-marathon-2026`の大会要項ページに「スタート（網走刑務所前）」と明記されているが、直近のクロールでもJSONが更新されていないことを確認）。

- `tools/crawl/index.js`: `isMissingCriticalFields(race)`を追加（`venue_name_ja`・`venue_address`が両方とも未設定かを判定する純粋関数、TDD）
- `run()`のクロールループで、対象レースが`isMissingCriticalFields`に該当する場合、ページが無変更（チェックサム一致）でもそのページのテキストをLLM抽出対象に強制的に含めるよう変更
- `crawlRace()`: これまで無変更時は`text`を破棄していたが、強制抽出で使うため常に保持するよう変更
- `summary.forced`を追加し、「無変更だが会場情報未設定のため強制抽出した」件数をサマリー出力に表示
- `pnpm run test:tools` 全219件パス
- 実際のクロール実行は`claude -p`呼び出し（課金対象）を伴うため未実施。次回の手動クロール実行時に効果を確認する
- 会場情報が既存の`info_urls`にも載っていないケース（`discoverInfoLinks()`のrun()統合）は別対応として保留

## 2026-09-12 crawlの抽出対象フィールドを棚卸しし、種目別start_time・エイドステーション・関門を追加

未実施レースのうち時間算出不可（座標・start_time未設定）な47件を調査したところ、`categories[].start_time`（種目別スタート時刻）は`tools/crawl/extractor.js`の`DIFF_FIELDS`に一度も含まれておらず、crawlが何度実行されても対象外だったことが判明。全フィールドを棚卸しし、以下を追加した。

- `categories`（種目別スタート時刻・定員・参加費）・`aid_stations`（エイドステーション）・`checkpoints`（関門）を`DIFF_FIELDS`に追加
- **`categories`は丸ごと上書きではなく専用マージ処理**: `mergeCategoryUpdates(existing, extracted)`を新設（TDD）。`distance_type`でマッチした種目の`start_time`/`capacity`/`entry_fee`のみ上書きし、`name_ja`・`eligibility_ja`等の手動キュレーション済みフィールドは保持する。同じ`distance_type`の種目が複数存在する場合は曖昧なためマージしない（安全側）。新種目の追加は非対応
  - 理由: `categories`を単純にDIFF_FIELDS化して丸ごと上書きすると、参加賞の複製バグ（PR #164）と同種の「サイレントなデータ消失」を招くため
- `aid_stations`・`checkpoints`は現状ほぼ空（129件中8件・5件）でキュレーション済みデータを壊すリスクが低いため、既存の複合フィールドと同じ丸ごと上書き方式のまま追加
- `buildExtractionPrompt`のプロンプト・出力スキーマ例を更新
- 対象外と判断したフィールド（理由）:
  - `course_gpx_file`: ファイル系データで、テキスト抽出とは異質。専用ツール（`course:generate`）が別途存在
  - `tags`・`edition`・`full_name_ja/en`: 年度切替は`createNewEditionFile`で別処理済み、`tags`はキュレーション性が高くLLM自動更新に不向き
  - `description_ja/en`: 優先度低（変化頻度が低く、文面の恣意的な書き換えリスクがある）
  - `gallery`・`hero_image_url`等: 画像系は完全手動管理
  - `course_highlights`: レース直下（過去の一括投入73件）と`categories[].course_highlights`（管理ツールの新仕様）に分裂している構造問題を発見。今回のcrawl拡張とは別にスキーマ統一を検討すべき（別Issue推奨、今回は対象外）
- `pnpm run test:tools` 全231件パス

## 2026-09-12 crawlが開催済み大会も無期限にチェック・更新し続けていた問題を修正

crawl対象107件（`getLatestFilesPerSeries`適用後）のうち22件が既に開催済みであることが判明。次年度ファイルが作られるまでは開催が終わった後もずっとcrawl・LLM抽出（`claude -p`呼び出し、課金対象）の対象に残り続ける仕様だった。

- 単純に開催済み大会を除外すると、次年度の情報に公式サイトが切り替わったこと（年度遷移）を検知できなくなるため、除外はせずページ取得・LLM抽出自体は継続する
- `isPastRace(race, now)`・`isEditionTransition(race, extracted)`を追加（TDD、純粋関数）
- `run()`のLLM抽出フェーズで、開催済みレース（`isPastRace`）かつ抽出結果が次年度への切り替わりでない（`isEditionTransition`が false）場合は、`applyAndSave`を呼ばず更新をスキップするよう変更。次年度への切り替わりを検出した場合（`isEditionTransition`が true）は従来通り`createNewEditionFile`のフローに進む
- `summary.skipped_past`を追加し、サマリー出力に件数を表示

## 2026-09-16 前泊判定の出発地設定を独立した`/settings`ページからマイページに統合

`/settings`（Issue #82で新設）と`/mypage`がナビ上で別項目として並立し、後者に既にアカウント・言語・テーマ等の個人設定が集約されているため、ユーザーから「最寄り駅設定は本来マイページにあるべき」との指摘を受け統合した。

- TDD: `src/app/[locale]/mypage/__tests__/page.test.tsx`を新規作成（`/settings`側のテストを移植）
- `mypage/page.tsx`に前泊設定セクション（出発地ハブ・最寄り駅・余裕時間・始発時刻、`useTravelSettings`使用）を追加
- `src/app/[locale]/settings/`（page.tsx・テスト）を削除
- `Header.tsx`のナビリンクから`/settings`を削除、`Footer.tsx`の同リンクは`/mypage`に差し替え
- `nav.settings`翻訳キー（ja/en）を削除（参照箇所が無くなったため）。`settings`名前空間（`settings.title`等、マイページの見出し等で使用）は維持
- `pnpm vitest run` 全815件パス、`pnpm run lint`・`pnpm run build`ともエラー0件
- `pnpm run test:tools` 全239件パス

## 2026-09-17 前泊設定UIの入力順序変更・ガイドページに計算方法解説・お知らせ追加

ユーザーから「余裕時間は最寄り駅→ハブ駅の移動時間なのか」との質問を受け、実装上は`offsetMinutes`が単なる固定バッファでしかなく最寄り駅→ハブ駅間の移動時間を一切考慮していないことが判明。設計をあらためる代わりに、入力順序と表現を変更してユーザーが手動でその分を含めて入力できるようにした。

- `mypage/page.tsx`前泊設定セクションの入力順序を「①最寄り駅 → ②始発時刻 → ③ハブ駅選択 → ④ハブ駅までの移動時間＋余裕時間（分）」に変更。④のラベルを「余裕時間（分）」から改名し、最寄り駅からハブ駅までの移動時間を含めて入力する旨の説明文を追加
  - `TravelSettings`型は`hubId`必須のため、①②はハブ未選択の間はローカルstate（下書き）に保持し、ハブ選択時にlocalStorageへ引き継ぐ実装（`draftNearestStation`/`draftFirstTrainTime`）。ハブを選ぶ前にページを離れると下書きは失われる制約は許容
  - クリアボタンはハブ選択（と④の値）のみ解除。クリア時に①②の現在値を下書きへコピーしてから消すことで、クリア後も入力欄の表示が飛ばないようにした
  - TDD: `mypage/__tests__/page.test.tsx`を新しい順序・ラベル・下書き挙動に合わせて全面書き換え（14件）
- `guide/page.tsx`（ja/en）に「前泊要否の判定方法」セクションを新設。①〜⑥のステップをTailwindのタイムライン風UI（`TimelineStep`/`TimelineArrow`）で図解し、必要出発時刻の計算式と「前日受付のみの大会は前泊必須」という例外を明記
- `src/data/announcements.json`に前泊判定・移動時間機能とマイページ統合についてのお知らせを1件追加（`2026-09-17-day-trip-status`）
- `pnpm vitest run` 全823件パス、`pnpm run lint`・`pnpm run build`ともエラー0件

## 2026-09-17 「今日の日付」がUTC基準でズレるバグをまとめて修正

stg実機確認で、追加したお知らせ（`2026-09-17`）が「2026年9月16日」と表示されていることに気づき調査。`new Date().toISOString().split('T')[0]`（UTC基準）で「今日」を求めている箇所が、JST 00:00〜08:59の9時間だけ前日の日付になってしまうバグと判明（Cloudflare Workersランタイムのデフォルトタイムゾーンが UTC のため）。同じパターンをコードベース全体から洗い出し、既存の正しい実装（`getTodayJST()` / `timeZone: 'Asia/Tokyo'`指定）に統一した。

- `src/app/[locale]/news/page.tsx`: `formatDate()`を`src/app/[locale]/news/format-date.ts`に切り出し、`toLocaleDateString`に`timeZone: 'Asia/Tokyo'`を明示（Next.jsのpage.tsxは`generateMetadata`等の決められたexport以外を許可しないため、page.tsxから直接exportするとビルドエラーになることが判明し別ファイル化）
  - TDD: `process.env.TZ = 'UTC'`でサーバーランタイムを再現し、修正前にRed（1日ズレる）→修正後にGreenを確認
- `src/app/[locale]/races/[id]/page.tsx`: 大会詳細ページの`today`（`isPast`/`isEntryOpen`/`isNotYetOpen`および「過去の大会」一覧の`isPastRace`の基準）を`getTodayJST()`に統一
- `src/lib/data.ts`: `getUpcomingRaces()`・`getOpenEntryRaces()`・`getSoonOpeningEntryRaces()`・`getOpenEntryCount()`のDBクエリで使う`today`を`getTodayJST()`に統一。`getSoonOpeningEntryRaces()`の`in30days`も`toLocaleDateString(..., { timeZone: 'Asia/Tokyo' })`に変更。特に`getOpenEntryRaces()`はJST朝9時まで「エントリー開始したばかりの大会が受付中に出てこない」「前日に締め切ったばかりの大会がまだ受付中に見える」という実害があった
- `src/components/home/HomeSections.tsx`: ホーム「受付中」「まもなく受付開始」セクションの期間判定を`getTodayJST()`に統一
- `src/components/races/RaceCard.tsx` / `RaceCardExp.tsx`: カード個別の「開催済み」バッジ判定を`getTodayJST()`に統一（一覧のフィルタリング`utils/filter.ts`は元々`getTodayJST()`を使っており正しかったため、修正前はフィルタとカード表示のバッジがJST朝9時まで矛盾しうる状態だった）
- 全箇所とも新規ロジックではなく既存のテスト済みユーティリティ（`getTodayJST()`、`utils.date.test.ts`でJST境界を含め検証済み）への置き換え
- `pnpm vitest run` 全825件パス、`pnpm run lint`・`pnpm run build`ともエラー0件

## 2026-09-17 開催日を過ぎた「参加予定」大会を自動で「参加済み（未記録）」に遷移

本番マイページで、開催日（2026-09-13）を過ぎた「富士山クライムラン」が「参加予定」のまま表示され続けている、とユーザーから指摘を受け調査。`UserRaceList.tsx`の「参加予定」/「参加済み」振り分けは`user_races.is_participated`フラグのみで判定しており、日付を一切見ていなかった（ユーザーが大会詳細ページで「＋参加済み」ボタンを押すまで、開催日がどれだけ過ぎても永遠に「参加予定」に残り続ける仕様）。ユーザーに3案（開催済み区分を新設／自動で参加済みにする／現状維持）を提示し、「自動で参加済みにする」を選択。

- `GET /api/user/races`（`src/app/api/user/races/route.ts`）: レスポンス生成前に、`is_planning && !is_participated`な行を対象に`races.date`を照会し、`race.date < getTodayJST()`なら`user_races.is_participated`をDB上でも`true`に更新してから返すよう変更
  - 表示側（`UserRaceList.tsx`）は無改修。既存の`is_participated`ベースの振り分けにそのまま追従し、「参加済み」区分内で`RaceResultSection`（結果記録UI）も自然に出るようになる
  - TDD: `route.test.ts`に3件追加（開催日超過で更新される／未来の日付では更新しない／既に`is_participated=true`の行はraces照会自体を発生させない）。`vi.useFakeTimers`で「今日」を固定し検証
- `pnpm vitest run` 全828件パス、`pnpm run lint`・`pnpm run build`ともエラー0件

## 2026-09-18 自動クロール実行・runnet週刊ガイドから新規大会3件追加・crawl抽出のスキーマ不整合バグを修正

`pnpm run crawl`を実行し、あわせてrunnet.jp週刊ガイド（`260918.html`掲載5大会）を確認。未登録だった3大会を新規追加した。

### crawl実行結果
- 変更検知147件（うちLLM更新26件）、開催済みのため更新スキップ1件（`mtfuji-climb-run-2026`）、次年度ファイル自動作成1件（`kitakyushu-marathon-2026` → `kitakyushu-marathon-2027`）
- エラー25件はいずれも対象サイト側のfetch失敗・404・空コンテンツ（`aotai.gr.jp`、`scsf.jp`、`tambasasayama-abc-marathon.jp`、`tokushima-marathon.jp`等）で本リポジトリ側の問題ではない。`tambasasayama-abc-marathon.jp`・`tokushima-marathon.jp`は全URLが404のためサイト構成が変わった可能性があり、次回要確認
- `tools/crawl/checksums.json`を更新

### crawl抽出のスキーマ不整合バグを修正（`tools/crawl/extractor.js`）
LLM更新で`checkpoints`（関門）・`aid_stations`（エイドステーション）が抽出された13件で`pnpm run db:seed-races:local`が`NOT NULL constraint failed: checkpoints.closing_time`で失敗。原因は`extractor.js`の抽出プロンプトが実際のRace型・DBスキーマと異なるフィールド名（`checkpoints[].cutoff_time`＋`name_ja`、`aid_stations[].water/sports_drink/food`＋`name_ja`）をLLMに指示していたため（PR #168で機能追加された際に見落とされていたバグ）。
- プロンプトを`checkpoints[].closing_time`／`aid_stations[].offerings_ja・offerings_en・is_featured`（`Checkpoint`/`AidStation`型と一致）に修正し、存在しない`name_ja`等は出力させないよう変更
- 今回のクロールで誤スキーマのまま書き込まれていた13ファイル（`abashiri-marathon-2026`、`fujisan-marathon-2026`、`ibusuki-nanohana-2027`、`mito-komon-manyu-marathon-2026`、`kagawa-marathon-2027`、`nagasaki-musicfes-marathon-2027`、`okayama-marathon-2026`、`saga-sakura-marathon-2027`、`saitama-marathon-2027`、`sapporo-marathon-2026`、`shonan-international-marathon-2026`、`tazawako-marathon-2026`、`kitakyushu-marathon-2027`、`fukui-sakura-marathon-2027`）を正しい形式に変換（関門名・エイド名`name_ja`は現行DBスキーマに保存先カラムがないため削除。水/スポーツドリンク/補食の真偽値は`offerings_ja`/`offerings_en`の説明文に変換、`is_featured`は補食提供ありを`true`とみなす簡易ヒューリスティックで補完）
- TDD: `tools/crawl/extractor.test.js`に`buildExtractionPrompt`がスキーマ一致フィールド名（`closing_time`/`offerings_ja`/`offerings_en`/`is_featured`）を指示し、廃止した`cutoff_time`を含まないことを確認する回帰テストを追加（Red→修正→Green）。既存の`buildDiff`テストも正しいフィールド名に更新

### runnet週刊ガイド起点の新規大会3件追加（`src/data/races/`）
`260918.html`掲載5大会のうち、勝田全国マラソン・ふくい桜マラソンは登録済み（`katsuta-marathon-2027`/`fukui-sakura-marathon-2027`）。以下3件は未登録のためライト版（`detail_level: "light"`）で新規追加:
- `tatsuno-umeshio-marathon-2027`: 第55回たつの市 梅と潮の香マラソン（2027-01-31・兵庫県たつの市）
- `moriya-half-marathon-2027`: 第43回守谷ハーフマラソン（2027-02-07・茨城県守谷市）
- `tsuno-osuzu-marathon-2027`: 第59回都農尾鈴マラソン（2027-02-11・宮崎県都農町）

いずれも公式サイト・runnet.jp大会詳細ページの公開情報から転記。`venue_address`からの座標補完（`scripts/geocode-venues.js`）はcrawl実行時に自動処理され3件とも成功。

### 検証
- `node scripts/validate-races.js`: エラー0件（警告8件、いずれも既存パターン`reception_type`関連）
- `node scripts/generate-seed-races.js`で`seed-races-all.sql`再生成 → `pnpm run db:seed-races:local`成功
- `pnpm run test:tools` 全273件パス、`pnpm vitest run` 全828件パス、`pnpm run lint`エラー0件（警告5件、いずれも既存）

## 2026-09-20 D1のrows_read削減（1日の無料枠90%到達への対応）

Cloudflareから「D1 rows_read が1日上限5,000,000の90%に到達」の通知。`wrangler d1 info` で実測すると本番DB（913 kB・133レース）で **rows_read_24h = 4,438,892 / read_queries_24h = 38,919**。アクセス量ではなく「1リクエストあたりの読み取り行数」が原因だった。

### 原因
`wrangler d1 insights krote-run-db --timePeriod=1d` の上位5クエリで約342万行を占有していた。

| クエリ | 実行回数/日 | 合計行数 | 1回あたり |
|---|---|---|---|
| `race_categories` 全件 + ORDER BY | 3,018 | 1,547,752 | 512 |
| `race_entry_periods` 全件 + ORDER BY | 1,727 | 863,104 | 499 |
| `participation_gifts` 全件 | 3,238 | 423,626 | 130 |
| `races` EXISTS(30日以内にエントリー開始) | 704 | 340,712 | 483 |
| `races` EXISTS(エントリー受付中) | 561 | 245,787 | 438 |

1. **子テーブルの全件スキャン** — `getUpcomingRaces` / `getOpenEntryRaces` / `getSoonOpeningEntryRaces` / `getSeriesRaces` は表示するのが6〜8件なのに、子テーブルをWHERE句なしで全件取得してJS側で`filter()`していた。
2. **ORDER BY による二重カウント** — `race_categories`は257行なのに1回あたり512行読まれていた。`sort_order`にインデックスが無く、D1はソート処理で走査した行も rows_read に計上するため実行数が2倍になる（実測: `SELECT * FROM race_categories ORDER BY sort_order` = 514行、`ORDER BY`なし = 257行）。
3. **generateMetadata とページ本体の二重取得** — レース詳細で `getRaceById()` が1表示あたり2回（18クエリ×2）走っていた。

### 対応（`src/lib/data.ts`）
- 一覧系4関数を「レース本体をSQLで`LIMIT`まで絞る → そのIDだけ`inArray`で子テーブルを引く」の2段構えに変更。`loadListRelatedRows()` / `assembleListRaces()` に共通化
- 全件取得する子テーブルクエリから`ORDER BY sort_order`を撤去し、`groupByRaceIdSorted()`でJS側整列に変更（`filter()`のO(n²)もMapのO(n)に改善）
- `getOpenEntryRaces` / `getSoonOpeningEntryRaces` / `getOpenEntryCount` に `date >= today` を追加（開催後にエントリー受付中はありえないため。本番DBで該当0件を確認済みで挙動不変、`races_date_idx`で走査開始位置が絞れる）
- `getSeriesRaces` は除外対象レースをSQL側（`ne`）で落とし、その子行を読まないよう変更
- `getRaces` / `getRaceById` / `getRaceIndexEntries` / `getPrefectures` / `getGiftCategories` / `getSeriesById` / `getSeriesRaces` / 一覧系3関数を React `cache()` でラップし、同一リクエスト内の重複呼び出しを解消
- サイトマップ用に `getRaceIndexEntries()`（`id`/`name_ja`/`name_en`/`date`のみ）を追加。`src/app/sitemap.ts` と `src/app/[locale]/sitemap/page.tsx` を `getRaces()` から切り替え
- `src/app/api/races/index/route.ts` の`race_categories`全件+ORDER BYも撤去しJS側整列に変更

### 効果（本番DBに対する実測値）

| 対象 | 変更前 | 変更後 |
|---|---|---|
| ホームページ1表示 | 約5,257行 | 約1,247行（-76%） |
| `race_categories` 全件 | 514行 | 257行 |
| `race_entry_periods` 全件 | 500行 | 250行 |
| `race_categories`（8レース分） | 514行 | 36行 |
| エントリー受付中クエリ | 431行 | 196行 |
| サイトマップ（races部分） | getRaces 約1,700行 | 133行 |
| レース詳細1表示 | `getRaceById`×2 | ×1 |

### TDD
- `src/lib/__tests__/fake-d1.ts` を追加。better-sqlite3 を D1Database インターフェースでラップし、drizzleスキーマからCREATE TABLEを生成して実SQLを実行しつつ発行クエリを記録するテスト用スタブ
- `src/lib/__tests__/data.queries.test.ts` を追加（19件）。「子テーブルを全件スキャンしない」「ORDER BYを発行しない」「LIMITを付ける」「sort_order昇順で組み立てる」「`getRaceById`の重複呼び出しが束ねられる」を記録済みSQLに対して検証（Red→実装→Green）
- `src/app/__tests__/sitemap.test.ts` を `getRaceIndexEntries` 前提に更新、`src/app/api/races/index/__tests__/route.test.ts` にORDER BY抑止とJS側整列のテストを追加

### 残課題（別PR）
- **ISRキャッシュ無効** — `open-next.config.ts` が `incrementalCache: "dummy"` のため全リクエストが毎回SSRしD1に到達する。R2 incremental cache への切り替えが次の大きな削減（別PRで対応）
- `race_entry_periods(start_date, end_date)` の複合インデックス追加でEXISTSクエリ（196行・343行）をさらに削減可能。スキーマ変更のため別対応
- `robots.txt` が未設置。ボット由来のレンダリングを抑える余地あり

### 検証
- `pnpm vitest run` 全849件パス、`pnpm run lint` エラー0件（警告5件、いずれも既存）、`next build --webpack` 成功


## 2026-09-20 重いページへのリンク先読みを停止（1ページビューあたりのレンダリング13回問題）

D1の消費源を特定するため本番のアクセスログを実測したところ、当初疑っていたボット流入ではなく **Next.js `<Link>` の先読み（prefetch）による増幅**が主因と判明した。

### 実測方法

```bash
npx wrangler pages deployment list --project-name krote-run
npx wrangler pages deployment tail <本番デプロイID> --project-name krote-run --format json
```

26分間で162リクエストを採取し、`cf-connecting-ip` ごとに「実ページ / プリフェッチ / 静的アセット / API」に分類した（分類スクリプトは使い捨てのため未コミット）。

| 送信元 | 件数 | 実ページ | プリフェッチ | 静的アセット |
|---|---|---|---|---|
| JP / AS2516 KDDI（Edge/Win） | 81 | 1 | 25 | 53 |
| BE / AS5432 Proximus（Chrome/Android） | 57 | 1 | 13 | 42 |
| US / AS714 Apple（Safari/Mac） | 14 | 1 | 0 | 13 |
| bingbot / ClaudeBot / Baiduspider | 10 | 6 | 0 | 3 |

- **ボットは全体の6%**（1日換算で約550件）。`robots.txt` の優先度は低い
- 人間が実際に開いたページ3枚に対し、サーバーサイドレンダリングは41回（実ページ3 + プリフェッチ38）＝**1ページビューあたり約13回**
- プリフェッチ先にヘッダー・フッターのナビリンク全12ページが含まれ、そのうち `/races` と `/calendar` は `getRaces()` で全レースを取得するため1ページビューあたり約3,400行を消費していた

判別の決め手は3つ。`cf.asOrganization`（UAは詐称できるがネットワークの出自は出る）、`next-router-prefetch: 1` ヘッダ（これを分けないと「1人が81回アクセスしている」としか見えない）、IPごとの時間幅（32秒に81件なら人間の1ページ表示、274秒に3件ならクローラー巡回）。

なお `wrangler pages deployment tail` は非対話環境ではデプロイIDの明示が必須で、出力はバッファされるため採取中は0件に見える点に注意。

### 対応

- **`src/lib/nav-prefetch.ts` を追加** — `linkPrefetch(href)` が `/races` `/calendar` に対してのみ `false` を返し、それ以外は `undefined`（Next.js の既定）を返す。対象パスを1か所にまとめ、理由をコメントで残した
- **`src/components/layout/Header.tsx`** — デスクトップナビ・モバイルナビの `NAV_LINKS` に加え、言語切替リンク（`href={pathname}`）にも適用。現在地が重いページのとき、反対ロケール版を先読みするのを止める
- **`src/components/layout/Footer.tsx`** — `/races` 4箇所（大会一覧・地域から・距離から・季節から）と `/calendar` 1箇所に適用

軽いページ（`/news` `/guide` `/about` `/terms` `/privacy` `/contact` `/sitemap` `/mypage`）はD1をほとんど使わないため、体感速度を優先して先読みを維持した。

### TDD

- `src/lib/__tests__/nav-prefetch.test.ts`（5件）— 重いページは `false`、軽いページとレース詳細は `undefined`、対象は2パスのみ
- `src/components/__tests__/Header.test.tsx` / `Footer.test.tsx` — `@/i18n/navigation` の Link モックを `data-prefetch` 属性を書き出す形に変更し、href 基準で「重いページは `false` / 軽いページは `auto`」を検証（Red→実装→Green）
  - Red の段階で言語切替リンクの漏れを検出できた（`usePathname` のモックが `/races` を返すため）

### 検証
- `pnpm vitest run` 全871件パス、`pnpm run lint` エラー0件（警告5件、いずれも既存）、`next build --webpack` 成功

### 補足: ブログ下書き

一連の経緯を `docs/blog-d1-rows-read-1-cause.md`（前編・原因究明）と `docs/blog-d1-rows-read-2-cache.md`（後編・キャッシュ＋この先読みの発見）にまとめた。既存の `docs/blog-transit-api-japan-investigation.md` と同じく公開前の下書き。
=======
## 2026-09-20 インクリメンタルキャッシュを有効化しD1アクセスを排除

前項（rows_read削減）の残課題だった「キャッシュが完全に無効」への対応。`open-next.config.ts` が `incrementalCache: "dummy"` のため、全リクエストが毎回SSRしてD1に到達していた。

### 方針: ページ単位ISRではなくデータ単位キャッシュ

事前調査の結果、ページ単位のISR（`export const revalidate`）は採用できないと判断した。

- `revalidate` を付けるとNext.jsがビルド時プリレンダリングを試みるが、`getCloudflareContext()` はCloudflareバインディングが未初期化のビルド時には失敗する
- `getCloudflareContext({ async: true })` はSSG中でもwrangler経由で解決できるが、参照先が**ローカルD1**になり本番と異なるデータがプリレンダリング結果に焼き込まれる
- なお認証はISRの妨げにならない（`Header.tsx` はClient Componentで `useSession()` によるクライアント取得のため、HTMLは全ユーザー共通）

代わりにページは動的のまま、`unstable_cache` でデータ取得だけをキャッシュする方式を採った。ビルド時にD1を触らないため上記の問題を回避しつつ、rows_read は狙い通り消える。Workersリクエスト数は削減されないが、1日約4,000件で無料枠10万件に対し余裕がある。

### 変更内容

- **`open-next.config.ts`** — `incrementalCache` を `withRegionalCache(r2IncrementalCache, { mode: "short-lived" })` に変更。`withRegionalCache` は各データセンターのCache APIを前段に挟むラッパーで、R2へのアクセス回数自体も抑える。`tagCache` / `queue` はISRを使わないため "dummy" のまま
- **R2バケット** — `krote-run-cache`（本番）/ `krote-run-cache-stg`（stg）を新規作成。公開アセット用の `krote-run-assets` とは分離。`wrangler.jsonc` の本番・preview両方に `NEXT_INC_CACHE_R2_BUCKET` としてバインド（このバインディング名は `@opennextjs/cloudflare` 側の固定値）
- **`src/lib/data.ts`** — 読み取り系を `cache(unstable_cache(...))` の二段構成に変更。React cache がリクエスト内重複を、unstable_cache がリクエスト間を担当。TTLは1時間
  - `getTodayJST()` を使う4関数（`getUpcomingRaces` / `getOpenEntryRaces` / `getSoonOpeningEntryRaces` / `getOpenEntryCount`）は、JST日付を**キャッシュ対象関数の引数として渡す**。`unstable_cache` は引数をキャッシュキーに含めるため、日付が変われば自動的に別エントリになる。これをやらないと日付境界をまたいで古い「今日」で判定した結果が残り続ける
  - `getRaceGearStats` は**キャッシュしない**（ユーザーが装備を公開した直後に反映されなくなるため）。`getAdminRaces` も同様
- **`src/lib/utils/date.ts`** — `addDaysJST()` を追加。`getSoonOpeningEntryRaces` の「30日後」を現在時刻ではなく引数の日付から算出し、キャッシュキーと整合させるため

デプロイすると `OPEN_NEXT_BUILD_ID` が変わりキャッシュキーごと入れ替わるため、レースデータ更新（クロール→JSONコミット→デプロイ）は即座に反映される。TTLが効くのはデプロイを伴わず `db:seed-races:remote` だけ実行した場合のみ。

### stg環境での実測

`pnpm run cf:deploy:stg` 相当でデプロイし、`wrangler d1 info krote-run-stg-db` の `rows_read_24h` の増分を計測。

| 操作 | D1 rows_read 増分 | D1 クエリ増分 |
|---|---|---|
| ホームページ × 10回（1回目） | 1,251 | 17 |
| ホームページ × 10回（2回目、数分後） | **0** | **0** |
| レース詳細 3種 × 3回（計9回） | 552 | 89 |

- ホーム10回で1回分のレンダリング相当（約1,250行 / 17クエリ）しか読んでいない
- 数分あけた2回目の10回はD1アクセスが完全にゼロ
- レース詳細は3種類とも初回のみ読み、2回目以降はゼロ（3種×約184行 = 552行）

`withRegionalCache` の `short-lived` は取得後最大1分の再利用なので、数分あけても0だったことはR2側のストアから返っていることを示す。なお `wrangler r2 bucket info` の `object_count` はプローブ用オブジェクトを投入した直後でも0のままで、この指標は遅延反映のため書き込み確認には使えない。

### TDD

- `src/lib/__tests__/data.queries.test.ts` に `next/cache` の `unstable_cache` をメモ化スタブに差し替えるモックを追加し、リクエスト間キャッシュのテスト7件を追加（Red→実装→Green）
  - 「2回目のリクエストでD1に到達しない」（`getRaces` / `getRaceById`）
  - 「別IDならキャッシュを共有しない」
  - 「同じJST日付のうちはキャッシュから返す」
  - 「JST日付が変わると再取得する」（`getUpcomingRaces` / `getOpenEntryRaces` / `getSoonOpeningEntryRaces` / `getOpenEntryCount`）
- `src/lib/__tests__/utils.date.test.ts` に `addDaysJST` のテスト5件を追加（月またぎ・うるう年・現在時刻非依存）

### 残課題

- `race_entry_periods(start_date, end_date)` の複合インデックス追加でEXISTSクエリをさらに削減可能。スキーマ変更のため別対応
- `robots.txt` が未設置。ボット由来のレンダリング自体を抑える余地あり（Workersリクエスト数の削減にもなる）
- キャッシュヒット率をさらに上げるなら `withRegionalCache` を `long-lived` に変更する選択肢がある。R2アクセスは減るがリージョン間で最大30分の不整合が出るため、現状は `short-lived` で様子を見る

### 検証
- `pnpm vitest run` 全862件パス、`pnpm run lint` エラー0件（警告5件、いずれも既存）、`node scripts/cf-build.js`（OpenNextビルド）成功
- ビルド成果物 `.open-next/server-functions/default/handler.mjs` に `cf-r2-incremental-cache` / `NEXT_INC_CACHE_R2_BUCKET` / `RegionalCache` が含まれることを確認

## 2026-09-20 先読み停止の漏れを修正（ヘッダー・フッター以外のリンク12箇所）

本番デプロイ後にブラウザの実リクエストを確認したところ、`/ja/calendar` の先読みは止まっていたが **`/ja/races` は依然として先読みされていた**。前回の修正でヘッダー・フッターしか見ておらず、トップページの「大会一覧へ」など他の箇所が漏れていた。

### 漏れていた箇所（12リンク）

| ファイル | 対象 |
|---|---|
| `src/app/[locale]/page.tsx` | `/races`（ヒーローのCTA） |
| `src/components/home/HomeRaceSection.tsx` | `/races`（セクションの「すべて見る」） |
| `src/components/home/HomeSections.tsx` | `/races` × 3 |
| `src/app/[locale]/about/page.tsx` | `/races` |
| `src/app/[locale]/guide/page.tsx` | `/races` × 2 |
| `src/app/[locale]/visitor/page.tsx` | `/races` × 2、`/calendar` × 2 |

### 再発防止

`src/lib/__tests__/nav-prefetch.test.ts` に**ソース走査によるリポジトリ全体の不変条件テスト**を追加した。`src/` 配下の `.tsx` から `<Link>` の開始タグを抽出し、`href="/races"` / `href="/calendar"` を持つものに `prefetch` 指定が無ければ失敗する。

- アロー関数の `=>` が属性の走査を壊すため、`=>` を退避してから `<Link ...>` を切り出している
- 走査対象が0件でも素通りしないよう、ファイル数自体も検証している（実装中に `\b` がバックスペース文字になり検出漏れが起きたため）

### 検証
- `pnpm vitest run` 全872件パス、`pnpm run lint` エラー0件（警告5件、いずれも既存）、`next build --webpack` 成功

### 残課題: トップページのレースカードの先読み

ブラウザで確認したところ、トップページは**表示中のレースカード全件の詳細ページを先読み**している（1カードあたり2リクエスト、計30件程度）。これはナビゲーションリンクとは別系統で、レースカードのクリックが主要導線であるため先読みの価値も高い。インクリメンタルキャッシュが入った今はD1への影響が限定的なため、今回は手を入れていない。Workersリクエスト数を詰める段で再検討する。

## 2026-09-20 アナリティクスの計測漏れを修正（SPA遷移・同意状態）

「GA4のアクセス数が実感と合わない」という指摘を受け、本番のブラウザで実測して原因を特定した。

### 実測でわかった問題

**1. サイト内回遊が一切計測されていない（最大の問題）**

`/ja` から「お知らせ」をクリックしてクライアントサイド遷移した直後の状態:

```
現在のURL: /ja/news
計測ビーコン数: 1
ビーコンのdl: ["https://hashiru.run/ja"]   ← トップのまま
```

`gtag('config')` は初回ロード時に1回走るだけで、App Router のクライアント遷移では `page_view` が送られない。1セッションで10ページ見ても最初の1ページしか記録されていなかった。

**2. 同意したページビューが「拒否」状態で送られる**

初回ロードのビーコンのパラメータ:

| ビーコン | イベント | 同意状態 |
|---|---|---|
| 1本目 | `page_view` | `gcs=G100`（拒否） |
| 2本目 | `user_engagement` | `gcs=G101`（許可） |

`page_view` はページ読み込み直後に飛ぶが、同意状態の復元を `CookieConsentBanner` の `useEffect` で行っていたため間に合っていなかった。しかも問題1により2ページ目以降の `page_view` が存在しないので、許可状態の `page_view` が1本も発生しない。

同意拒否状態のpingはCookieを持たないため、GA4側では行動モデリングの材料としてしか扱われない。モデリングの適用にはデータ量の閾値が必要で、この規模のサイトではレポートに反映されないか、反映されても毎回別ユーザー扱いになる。

### 対応

- **`src/components/analytics/PageViewTracker.tsx` を追加** — `usePathname()`（next/navigation。ロケールを含む実URLが要るので next-intl 版ではない）の変化を見て `page_view` を送るClient Component。`gtag('config', ..., { send_page_view: false })` と組み合わせ、初回もSPA遷移もここから送る
- **`src/lib/analytics.ts` を追加** — GA4測定ID、同意初期化スクリプト、Cloudflare ビーコントークンの解決をまとめた
- **同意状態の復元を GA 初期化スクリプトに移動** — `localStorage` をスクリプト先頭で読み、`consent default` の時点で granted/denied を決める。同意済みの再訪問者は**最初の page_view から granted** になる。`CookieConsentBanner` の復元用 `useEffect` は不要になったので削除
- **Cloudflare Web Analytics のビーコンを追加** — Cookieを使わず個人を識別しないため同意バナーの制約を受けず、全訪問者の素のアクセス数を把握できる。GA4（同意した人のイベント分析）との二本立て

### Cloudflare Web Analytics の有効化手順（未完了）

ビーコンは `CF_BEACON_TOKEN` が設定されている環境でのみ出力される。未設定なら何も描画しないため、設定前にデプロイしても影響はない。

1. Cloudflareダッシュボード → Analytics & Logs → Web Analytics → サイトを追加し、`hashiru.run` のビーコントークンを取得
2. Pagesダッシュボード → Settings → Environment variables で `CF_BEACON_TOKEN` を **Production** と **Preview** の両方に設定
3. 再デプロイ（Pagesの環境変数は既存デプロイには反映されないため）

### TDD

- `src/lib/__tests__/analytics.test.ts`（11件）— GA初期化スクリプトを `window.eval` で実際に評価し、未同意/同意済み/拒否済みで `analytics_storage` が正しく決まること、`consent default → js → config` の順に積まれること（順序が逆だと同意前に計測される）、localStorage が使えない環境でも例外を投げないこと、`gtag` がグローバルに定義されることを検証。ビーコントークンの解決も
  - 当初 `new Function` で評価していたが、それだと `function gtag(){}` がグローバルにならず本番と挙動が違うため `window.eval` に変更した
- `src/components/analytics/__tests__/PageViewTracker.test.tsx`（6件）— 着地ページでは送らない、遷移で送る、URL・タイトルの付与、連続遷移、同一パスでの重複送信なし、`gtag` 未定義でも落ちない
- `CookieConsentBanner.test.tsx`（12件）— 「同意済みの再訪問では consent update を呼ばない」と、**`hydrateRoot` で実際にハイドレーションして `onRecoverableError` が呼ばれないこと**を追加（Red→修正→Green）

### 検証
- `pnpm vitest run` 全892件パス、`pnpm run lint` エラー0件（警告5件、いずれも既存）、`next build --webpack` 成功
- `next dev`（middleware一時退避）でエラーオーバーレイが出ないことを確認

### あわせて修正: 全ページで出ていたハイドレーションエラー（React error #418）

同じレイアウトを触るため同時に対応した。`next dev` は既知の middleware 問題（`ReferenceError: self is not defined`）で全ルート500になるので、`src/middleware.ts` を一時退避して開発サーバーを起動し、Next.js のエラーオーバーレイから発生源を特定した。原因は2つ。

**1. `<Script strategy="beforeInteractive">` にインラインの children を渡していた**

```
src/app/[locale]/layout.tsx (50:9) @ LocaleLayout
> 50 |  <Script id="consent-init" strategy="beforeInteractive">{`
```

`beforeInteractive` はSSRのHTMLに `<script>` を出力するが、React 19 はコンポーネントが描画する `<script>` を許容しない（`Encountered a script tag while rendering React component`）。`<head>` に素の `<script dangerouslySetInnerHTML>` として置き直しても、外部ファイル化して `beforeInteractive` + `src` にしても解消しなかった。

最終的に **`beforeInteractive` の使用自体をやめ、`afterInteractive` のインラインスクリプト1本に集約**した。`afterInteractive` はクライアント側で注入されるためSSRのHTMLに現れず、この問題が起きない。同意の既定値・`js`・`config` を1つのスクリプトで順に積むので、順序も保証される。

副作用として gtag.js の読み込みがハイドレーション後になるため、**着地ページの page_view は `config` に送らせ、`PageViewTracker` は2ページ目以降だけを送る**設計にした（初回も送ると二重計上になる）。

**2. `CookieConsentBanner` が `useState` の初期化関数で `localStorage` を読んでいた**

```
src/components/analytics/CookieConsentBanner.tsx (43:5) @ CookieConsentBanner
Client: <div className="fixed bottom-0 ..."> / Server: (なし)
```

サーバーは非表示、クライアントは表示で初期描画が食い違っていた。`useEffect` で `setState` する形に直すと今度は ESLint の「Calling setState synchronously within an effect can trigger cascading renders」に引っかかったため、この用途に適した **`useSyncExternalStore`**（サーバー用スナップショットを別に渡せる）に置き換えた。

修正後、`next dev` のエラーオーバーレイが消えることを確認済み。

### 残課題

- 同意を「拒否」した場合に `consent update` で明示的に denied を送っていない（初期値のままなので動作は同じだが意図が読みにくい）
- サーバー側での実ページビュー計測（プリフェッチを除外した分類）は未着手
- 初回訪問でその場で同意した人の1ページ目は依然 denied で記録される（同意を押す前に `page_view` が飛ぶため）。再送すると二重計上になるのであえて送っていない

## 2026-09-23 レース詳細ページのイベント構造化データを修正（Search Console 指摘対応）

Search Console から「イベントの構造化データ」で重大ではない問題（`offers` / `image` / `performer` / `organizer` / `endDate` が欠落）の通知を受けて対応。

### 原因

`src/app/[locale]/races/[id]/page.tsx` の JSON-LD（`SportsEvent`）が `name` / `description` / `startDate` / `url` / `eventStatus` / `location` の6項目のみだった。

### 修正

- `src/lib/structured-data.ts` を新設し、JSON-LD の組み立てを純粋関数 `buildRaceJsonLd()` に切り出し（テスト: `src/lib/__tests__/structured-data.test.ts`）
  - `offers`: カテゴリごとの `Offer`（料金はカテゴリ料金→共通料金の順、`JPY`、エントリーリンク→公式サイトの順で `url`、`validFrom`、受付状況から `availability` = InStock / PreOrder / SoldOut）。料金不明でも url・availability のみの `Offer` を1件出す
  - `image`: `hero_image_url` とギャラリー画像（絶対URL化）。なければサイト共通画像 `public/og-default.png`
  - `startDate` / `endDate`: 全カテゴリの最早スタート時刻〜最遅の制限時間終了を JST（`+09:00`）で出力。日付またぎ対応。時刻不明なら日付のみ
  - `organizer`: 大会名＋公式サイト（主催者フィールドがDBにないため）
  - `location`: 会場名・住所（`venue_address`）・都道府県・市区町村・`geo`（`start_lat`/`start_lng`）を追加
  - `eventAttendanceMode`: `OfflineEventAttendanceMode` を追加
- 再点検で見つかった既存の誤りも修正
  - 開催済み大会の `eventStatus` が `EventPostponed`（延期）になっていた → 常に `EventScheduled`
  - `url` が公式サイトを指していた → 自サイトの詳細ページURL
- サイト全体に OG 画像が1枚もなかったため `src/app/[locale]/opengraph-image.png`（＋alt）を追加し、全ページで `og:image` が出るようにした

### 対応しなかったもの

- `performer`: マラソン大会に該当する出演者がおらず、架空の値を入れる方が不正確なため省略（Search Console の警告は残る）
=======
## 2026-09-21 移動時間シード（race_travel_times）を stg・本番へ適用（Issue #82）

Issue #82 の Close 可否を確認したところ、前泊判定のロジック・UI・計算スクリプト（NAVITIME版、PR #162）は揃っていたが、**本番D1の `race_travel_times` が0件**で、本番ではどの大会にも前泊判定が出ていなかった。生成済みの `migrations/seed-travel-times.sql`（2026-09-06生成）が未適用だったため。お知らせでは機能を告知済みだった。

### 適用前の確認
- 文はすべて `INSERT ... ON CONFLICT(race_id, hub_id) DO UPDATE`（冪等なUPSERT、削除・スキーマ変更なし）。39大会 × 8ハブ = 312件
- 参照する39大会がstg・本番とも全件 `races` に存在することを確認（外部キー違反なし）
- stg に先に適用し、値の妥当性を確認: 欠損・0以下なし、最小10分〜最大862分、平均321分
- 受け入れ条件の4大会を判定ルールに当てはめて確認

| 大会 | データ | 判定 |
|---|---|---|
| 神戸マラソン | 前日受付のみ | 前泊必須（前日受付のみ） |
| 板橋Cityマラソン × 東京 | 53分・スタート9:00 | 7:37出発で間に合う → 前泊不要 |
| 伊豆大島 × 東京 | 555分・前日/当日両方受付 | 前泊推奨（当日朝に着く手段が夜行船のみ。値は妥当） |
| 北海道マラソン × 東京 | 前日受付のみ | 前泊必須（前日受付のみ）※受け入れ条件の文言「前泊推奨（間に合わない）」と理由表示は異なるが結論は同じ |

### 適用
```bash
npx wrangler d1 execute krote-run-stg-db --remote --file=./migrations/seed-travel-times.sql
npx wrangler d1 execute krote-run-db --remote --file=./migrations/seed-travel-times.sql
```
両環境とも312件（39大会・8ハブ）になったことを確認。

### 注意
- レースデータは `unstable_cache`（TTL 1時間）でキャッシュしているため、画面への反映は最大1時間遅れる（再デプロイすれば即時）
- 移動時間があるのは133大会中39大会のみ（座標のある大会は61件）。残りは別途計算が必要
- 一部の値は体感より長め（例: 東京→坂東市245分、大阪→甲賀市土山273分）。到着期限から逆算した経路のため待ち時間を含むと考えられるが、個別の検証はしていない

## 2026-09-23 OG画像のメタデータを修正（構造化データ対応のフォローアップ）

前項の対応を本番デプロイ後に確認したところ、OG画像に2つの不具合があった。

### 問題

1. **og:image のURLが `/-/opengraph-image.png` になっていた** — 動的セグメント `[locale]` に Next.js のファイル規約（`opengraph-image.png`）を置いたため。画像自体は200で返るがURLが不正
2. **一部ページで og:image が出ていなかった** — `generateMetadata` で `openGraph` を丸ごと定義しているページ（レース一覧・お知らせ・レース詳細）がレイアウト側の画像を上書きしていた

### 修正

- ファイル規約の `src/app/[locale]/opengraph-image.png` を削除し、`openGraph.images` に絶対URL（`https://hashiru.run/og-default.png`）を明示する方式に変更
- `src/lib/seo.ts` を新設（`SITE_ORIGIN` / `OG_IMAGE` / `getRaceImageUrls()` / `buildRaceMetadata()`）。`structured-data.ts` も共通化した定数・関数を使うように整理
- レース詳細の `generateMetadata` を `buildRaceMetadata()` に置き換え、大会固有の画像があればそちらを優先するようにした
- `twitter.card` を `summary` から `summary_large_image` に変更（1200x630の画像に合わせる）
- JSON-LD で `description` が空文字の場合は項目自体を出さないようにした（説明未設定の大会が ja 10件・en 19件ある）
- テスト追加: `src/lib/__tests__/seo.test.ts`、`src/app/[locale]/races/__tests__/page.metadata.test.ts`、お知らせページのメタデータテストに og:image のアサーションを追加

## 2026-09-25 大会一覧の検索操作による Worker リソース上限超過（Error 1102）を修正

本番で Error 1102（Worker exceeded resource limits）が発生し、サイト全体が 503 になった。大会名での検索を続けると出やすいという報告をもとに調査した。

### 原因

本番で実測したところ、大会一覧で5文字入力するだけで **RSC リクエストが21件**発生していた（うち12件が大会詳細ページの先読み）。要因は2つ。

1. **1文字ごとにサーバーへ問い合わせていた** — 検索欄は1文字ごとに `onChange` を呼び（`RaceFilter.tsx`）、`router.replace()` で URL を書き換えていた（`RaceList.tsx`）。App Router ではクエリが変わるたびに RSC リクエストが飛び、動的レンダリングの大会一覧（HTML 約1MB・133大会）がサーバーで毎回描画される
2. **表示中の大会カードがすべて先読みされていた** — `RaceCard` / `RaceCardExp` のリンクに `prefetch` 指定がなく、Next.js の既定で画面内カードの詳細ページを先読みしていた。詳細ページも動的レンダリングで D1 に複数クエリを投げる。RSC のトークンが遷移ごとに変わるため、同じカードが何度も先読みし直されていた

`nav-prefetch.ts` でヘッダー・フッターのリンクについては対策済みだったが、大会カードのリンクが漏れていた。

### 修正

- `RaceCard.tsx` / `RaceCardExp.tsx` の詳細ページへのリンクに `prefetch={false}` を指定
- `RaceList.tsx` の URL 同期を `router.replace()` から `window.history.replaceState()` に変更。絞り込みは元々すべてクライアント側で完結しているため、サーバーへの問い合わせは不要。URL の共有とリロード時の復元は従来どおり動く
- テスト追加: `src/components/__tests__/RaceCard.prefetch.test.tsx`、`src/components/__tests__/RaceList.urlsync.test.tsx`

### 復旧の経緯と残課題

- 障害時は再デプロイで復旧した。Cloudflare Pages はデプロイごとに別の Worker スクリプトになるため上限がリセットされる。あくまで対症療法
- 一覧・カレンダーページの1回あたりの SSR コスト（HTML 1MB超）は重いままで、変更前のデプロイでも並行アクセス時に散発的な503が出ていた。SSR コスト自体の削減は別タスクとする
- **本番環境に負荷試験をかけない**。今回の調査で本番に負荷をかけ、障害を悪化させた。検証は stg 環境で行う

## 2026-09-26 説明文が未入力の大会向けにフォールバック文を生成

Search Console から4件の構造化データの指摘（`description` / `offers` 内の `price`・`priceCurrency`・`validFrom` の欠落）を受けて調査した。

### 原因

いずれもコードの不具合ではなくデータの欠落。前回 `offers` と `description` を出力するようにしたことで、値が埋まっていない大会が可視化された。

| 指摘 | 原因 | 該当 |
|---|---|---|
| `description` がない | `description_ja` / `description_en` が空 | ja 10件・en 13件 |
| `validFrom` がない | `entry_start_date` が null | 8件 |
| `price` / `priceCurrency` がない | 参加費がどこにも入っていない | 12件 |

重複を除くと27大会。`entry_periods` 側にも開始日・参加費は入っていないため（該当0件）、コード側のフォールバックでは埋められない。

### 対応

`description` のみコードで補った。`src/lib/race-description.ts` の `getRaceDescriptionOrFallback()` で、説明文が空の場合に既存データ（開催日・開催地・距離種別・コース認定）から事実だけの文を組み立てる。JSON-LD（`structured-data.ts`）とページの metadata（`seo.ts`）の両方で使う。ページ本文の表示は変えていない。

生成例:
```
2026年10月4日に北海道札幌市南区で開催されるハーフマラソン・10kmの大会「札幌マラソン」。JAAF公認コース。
```

実データで確認して次の揺れに対処した。

- 市区町村の値に都道府県名が含まれるもの（「北海道網走市」）があり、「北海道北海道網走市」になっていた → 重複を除去
- `distance_type` が `other` のとき「その他の大会」という無意味な文になっていた → `other` は距離の記述から除外
- `name_en` や `city_en` の前後の空白で二重スペースになっていた → trim

### 残課題

- `price` / `validFrom` はデータがないと埋まらないため、27大会のデータ補完を Issue 化した
- `city_ja` に住所や会場名が入っている大会がある（「笠間市笠間2345番地」「DI STADIUM（美原公園陸上競技場）」）。データ補完の Issue に含めた

## 2026-09-27 一覧・カレンダーのRSCペイロードを削減（Issue #184）

Error 1102（Worker のリソース上限超過）の再発余地を減らすため、一覧・カレンダーページの1回あたりのレンダリングコストを下げた。

### 原因

一覧・カレンダーは Client Component に大会データを渡すため、`Race` をそのまま渡すと全フィールドが RSC ペイロードとして HTML に直列化されていた。本番の実測で `/ja/races` は HTML 約1.0MB のうち **590KB（64%）が大会データ**だった。`reception_sessions` のように一覧で参照しない項目や、表示しない側の言語のテキストまで送っていた。

一覧が実際に使うフィールドは、`filterRaces`/`sortRaces` が11、`RaceCard` が15、`RaceCardExp` が11、`CalendarView` は7だけだった。

### 対応

- `src/lib/race-list-item.ts` を新設。`RaceListItem` 型と `toRaceListItem(race, locale)` を定義し、Server Component 側で射影してから Client Component に渡す
  - 一覧で使わない子テーブル（`aid_stations` / `checkpoints` / `nearby_spots` / `weather_history` / `access_points` / `gallery` / `voices` / `time_buckets` / `result`）を落とす
  - 市区町村・説明文・コースの見どころはロケール解決済みの単一値にする（表示しない言語のテキストを送らない）
  - 説明文はカード表示に必要な長さ（80文字）に切り詰める
  - 参加賞・完走賞は絞り込みに使うカテゴリIDの配列にまとめる
  - `categories` / `entry_periods` / `reception_sessions` / `travel_times` は使う項目だけに絞る
- 共通ヘルパーを構造的な型に広げ、`Race` と `RaceListItem` の両方から呼べるようにした
  - `getRaceStatus` → `RaceStatusInput`、`calcDayTripStatus` / `canReceiveOnRaceDay` / `getArrivalDeadline` → `ReceptionInput`（`types.ts` に追加）
  - `getMainCategory` / `getCategoryLabel` / `getRaceName` は `Pick<...>` ベースに変更
- `filterRaces` / `sortRaces` / `sortRacesByDate` は `RaceListItem[]` を扱うようにした
- 一覧・カレンダー・ホームの各ページで `toRaceListItem()` を通してから渡すようにした
- テスト用に `makeRaceListItem()` を追加し、コンポーネント・フィルタのテストを移行

### 効果（stg と本番の実測比較）

| ページ | HTML全体 | RSCデータ |
|---|---|---|
| `/ja/races` | 920KB → 533KB（42%減） | 591KB → 208KB（65%減） |
| `/ja/calendar` | 973KB → 468KB（52%減） | 585KB → 202KB（65%減） |

### 補足

- Issue #184 の「キャッシュ戦略の見直し」は調査の結果すでに対応済みだった（`open-next.config.ts` の R2 インクリメンタルキャッシュ＋リージョナルキャッシュ、`data.ts` の `unstable_cache` 1時間）。ページ単位のISRはビルド時にCloudflareバインディングが使えないため見送られており、その判断は妥当
- 「初期表示件数の制限」はUXが変わるため今回は対象外。残るマークアップ側（約330KB）の削減が必要になった場合に再検討する

## 2026-09-27 クロールの見直し（説明文の抽出・欠落補完・レポート付きPR・検査ゲート）

### 背景

Search Console の指摘（`description` / `offers.price` / `validFrom` 欠落）を調べた結果、いずれもデータの欠落が原因だった。クロールの動作を見直したところ、次の問題があった。

- `description_ja` / `description_en` が抽出対象に入っておらず、何度クロールしても埋まらない
- **チェックサムが一致するページは抽出をスキップする**ため、一度取りこぼした項目は公式サイトが更新されるまで永久に埋まらない（参加費が空の12大会がこれに該当）
- 実行結果が標準出力に出るだけで、何が変わったか・何に失敗したかが記録に残らない
- レビューで指摘された種類の問題が、次のクロールでまた JSON に入る

### 対応

**1. 説明文の抽出を追加**
`DIFF_FIELDS` に `description_ja` / `description_en` を追加。プロンプトで「公式サイトに書かれた事実のみ・80〜200字・宣伝文句禁止」を指示。既存の説明文は毎回最新で上書きする。

**2. 欠落データの強制抽出**
`getForcedExtractionReasons()` を追加し、ページが無変更でも以下が欠けている大会は抽出対象にする（開催済みは除く）。

- 会場情報（従来からあった条件）
- 参加費（`entry_fee`・`categories[].entry_fee`・`entry_periods[].entry_fee` のどこにも無い）
- 説明文
- エントリー開始日

**3. 適用前の検査ゲート**（`tools/crawl/gate.js`）
`validateRace()` のルールを抽出結果に適用し、**新たな違反を生むフィールドだけ**を保留して JSON に書かない。既存データの違反は無関係な更新をブロックしない。保留分は PR 本文に理由つきで載る。

**4. レポートとPR自動作成**（`tools/crawl/report.js` / `tools/crawl/pr.js`）
クロールの最後にレポートを生成し、ブランチ作成・コミット・PR作成まで行う（`--dry-run` では作らず標準出力に出す）。レポートの内容:

- **変更内容**: 大会ごとに「項目 / 変更前 / 変更後」の表
- **失敗・保留の分析**: 取得失敗をHTTPステータスやタイムアウト等の原因別に集計、検査で保留した更新、開催済みスキップ
- **チェック結果**: `validate:races` のルール別件数
- **実行サマリ**: 変更・新規・失敗などの件数

**5. 検査ルールの追加と運用の文書化**
`entry_fee_missing`（参加費がどこにも無い、warning）を追加。`docs/crawl-rules.md` に、レビュー指摘をルールとして追加する手順とルール一覧を記載した。

**6. `--race <race-id>` オプション**
特定の大会だけ再クロールできるようにした（従来は全133件のみ）。

### 補足

`claude -p` は Claude Code のセッション内から呼ぶと失敗する（exit 1）。クロールは通常のターミナルから実行するか、`ANTHROPIC_API_KEY` を設定して API 経路を使うこと。

## 2026-10-03 RaceList URL同期テストの日付依存を解消

- `src/components/__tests__/RaceList.urlsync.test.tsx`: `vi.setSystemTime` で今日を 2026-09-01 に固定
  - テストデータの東京マラソン（2026-10-01）が実日付で過去になり、既定の絞り込み（開催済みを除外）で消えて「絞り込み自体はこれまでどおり動く」が失敗していた（クロールPRのCIで発覚）

## 2026-10-03 クロールPRで seed-races-all.sql を再生成してコミット

- `tools/crawl/pr.js`: PR 作成時に `scripts/generate-seed-races.js` を実行し、`migrations/seed-races-all.sql` もコミット対象に追加（`COMMIT_PATHS` / `regenerateSeed`）
  - 従来はレース JSON だけをコミットしており、seed が古いまま DB 投入されるおそれがあった
- `tools/crawl/pr.test.js`: seed 再生成とコミット対象のテストを追加
- `package.json`: `test:tools` に `tools/crawl/pr.test.js` を追加（従来は未実行）
- `migrations/seed-races-all.sql`: 2026-10-03 クロール分（10大会更新・次年度2件）を反映して再生成。stg/本番 D1 へ投入済み

## 2026-10-10 長野マラソン2027の定員を10,000名に修正（クロールPRレビュー指摘）

- `src/data/races/nagano-marathon-2027.json`: `entry_capacity` / `categories[].capacity` を 9700 → 10000 に戻した
  - 2026-10-09 のクロールが公式サイトの「一般エントリー 定員9,700名」（枠別の定員）を大会全体の定員として取り込んでいた
  - 公式の参加定員は 10,000名（一般エントリー9,700名＋出走権付き宿泊パック300名）
  - `_metadata.data_accuracy_notes` に枠別定員との区別を注記
- `migrations/seed-races-all.sql`: 再生成

## 2026-10-24 RUNNET週刊ガイド（2026-10-23号）掲載の5大会を追加

- 新規レースJSONを追加（公式サイトとRUNNET大会ページの要項から作成、`detail_level: light`）
  - `src/data/races/gamagori-bayside-trail-2027.json`: がまごおりベイサイドトレイル（2027-01-23、愛知県蒲郡市、ロング31km/ショート13km/キッズ）
  - `src/data/races/konosu-pansy-marathon-2027.json`: 第45回鴻巣パンジーマラソン（2027-03-06、埼玉県鴻巣市、ハーフ/5km/1.5km/1km親子）
  - `src/data/races/hita-hinamatsuri-marathon-2027.json`: 第28回天領日田ひなまつり健康マラソン（2027-03-14、大分県日田市、ハーフ/10km/5km）
  - `src/data/races/ashikita-utase-marathon-2027.json`: 2027芦北うたせマラソン（2027-03-28、熊本県芦北町、ハーフ/10km/5km/3km）
  - `src/data/races/adachi-goshiki-sakura-marathon-2027.json`: 第15回あだち五色桜マラソン（2027-04-11、東京都足立区、ハーフ/10km/5km/親子/一輪車）
- 蒲郡・日田は `geocode:venues` で `start_lat/lng` を補完。鴻巣・芦北・足立は公式に会場住所の記載がなく座標未設定
- エイド位置・一部アクセスなど公式に記載のない項目は空欄とし、`_metadata.data_accuracy_notes` に理由を記載
- `migrations/seed-races-all.sql`: 再生成

## 2026-10-25 お知らせに大会データ追加・更新のお知らせを掲載

- `src/data/announcements.json`: 「新たに7大会を掲載・13大会の情報を更新しました」を追加
  - 新規掲載: RUNNET週刊ガイド掲載の5大会（蒲郡・鴻巣・日田・芦北・足立）＋2026-10-24クロールで作成した次年度ファイル2件（鳥取マラソン2027・チャレンジ富士五湖2027）
  - 更新: 2026-10-24クロールで更新した13大会（代表として名古屋ウィメンズ・高知龍馬・下関海響を例示）
  - リンク先は大会一覧（`/races`）

## 2026-11-03 お知らせにPR #196（13大会更新）のお知らせを掲載

- `src/data/announcements.json`: 「13大会の情報を更新しました」を追加
  - 更新対象はPR #196（クロールで13大会のデータを更新、2026-11-02マージ）の13大会（代表として高知龍馬・鳥取・チャレンジ富士五湖2027を例示）
  - 本番・STGのD1には別途 `db:seed-races:remote` / `db:seed-races:stg` で反映済み
  - リンク先は大会一覧（`/races`）

## 2026-11-08 test:tools の既存失敗2件を修正

- `scripts/validate-races.js`: `validateRace(race, { now })` で開催済み判定の基準日時を渡せるようにした（既定は現在時刻。既存の呼び出し元は変更不要）
- `scripts/validate-races.test.js`: `entry_fee_missing` のテストが開催日 `2026-10-01` を固定値で使っており、実行日がこれを過ぎて「開催済み」扱いになり失敗していた。基準日 `2026-09-01` を渡して日付に依存しないようにし、基準日で判定が切り替わるテストを追加
- `scripts/geocode-venues.js`: `geocodeAll` に `log` オプションを追加し、`process.stdout.write` による改行なしの部分出力をやめて1件1行で出力するようにした
- `scripts/geocode-venues.test.js`: `geocodeAll` の日本語の進捗出力が `node --test` の子プロセス通信を壊し「Unable to deserialize cloned data」でファイルごと失敗していた。テストでは `log` を差し替えて出力を抑止し、1件1行で渡すことを検証するテストを追加

## 2026-11-08 クロール実行前のブランチ・作業ツリー事前チェックを追加（#198）

- `tools/crawl/pr.js`: `findPreflightProblems()`（純粋関数）と `runPreflight()` を追加
  - 現在のブランチが `main` か、`git fetch` 後の `main` が `origin/main` と一致するか、`COMMIT_PATHS` 配下に未コミット変更・未追跡ファイルがないかを検査
  - `git fetch` 失敗時も中断（安全側）。失敗時のエラーは `code: 'CRAWL_PREFLIGHT'` を持つ
- `tools/crawl/index.js`: `run()` の冒頭で `--dry-run` 以外のとき `runPreflight()` を実行。失敗時は `[preflight]` 付きで理由を表示して exit 1
- `tools/crawl/pr.test.js`: 事前チェックのテストを追加
- `README.md` / `docs/crawl-rules.md`: 実行前提を追記

## 2026-11-08 クロール抽出モデルの明示固定と比較評価（#199）

- `tools/crawl/extractor.js`
  - 抽出モデルを明示指定。既定 `claude-sonnet-5-5`、`CRAWL_MODEL` で上書き（CLI・API 共通）。これまで `claude -p` は `--model` 未指定で CLI 既定（`claude-sonnet-5`）任せだった
  - `claude -p` を `--output-format json` で呼び、使用モデル・トークン数・API換算コストを取得（`parseCliOutput`）
  - システムプロンプトを `tools/crawl/extract-system-prompt.txt` に差し替え、ツール・MCP 無効、一時ディレクトリで実行。1回あたりのコンテキストが約61,000 → 約700トークンに削減（実測）
  - Messages API 経路: 旧 `claude-haiku-4-5` の直書きを廃止、タイムアウトを CLI と同じ180秒に統一、`max_tokens` 4096 → 8192
  - 非ゼロ終了時は stdout の JSON の `result` から原因を表示（CLI のバージョン不足等が切り詰めで見えなかった）
  - `callClaudeP` / `extractFromPages` は使用量（`meta`）も返す
- `tools/crawl/index.js`: `--no-cli` が抽出に渡っていなかったバグを修正（`buildExtractOptions`）。LLM 使用量を `summary.llm` に集計
- `tools/crawl/report.js`: 実行サマリに使用モデル・LLM呼び出し回数・トークン数・API換算コストを追加
- `tools/crawl/eval-models.js`（新規）: レビュー済み race JSON を正解に、採点項目を空にした状態からモデル別に抽出させて一致率・保留・時間・トークンを比較
- `package.json`: `test:tools` に `report.test.js` / `gate.test.js` / `eval-models.test.js` を追加（前2つは実行対象から漏れていた）
- `README.md`: 抽出モデル・`--no-cli`・評価スクリプトを追記
- 評価結果（5大会・採点116項目）: Haiku 5.5 47件一致 / Sonnet 5.5 53件 / Opus 5.5 54件。Sonnet と Opus はほぼ同等で、Sonnet が最速・最少出力のため既定を `claude-sonnet-5-5` で確定（詳細は #199 のコメント）
- 開発環境の Claude Code を 2.1.239 → 2.1.319 に更新（Opus 5.5 は 2.1.280 以上が必要）

## 2026-11-08 クロールで中間証明書が欠けたサイトを取得できるようにする（#209）

- `tools/crawl/extra-ca.pem`（新規）: 青島太平洋マラソン（`www.aotai.gr.jp`）・佐渡トキマラソン（`www.scsf.jp`）が送ってこない中間 CA 証明書（GeoTrust TLS RSA CA G1 / GlobalSign GCC R3 DV TLS CA 2020）。出典・フィンガープリント・期限をコメントに記載
- `tools/crawl/extra-ca.js`（新規）: `NODE_EXTRA_CA_CERTS` 未設定なら同じ引数で自分を起動し直す。Node 22 には実行中に CA を追加する API がなく、`--env-file` でも効かないため（実測）
- `tools/crawl/index.js` / `eval-models.js`: エントリーポイントで上記の再起動を行う
- `tools/crawl/index.js`: `fetchPageText` が接続エラーの原因コード（`UNABLE_TO_VERIFY_LEAF_SIGNATURE` 等）をメッセージに残すようにした（`fetch failed` に丸められていた）。テスト用に `fetchFn` を差し替え可能にした
- `tools/crawl/report.js`: `classifyError` に「証明書エラー」を追加
- `docs/crawl-rules.md` / `README.md`: 中間証明書の追加手順を記載。証明書検証の無効化は使わない

## 2026-11-08 クロールで PDF の URL をテキスト化する（#211）

- `package.json`: devDependencies に `unpdf@2.1.0` を追加（`tools/` 専用）
- `tools/crawl/index.js`
  - `fetchPage()` を追加。先頭 `%PDF-` で PDF を判定して `unpdf` でテキスト抽出（これまで PDF のバイナリを HTML として文字列化し、プロンプトに混入していた）。`.pdf` の URL でも中身が HTML なら HTML として扱う
  - 300字未満の PDF は `sparse`（画像中心）として `summary.sparse_pdfs` に記録。テキストが全く取れない PDF はエラー
  - `fetchPageText()` は `fetchPage()` のテキストだけを返す互換関数にした
- `tools/crawl/report.js`: 「テキストの少ないPDF」の表示と、エラー分類「PDFにテキストなし（画像のみ）」を追加
- `tools/crawl/test-pdf.js`（新規）: テスト用の最小 PDF 生成
- 実データ確認: 富士登山競走 2,536字・ひたちシーサイド 2,242字・長井 3,464字を抽出（各200〜380ms）。別府大分は画像のみの PDF で失敗として分類
- `docs/crawl-rules.md`: PDF の扱いを追記

## 2026-11-08 クロールのページテキスト切り詰めを1大会あたりの総量予算に変更（#210）

- `tools/crawl/extractor.js`: `allocateTextBudget()` を追加。ページごとの先頭3,000字切り詰めをやめ、1大会あたり合計20,000字（`DEFAULT_TEXT_BUDGET`）に収める。短いページは全文、残りを長いページに均等配分。`extractFromPages` は切り詰めたページ（`truncated`）も返す
- `tools/crawl/index.js`: 切り詰めたページを `summary.truncated` に記録
- `tools/crawl/report.js`: 「テキストを切り詰めたページ」を表示
- `tools/crawl/eval-models.js`: `--budgets 3000p,10000,20000` で予算方式を比較できるようにした
- 評価（6大会・131項目・Sonnet 5.5）: 従来57件一致 → 総量20,000字で62件一致（入力トークン +15%）。長井マラソン（PDF 要項）は 7 → 10件
- `docs/crawl-rules.md`: 予算と評価結果を追記

## 2026-11-08 クロールで巡回URLの失効を検知し、トップページから候補を提示（#208）

- `tools/crawl/index.js`
  - `isUrlExpired()`: 404 / 410 は即、5xx は3回連続（`EXPIRE_AFTER_5XX`）で「URL失効」と判定
  - `recordFetchFailure()`: 取得失敗時に `checksums.json` へ `fail_count` / `last_error` を記録（ハッシュは保持。成功で消える）
  - 全 URL が失効した大会は `official_url` を取得し、`findRelinkCandidates()` で要項・エントリー等のリンク候補を探す（自動置換はしない）
  - `discoverInfoLinks` のキーワードに「要項・募集・概要・outline・guideline」を追加
  - 失効を `summary.expired` に記録
- `tools/crawl/report.js`: 「URL失効」セクションを追加。全 URL 失効の大会は「要対応」として先頭に表示し、候補リンクを並べる
- 実データ確認（dry-run）: 徳島マラソンの4 URL を 404 で失効として検出。姫路城マラソンの 500 は1回目のため失効扱いにしない
- `docs/crawl-rules.md`: 判定基準と運用を追記

## 2026-11-08 クロール PR にお知らせエントリを自動生成して同梱（#201）

- `tools/crawl/announcement.js`（新規）: クロール結果からお知らせエントリを生成。LLM を使わず diff と race JSON から決定的に組み立てる。文面は既存のデータ更新お知らせ（2026-10-25 / 11-03）の形式に合わせた
  - タイトル「新たにN大会を掲載・M大会の情報を更新しました」/「N Races Added, M Races Updated」（片方0件なら省略）
  - 本文は開催日順の大会一覧（大会名・M/D・都道府県＋市区町村）と、diff を話題にまとめた「主な更新内容」
  - `slug` は `YYYY-MM-DD-race-data-update`、重複時は連番
- `tools/crawl/index.js`: PR を作る実行で `announcements.json` に追記。`--dry-run` では案を表示するのみ。`collectAnnouncementInputs()` で次年度ファイル・探索で追加した大会を新規掲載、更新した大会を更新として集める
- `tools/crawl/pr.js`: `COMMIT_PATHS` に `src/data/announcements.json` を追加（実行前チェックの対象にもなる）
- `tools/crawl/report.js`: PR 本文に「お知らせ（同梱）」を表示
- `docs/crawl-rules.md`: 運用を追記

## 2026-11-08 クロール PR 本文に X 投稿文を生成（#202）

- `tools/crawl/x-post.js`（新規）: お知らせエントリから X のまとめ投稿1件分を生成
  - `countXLength()`: X の重み付き文字数（全角2・半角1・URL 23）。上限280
  - LLM で要約し、文字数・リンクの有無を検証。条件を満たさなければ1回だけ再生成、だめならテンプレート文（`buildTemplatePost()`）。LLM 失敗時もテンプレート文
  - リンク `https://hashiru.run/ja/news`、ハッシュタグ `#マラソン #ランニング`
- `tools/crawl/x-post-system-prompt.txt`（新規）: X 投稿文用のシステムプロンプト
- `tools/crawl/extractor.js`: `callClaudeP` / `buildCliArgs` にシステムプロンプトの差し替え（`systemPromptFile`）を追加
- `tools/crawl/index.js`: お知らせ生成後に X 投稿文を生成し、LLM 使用量に合算
- `tools/crawl/report.js`: PR 本文に「X 投稿文」（コードブロック・文字数・生成方法）を表示
- 実データ確認: 既存のお知らせ2件と生成サンプル1件で 257〜264 / 280。うち1件は初回が超過し、再生成で収まった

## 2026-11-08 未掲載大会の探索と、選んだ大会の race JSON 自動生成（#203 / #204）

- 調査（#203）: RUNNET は利用規約で商業目的利用・第三者提供を禁止しているため自動収集しない。スポーツエントリーの一覧ページ（robots.txt で許可・静的 HTML）を候補の手がかりに、Web 検索（`claude -p` + WebSearch）を公式 URL の特定に使う
- `tools/discover/sportsentry.js`（新規）: スポーツエントリー「マラソン・ランニング」一覧の取得・解析（2秒間隔、HASHIRUBot の UA）
- `tools/discover/candidates.js`（新規）: 期間（12か月先まで）・除外キーワードでの絞り込み、大会名の正規化と開催日＋都道府県による掲載済み判定、申込区分ごとの重複の統合、前回の選択の引き継ぎ、候補一覧の Markdown
- `tools/discover/generate.js`（新規）: 公式 URL を Web 検索で特定 → 公式サイトのトップと要項等のページを取得 → LLM で抽出 → 既存と同じ形の `detail_level: light` JSON を組み立て（空ラベル・null の開始日・`entry_start_date` をデータ品質ルールに沿って補正）→ 検査ゲート
- `tools/discover/index.js`（新規）: `pnpm run discover`（候補出力）/ `--generate`（生成・座標補完・お知らせ・X 投稿文・PR 作成）/ `--dry-run`
- `tools/discover/discover-system-prompt.txt`（新規）
- `tools/crawl/extractor.js`: `callClaudeP` / `buildCliArgs` に許可ツールの指定（`tools`）を追加
- `tools/crawl/pr.js`: 新規掲載（`summary.discovered`）に対応した PR タイトル・コミットメッセージ、ブランチ名の接頭辞指定
- `tools/crawl/report.js`: 「新規掲載」「生成しなかった候補」セクションを追加
- `package.json`: `discover` スクリプト、`test:tools` に `tools/discover/discover.test.js` を追加
- `.gitignore`: `tools/discover/candidates.json` / `candidates.md`
- 実データ確認: 一覧3ページ（30件）→ 期間・除外後27件 → 掲載済み6件を除き候補21件。せとだレモンマラソン2027 を dry-run で生成し、公式サイト（lemon-marathon.jp）から種目・参加費・定員・エントリー期間・会場を抽出できた
- `README.md` / `docs/crawl-rules.md`: 手順と情報源の方針を追記

## 2026-11-09 クロール結果（PR #219）を stg・本番 D1 へ適用

- `pnpm run db:seed-races:stg` → `pnpm run db:seed-races:remote` の順に適用（changes 3,382 / rows_written 7,004、両環境とも同値）
- 適用後、両環境で `races` が 143 → 144 件（`higashine-sakuranbo-marathon-2027` を新規追加）。更新した大会の `entry_end_date` / `updated_at` が JSON と一致することを確認
- 適用前の確認: seed は全大会の `race_travel_times` / `weather_history` を DELETE するが再 INSERT しない。両環境とも `race_travel_times` は元から 0 件、`weather_history` は seed 対象外の2大会（`nagano-marathon-2026` / `challenge-fuji5lakes-2026`）の10件のみで、今回の適用で失われるデータは無かった

## 2026-11-09 スタックPR（#213〜#218）の変更を main に取り込む

- #213〜#218 はスタック構成（各PRの base が1つ前のブランチ）のままマージしたため、変更が main ではなく1つ前のブランチに入り、main には #212 しか反映されていなかった
- スタック先端の `feat/discover-races-204`（#213〜#218 の6コミットをすべて含む）に main（#212・#219）をマージした `feat/crawl-stack-to-main` から main へPRを出し直した。コンフリクトなし、`pnpm run test:tools` 523件 pass
- 次回以降、スタックPRは先頭のPRをマージした後に次のPRの base を main へ変更してからマージする

## 2026-11-10 seed-races で移動時間（race_travel_times）が消える問題を修正し、stg・本番へ再投入

本番・stg の `race_travel_times` が 0 件で、前泊判定がどの大会にも出ていなかった（2026-09-21 に `seed-travel-times.sql` を投入済みだった）。

- 原因: `scripts/generate-seed-races.js` が全大会分 `DELETE FROM race_travel_times` を出力する一方、INSERT は JSON の `travel_times`（全大会で空配列）からしか作らない。移動時間は `calc-travel-times.js` が生成する `migrations/seed-travel-times.sql` で別に投入する設計のため、クロール後に `db:seed-races:*` を実行するたびに消えていた
- `scripts/generate-seed-races.js`: JSON に `travel_times` がある大会だけ DELETE → INSERT で置き換え、空なら `race_travel_times` に触れないように変更。`generateRaceSQL` を export し、メイン処理を `require.main === module` のときだけ実行するように変更（require しただけで seed を書き換えないように）
- `scripts/generate-seed-races.test.js`（新規）: 空・未定義・ありの3パターンと、他の子テーブルの削除が従来どおりであることを検証。`test:tools` に追加
- `migrations/seed-races-all.sql`: 再生成（差分は `race_travel_times` の DELETE 142行と生成日時のみ）
- stg・本番の順に `migrations/seed-travel-times.sql` を再投入: 両環境とも 312件・39大会、最小10分〜最大862分、`races` に無い race_id は0件。本番の大会ページ（`yokohama-northdock-run-2026`）で移動時間がペイロードに含まれることを確認

## 2026-11-14 クロール結果（PR #222）を stg・本番 D1 へ適用

- `node scripts/generate-seed-races.js` で再生成し、コミット済みの `migrations/seed-races-all.sql` と生成日時以外の差分が無いことを確認
- `pnpm run db:seed-races:stg` → `pnpm run db:seed-races:remote` の順に適用（changes 3,449 / rows_written 7,146、両環境とも同値）
- 適用後、両環境で `races` が 144 → 145 件（`chiba-aqualine-marathon-2027` を新規追加）。`tokyo-marathon-2027` の `entry_end_date` / `updated_at` が JSON と一致することを確認
- `race_travel_times`（312件）・`weather_history`（10件）は適用前後で変化なし（#221 の修正により移動時間が消えないことを実環境で確認）
- お知らせ（`announcements.json`）はビルド同梱のため、`pnpm run cf:deploy:stg` で stg を main（e179eaa）に更新。本番は e179eaa がデプロイ済み
- stg・本番とも `/ja/races/chiba-aqualine-marathon-2027` が 200、`/ja/news` に「新たに1大会を掲載・11大会の情報を更新しました」が表示されることを確認

## 2026-11-14 エントリー期間に途中終了フラグ（closed_early）を追加し、クロールで設定する

人気の大会は締切日より前に定員到達・先着順で受付を終えることがあるが、データ上は締切日まで「受付中」と表示され続けていた。大会単位の `races.entry_closed` は手動設定のみでクロールは扱っておらず、期間単位で途中終了を表す項目も無かった。

### データ構造
- `src/lib/db/schema.ts`: `race_entry_periods.closed_early`（integer boolean、NOT NULL、既定 false）を追加。`migrations/0019_clever_pet_avengers.sql`（ALTER 1文のみ）
- `src/lib/types.ts`: `EntryPeriod.closed_early`、`EntryPeriodStatusInput` を追加
- race JSON は `entry_periods[].closed_early: true` のときだけキーを持つ（無ければ false）
- `docs/schema.md`: `race_entry_periods` の節（従来なし）とインデックス・マイグレーション履歴を追記。`docs/er-diagram.drawio`: `closed_early` 行を追加し、下のテーブルを30px下げた

### 受付中の判定
- `src/lib/utils/race.ts`: `isPeriodActive(period, today)` を新設（途中終了した期間は期間内でも false）。8か所に重複していた判定（`getRaceStatus` / `RaceCard` / `RaceCardExp` / `CalendarView` / `HomeSections` / `filter.ts` の締切順ソート）をこれに置き換え
- `entry_periods` がある大会は、旧フィールド（`entry_start_date` / `entry_end_date`）へのフォールバックをしないように変更（途中終了した期間しかない大会が旧フィールドで「受付中」になっていたため）
- `src/lib/data.ts`: 受付中の一覧・件数の SQL に `rep.closed_early = 0` と `races.entry_closed = 0` を追加（後者は既存の不具合で、手動で受付終了にした大会がトップの「受付中」に出ていた）
- `RaceCardExp` が `entry_closed` を見ていなかった不具合も修正
- `CalendarView` の内部関数を `getCalendarRaceStatus` として export（テスト用）

### 表示
- `EntrySection.tsx`: 途中終了した期間に「受付終了（締切前に終了）」/「Closed early」を表示。期間の日付は残す

### クロール・データ
- `tools/crawl/extractor.js`: 抽出プロンプトに `entry_periods[].closed_early` のルール（今回大会のその期間について定員到達等が明記されている場合のみ）とスキーマ例を追加。`carryOverClosedEarly()` で、LLM が書き漏らしたフラグを既存期間（label_ja + category_id で照合）から引き継ぎ、明示的な false は受付再開として外す
- `buildNewEditionRace`: 前年の `entry_closed` を新年度に引き継いでいた不具合を修正（false にリセット）
- `scripts/validate-races.js`: `entry_period_closed_before_start`（受付開始前の期間に closed_early → error。クロールでは保留）
- `scripts/generate-seed-races.js`: `race_entry_periods` の INSERT に `closed_early` を追加。`migrations/seed-races-all.sql` を再生成
- `tools/admin/app.js`: エントリー期間に「締切前に受付終了」チェックボックスを追加（保存時にフラグが落ちないように）
- `docs/crawl-rules.md`: ルール一覧と「途中終了（締切前の受付終了）」節を追記

### 確認
- `pnpm exec vitest run`: 981件 pass、`pnpm run test:tools`: 539件 pass、`pnpm run lint`: エラー0、`pnpm run build`: 成功
- ローカルD1に 0019 と seed を適用し、エラーなし
- 管理画面のチェックボックスは自動テストなし（ブラウザでの動作確認は未実施）

### stg・本番への適用時の注意
- リモートの `d1_migrations` に `seed-travel-times.sql` の記録が無いため、`db:migrate:stg` / `db:migrate:remote` を実行すると 0019 に続けて `seed-travel-times.sql` も流れ、`race_travel_times` の UNIQUE 制約で失敗する（ローカルの `db:migrate:local` では実際に流れた）。0019 は `wrangler d1 execute --remote --file=migrations/0019_clever_pet_avengers.sql` で個別に適用し、`d1_migrations` に 0019 と `seed-travel-times.sql` を INSERT して適用済みにする

## 2026-11-14 途中終了フラグ（PR #223）を stg・本番へ適用

- リモートの `d1_migrations` に `seed-travel-times.sql` の記録が無く、`migrations apply` だと 0019 に続けて同ファイルが流れて UNIQUE 制約で失敗するため、個別に適用した
  1. `wrangler d1 execute <DB> --remote --file=./migrations/0019_clever_pet_avengers.sql`
  2. `INSERT INTO d1_migrations (name) VALUES ('0019_clever_pet_avengers.sql'), ('seed-travel-times.sql')`
  3. `pnpm run db:seed-races:stg` / `db:seed-races:remote`（changes 3,485、両環境とも同値）
- stg → 本番の順に実施。両環境とも `race_entry_periods.closed_early` 追加済み（275期間・true は0件）、`races` 145件、`race_travel_times` 312件で変化なし、`wrangler d1 migrations list` が「No migrations to apply」
- `pnpm run cf:deploy:stg` → `pnpm run cf:deploy` で main（5dbc630）をデプロイ。両環境で `/ja`・`/ja/races`・`/ja/calendar`・大会詳細が 200、ペイロードに `closed_early` が含まれることを確認
- 今後 `seed-travel-times.sql` は適用済み扱いになるため、移動時間を再計算して入れ直す場合は `wrangler d1 execute --file` で直接実行すること

## 2026-11-15 更新0件のクロール後に crawl / discover が止まる問題を修正

更新0件のクロールは PR を作らずに `tools/crawl/checksums.json` だけを書き換えて終わるため、main に未コミット変更が残り、次の crawl / discover `--generate` が実行前チェックで止まっていた。

- `tools/crawl/pr.js`: `CARRY_OVER_PATHS`（`tools/crawl/checksums.json`）を追加し、`findPreflightProblems()` の未コミット変更チェックから除外。残った変更は次の PR に同梱される
- `tools/crawl/pr.test.js`: checksums.json のみ／他の変更と混在の場合のテストを追加（`test:tools` 542件 pass）
- `docs/crawl-rules.md` / `README.md`: 実行前チェックの条件を更新
- 2026-11-15 のクロールで残っていた checksums.json は #226 で取り込み（`fail_count` を保持するため破棄しない）

## 2026-11-15 discover で生成した不完全な大会を除外し、検査 error のある大会を生成しないように修正

PR #228（discover で88大会を新規掲載）を stg に投入したところ `NOT NULL constraint failed: races.name_en` で失敗した（D1 はロールバックされ stg・本番とも変化なし）。

- 原因: discover が LLM 抽出で埋まらなかった必須項目を null のまま JSON に書き出していた。`validateRace()` は DB の NOT NULL 列を検査しておらず、検査結果に error があっても書き出していた
- `scripts/validate-races.js`: ルール追加
  - `db_required_null`（error）: `name_ja` / `name_en` / `date` / `prefecture` / `city_ja` / `city_en`、`categories[].distance_type` / `distance_km` が null・未定義。空文字は既存データの慣行で DB 上も有効なため対象外
  - `race_id_format`（error）: ID が「英小文字・数字のスラッグ + "-" + 4桁の年」でない（スラッグ空の `-2026` を検出）
- `tools/discover/generate.js`: `blockingReason()` を追加。検査 error のある大会は JSON を書き出さずスキップ理由を返す
- テスト: `scripts/validate-races.test.js` / `tools/discover/discover.test.js`（`test:tools` 563件・vitest 981件 pass）
- データ: #228 の88件のうち新ルールで error になる26件の JSON を削除（市区町村 null 18件、種目の距離 null 5件、抽出失敗でスラッグ空の2件、海外大会1件）。discover の候補一覧に戻るため、次回の生成で再挑戦できる
- `src/data/announcements.json`: 2026-11-15 のお知らせを「新たに62大会を掲載しました」に作り直し（slug は維持）
- `migrations/seed-races-all.sql`: 再生成。ローカル D1 への投入成功を確認
- `docs/crawl-rules.md`: discover の書き出し条件を追記
- main（#230 クロール）の取り込み: #230 が更新した `great-wall-marathon-2027` / `new-year-marathon-2027` は依然として必須項目が null のため削除を維持。2026-11-18 のお知らせを2件除いた「38大会の情報を更新しました」に作り直し、seed を再生成（ローカル D1 投入成功）

## 2026-11-18 東金・九十九里波乗りハーフマラソン、瀬戸内海タートル・フルマラソン、富士マラソンフェスタを新規掲載

公式サイト（togane-99-half.com / setonaikai-turtle-m.com / fuji-marathon-festa.jp）の要項・エントリー・アクセスページから手動で収集して作成（`detail_level: light`）。RUNNET は利用規約上の方針（#203）により情報源に使っていない。

- `src/data/races/togane-kujukuri-naminori-half-marathon-2027.json`（新規）: 2027-02-28、ハーフ・ペア3km、関門3か所、エントリー 2026-09-18〜（締切日は公式サイトに記載なし）
- `src/data/races/setonaikai-turtle-full-marathon-2027.json`（新規）: 第45回、2027-01-17、フル・ハーフ・10km、エントリー 2026-08-01〜11-27
- `src/data/races/fuji-marathon-festa-2027.json`（新規）: 2027-01-31、富士スピードウェイ、ハーフ・レーシングコース1/2周・駅伝2種、一般枠 2026-08-06〜11-26・ふるさと納税枠 08-17〜11-13
- 会場住所が大会公式サイトに無い2件は施設側の公式サイト（東金文化・スポーツ振興財団、富士スピードウェイ）で確認し、`geocode-venues.js` で座標を補完
- `src/data/announcements.json`: 「新たに3大会を掲載しました」を追加（slug `2026-11-18-race-data-update-2`）
- `migrations/seed-races-all.sql`: 再生成。3大会分の SQL をローカル D1 に投入できることを確認

## 2026-11-18 #228・#229・#230・#231 の内容を stg・本番 D1 へ適用

- `pnpm run db:seed-races:stg` → `pnpm run db:seed-races:remote` の順に適用（changes 4,068 / rows_written 9,016、両環境とも同値）
- 適用後、両環境で `races` が 145 → 210 件（JSON 210件と ID が完全一致）、`race_categories` が 295 → 578 件。discover の62大会と手動追加の3大会（東金・九十九里波乗りハーフ、瀬戸内海タートル・フルマラソン、富士マラソンフェスタ）を新規掲載
- `race_travel_times`（312件）・`weather_history`（10件）は適用前後で変化なし
- stg は `pnpm run cf:deploy:stg` で main（c79ee13）をデプロイ。本番は c79ee13 がデプロイ済み
- stg・本番とも新規大会ページが 200、削除した大会（`great-wall-marathon-2027`）は 404、`/ja/news` に「新たに3大会を掲載」「38大会の情報を更新」「新たに62大会を掲載」が表示されることを確認

## 2026-11-21 津山加茂郷フルマラソン、イーハトーブ花巻ハーフマラソンを新規掲載

公式サイト（kamogo.jp / hanamaki-half.jp）から手動で収集して作成（`detail_level: light`）。RUNNET は情報源に使っていない（#203 の方針）。

- `src/data/races/tsuyama-kamogo-full-marathon-2027.json`（新規）
  - 第34回、2027-04-18、フル・ミニ4.2195km・ミニのペアの部、関門3か所
  - エントリー 2026-11-25〜2027-01-31、ふるさと納税枠は〜2027-01-10
  - 種目・参加料・関門は第34回開催要項PDFによる。ミニの距離は公式サイトに記載がなく、山陽新聞の報道による
- `src/data/races/ihatov-hanamaki-half-marathon-2027.json`（新規）
  - 第15回、2027-04-25（公式サイトのお知らせで決定）、ハーフ・10km・3km
  - エントリー期間・参加料は未発表のため空・null。種目・関門・参加賞は第14回の大会概要により、前回の参加料は各種目の説明に記載
- 2大会とも `geocode-venues.js` で座標を補完
- `src/data/announcements.json`: 2026-11-21 のお知らせを「新たに4大会を掲載・9大会の情報を更新しました」に作り直し（slug は維持）
- `migrations/seed-races-all.sql`: 再生成。ローカル D1 への投入成功を確認

## 2026-11-21 #233 の内容を stg・本番 D1 へ適用

- `pnpm run db:seed-races:stg` → `pnpm run db:seed-races:remote` の順に適用（changes 4,647 / rows_written 9,658、両環境とも同値）
- 適用後、両環境で `races` が 210 → 214 件（JSON 214件と一致）、`race_categories` が 578 → 590 件。新規はリバーサイドマラソン淀川【上流コース】・OSJ ONTAKE100・津山加茂郷フルマラソン・イーハトーブ花巻ハーフマラソン
- `race_travel_times`（312件）・`weather_history`（10件）は変化なし
- 本番は #233 マージ時の GitHub Actions（Deploy to Cloudflare Pages）でデプロイ済み。stg は `pnpm run cf:deploy:stg` で main（67eaabb）をデプロイ
- stg・本番とも新規4大会のページが 200、`/ja/news` に「新たに4大会を掲載・9大会の情報を更新しました」が表示されることを確認

## 2026-11-28 Workers の CPU 制限超過対策（robots.txt 追加・カレンダーの表示範囲制限）

Cloudflare から「無料プランの CPU 時間制限に 100 回以上到達」の通知を受けて調査。GraphQL 分析 API で直近24時間を集計したところ、超過は本番 700 件・stg 96 件で、いずれも数分間に集中した外部クローラーのアクセス（本番 11/22 15:33〜15:36 JST、stg 11/22 03:22〜03:56 JST）によるものだった。robots.txt が無く、カレンダーの前月・翌月リンクを無制限に辿れる（`?year=2112` 等）ことがクローラーを呼び込む要因になっていた。

- `src/app/robots.ts`（新規）: `/api/` と `/*/calendar?`（年月クエリ付き）を Disallow、サイトマップを指定。静的生成されるため SSR は発生しない
- `src/lib/calendar-range.ts`（新規）: `resolveCalendarMonth()` で表示年月を解決。範囲は前年1月〜翌年12月、範囲外・不正値は null
- `src/app/[locale]/calendar/page.tsx`: 範囲外・不正値は D1 を引く前に `notFound()`。範囲の端では前月/翌月リンクを無効表示にし、年月リンクに `rel="nofollow"` を付与
- テスト: `src/app/__tests__/robots.test.ts`、`src/lib/__tests__/calendar-range.test.ts`
- `wrangler pages dev`（本番相当ランタイム）で、範囲内 200・範囲外/不正値 404・robots.txt の内容を確認
- 未対応（ダッシュボード側）: `*.krote-run.pages.dev` から hashiru.run への Bulk Redirect、stg の Access 保護、Bot Fight Mode / AI クローラーブロックの有効化

## 2026-11-28 #236 の内容を stg・本番 D1 へ適用

- `pnpm run db:seed-races:stg` → `pnpm run db:seed-races:remote` の順に適用（changes 4,733 / rows_written 9,799、両環境とも同値）
- 適用前後で `races` 214件・`race_categories` 590件・`race_travel_times` 312件・`weather_history` 10件はいずれも変化なし（既存10大会の更新のみ）
- 更新対象10大会（浜松市民・伊賀上野シティ・イーハトーブ花巻ハーフ・かすみがうら・熊本城・リバーサイド淀川・さいたま・そうじゃ吉備路・館山若潮・津山加茂郷）の `updated_at` が、両環境で JSON と一致することを確認
- 本番は #235・#236 マージ時の GitHub Actions でデプロイ済み。stg は `pnpm run cf:deploy:stg` で main（7484f20）をデプロイ
- stg・本番とも、浜松市民マラソンのページに新しい受付情報が表示され、`/ja/news` に10大会更新のお知らせが出ることを確認
- #235 の反映も両環境で確認（`/robots.txt` 200、`/ja/calendar?year=2112&month=8` 404）

## 2026-11-28 前泊判定用の移動時間（race_travel_times）を33大会分追加

開催前の大会のうち、会場座標・開始時刻がそろっているのに移動時間が未計算だった33大会を `scripts/calc-travel-times.js` で計算した（前回計算は 2026-09-06 で、以降に追加した大会が未計算のままだった）。

- 大会IDを1件ずつ指定して実行（引数なしだと計算済みの大会も再計算してNAVITIME APIの無料枠500リクエスト/月を浪費するため）。使用リクエストは264件（33大会×8ハブ）、エラー・経路なしは0件
- `migrations/seed-travel-times.sql`: 既存312行の後ろに今回の264行を追記（計576行）
- ローカル・stg・本番の D1 に今回分の264行だけを `wrangler d1 execute --file` で投入。3環境とも `race_travel_times` が 312行/39大会 → 576行/72大会
- `challenge-fuji5lakes-2027` は最早スタートが 04:00（到着期限 03:30）で始発に間に合わず、前日の便で計算されるため所要時間が長い（東京から352分）。判定は「前泊推奨」になるので実害はない
- ページへの反映は `unstable_cache` の TTL（1時間）経過後。投入直後の確認では stg の一部ページで移動時間が載り、本番はまだキャッシュが残っていた
- 未対応: 開催前の大会のうち、会場座標が無い29大会と開始時刻が無い9大会は計算できていない（座標・開始時刻の補完が先に必要）

## 2026-11-28 会場座標の補完（ジオコーディングの郵便番号対応・会場住所の追加）

前泊判定用の移動時間を計算するには会場座標（`start_lat` / `start_lng`）が必要だが、開催前の29大会で未設定だった。原因は2つ。

- `scripts/geocode-venues.js`
  - 国土地理院APIは住所の先頭に郵便番号（`〒634-0073 ` など）があると結果を返さないため、`normalizeAddress()` を追加して郵便番号と末尾の括弧書きを除去してから問い合わせるように修正（全角数字・全角ハイフンにも対応）
  - `geocodeAll()` に `racesDir` オプションを追加。「進捗を1件1行で出す」テストが実データ（座標未設定の大会が存在すること）に依存していたため、一時ディレクトリのフィクスチャで検証するように変更
  - テスト: `scripts/geocode-venues.test.js` に `normalizeAddress` と URL 構築のケースを追加
- 会場住所（`venue_address`）が未登録だった23大会に住所を追加（施設の公式・自治体資料等で確認）
  - 荒川河川敷の3大会（足立五色桜・赤羽ハーフ・赤羽年の瀬）は公式サイトにも番地が無いため、区・丁目単位の住所にとどめた（足立五色桜は足立区の代表点になり、実際の会場から約2.5km離れる）
  - SAGAさくら（SAGAサンライズパーク）は園内の SAGAアリーナの番地、宝塚ハーフはスタート会場の花のみち（栄町1丁目）を使用
- `geocode-venues.js` を実行し31件の座標を補完（上記23件＋郵便番号が原因で失敗していた8件。開催済みの横浜マラソン等を含む）。開催前で座標が無い大会は0件になった
- `migrations/seed-races-all.sql`: 再生成。ローカル D1 への投入成功を確認
- `validate-races.js` の警告23件は変更前と同じ（既存の参加費未設定等）
- 未対応: 座標を補完した29大会の移動時間計算（NAVITIME API 232リクエスト）と、stg・本番 D1 への反映

## 2026-12-06 crawl: LLM 抽出に失敗したレースのチェックサムを巻き戻す

12-06 の crawl で `claude` のセッション切れにより LLM 抽出が全件失敗したが、チェックサムは抽出前に保存されていたため新しいハッシュのまま残った。続けて再実行した crawl では、それらのページが「変更なし」と判定されて抽出対象から外れ、更新が2大会にとどまった（`main` 時点との比較でハッシュが変わっていた大会は65件）。#238 はクローズし、`main` のチェックサムから再実行する。

- `tools/crawl/index.js`
  - `revertChecksums()` を追加。抽出に失敗したレースの変更・新規 URL について、ハッシュを crawl 前の値に戻す（`last_checked` は今回の値を残す。未登録だった URL はエントリごと削除）
  - `run()`: crawl 前のエントリを控え、抽出の `catch` で `revertChecksums()` を呼ぶ
  - `saveChecksums()` を抽出フェーズの後に移動。抽出中に異常終了したときも、未抽出の変更が確認済みとして残らない
- テスト: `tools/crawl/index.test.js` に `revertChecksums` のケースを3件追加（`pnpm run test:tools` 572件 pass）

## 2026-12-06 crawl: 年度番号入りURLから次年度ページを推測して検知する

佐渡トキマラソンは `info_urls` が `race_info26.html` など年度番号入りで、2027年大会の案内は `race_info27.html` 等の別URLで公開されていた。crawl は登録済みURLしか見ないため次年度大会を検知できず、サイトリニューアルで `*26.html` が404になった後も、取得テキストが無いので LLM 抽出（＝次年度判定）に進めなかった（PR本文の「URL失効」に候補として出るだけだった）。

- `tools/crawl/index.js`
  - `toNextEditionUrl()`: パス・クエリ中の数字の並びのうち、大会年の4桁（2026）か下2桁（26）と完全一致するものを1つ進める。ホスト名は対象外
  - `buildNextEditionUrls()`: 開催済みの大会について、`info_urls` から次年度ページの URL を推測する
  - `probeNextEditionPages()`: 推測した URL を取得し、前回から変わったページだけを返す。取得できない（404等）のは正常扱いで、エラー・失効に数えない。取得できたページはチェックサムに記録し、内容が変わらない限り毎回の抽出対象にはしない
  - `run()`: 次年度ページを抽出対象に加え、次年度と判定されたら新しい年度のファイルの `info_urls` を `replaceInfoUrls()` で次年度 URL に差し替えて作成する。抽出に失敗したら推測 URL のチェックサムも巻き戻す
- 既に次年度ファイルがある大会は `getLatestFilesPerSeries()` で crawl 対象外になるため、推測リクエストは次年度ファイルが無い開催済み大会に限られる
- テスト: `tools/crawl/index.test.js` に `toNextEditionUrl` / `buildNextEditionUrls` / `replaceInfoUrls` のケースを9件追加（`pnpm run test:tools` 581件 pass）
- 動作確認: `node tools/crawl/index.js --dry-run --race sado-toki-marathon-2026` で `race_info27` / `course_map27` / `entry27` を取得し、開催日 2026-04-26 → 2027-04-25 を抽出できることを確認
=======
## 2026-12-06 佐渡トキマラソン2027・仙台国際ハーフマラソン2027・奥武蔵ロングトレイルレース2027を追加

#240（crawl/update-2026-12-06）に3大会を追加。各公式サイトの2027年大会ページから転記した。

- `src/data/races/sado-toki-marathon-2027.json`（新規）
  - 2027-04-25、おんでこドーム発着。フル（7,500円・7時間）・ハーフ（6,000円・3時間半）・10km（4,500円・1時間40分）。申込は 2026-12-07〜2027-03-22（RUNNET）
  - ビブスと参加賞は4月中旬に郵送（`pre_mail`）。参加賞はTシャツと食事券500円。前日のファンランは `course_info.notes` に記載
  - 周辺スポット・モチーフ・タグラインは2026年版から継承。回数（第18回）は推定、定員・関門は公式に記載なし
- `src/data/races/sendai-international-half-marathon-2027.json`（新規）
  - 2027-05-09、弘進ゴム アスリートパーク仙台発着。日本陸連公認・WA認証。部門はエリート/日本陸連登録・一般Ⅰ/Ⅱ（9,100名・8,000円・2時間30分）・車いす（100名・7,000円）
  - 申込期間は部門別（エリート/陸連 12/1〜12/7、一般Ⅰ 12/8〜、車いす 12/8〜12/23、一般Ⅱ 12/15〜）。一般の締切は確認できず `end_date: null`
  - 関門5か所（一般の部の閉鎖時刻）、給水所6か所、完走賞はフィニッシャータオル
- `src/data/races/okumusashi-long-trail-race-2027.json`（新規）
  - 2027-05-29〜30、飯能市中央公園発着。105K（28,000円・36時間）・105Kペア（54,000円/組）・35K（14,000円・10時間、5/30開催）・20K（9,000円・6時間）。申込は 2026-12-12〜2027-04-15
  - 105Kは前日受付のみ、35Kは前日・当日、20Kは当日のみのため `reception_type: both`。105Kの関門は日をまたぐため `checkpoints` ではなく `course_info.notes` に記載
  - 大会要項とコースマップで累積標高等に差異があり、要項の値を採用。会場住所は飯能市の資料の番地を使用
- `scripts/geocode-venues.js` で3大会の座標を補完、`migrations/seed-races-all.sql` を再生成
- `validate-races.js` のエラー0件（新規3件に警告なし）

## 2026-12-06 #240 の URL失効のうち3大会を対応（とかしき・姫路城・とくしま）

- `src/data/races/tokashiki-marathon-2027.json`
  - 公式サイトは HTTP のみ（HTTPS は TLS エラー）で到達可能。`race.html` に第18回の実施要綱があり、自動生成時の「公式で確認できない」状態を解消
  - 回数（第18回）、種目（ハーフ400人・10km 125人・3kmファンラン125人、各4,500円／高校生2,500円）、制限時間、当日受付（8:30〜12:20）、参加賞（Tシャツ・記念品）、完走賞（フィニッシャータオル・web完走証）、会場、アクセスを追加
  - `info_urls` を 2023年のPDF から トップ・大会概要・コース・FAQ（http://）に差し替え
- `src/data/races/himeji-castle-marathon-2026.json`
  - 2027年大会は会場施設（大手前公園地下駐車場・イーグレひめじ）の改修のため実施見送り（神戸新聞 2025-05 報道）。`_metadata` に記載
  - HTTP 500 が続く下層ページを外し、`info_urls` をトップページのみにした（次回大会の発表を監視）
- `src/data/races/tokushima-marathon-2026.json`
  - 公式サイトが `https://tokushima-marathon.jp/`（wwwなし）にリニューアル。`official_url` と `info_urls`（大会要項・コース・エントリー・アクセス・FAQ）を新サイトに差し替え
  - 新サイトは2027年大会（2027-03-14）の内容。次回 crawl で新規 URL として抽出され、年度違いとして `tokushima-marathon-2027.json` が作成される見込み
- `migrations/seed-races-all.sql` を再生成、ローカル D1 への投入成功を確認。`validate-races.js` エラー0件

## 2026-12-06 #237・#240 の内容を stg・本番 D1 へ適用

- `pnpm run db:seed-races:stg` → `pnpm run db:seed-races:remote` の順に適用（changes 4,825 / rows_written 10,025、両環境とも同値）
- #237 の会場座標補完（seed-races-all.sql）は未適用だったため、今回の seed で同時に反映
- 適用前後の件数（両環境とも同値）
  - `races` 214 → 217（佐渡トキ2027・仙台国際ハーフ2027・奥武蔵ロングトレイル2027）
  - `race_categories` 590 → 603（新規3大会で10件、とかしき2027で3件）
  - 開催前で座標未設定の大会 45 → 16
  - `race_travel_times` 576・`weather_history` 10 は変化なし
- 本番は #240 マージ時の GitHub Actions でデプロイ済み。stg は `pnpm run cf:deploy:stg` で main（de1251e）をデプロイ
- stg・本番とも、追加3大会ととかしき2027のページが 200 で新しい内容（会場・種目・完走賞）を表示し、`/ja/news` に13大会更新のお知らせが出ることを確認
- 未対応: 座標を補完した大会の移動時間計算（NAVITIME API）、とくしまマラソン2027は次回 crawl で作成予定

## 2026-12-12 #243 の内容を stg・本番 D1 へ適用

- `pnpm run db:seed-races:stg` → `pnpm run db:seed-races:remote` の順に適用（changes 4,925 / rows_written 10,204、両環境とも同値）
- 適用前後の件数（両環境とも同値）
  - `races` 217 → 218（crawl が次年度ファイルとして作成した `tokushima-marathon-2027`）
  - `race_categories` 603 → 604
  - `race_travel_times` 576・`weather_history` 10 は変化なし
  - 更新対象のかすみがうらマラソン2027の `updated_at` が JSON と一致（2026-12-11T15:07:32.616Z）
- 本番は #243 マージ時の GitHub Actions でデプロイ済み。stg は `pnpm run cf:deploy:stg` で main（f85b01b）をデプロイ
- stg・本番とも、とくしまマラソン2027のページ（2027-03-14）が 200 で表示され、`/ja/news` に「新たに1大会を掲載・11大会の情報を更新しました」が出ることを確認

## 2026-12-19 #245 デザイン改善 PR1: 距離・料金の表記と受付状態の統一

- `src/lib/utils/format.ts`
  - `formatDistanceShort` / `formatDistanceList` を追加。カードの距離を「フル」「ハーフ」「16.1km」に整形し、重複をまとめて3件＋「他N」で表示（未使用だった `formatDistanceKm` は削除）
  - `formatEntryFee` を追加し、カードとトップで重複していた料金計算を集約
  - `formatDaysLeft` を追加（「締切まであと7日」「本日締切」）
- `src/lib/utils/race.ts`
  - `getEntryState` を追加。受付状態・表示すべき期間・締切までの日数をまとめて返し、カード・トップ・詳細ページ・JSON-LD の判定をこれに統一
  - `findNextPeriod` を追加。トップ「まもなく受付」は登録順でなく最も早く始まる期間の日付を表示
- 修正した不具合
  - 締切前に受付を終えた大会（`closed_early`）が、詳細ページで「受付中」、JSON-LD で `InStock` になっていた
  - 複数の受付期間がある大会のカードが、終了済みでも常に先頭の期間を表示していた
- 締切までの残り日数を、カード・トップの「受付中」・詳細ヘッダーに表示
- 詳細ページの種目表と概要の距離は、正確な値（42.195km 等）のまま

## 2026-12-19 #246 を stg・本番へ適用

- stg は `wrangler pages deploy --branch=staging`（直前の `cf:build` の成果物を使用）、本番は #246 マージ時の GitHub Actions でデプロイ。D1 の変更なし
- 両環境とも、奈良ウルトラ2027が受付終了、名古屋ウィメンズ2027が受付中（残り日数つき）で表示されることを確認
- stg はデプロイ直後の1〜2分、新旧の表示の混在と一部404が発生し、その後解消

## 2026-12-19 #245 デザイン改善 PR2: カード様式の統一と詳細ページの整理

- 大会カード
  - トップ「いま、走れる大会」の独自カードを廃止し `RaceCard` に統一。未使用の `HomeRaceSection.tsx` を削除
  - `src/lib/race-band-color.ts` を追加。帯の色を `motif_color`（墨色と混ぜて白文字が読める濃さに調整）、未設定なら季節と都道府県で決まる色にする。`RaceListItem` に `motif_color` を追加
  - 同じ行のカードの高さを揃えた。「エントリー受付中」バッジに縁を付け、紺の帯でも見えるようにした
- 大会詳細ページ
  - `src/lib/race-detail-sections.ts` を追加。表示するセクションを決めて連番を振り、見出し・表示条件・AnchorBar を統一（06→09→11 の番号飛び、07 の重複を解消）
  - 他年度のないシリーズ、内容のないコースは見出しごと非表示。装備データがなければ1行の案内のみ
  - 駅・近隣スポットの絵文字を漢字一文字の印（駅・観・湯・食・宿）に変更
  - 注記・受付終了・注目エイド・前泊バッジの黄色系をデザイントークンの色に変更

## 2026-12-20 #247 を stg・本番へ適用

- 2026-12-19 に stg（`wrangler pages deploy --branch=staging`）、2026-12-20 に本番（#247 マージ時の GitHub Actions）へデプロイ。D1 の変更なし
- 両環境とも詳細43ページで番号の飛び・重複がないこと、主要ページが 200 を返すことを確認

## 2026-12-20 #245 デザイン改善 PR3: 大会一覧の絞り込み

- タグを大会数の多い順に並べ、上位12件＋「もっと見る」に変更。選択中のタグは折りたたみ中も表示し、表示対象のステータスに該当する大会がないタグは並べない
- 一覧の上に「適用中の条件」を表示。条件ごとの解除と「条件をリセット」に対応（並び順・表示形式は保つ）
- ステータスの下に「初期状態では開催済みを除いて表示」の説明を追加
- PC幅では絞り込み欄を画面内の高さに収め、欄の中だけでスクロールできるようにした（一覧の末尾まで行かないと欄の下側に届かなかった）。Cookieバナーの表示中は、その高さも差し引く
- 英語版のタグ（カード・詳細・絞り込み）と都道府県の選択肢を英語で表示
  - 訳語は `src/lib/race-tags.ts`。大会JSONに新しいタグを足して訳語がないとテストが失敗する
- 修正: 4ステータスすべてを選んだ状態が、再読み込みで「開催済みを除く」に戻る不具合。URL に `status=all` を付けて復元する。初期状態のときは `status` を省略し、URL を短く保つ
- `src/lib/filter-conditions.ts` を追加（条件の要約・リセット・ステータスと月の表示名）

## 2026-12-20 #248 を stg・本番へ適用

- stg（`wrangler pages deploy --branch=staging`）と本番（#248 マージ時の GitHub Actions）へデプロイ。D1 の変更なし
- 両環境で、絞り込み欄の中だけのスクロール、適用中の条件のリセット、`status=all` の復元を確認

## 2026-12-20 #245 デザイン改善 PR4: モバイル対応と細部

- モバイル
  - トップが横にはみ出していた不具合を修正（375px幅で日本語版573px・英語版772px）。ヒーロー、まもなく受付、「なぜ、日本で走るのか」の固定列をブレークポイントで切り替える。`HomeHero.tsx` / `WhySection.tsx` を `page.tsx` から切り出し
  - 大会一覧の絞り込み欄を、PC幅未満では折りたたんで表示
  - ヘッダー・トップ・大会一覧・フッターの左右の余白を、狭い幅で 40px から 20px に縮小
- 細部
  - ヒーローの上下の余白と統計の行間を縮小
  - フッターを3列に整理（大会を探す／サイト情報／規約・その他）し、Cookieポリシーへのリンクを追加。説明文の改行位置と、黒地で読みにくかった文字色を修正
  - お知らせは最新の1件だけ本文を開き、残りは日付と見出しの一覧にした（`NewsList.tsx`）
  - ヘッダーの現在ページを色・太字・下線で強調。大会詳細でも「大会一覧」を現在ページとして示す
  - 前泊判定のバッジが横に伸びる表示を修正。地図の「拡大／縮小」「読み込み中」を英語版で英語表示

## 2026-12-20 #249 を stg・本番へ適用

- stg（`wrangler pages deploy --branch=staging`）と本番（#249 マージ時の GitHub Actions）へデプロイ。D1 の変更なし
- 両環境で、主要9ページが 200 を返すこと、トップ・大会一覧・お知らせが 320〜1280px 幅で横にはみ出さないことを確認

## 2026-12-20 #250 大会名の入力中にカードが動く不具合を修正

- 検索欄を `src/components/races/RaceSearchInput.tsx` に切り出し。日本語の変換中は絞り込まず、確定時に反映する。直接入力は打ち終わりから0.2秒後、Enter と欄から離れたときは即時に反映
  - Android は英語の入力も変換中の扱いになるため、英字だけなら確定を待たない
- PC幅では検索語を「適用中の条件」に出さない（1文字目でカードが68px下がっていた）。絞り込み欄を折りたたむ狭い幅では従来どおり表示
- 絞り込み条件を変えたとき、一覧の先頭より下にいれば先頭へ戻す（件数が減るとページが縮み、入力欄まで画面外に出ていた）

## 2026-12-23 Workers の CPU 制限超過対策（pages.dev の転送・脆弱性スキャンの即404）

Cloudflare から再び CPU 制限超過の通知（12/18・12/22）を受けて調査。直近8日の超過は本番で約1,640件。SSR 1回で無料プランの上限10msを超えており（実測で `/ja/races` 188〜630ms、404ページ 32〜56ms）、アクセスが集中すると打ち切られる。集中した時間帯（12/17 17〜24時・12/21 17〜23時 JST）は Worker の実行回数が `hashiru.run` へのアクセス数を1万件以上上回り、ボット対策を通らない `krote-run.pages.dev` 側への流入が主因と判断した（アクセス元は未特定）。

- `scripts/worker-entry-guard.js`（新規）: Next.js のハンドラを読み込む前に返す処理。`cf-prepare.js` が `_worker.js` に埋め込む
  - `krote-run.pages.dev` へのアクセスを `hashiru.run` へ転送（GET/HEAD は301、それ以外は308。パスとクエリは保つ）。stg とデプロイ別URLは対象外
  - `.env`・`.git`・`*.php`・`wp-admin`・`*.sql`・`*.zip` など、サイトに存在しないスキャン用パスは描画せず404を返す（`/.well-known/` は除く）
- `scripts/cf-prepare.js`: `worker.js` への注入処理を上記ファイルへ移動
- テスト: `scripts/worker-entry-guard.test.js`（`pnpm run test:tools` に追加）
- 未対応: 固定ページの静的化、大会一覧・カレンダーの軽量化（1回あたりのCPU時間そのものの削減）

## 2026-12-23 Workers の CPU 制限超過対策（描画済みHTMLのキャッシュ）

最も軽い部類の `/ja/about` でも SSR 1回に 20〜48ms かかり、ページの軽量化だけでは無料プランの上限10msに収まらない。描画済みHTMLを Cache API に保存し、2回目以降は Next.js を動かさず返す。

- `scripts/worker-html-cache.js`（新規）: `cf-prepare.js` が `_worker.js` に埋め込む
  - 対象: `/ja`・`/en` 配下の GET で、200 の HTML。マイページ・API・画面遷移用の RSC 通信・絞り込み条件など想定外のクエリ付き URL は対象外
  - キー: ホスト＋ビルドID＋日本時間の日付＋ボット種別（metadata の出力位置が変わるため）＋パス＋クエリ。デプロイと日付変更で自動的に切り替わる
  - 保存期間は1時間。「みんなの装備」の集計など、デプロイを伴わない更新は最大1時間遅れて反映される
  - 言語 Cookie（`NEXT_LOCALE`）は保存せず、返すときに訪問者ごとに付ける。末尾まで届いていない HTML は保存しない
  - 応答ヘッダー `x-html-cache: HIT / MISS` で動作を確認できる（対象外なら付かない）
- `scripts/worker-entry-guard.js` / `cf-prepare.js`: `worker.js` の途中に差し込む方式から、全体を包む方式へ変更
- **注意**: サーバー側で Cookie やログイン状態を読むページを追加する場合は、`htmlCacheKey` の対象から外すこと
- キャッシュは Cloudflare の拠点ごとに別。初回・期限切れ・対象外の描画は従来どおり上限を超えうる
- テスト: `scripts/worker-html-cache.test.js`（`pnpm run test:tools` に追加）

## 2026-12-27 Workers の CPU 制限超過対策の効果測定と、ボットの拒否（robots.txt）

- 効果測定（#252・#253）: 本番の CPU 超過は1日あたり約219件（12/17〜12/23）から約67件（12/24〜12/27、3.5日分）に減少。主要ページは2回目以降 `x-html-cache: HIT`
- 残った超過は 12/24・12/26 の早朝に集中し、503 の約97%が SERankingBacklinksBot と ShapBot 宛て。大会詳細を1ページずつ巡回するため、キャッシュが効かず毎回描画になる
- `src/app/robots.ts`: 上の2つのボットにサイト全体の巡回を禁止。Google・Bing は対象外
- robots.txt に従わない場合は、`scripts/worker-entry-guard.js` で描画前に 403 を返す対応を検討する
=======
## 2026-12-27 シードSQLの更新漏れを修正

- `migrations/seed-races-all.sql` を再生成。#251 で JSON を直した後に再生成されておらず、洞爺湖マラソン2027の種目・定員・参加費と、富士マラソンフェスタ2027のバス案内が古いままだった
- 本番・stg の D1 は修正後の内容になっていることを確認済み。再投入は不要

## 2026-12-27 シードSQLの更新漏れをCIで検出

#251 でシードが漏れたのは、クロールの自動コミット（再生成済み）の後に JSON だけを手で直したため。マージ後に再生成した SQL を DB に入れたとみられ、DB は正しいままで、Git 上のずれに気づけなかった。

- `scripts/generate-seed-races.js` に `--check` を追加（`pnpm run check:seed`）。書き出さずに JSON とシードSQLを比べ、食い違う大会のIDと再生成コマンドを示して失敗する。生成日時と改行コードの違いは無視
- `.github/workflows/test.yml` に `check:seed` と `test:tools` を追加。`test:tools`（クロール・シード生成・Worker入口の処理）はこれまで CI で実行されていなかった
- `CLAUDE.md` に、シードSQLも同じPRにコミットすることを明記

## 2026-12-27 取り込み漏れだった2027年の6大会を追加

2026-11-01 に RUNNET週刊ガイドから作成した6大会が、#196 のマージ後にローカルブランチ `crawl/update-2026-11-01` へコミットされたまま残っていた。公式サイトとRUNNETで再確認し、最新の内容に直して追加した。

- 追加した大会（`src/data/races/`）
  - `fukuoka-ogori-half-marathon-2027.json`（3/14）: 5kmと1.5kmのスタート時刻を訂正。受付方法、関門、アクセスを追加
  - `kuki-marathon-2027.json`（3/21）: ビブスは郵送。1.5kmの2部門、関門、給水所、参加賞を追加。ハーフペアリレーと1.5kmファミリーは定員到達で受付終了
  - `yaizu-minato-marathon-2027.json`（4/4）: 全種目のスタート時刻を訂正（前回大会の値だった）。3.2kmと1.9kmの参加資格、関門、会場座標を訂正・追加
  - `mtfuji100-2027.json`（4/23〜25）: 距離を訂正（165.3km / 38.5km / SAKUYA 8.6km・5.7km）。受付日程と会場座標を追加・訂正。受付中はSAKUYAのみ
  - `gifu-seiryu-half-marathon-2027.json`（4/25）: スタート時刻と関門を追加。ハーフの一般枠は定員到達で受付終了、第2期は中止のため削除。3kmは受付中
  - `echigo-country-trail-2027.json`（6/13）: 参加費、2.5kmの部、関門、受付日程、シャトルバスを追加
- ふるさと納税枠や海外枠は、対象者が限られ締切表示を誤らせるため、受付中のものは `entry_periods` に含めず `data_accuracy_notes` に記載
- 英訳のない独自タグは既存の共通タグに置き換え
- `migrations/seed-races-all.sql` を再生成

## 2026-12-27 シード投入で利用者が選んだ種目が消える不具合を修正

シードSQLは大会ごとに `race_categories` を全削除して入れ直していた。投入のたびに種目IDが変わり、`user_races.planning_category_id` と `user_race_results.category_id` が `ON DELETE SET NULL` で空になる状態だった。受付期間も同様で、`entry_reminder_period_ids` の対応がずれる。この日の本番投入では消えた登録はなかった（前後の件数で確認）。それ以前の投入で消えた分があるかは不明。

- `scripts/generate-seed-races.js`: `race_categories` と `race_entry_periods` は、IDを保ったまま差分だけを反映する（無くなった行を削除、ある行を更新、無い行を追加）。種目は距離区分・距離・`name_ja`、受付期間は `label_ja` で照合する。ほかの子テーブルは従来どおり入れ直す
- 種目ごとの見どころも同じ条件で種目に結び付ける（従来は距離区分だけで探しており、同じ区分が複数あると取り違える可能性があった）
- 照合に使う項目が大会内で重複していれば、生成をエラーで止める。`scripts/validate-races.js` にも `category_duplicate` / `entry_period_duplicate` を追加し、クロールの検査ゲートで止める
- `migrations/seed-races-all.sql` を再生成。スキーマ変更なし
- 制約: 種目名・距離・受付期間名を変えると別の行とみなされ、その選択は外れる

## 2026-12-29 discoverで追加した12大会の情報を訂正

`pnpm run discover -- --generate` が作成した PR #260 を、公式サイトと申込ページで再確認して直した。

- CI の失敗: 英訳のない独自タグが15個あり `race-tags.test.ts` が落ちていた。既存の共通タグに置き換え、「登山競走」「バーティカル」だけ `src/lib/race-tags.ts` に訳語を追加
- 削除: 渥美半島トレイルラン（大会ではなく、講習・ガイド付きのツアー）。掲載は13大会から12大会になり、`src/data/announcements.json` も修正
- 訂正した大会（`src/data/races/`）
  - `hida-takayama-ultramarathon-2027.json`: 全枠が定員到達のため受付終了に変更
  - `okushinano-100-2027.json`: 100km・50kmを受付終了に変更。受付は前日（6/4）と当日で、100kmは前日のみ。競技は6/5
  - `up-run-saiko-marathon-2027.json`: 第46回のページを参照していたため第47回に変更。参加費・スタート時刻・定員を追加
  - `biwako-24-2027.json`: エントリー期間をアーリー・一般・レイトに分割し、受付時間を追加。距離が決まらない時間走のため、種目と参加費は説明文に記載
  - `north-kyoto-100-2027.json`: エントリー期間をアーリー・一般に分割し、参加費・定員・参加資格を追加
  - `riverside-sakae-drum-marathon-2027.json`: 種目・参加費・スタート時刻・会場・受付方法を追加
  - `ueda-vertical-race-2027.json`: 7コースと参加費・定員を追加。公式サイトの本文を取得できず、スポーツエントリーの掲載による
  - 千葉マラソンフェスタ・柏の葉パークマラソン・THE CHALLENGE RACE YAMAGUCHI ほか: 関連リンクとタグを整理
- `migrations/seed-races-all.sql` を再生成

## 2026-12-30 UEDA VERTICAL RACEの情報を公式サイトで補完

- `src/data/races/ueda-vertical-race-2027.json`: 7コースのスタート時刻、会場（大星神社）の住所と座標、受付方法（国内在住者は事前発送、海外在住者は会場受付）、表彰式と駐車場の案内を追加
- 前回取得できなかった公式サイトの本文は、ページに埋め込まれた別HTMLにあった。開催日・定員・参加費は登録済みの内容と一致
- 住所は公式サイトに記載がないため、公式コース図のスタート座標とOpenStreetMapから特定
- `migrations/seed-races-all.sql` を再生成

## 2026-12-30 受付方法が未登録の大会を「当日受付」と表示する不具合を修正

`scripts/generate-seed-races.js` が受付方法の未登録を `race_day` に置き換えていたため、20大会が根拠なく「当日受付」と表示されていた。

- シード生成: 未登録（null・空文字・キーなし）は `unknown` として登録
- 画面: `unknown` は「未定」（英語は TBD）と表示。前泊の判定では、受付日が分からないため前泊必須と断定しない（`src/lib/travel.ts`）
- 管理画面: 未登録の大会を開いて保存すると「前日受付」になる問題も修正。「未定（未確認）」を選択肢に追加し、新規作成時の初期値にした
- 2027年の6大会は受付方法を確認して登録: あやはし海中ロードレース・青梅マラソン（前日・当日）、壱岐の島新春マラソン・ひらかたハーフマラソン・立川シティハーフマラソン（事前郵送）、季節の荒川ハーフマラソン（当日）
- 青梅高水国際トレイルランは公式サイトに記載がなく「未定」。2026年の13大会も「未定」になる
- `migrations/seed-races-all.sql` を再生成。スキーマ変更なし
- 反映順の注意: 古い画面は `unknown` を解釈できないため、デプロイの後にDBへ投入する
