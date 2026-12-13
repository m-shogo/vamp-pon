# ゲームに必要なデザインの全体一覧と、ぶれないための約束

2026-12-08 作成。ヨルノシルベ1 を最後まで作るために必要な絵を種類ごとに並べ、それぞれの正本・今の状態・作る順番を1か所にまとめる。

画像の生成指示を書くとき、レビューするとき、Unity へ入れるときは、まずこの文書を読む。細かい内容はここに書き写さず、正本の場所を示す。正本どうしが食い違ったら、勝手に片方へ寄せず、この文書の「食い違い」の欄に書いて Human に聞く。

## 1. 絵柄の決定（Human 2026-12-08）

**絵柄の正本は、Core5 の設定シート1（デフォルメ前）。**

| 人物 | 正本の原本 | 台紙 |
| --- | --- | --- |
| ユイ | `originals/yorunoshirube-char-yui-design-sheet-01-identity-turnaround-v02.png` | `character-sheets/char-yui-design-sheet-01-identity-turnaround-v02.jpg` |
| アサ | `originals/yorunoshirube-char-asa-design-sheet-01-identity-turnaround-v01.png` | `character-sheets/char-asa-design-sheet-01-identity-turnaround-v01.jpg` |
| ナギ | `originals/yorunoshirube-char-nagi-design-sheet-01-identity-turnaround-v01.png` | `character-sheets/char-nagi-design-sheet-01-identity-turnaround-v01.jpg` |
| ミチル | `originals/yorunoshirube-char-michiru-design-sheet-01-identity-turnaround-v01.png` | `character-sheets/char-michiru-design-sheet-01-identity-turnaround-v01.jpg` |
| トモリ | `originals/yorunoshirube-char-tomori-design-sheet-01-identity-turnaround-v01.png` | `character-sheets/char-tomori-design-sheet-01-identity-turnaround-v01.jpg` |

（パスは `docs/agent-work/` から。）

経緯：デフォルメ（約4.5頭身）のアサ v02 を作って並べたところ、Human が v01 を選んだ（「１枚目でいいや」）。アサ v02 は記録として残し、参照には使わない。

これで、`design-production-completeness-gates-v1.md` の `artDirection=PROPOSED_NOT_LOCKED`（2026-07-27）は、キャラクターの絵柄については決まった。ほかの項目（UI の作り、アクセシビリティ、権利など）のゲートは、その文書のまま残る。

画面全体（UI、背景、演出）の画風の正本は、Human が 2026-07-28 に選んだ「静かな夜と小さな温かさ」（`docs/design-art-direction-quiet-night-warmth-v1.md`、HD-ART-DIRECTION-001 = A）。深い夜の中にランタンと小さな光、恐怖を目的にしない。キャラクターの絵柄はこれと同じ方向で、背景・UI・キャラが同じランタンの光を感じさせる。

### 絵柄の言葉（すべての生成指示に入れる）

- 紙の絵本のような彩色イラスト。細い線、落ち着いた淡彩、夜の静かな空気。
- 若い大人は若い大人の頭身で描く（設定シート1の比率）。デフォルメ、ちびキャラにはしない。
- 厚塗り、リッチなアニメ調、3D、光の粒は使わない。
- 文字、数字、ロゴ、見出し、色見本は絵に描かせない（台紙や UI へ後から載せる）。

**ゲーム中に動くキャラの絵は3頭身にする（Human 2026-12-13）。** 設定シートの頭身・中間・今の3頭身をスマホの表示の大きさで並べ、Human が「3頭身」を選んだ。顔の作り・髪・服・色・体型の違いは設定シート1から引き継ぎ、頭身だけを変える。下の「デフォルメにはしない」は、設定シートと紙の絵の決まりとして残る。素材IDは `char-<名前>-game-<動き>-<向き>`、指示には「3頭身のドット絵」を入れる（検査で確かめる）。

ゲームの画面で動くドット（シート、拾得物、効果、背景）は、ドットの作り（粒の大きさ、色数、縁）を [UNITY_IMAGE_INVENTORY.md](UNITY_IMAGE_INVENTORY.md) と [DOT_GENERATION_GUIDE.md](DOT_GENERATION_GUIDE.md) で決める。形・色・顔は、設定シート1の本人に合わせる。

