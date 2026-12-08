# ChatGPTの画像生成チャットで回すドット素材制作

## 毎回送る固定メッセージ

```text
ヨルノシルベの候補制作を1件進めてください。Gitの制作手順 https://github.com/m-shogo/vamp-pon/blob/main/docs/agent-work/CHATGPT_DOT_PRODUCTION.md と、そこから参照する作業表をテキストで読み、「次に進める作業」の順序で作業してください。候補生成は1件につき1枚までです。原本がある場合は回収・加工を優先し、レビュー待ちしかなければ現行素材を確認して修正箇所を特定してください。GitHubの画像ファイルは開かず、プロジェクト内の画像かMac作業側に渡してください。生成した原本は先にGoogle Driveに保存し、保存確認後に加工またはMacへの引き継ぎを進めてください。
```

## 制作手順

1回の送信で進めるのは1件・候補1枚まで。新しいチャットで始まっても同じ結果になるよう、進み具合は Git の作業表、保存の成否は保存先の実ファイルを正とする。

1. [作業表と検査項目](dot-asset-pilot-jobs.json)と[制作索引](DOT_ASSET_PRODUCTION_INDEX.md)をテキストとして開く。承認可否は制作索引が参照する現行バックログを確認する。作業表の `queueStatus` と `progress` から続きを判断する。前のチャットは、保存待ち候補の回収時に Mac 側で開く。
2. 「次に進める作業」の順序で、実行可能な最初の1件を選ぶ。
3. GitHub上のPNG・画像ファイル・画像フォルダは開かない。画像をGitHub経由で読み込むと会話の上限にすぐ達する。現行画像や参照画像は、ChatGPTのプロジェクトのソースにアップロード済みのものか、作業表の `approvedRun.referenceImage` を Chrome 拡張が投稿に添付したもの（SHA-256 照合済み）だけ使う。ソースに無い場合は現行画像との比較を `UNVERIFIED` とし、`external-qa` で比較する。視点・向き・納品枚数・生成指示・固定箇所は作業表のテキストを使う。生成に必要な項目が不足していたら、補完が必要な項目名を記録する。
4. このチャットの画像生成を使い、素材IDと版を添えて候補を1枚だけ生成する。候補には文字やIDを描き込まない。比較候補の総数とゲームで使う納品ファイル数は区別する。チャットの画像出力制限に達したら、生成できなかったことを記録する。
5. 生成された画像を先に保存する。「保存と回収」に従い、確認できなければ `progress.storage.status` を `pending` として元チャットと候補版を残す。
6. 作業表の共通項目と個別項目を `PASS`・`FAIL`・`UNVERIFIED` で記録する。比較に使えるのは、このターンで生成した候補とプロジェクトのソースの画像だけ。修正は同じターンで再生成せず、`revise` と次回の修正内容を記録して次の送信で行う。
7. 作業表の該当行の `queueStatus` と `progress` を更新する。Gitの書き込み機能と保存権限があれば、該当行だけ更新してコミットかPRのリンクを示す。書き込めない場合は、該当行の `progress` に入れるJSONを返答の末尾に示し、Mac 側で作業表に反映する必要があると明記する。作業表への反映が確認できるまで同じ行の生成を繰り返さない。

## 次に進める作業

| 作業表の状態 | 実行すること |
| --- | --- |
| 原本が保存待ち | 同じ版を再生成せず、Driveと元チャットを照合する。元タブが残っていれば、保存だけを再依頼する。 |
| 原本が保存済み・加工待ち | 原本を別セッションで読み戻し、Mac側で作業表の寸法に加工する。原本、加工PNG、編集原稿を別々に保存し、検査結果と保存先を記録する。 |
| `ready` / `revise` | 現行の制作承認と作業表を確認し、対象の先頭1件で候補1枚を生成する。 |
| `review-required` | 制作索引の「最初の比較」を実行する。オンブなら移動フレームから弱いセルと固定する範囲を記録する。背景なら現行戦闘画面から地面の問題範囲と比較条件を記録する。参照画像が見えない場合は、必要なファイルを指定してMac側の確認へ回し、利用できる次の作業を探す。 |
| `external-qa` | 素材の読み戻し、寸法・透過、実画面比較など未実施の検査を進める。手元でできる作業を先に行い、実機や人の判断が必要な残件を記録する。 |

現行レビューは候補の採用承認と別工程。候補を生成できない回も、回収・加工・レビューは進められる。実行した工程だけを記録する。

| `progress` に記録する項目 | 内容 |
| --- | --- |
| 状態 | `revise`、`review-required`、`external-qa` のいずれか（`queueStatus` にも反映）。 |
| 候補・親候補 | 版と、生成したチャットのURL。別セッションから参照できる保存先があればそのリンク。 |
| 保存状態 | `progress.storage.status` に `pending` または `verified`。確認済みなら `candidateKey`、`sha256`、`verifiedAt` を記録する。 |
| 検査結果 | 項目別の結果と、根拠を確認した画像（ソース名またはこのターンの候補）。 |
| 次回の修正 | 直す対象、具体的な変更、固定する部分。 |

## 保存と回収

保存先は経路ごとに比較し、生成画像を別セッションから読み戻せたことを確認して決める。ファイル名は素材 ID と候補版で対応付ける。作業表には元チャット・候補版・保存状態と、確認できた保存先を記録する。短命なダウンロード URL は書かない。

| 検証する経路 | 成功の条件 |
| --- | --- |
| ChatGPT → Git | 生成画像の実ファイルを候補用ブランチに保存し、そのコミットから画像を取得して開ける。作業表の JSON を更新できた事実は、画像ファイルの書き込み権限とは別に記録する。 |
| ChatGPT → Google Drive → 次のチャットまたは Mac | 生成画像を許可済みの候補フォルダに保存し、別セッションからファイルを取得・照合できる。必要なら Mac で加工後に Git へ送る。 |
| ChatGPT → Chrome のダウンロード → Mac | 元チャットから原本を取得し、候補の保存先からファイルを開ける。Mac の試験用保存先の候補は `~/AI/outputs/vamp-pon/dot-candidates/`。 |

1. 生成画像が出た時点で、見える範囲で素材 ID・候補版・元チャットを記録する。返答が途中で終わった場合は、Mac 側で送信ログのチャット URL と作業表から回収を試す。
2. 保存待ちの候補は、保存先と元チャットを確認して回収する。同じキーに別の内容があれば上書きせず照合する。元画像も保存先も見つからないと確認できた場合に再生成を許可する。送信結果が未確定なら再送しない。
3. 保存先から画像を開き、サイズと SHA-256 を確認してから `progress.storage.status` を `verified` にする。画像が見えた時点では保存待ちとする。寸法・透過・Unity 表示などの QA は別に記録する。

Drive の経路は、Codex から試験用 PNG をアップロードし、Drive が返す SHA-256 が手元の原本と一致し、原本の読み戻し用ファイル参照が返るところまで確認済み。ブラウザ版 ChatGPT が自分の生成画像を Drive にアップロードできるかは、この試験とは別に確認する。

## 夜間の生成と加工の検証

- まず承認済みの候補タスクを用意し、生成・元チャットの記録・原本回収までを試す。保存と加工を別の工程にしても、生成済みの原本を朝に回収できるか確認する。対象行や残件数は作業表で管理し、候補が尽きたら待機する。
- その後、同じ実画像で Git と Drive の直接保存を比較し、第三の経路として Chrome から Mac への回収を確認する。画像の生成、保存、加工、Git 登録は個別に成功を記録する。一工程が止まった場合も、独立して実行可能な候補は保留理由と混同しない。
- ChatGPT の画像生成チャットだけでできる加工と、チャットから Mac 側の Aseprite を操作する加工をそれぞれ試す。後者は既存の [Aseprite 自動書き出し手順](../aseprite-export-and-preview-automation.md) を使い、別名で `.aseprite` と PNG を出力して寸法・透過を検査する。セル端の処理や見た目の修正は、実候補で再現できたものから工程に組み込む。
- 実機で確認済みなのは、Codex から Mac の Aseprite をバッチ実行し、既存の記憶片 PNG を `.aseprite` へ保存してから、180×180px・アルファありの PNG に書き出せたこと。ChatGPT の自動送信からその実行を起動する経路と、実候補の保存・加工・夜間連続実行は未検証。