## 2. ぶれない約束（世界観と思想）

ここに並べるのは、どの絵を作るときにも守る、変えない決まり。根拠は右の正本にある。

| 約束 | 正本 |
| --- | --- |
| 現実（Reality）は今の実在の日本。Core5 は5人とも別の年代の人（トモリは戦後復興期、ミチルは高度成長末期、ナギはバブル崩壊後、ユイは2026年の荒川区、アサは遠未来）。年代の違いを服だけにしない。 | `docs/00-current-story-world-master.md` 1〜5章 |
| ヨルノシルベは朝の来ない夢の世界。普通の日の出（太陽の円盤）は描かない。夜が本当に終わるときだけ空がゆっくり明るくなる。ボス戦と最深部は暗いままにし、星・ランタン・キャラの灯りを強く見せる。 | 同 8章 |
| 敵は悪ではない。黒インクに固まった記憶の防衛反応で、倒すことは殺すことではなく、固まった誤解（誤読）をほどいて記憶の欠片へ戻すこと。 | `docs/148-enemy-design-bible.md` 0章、`docs/175-seven-misreadings-enemy-canon.md` |
| 敵は怖すぎない。黒くて不穏、でもどこか小物っぽく、寂しく、かわいい。敵を可愛くしすぎて倒しづらくしない。 | `docs/148-enemy-design-bible.md`、`docs/88-adopted-visual-direction.md` 7章 |
| 敵の力は7つの誤読（決めつけ、すり替え、焼き潰し、閉じ込め、集めすぎ、飲み込み、執着）。七つの大罪を直接は使わない。 | `docs/175-seven-misreadings-enemy-canon.md` |
| S1 の主な敵の一団は朔夜座の8人（ナシロ、アサトジ、ミチグレ、オリネ、ハクマ、ツグリ、ユラネ、ペタ）。S2 以降は別の一団にする。群青残響録は軍団ではない。 | `docs/00-current-story-world-master.md` 15〜16章 |
| 本編は幸せな結末。ゲームオーバーは現実の死ではなく、やり直しは生き返りではない。 | 同 8章 |
| 全員を細身・若者・同じ美形の顔に均さない。体型、年齢、肌、傷、ほくろ、刺青、ピアスなどの違いを、生成の都合で消さない。髪色だけで人を見分けさせない。 | 同 23章 |
| 用語は固定（黒耀化、灯技、継灯、暁灯、灯具、持ち物、忘れ物、記憶片など）。「黒曜化」とは書かない。 | `docs/181-current-production-canon.md` |
| 画面は美しさより見分けやすさを先にする。プレイヤー、敵の種類、危険な場所、弾と攻撃範囲の順。背景は静かに、描き込みすぎない。 | `docs/10-design-inventory.md`、`docs/88-adopted-visual-direction.md` 5章 |

古い版の印（2026-12-08）：`character-book-v2.md`・`v3.md`（今は v4）、`STORY-BOOK.md`（今は `story-book-v1.md`）、`150-stage-1-to-5-causality-and-foreshadowing-map.md`（「朝まで保持する」前提。今は `stage-world-lore-integration-v1.md`）、下の `01`・`10`・`172`・`173`・`148` の4章。

注意：`docs/01-concept.md` と `docs/10-design-inventory.md` の世界観の候補（ちびキャラ防衛、おもちゃ箱、お菓子など）は初期のメモで、今の世界観ではない。視認性の優先順位だけを使う。

## 3. 全体一覧

数はデータの正本から数えた（2026-12-08）。「済」は生成して Git に入ったもの、「本番」は Unity が今使っているもの。

### 3.1 人物