### コンテキストを使わない Aseprite 加工

ブラウザ版 ChatGPT の担当は、承認済みの素材を生成し、原本の保存先と素材 ID・候補版を作業表に残すところまで。加工の起動に必要な追加情報は、原本の参照先と作業表で確定した納品セルのみ。加工側はモデルを呼ばず、Git や Drive から原本を受け取り、固定の Aseprite Lua を実行する。Mac 上の入手済み Aseprite を使う場合は、加工のための追加 API 利用料や GitHub Actions 実行料は発生しない。

単体素材の試験コマンド（書き出し先は候補フォルダに用意した未使用パス）:

```sh
"$ASEPRITE_BIN" -b \
  --script-param input="$RAW_CANDIDATE_PNG" \
  --script-param output="$CANDIDATE_OUTPUT_BASE" \
  --script-param width=180 --script-param height=180 \
  --script scripts/aseprite/prepare-dot-candidate.lua
```

原本にごく薄い孤立画素がある候補では、加工時に `--script-param min-alpha=8` を指定し、消えた画素と輪郭を確認する。

このスクリプトは透明領域のある単体 PNG を縦横比を保って収め、透明な外周を検査し、候補の `.aseprite` と PNG を書き出す。原本と既存出力はそのまま保つ。180 は記憶片の作業表の値。シート分割、手描き修正、実画面の品質確認は別工程。出力ファイルの存在と画像の読み戻しで完了を判断する。

原本を Git の確定コミットや Drive から Mac に取得できたら、単体素材は次のコマンドで加工する。寸法は作業表に従う。

```sh
node scripts/aseprite/prepare-dot-candidate.mjs pickup-exp v02 "$RAW_CANDIDATE_PNG" "$REVIEW_ROOT" 8
```

候補ごとに `review.png`、`review.aseprite`、原本と出力の SHA-256 を持つ `processing.json` がそろってから公開する。同じ原本・設定なら既存出力を照合して再利用し、違いがあれば上書きせず停止する。v02 の実原本で書き出しと再実行を確認済み。v02 は Codex 生成なので、ブラウザ版 ChatGPT の制作ループ成功には数えない。

次の接続試験は、ブラウザ版 ChatGPT が保存した制作候補を Drive から取得してこの処理へ渡し、作業表へ結果を返せるか。Mac の定期実行、Drive の自動取得、GitHub Actions はまだ接続していない。

### 制作キューが保留のときの保存試験

制作作業表に `ready` / `revise` がない場合も、回収・加工・現行レビューを確認する。保存経路だけを調べる場合は、明示された単発の試験として、新規チャットでゲーム素材と無関係なテスト画像を1枚生成する。試験では Git の制作手順・過去画像・制作索引を読ませず、出力先は1回につき一つ選ぶ。制作作業表と本番素材には反映しない。

- Drive を試す場合は、指定済みの試験用フォルダへ原本 PNG を保存し、返されたファイル ID または URL を別セッションで読み戻す。保存操作が使えなければ、表示されたエラーや使えなかった機能を記録する。
- Git を試す場合は、公開可能なテスト画像だけを指定の試験ブランチへ保存し、同じコミットから PNG を読み戻す。作業表だけ更新できた場合は画像保存の成功と分けて扱う。
- チャットに画像が出た時点、保存の操作が可能だったか、保存先で開けたかを個別に観察する。自動送信の失敗や制作素材の承認待ちは、保存経路の判定に使わない。

2026-12-03 の単発試験では、ブラウザ版 ChatGPT（画面表示は High、契約プラン未確認）が、新規チャットでテスト画像を1枚生成し、同じ応答内で Google Drive に PNG を保存した。別セッションからファイル名・MIME・SHA-256 と原本ダウンロード用参照を取得できた。保存操作はブラウザ版 ChatGPT が実施し、Codex は指示送信と保存結果の照合を担当した。制作プロジェクトの自動送信、無料枠での連続実行、Git 直接保存、生成画面側の原本とのハッシュ照合は未検証。

同日の再現試験では、新規チャットで画像生成は完了したが、初回の応答終了時に Drive 上の指定名と保存リンクは確認できなかった。同じチャットで元画像の保存だけを依頼すると、チャット内の画像を増やさず Drive に PNG が保存され、別接続からファイルと取得用参照を確認できた。夜間ループでこの経路を使う場合、生成済み・保存未確認の元タブを残し、保存先を先に照合する。実ファイルが無い場合に限り、元チャットに候補版とファイル名を指定して保存だけを依頼し、結果を確認してから次のチャットへ進む。送信結果が不明な操作は再送しない。拡張の自動処理への組み込みは未実施。

### 画像制作の状態で送る指示を切り替える

| 確認できた状態 | 次にすること |
| --- | --- |
| 承認済みの候補あり、生成未着手 | 新規チャットに「素材 ID・版・短い制作仕様・Drive のファイル名」を渡す。 |
| 投稿未確定、生成中、保存操作中 | 状態を観察する。追加送信やチャット切り替えは保留する。 |
| 画像あり、応答完了、指定名のファイルなし | 元チャットを保持し「直前の画像を再生成せず、指定名で Drive に保存してください」と保存だけを一度依頼する。 |
| Drive のリンクあり | 指定ファイルを別接続で照合し、原本を開けることを確認する。リンク表示だけでは完了にしない。 |
| 原本を読み戻せた | 加工に渡す。加工結果と原本の版を記録してから次の独立タスクへ進む。 |
| 着手可能な候補も保存待ちもなし | 保留する。定期の固定依頼を送っても新しい画像タスクは作られない。 |

拡張 0.18 系（2026-12-04）は、承認済み候補の投稿に Create image を付け、投稿後も同じチャットで画像と Drive リンクを観測する。画像があってリンクが無ければ保存だけを一度依頼し、画像が無ければ生成を一度だけ頼み直す。どちらも結果が不明なら再送しない。リンクの表示は実ファイルの証明ではないため、Drive の照合・ハッシュ記録・加工は拡張の外で行う。Stage1 v04 で、投稿から Drive 保存まで人の操作なしに一周した。

## 原本の解像度とゲーム用の書き出し