| 種類 | 数 | 1人分に要る絵 | 正本 | 今の状態 |
| --- | --- | --- | --- | --- |
| Core5（ユイ、アサ、ナギ、ミチル、トモリ） | 5 | 設定シート4枚、全体図、ゲームのアイコン・立ち絵、操作キャラのシート、カットイン3、灯紋4 | 外見：`src/game/data/characterAppearanceGenerationContracts.ts`。人物：`docs/180-unified-character-canon.md`、`src/game/data/characterCanon.ts`。持ち物：`src/game/data/namedObjectRegistry.ts` | 設定シート1 済（絵柄の正本）。シート2〜4は生成指示あり。ユイの操作キャラのシートだけ本番（U48、絵柄は今の正本より前のもの） |
| Current21 の残り16人（セン、リツ、コヨリ、ゲン、ハナ、ユウビ、マドカ、シロ、トバリ、ネム、クロオリ、カナメ、カスミ、トキ、ツムギ、レン） | 16 | Core5 と同じ | 同上 | 設定シート1の生成指示あり（2026-12-08） |
| Future15 | 15 | 設定シートなど | 同上（`rosterScope: FUTURE15`） | ヨルノシルベ1 には混ぜない。後回し |
| 朔夜座 | 8 | 人物の設定（Master） | `docs/sakuyaza-current-identity-v1.md` | 未着手 |
| 星獣 | 21 | Master | `data/character-assets/manifests/visual-image-production-list.v1.json` | 未着手 |
| 名のある持ち物 | 21 | Master | `src/game/data/namedObjectRegistry.ts` | 未着手（Core5 は設定シート1に小さく描いた） |

設定画の一覧（486件）の正本は `visual-image-production-list.v1.json`。人物・朔夜座・星獣などの Master の作り方と、既にある素材・再利用できるもの・未決定の項目の詳しい一覧は `docs/visual/visual-production-control-center-v1.md`。キービジュアルは、人物と朔夜座の Master が決まるまで作らない（同ファイルの `omittedUntilAuthorityExists`）。

### 3.2 敵

| 種類 | 数 | 1体分に要る絵 | 正本 | 今の状態 |
| --- | --- | --- | --- | --- |
| オンブ（小型） | 35 | 設定画（`reference`）、動きのシート、攻撃のシート、図鑑アイコン | `src/game/data/enemyProductionDatabase.ts`、`src/game/data/enemyAttributeIdentitySource.ts` | 「オンブ 墨」のシートだけ本番（U48）。移動8コマの2コマを描き直した（v02・v03）。ほかは未着手 |
| オンブロ（中型8・強敵2） | 10 | 同上 | 同上 | 未着手 |
| 大ボス（持ち主のない名前、閉じた朝箱、帰路のない夜） | 3 | 同上 | 同上 | 未着手 |
| 看板の敵（敵48体の中の8体） | 8 | 上に加え、過去の断片3段階 | `src/game/data/spotlightEnemyCharacterSource.ts` | 未着手。49体目として足さない |

### 3.3 ステージ

| 種類 | 数 | 要る絵 | 正本 | 今の状態 |
| --- | --- | --- | --- | --- |
| 戦闘背景（390×844） | 20 | 背景、多重スクロールの層、サムネイル、床の模様 | `src/game/data/stageProductionDatabase.ts`、`docs/149-stage-visual-bible.md` | Stage1「忘れられた夜道」だけ本番（U48、2026-12-13 に v13 へ差し替え。外周の店・傘立て・ランタンまで画面に入る。右下の巾着は下のHUDにほぼ隠れる）。ほかは未着手 |

### 3.4 戦いの道具と効果

| 種類 | 数 | 正本 | 今の状態 |
| --- | --- | --- | --- |
| アイテム（アイコン、カード、拾得物、進化、枠） | 105×5 | `src/game/data/itemAssetProductionDatabase.ts` | 経験値の拾得物（pickup-exp）は v03 を本番に反映済み（2026-12-13）。回復は本番の仮素材 |
| 基本の武器 | 24（採用16・現行8、保留4） | `docs/title1-content-master-integrity-v1.md` | 弾は仮素材1種が本番。武器ごとの生成契約は未確認 |
| 戦闘アイテム | 18 | 同上 | 未確認 |
| 変化（進化） | 38（採用29、保留9） | 同上 | 演出の生成契約は未確認 |
| 状態異常・属性のアイコン | 16・14 | 同上 | 生成契約は未確認 |
| 効果（当たり、撃破、移動の跡、範囲3種、黒耀4段階） | 10 | U48 | 本番の仮素材（図形に近い） |
| 灯紋（A〜Z、通常・暁・黒耀・空） | 20人×4 | `src/game/data/assetFactoryCatalog.ts` | 未着手 |