- 夜間の生成では原本を縮小せず保存する。原本、加工用の編集ファイル、Unity 用の書き出しを別々に扱う。作業表で記憶片は 180×180px の納品セル、オンブは 180×180px のセルを使う 1440×1080px のシート。背景は同じ寸法にそろえず、その素材の作業表と現行実装を確認する。
- 納品寸法に収まっていても、輪郭、ドットの粒度、透過端、フレーム間の位置と、Unity の実表示での識別性を検査する。記憶片は現行と同じ表示条件で暗い地面の上に置き、弾や回復瓶と区別できるかを確認する。原本の画素数だけで十分な画質とは判断しない。
- 寸法、余白、フレーム分割、書き出しは既存の Aseprite CLI と [公式 Lua サンプル](https://github.com/aseprite/Aseprite-Script-Examples) を参考に、素材ごとの条件で再現できるか試す。ブラウザ版 ChatGPT で加工まで通らなければ、保存済みの原本を Codex 側でまとめて加工できる。
- 開いているエディタで輪郭やレイヤーを対話編集する場合は [aseprite-ai-artist](https://github.com/with-pebbly/aseprite-ai-artist) を比較候補とする。別エディタに利点がある場合は [Pixelorama](https://github.com/Orama-Interactive/Pixelorama) と [LibreSprite](https://libresprite.dev/releases/) を、レイヤー・フレーム・透過の書き出しで比較する。導入と実候補での比較は未実施。
- [スプライトスタッキング](https://www.spritecook.ai/blog/sprite-stacking-pixel-art) は、厚みや回転が必要なプロップの候補技法。記憶片は固定角度で回転差分が不要という現行契約に従う。必要な素材が出たときに通常のスプライトと実画面で比較する。

### Stage1 背景の局所比較

Drive の現行画像を照合できても、ブラウザ版 ChatGPT の画像ツールが部分編集として処理するとは限らない。v02 ではチャットが新規描画を不適合と判断し、原本は保存されなかった。比較用の候補が取得できたときは、同じ寸法・画角に合わせ、Aseprite の `scripts/aseprite/compose-background-review.lua` に `baseline`、`candidate`、未使用の `output`、承認済みの矩形 `x`・`y`・`width`・`height` を渡す。矩形以外は現行画像を保つ。v01 の比較 PNG を使った実機試験で、矩形外の画素が変わらないことを確認した。矩形の品質と Unity 上の視認性は別途確認する。

### Mac で背景候補の加工と照合をまとめて実行する

Drive メタデータの SHA-256 を取得し、原本を Mac に読み戻してから実行する。

```sh
node scripts/aseprite/prepare-background-review.mjs stage1-background v06 \
  "$RAW_CANDIDATE_PNG" "$DRIVE_SHA256" "$REVIEW_ROOT"
```

作業表の版と矩形を読み、原本の SHA-256 を確認してから縮小・合成する。比較 PNG を開き直して矩形外の差分がないことを確認し、`patch.png`、`review.png`、`processing.json` を素材 ID・版のフォルダにまとめる。同じ入力で再実行するとハッシュを照合して再利用する。実機の視認性判断は別工程。背景全体を置き換える版は、作業表の `patch` を画面全体（390×844）にし、`featherPx: 0` と `cropToAspect: true` を付ける。縦横比が違う原本は中央を切り出してから縮小し、切り出した寸法を `cropPx` に記録する。

Drive から取得した原本を作業表と同じファイル名で受け渡しフォルダに置いた場合は、SHA-256 をコマンドに転記せずに実行できる。

```sh
node scripts/aseprite/prepare-background-review.mjs stage1-background v06 \
  "$DRIVE_INBOX" --inbox "$REVIEW_ROOT"
```

作業表に照合済みの Drive 原本が記録されるまでは `waiting-for-verified-storage`、記録済みの原本がフォルダに届くまでは `waiting-for-inbox-file` を返す。ファイルが届いたら実データの SHA-256 を照合して加工する。Drive 接続から原本を取得して Mac 上で v06 を加工する手順は確認済み。末尾に `--record` を付けると、加工後にローカルの作業表へ加工の証跡を追記する。既存の証跡と値が食い違えば更新せず、同じ値での再実行では差分を作らない。GitHub への公開は通常の PR 経由。

読み取り専用 Drive OAuth アクセストークンを `BACKGROUND_DRIVE_ACCESS_TOKEN` として実行環境から供給できる場合、受け渡しフォルダを経由せずに一回の確認・加工を実行できる。

```sh
node scripts/aseprite/prepare-background-review.mjs stage1-background "$CANDIDATE_VERSION" \
  "$DRIVE_FOLDER_ID" --drive "$REVIEW_ROOT" --record
```

指定フォルダ内で作業表と完全一致する名前を確認する。まだ保存されていなければ `waiting-for-drive-file`、同名が複数ならエラーを返す。単一の PNG のバイト数と SHA-256 を Drive の値と照合し、加工と作業表への記録まで実行する。トークンの更新と定期起動は実行環境で設定する。トークンは引数や作業表に書かない。

Mac で読み取り専用の rclone 接続を認証済みなら、トークンは rclone が管理する。保存先フォルダを root に設定したリモートを使う。

```sh
node scripts/aseprite/prepare-background-review.mjs stage1-background "$CANDIDATE_VERSION" \
  "$DRIVE_REMOTE" --rclone "$REVIEW_ROOT" --record
```

`DRIVE_REMOTE` は末尾にコロンが付くリモート名。rclone が PATH にない環境では `BACKGROUND_RCLONE_BIN` に実行ファイルのパスを設定する。共有 OAuth クライアントで Drive API の利用枠に達した場合は `drive-rate-limited` を返す。未保存を示す `waiting-for-drive-file` とは区別する。長期運用では rclone の専用 OAuth クライアントを使える環境で再検証する。

### Drive に保存できないときは原本を Git に置く

ChatGPT の Drive 接続が保存に失敗した場合（2026-12-07 の v07 は Google アカウントの容量超過で 403 Forbidden）、チャットの画像表示からダウンロードした PNG 原本を、作業表の保存名のまま `docs/agent-work/originals/` に置いて PR で main へ入れる。再生成や加工はしない。

- 処理スクリプトは `node scripts/aseprite/prepare-background-review.mjs <id> <version> . --git <review-root> [--record]` で、この原本を読み、`provider: "git"` の storage として記録する。
- 定期取り込みは main にこの原本があれば Drive より先に使う（Drive の待機中でも処理する）。加工記録は従来どおり作業表だけの PR になる。

### 拡張がダウンロードへ保存した原本を取り込む（2026-12-07 から）

Chrome 拡張（figma-ai-project の 0.20.0 以降）は Drive に保存を頼まない。画像が出たら、そのチャットに表示された PNG 原本を `~/Downloads/vamp-pon-originals/<作業表の保存名>` に保存する。

- 定期取り込みは、main に原本がなく、このフォルダに同名の PNG があれば、それを使う。Git の原本の次で、Drive より先。Drive の待機中でも使う。
- 原本は `docs/agent-work/originals/` へコピーし、作業表の加工記録と一緒に1つの PR にする。その PR の変更はこの2ファイルだけ。
- PNG でないファイルは使わない（`download-invalid` で通知）。加工記録の原本 SHA-256 がそのファイルと違えば、PR は作らない（`hash-mismatch`）。
- 保存先は `INTAKE_DOWNLOADS_DIR` で変えられる。

### md の生成指示から無人で回す（2026-12-08 から）

`docs/agent-work/image-briefs.md` に Human が生成指示を書くと、生成・保存・取り込みが人の操作なしで1版ずつ進む。書き方と止まる条件はその md に書いてある。

- 定期起動の `run-background-intake.sh` は `--auto` で実行する（`INTAKE_AUTO=0` で従来の `--publish` だけに戻る）。
- 設定シート（`種類: master`）は原本をそのまま保存し、作業表の `candidateVxx.processing.status` を `stored-original` にする。Drive は使わず、拡張のダウンロードだけから取り込む。
- 透過が必要な敵シートで原本が不透明だったときは、縁から続く無地か市松模様の背景だけを抜いてから合成する。縁が無地でなければ止まる。
- `--auto` は `--publish` に加えて次を行う。結果は `intake-last.json` の `merges` と `queue` に出る。
  - 自動化ブランチ（`automation/background-intake/*`、`automation/image-queue/*`）の開いている PR を確かめ、すべてのチェックが成功していれば squash マージしてブランチを消す。取り込み PR は作業表と原本1枚だけ、承認 PR は作業表だけを変えるものに限る。ほかのファイルが混ざったもの（`not-auto-mergeable`）、チェックが落ちたもの（`checks-failed`）、衝突したもの（`conflicting`）はマージせず `attention` にする。
  - 自動化 PR が1つも開いておらず、今の版の加工記録が main にあれば、md の次の版（今の版より大きい番号の最初の見出し）を作業表へ移す PR を `automation/image-queue/<素材ID>-<版>` に作る。変えるのはその行の `generate`、`queueStatus`、`progress.state`、`approvedRun` だけ。参照画像は main の PNG（1MB 以下）の SHA-256 を記録する。
  - 同じ版のブランチが残っていれば作らない（`branch-exists`）。md を使い切ると `empty` になり、1回だけ通知する。

### 承認済み背景候補を1回でまとめて取り込む

加工専用の worktree（未コミット変更のないもの）で実行する。

```sh
node scripts/aseprite/intake-approved-backgrounds.mjs "$DRIVE_REMOTE" "$REVIEW_ROOT" --publish
```

1回の実行で次を行う。

1. `origin/main` を取得し、その作業表から承認済み（`count: 1`）の背景候補を選ぶ。worktree は `origin/main` の detached HEAD になる。
2. 加工記録がそろっている版は Drive を呼ばずに `already-recorded` とする。
3. 記録のない版だけ、上の rclone 経由の加工を `--record` 付きで呼ぶ。
4. 作業表だけが変わった場合に限り、`automation/background-intake/<素材ID>-<版>` ブランチへ commit して push し、PR を作る。`--publish` が無ければ commit せず、変更を worktree に残す（次回は `worktree-dirty` で止まる）。
5. 同じ版のブランチがすでにあれば、Drive も加工も呼ばず、PR の状態（`pr-open` / `pr-closed`）だけを返す。

その他の動作:

- 結果は1行の JSON で出し、`$REVIEW_ROOT/intake-last.json` にも書く。
- `waiting-for-drive-file` と `drive-rate-limited` は次回に再試行してよい状態。`duplicate-original`、`hash-mismatch`、作業表以外の変更（破棄して `error`）は `attention` として終了コード 1 を返す。
- 同時実行は `$REVIEW_ROOT/.intake.lock` で防ぐ。2時間より古いロックは外す。
- push 前に `~/.local/bin/repo-check` を実行する。
- Drive の利用枠超過（`drive-rate-limited`）のあとは、`$REVIEW_ROOT/intake-state.json` に待機の期限を書く。期限までは Drive を呼ばず `drive-backoff` を返す。待機は15分から始めて超過のたびに倍にし、最大4時間。Drive が応答した時点で待機の記録を消す。

検証状況（2026-12-05）:

- 実際の `origin/main`：v06 は `already-recorded` で、Drive 呼び出し・ブランチ作成とも無し。
- ローカルの隔離 origin（v06 の記録だけを外した作業表、`gh` はテスト用の代替）：
  - 実 Drive（rclone）と実 Aseprite で v06 を取り込んだ。作業表だけの差分でブランチと PR 作成まで進み、比較 PNG の SHA-256 は main の記録と一致した。
  - 2回目は `pr-open` で、Drive・加工・PR 作成を繰り返さなかった。
- 実 GitHub への PR 作成は未実施。新規保存を検知して起動する仕組みは無く、下記の launchd が10分ごとに確認する。

定期起動（2026-12-05 準備、同日 Human の承認で有効化）:

- 実行スクリプト：`scripts/aseprite/run-background-intake.sh`。`INTAKE_WORKTREE` と `INTAKE_REVIEW_ROOT` を環境変数で受け取り、1回分を実行する（2026-12-08 から `--auto`、それまでは `--publish`）。
  - `env -i` の最小環境でも git・gh・rclone の認証が通ることを確認した。
  - その状態で未コミット差分のある worktree から実行すると、`worktree-dirty` で止まった。
- launchd の雛形：`scripts/aseprite/launchd/vamp-pon-background-intake.plist.example`。10分間隔で、ログは `$REVIEW_ROOT/intake.log`。
- 有効化した構成（この Mac）：
  - 専用 worktree は `~/Developer/personal/vamp-pon-intake`（detached origin/main）。ほかの作業ではこの worktree を編集しない。
  - 出力先は `~/AI/outputs/vamp-pon/background-intake`。
  - 配置先は `~/Library/LaunchAgents/local.vamp-pon.background-intake.plist`。
  - 有効化した直後、launchd から1回実行し、終了コード 0、v06 は `already-recorded` だった。
- 通知：PR を作った回と、全体の状態が ok/locked 以外へ変わった回に macOS の通知を出す。同じ失敗が続く間は繰り返さない。最後に見た状態は `$REVIEW_ROOT/intake-seen-status`、前回の結果は `intake-last.json.prev`。`INTAKE_NOTIFY=0` で通知を止める。
- 停止するとき：`launchctl bootout gui/$(id -u)/local.vamp-pon.background-intake`。
- rclone の注意：この接続は rclone 共有の client_id を使っている。rclone は「共有 client_id は2026年中に使えなくなる」と通知している。無人運転の前に、Google Cloud で読み取り専用の専用 OAuth クライアントを作り、`rclone config` で差し替える必要がある（Human の操作）。

## チャットで確認できる範囲

この手順はChatGPTで同じメッセージを送るたびに進める。送るたびに新しいチャットになっても、作業表を読めば続きから再開できる。画像生成と目視比較はチャットで行い、実寸表示、透過、固定セルの一致、現行画像との比較など、確認手段がなければ `UNVERIFIED` とする。保存確認が済み、Asepriteの仕上げやUnityでの比較が残る候補は `external-qa` とし、必要な作業を記録する。TOPの生成、ユイの再生成保留に該当する作業、本番素材の置き換えはこの作業表の対象外。Human が候補の採用と本番への差し替えを決めたら、作業表には `adoptedCandidate` だけを記録し、本番素材は `docs/design-targets/generated/unity-u48/human-production-overrides.json` に上書き記録を足して差し替え、そのグループの本番表示を `scripts/unity/capture-u48-production-visuals-simulator.py --only <group>` で撮り直す。