### 3.5 画面（UI）とお店まわり

| 種類 | 数 | 正本 | 今の状態 |
| --- | --- | --- | --- |
| 戦闘中の HUD、レベルアップ、入れ替え、結果、ステージ選択の部品 | 30 | U48 `approved-production-set.json`、`docs/unity-ui-design-system-v1.md` | 本番（九分割の枠） |
| 最初の画面・ステージ選択・案内・設定の部品 | 12 | `Resources/U45Candidates/UI`（`AppQualityAssetProvider.cs`） | 本番 |
| 結果・灯録・共通の部品 | 22 | `Resources/U46Candidates/UI`（`U46UiAssetCatalog.cs`） | 本番 |
| 画面の一覧と要件 | — | `docs/53-screen-functional-requirements.md` | — |
| タイトルロゴ、アプリのアイコン、ストアの画像 | — | `docs/store-creative-capture-plan.md`、完成ゲート G7 | 未着手 |
| 実績のしるし | 14 | `docs/title1-content-master-integrity-v1.md` | 未確認 |

## 4. キャラクターと敵をしっかり作る手順

### 機械で止める決まり

承認の PR を作る前に、取り込み処理が次を確かめる（`image-brief-queue.mjs` の `briefConsistencyError`、CI のテストは一覧のすべての指示に同じ検査をかける）。合わなければ PR を作らず、エラーとして知らせる。

- キャラクター（`char-`）と敵（`enemy-`）の master の指示に、画風の言葉（`character-sheet-labels.json` の `styleAnchor`、今は「紙の絵本のような」）が入っている。「デフォルメ」は入れない。
- キャラクターのシート2以降とゲーム用の絵は、その人の絵柄の正本（同じファイルの `canonicalSheet01`）を参照に付けている。正本が無い人は、先にシート1を作る。

新しい人のシート1を正本にするときは、`canonicalSheet01` にその原本を足す（Human の判断を記録してから）。


### キャラクター（1人ずつ、この順）

1. 外見の契約と、デザインの作り方の正本（`docs/visual/visual-design-production-master-v1.md`：人物→姿勢→顔→髪→シルエット→服の順、ドットやアイコンへの縮め方。Core5 は `docs/visual/core5-identity-geometry-master-v1.md` も）を読む。契約は（顔の形、目、眉、まつげ、鼻、口、頬の印、髪、体つき、装身具、服の作り、表情、避けること）。契約に無い特徴を発明しない。
2. **設定シート1**（4面図）を作る。これがその人の絵の正本になる。左右は本人基準と画面の向きの両方で書く。
3. 設定シート2〜4（顔と表情、服と持ち物、シルエットと動き）は、必ず設定シート1の原本を参照に付けて作る。
4. ゲーム用の絵（操作キャラのシート、アイコン、立ち絵、カットイン、灯紋）は、設定シート1〜4を参照に付ける。ドットの作りは U48 のユイに合わせる。
5. 台紙を作り、レビューで「本人を見分ける要点」「左右の一致」「避けること」と、4.5 の年代・伏線・時期・似方を確かめて記録する。

Core5 で起きた失敗（2つの横向きが同じ向き、背面で左右が入れ替わらない、片耳の飾りが入れ替わる、細い線が縮小で消える）は [DOT_GENERATION_GUIDE.md](DOT_GENERATION_GUIDE.md) にある。次の人の指示を書く前に読む。

### 敵（系統ごとに、この順）

敵にはまだ設定画が1枚も無い。48体を一度に作らず、系統の基準を先に決める。

1. **系統の基準シート**を作る：オンブ、オンブロ、大ボス。今の本番の「オンブ 墨」（丸い黒インクの影、短い芽、腕なし、黄色い丸い目）をオンブの基準にする。
2. 1体ずつの設定画（`reference`）を作る。参照には系統の基準シートを付け、`enemyProductionDatabase.ts` の役割、誤読、ほどけた後の手がかり、動き、攻撃の予兆、シルエット、色を指示に入れる。
3. 動きのシートと攻撃のシート（1440×1080、180px のセル）を、設定画を参照に作る。
4. 図鑑アイコンを作る。
5. 看板の敵8体は、`spotlightEnemyCharacterSource.ts` の気持ち（欲しいもの、怖いもの、矛盾）が姿に出ているかを確かめる。

敵のレビューで見ること：プレイヤーと見間違えない、ほかの敵と形で見分けられる、攻撃の予兆が読める、怖すぎないが小物っぽい寂しさがある。

## 4.5 物語・伏線・年代を絵に入れる

絵は見た目だけで決めない。その絵に入るべき物語・伏線・年代の証拠を、生成指示を書く前に正本から拾い、レビューで入っているかと、早すぎるネタばらしになっていないかを確かめる。

### 絵ごとに読む正本

| 絵 | 読む正本 | 絵に入れるもの | 守ること |
| --- | --- | --- | --- |
| Core5 の服と持ち物（シート3）、ゲーム用の絵 | `docs/visual/core5-era-life-design-master-v1.md`（年代ごとの服の理由と確認項目） | その人が暮らした年代の、服の作りの理由、持ち歩く物、収納、修理と使い込みの跡 | 年代を服の流行だけで説明しない（ぼろ服の戦後、レトロ服の70年代、ネオンの未来などにしない） |
| 人物の持ち物 | `docs/world-mystery-foreshadow-payoff-ledger-v1.md`（伏線の台帳）、`src/game/data/namedObjectRegistry.ts` | 伏線になる跡（例：ユイのランタンの古い修理痕 M-B01） | 誰が直したか、血縁などの答えを描かない |
| 人物どうしの似方 | `docs/cross-era-lineage-reveal-map-v1.md` | 説明しない小さな似方（手癖など）だけ | 顔を似せてすぐばれるようにしない。顔の似方だけを証拠にしない |
| 表情（シート2）、黒耀化の姿・カットイン | `docs/character-deep-core-book-v1.md`、`docs/BLACK-YOUKA.md`、台帳 M-C02 | 黒耀化は別人ではなく、本人のふだんの癖や願いが極端になった姿 | 別人格や乗っ取りに見せない |
| 敵の設定画、看板の敵8体 | `src/game/data/enemyProductionDatabase.ts`（誤読、ほどけた後の手がかり）、`src/game/data/spotlightEnemyCharacterSource.ts`、`docs/175-seven-misreadings-enemy-canon.md` | その敵の誤読が形と動きに出ていること、ほどけた後に何が残るか | 看板の敵の過去を、脅威より先に同情させる絵にしない |
| ステージ背景 | `docs/stage-world-lore-integration-v1.md`（ステージごとの手がかりと禁止）、`docs/149-stage-visual-bible.md` | そのステージの生活の跡、年代の証拠、手がかり（例：Stage1 は傘立て、閉店札、落とし物、年代の分からない小物） | 夢の世界の成り立ちを説明しない。普通の日の出を描かない。年代の差は小物・道・記録から出す |
| 朔夜座、群青残響録 | `docs/sakuyaza-current-identity-v1.md`、`docs/gunjo-zankyoroku-current-v1.md`、台帳 7〜8章 | 人物としての姿 | 群青残響録を軍団や固定のボス一覧として描かない |
| 星空、星獣、月 | `docs/00-current-story-world-master.md` 13〜14章、台帳 M-B05〜B07 | 星は見える、年代で星座の結び方が違い得る、月の欠けは事件の深さ | 星座の違いや星獣の正体の答えを描かない |

### ネタばらしの時期

ゲームに入る絵（アイコン、カットイン、背景、図鑑）は、それが見える時期の情報だけを描く（台帳 14章）。

| 時期 | 描いてよいもの |
| --- | --- |
| 序盤 | ふだんの暮らし、小さな年代の食い違い、安定した夜空 |
| 中盤 | 年代が違う証拠、月の欠けの矛盾、朔夜座どうしの繰り返す関係、星座の名前の食い違い |
| 終盤 | 目覚めの決まり、朔夜座の正体、黒耀化の読み直し、その事件の答え |
| クリア後 | 群青残響録の記録、伏線の読み直し、シリーズの謎の手がかり |

設定シートは制作用の資料で、ゲームには出ない。終盤の情報を描いてもよいが、そこから作るゲーム用の絵は時期に合わせる。

### 伏線の数と置き方

- 本編で必ず回収する謎（台帳の C）は、見た目・ふるまい・物や記録の3つで示すのが望ましい。後作に続く謎（B・A）は2つ以上。見た目はそのうちの1つを担う。
- 初めて見たときは自然な意味に見え、回収後に意味が深まるように描く（台帳 13章）。意味のない謎の印を増やさない。
- 新しい伏線を絵から発明しない。台帳に無い手がかりを足したくなったら、台帳への追加として Human に聞く。

### レビューで確かめること（足す）

- 年代：服だけで年代を説明していない。持ち物に暮らしの理由がある。修理と使い込みに理由がある（年代の正本 8章の確認項目）。
- 伏線：入るべき手がかりが入っている。答え（誰が、なぜ）を描いていない。
- 時期：ゲームに入る絵が、見える時期より先の情報を描いていない。
- 似方：時代をまたぐ人物どうしの顔を似せていない。

## 5. 作る順番

前のものが後のものの参照になる順に並べた。

1. Core5 の設定シート2〜4（15枚）。
2. 敵の系統の基準シート（オンブ、オンブロ、大ボス）。
3. 残る Current21 の16人の設定シート1。
4. 敵48体の設定画。
5. 朔夜座8人、星獣21、名のある持ち物21。
6. ステージ背景20（Stage1 から）。
7. ゲーム用の絵：キャラのシート、敵のシート、アイテム、効果。
8. UI、灯紋、タイトルロゴ、アプリのアイコン、ストアの画像。

Unity への差し替えは、生成がすべて終わってからまとめて行う（Human 決定 2026-12-08）。

## 6. 食い違いと未確認

| 項目 | 内容 | 扱い |
| --- | --- | --- |
| 操作キャラのユイ（U48） | 本番のシートは今の絵柄の正本より前の絵で、フードをかぶり黄色い服を着ている。設定シート1 v02 と合わない（2026-12-13 に見比べて確認）。 | 使われる14コマを3頭身で作り直す。最初は `char-yui-game-idle-right` |
| 武器・状態異常・属性・変化・実績の絵 | 専用の生成契約があるかを確かめていない。 | 5章の7に進む前に調べる |
| Stage1 の背景（本番と v12） | 題材（ランタン、紙片、黒インクの水たまり）はあるが、物語の手がかりの傘立てと閉店札が無く、年代の分からない小物も読み取れない。根拠の無い花の形の飾りがある（2026-12-08 照らし合わせ、`image-brief-reviews.md`）。 | 次の版の生成指示で、中央を空けたまま外周に足す |
| Heavy Design（画面全体のデザイン）の状態 | `docs/design-documentation-readiness-control-center-v1.md` と `workflow-state.json` は「画像生成を始めていない」状態のまま（検査 `check-heavy-design-documentation.ts` もこれを確かめる）。キャラクターと敵の設定画は 2026-12-08 の決定で生成しているが、UI と画面全体の絵はこの流れの関門（Human の選択）を通す。状態は Human が決めるので、Claude は書き換えない。 | 5章の8（UI など）に進む前に Human に聞く |
| `design-production-completeness-gates-v1.md` の HOLD | 2026-07-27 の「画像生成を始めない」という状態は、2026-12-08 の Human 決定（Claude が指示を書き、全部採用）で、この一覧の生成指示については解かれている。ほかのゲート（G1〜G8）は残る。 | Unity へ入れる前に G1〜G8 を確かめる |
