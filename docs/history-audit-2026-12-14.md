# ヨルノシルベ — 決定と古い文書の洗い出し（2026-12-14）

Date: 2026-12-14
目的：2026-12-14にHumanが決めたことと、これまでの文書・データの食い違いを一度すべて出す。**この文書は一覧だけで、古い文書はまだ直していない。** 直す順番はHumanが決める。

調べた範囲：リポジトリ vamp-pon-v06 の docs（899ファイル、うち md 876）、`src/game/data`、`data/visual`。履歴は3,546コミット（最初は2026-06-13）。ほかのフォルダ（vamp-pon、vamp-pon-intake、vamp-pon-v06-unity-qa）は、同じGitHubリポジトリの作業用コピーで、別の資料は無い。Google Driveで、2160や4つの時代を探したが、該当は無かった。

# 1. 2026-12-14に決めたこと

| # | 決定 | 記録先 |
|---|---|---|
| 1 | 作品の目的：かわいさと関係性が最優先。続編・海外版も同じ型 | 正本 0.1 |
| 2 | 時代は4つ：60年代・90年代・現代・2160年代 | 正本 0.2 |
| 3 | 同じ時代の人が、同じ地域の同じ事件に巻き込まれる | 正本 0.2 |
| 4 | 過去の事件は史実の仕組み＋オリジナル＋風刺。現代はオリジナル | 正本 0.2、`s1-scene-and-clue-order-v1.md` 4章 |
| 5 | 主人公は現代。S1＝2026、S2＝2027、S3＝2028 | `twelve-incident-season-plan-and-merch-v1.md` |
| 6 | 5人は高校生のときに事件へ。夢では全員17歳 | `high-school-family-clue-design-v1.md` |
| 7 | ユイは2009年ごろ生まれ（1990年代生まれを変更） | 正本、同上 |
| 8 | 5人の傷：トモリB、ミチルA、ナギA、ユイA、アサA | `core5-wound-to-reality-candidates-v1.md` |
| 9 | S1の遊ぶ順番は年の順 | `s1-scene-and-clue-order-v1.md` |
| 10 | 21人全員がプレイアブルで同じ重み | 正本 0.2 |
| 11 | 事件の主役はその世代。他の世代は夢で助ける。夢で強くなり、現実で事件の前に目覚めて解決する | 正本 0.2、同上 1.1 |
| 12 | 最後に、年を重ねた過去の仲間と現代で再会する。解決後も夢の暮らしは続く | 正本 0.2 |
| 13 | 星獣と紋章はグッズ化も考える | `twelve-incident-season-plan-and-merch-v1.md` |
| 14 | きょうだい・両親・子ども・おばあちゃんの余白と、推理できる伏線 | `high-school-family-clue-design-v1.md` |
| 15 | 「リトルバスターズ！のような」構成を目指す | 下の4章 |

# 2. 古い文書・データとの食い違い

重さ：◎＝作品の芯に関わる／○＝直さないと矛盾する／△＝用語・例の古さ。

| # | 古い記述 | 場所 | 新しい決定 | 重さ |
|---|---|---|---|---|
| 1 | Core5は5つの別の時代 | `core5-era-character-master-v1.md`（注記済み）、`era-incident-evidence-supporting-cast-matrix-v1.md`、`named-object-runtime-connection-core5-stage1-2026-07-29.md`、`world-human-decision-queue-v1.md`、正本の2・4・21章 | 時代は4つ。トモリとミチルが同じ60年代 | ◎ |
| 2 | 5つのEra大事件（トモリ・ミチル・ナギ・ユイ・アサに1つずつ）。**4つにすると決定済み（Human 2026-12-14）。データとテストの修正は未実施** | `era-major-incident-family-lens-atlas-v1.md`、`src/game/data/eraMajorIncidentFamilyLens.ts`、`eraIncidentEvidenceSupportingCast.ts`、`sakuyazaEraIncidentStance.ts` | 4つの事件。60年代は2人で1つ | ◎ |
| 3 | 事件の現実の当事者は、Core5本人だけ。ほかは夢の関与 | `era-incident-evidence-supporting-cast-matrix-v1.md` 0章 | 21人全員がプレイアブルで、同じ時代の人は事件の当事者 | ◎ |
| 4 | 事件の解決は、事件の中や後（解決でResolution Waking） | 正本9・25章、`cross-era-lineage-memory-bible-v1.md` | 事件の前に目覚めて、現実で解決する | ○ |
| 5 | 大人として扱う | `character-height-age-era-lineup-v1.md`、ユイの設定資料（`visual/core5-era-life-design-master-v1.md`、`data/visual/*` の `1990s_born_...` という名前） | 5人は17歳。ユイは2009年ごろ生まれ。データの名前は変えていない | ○ |
| 6 | 夢の食堂に酒棚、喫煙者3人以上、酒盛り | 正本（食糧庫方式、10章あたり）、`core5-era-character-master-v1.md` | **決定（Human 2026-12-14）：夢の中では年齢に関係なく飲める・吸える。** 年齢は各キャラの設定どおり。**案（描き方）：** 現実には持ち込まない。コヨリ（子ども）は飲酒・喫煙をしない。17歳の5人は、乾杯や酒器は描いてよいが、喫煙の絵は使わない。年齢区分の審査・販売先の規則・グッズでは、未成年に見えるキャラの飲酒・喫煙の絵を避けるほうが安全（要確認） | ◎ |
| 7 | 恋愛は存在してよい（無関係な同世代または成人同士） | `character-book-v1.md` 2.4 | 5人は17歳の友情・仲間が軸。未成年の恋愛は主軸にしない | ○ |
| 8 | S2・S3は海外を主舞台にする案 | `season-2-3-overseas-culture-constellation-memory.md` | S2京浜、S3新宿（案）。海外は国ごとの続編の型で | ○ |
| 9 | 1940年代・1980年代・2000年代という例 | `story-book-v1.md`、`gunjo-zankyoroku-current-v1.md`、`constellation-*`、`world-human-decision-queue-v1.md` ほか約10件 | 例は取り下げ済み。4つの時代に合わせて読み直す | △ |
| 10 | S1の敵は朔夜座8人。敵と事件の関係が未定 | `ENEMIES.md`、朔夜座を含む約44文書 | 事件は社会の問題が主。敵が事件の戦闘役かは未決定（正本の未決定欄） | ◎ |
| 11 | 戦闘やbuild（周回アクション）が最優先 | `game-core-book-v1.md`（注記済み） | かわいさと関係性が最優先 | ○ |
| 12 | 時代の見せ方：服や持ち物 | `core5-era-appearance-overlay-v1.md` など | 夢では服が時代の証拠にならない。言葉・手つき・知識で | △ |
| 13 | 血縁Reveal：S1は0、S2に1本、S3に1本 | `cross-era-lineage-reveal-map-v1.md` | 新しい案（ナギ→ユイ、トモリ→ナギ）は、これと矛盾しない。ただし「トモリ→トウマ」の案は、トウマが未昇格のため、新しい案へ置き換える | △ |

## 触らないもの
- **ハッシュで固定された文書**（docs 88・181）と、Heavy Designの `workflow-state.json`：編集しない。
- 機械が読むデータの `1990s_born_...` という名前：名前だけの識別子で、変えると検査用データが壊れる。
- 5つの事件の `src/game/data` ファイル：テストが参照している。直すなら、テストごと変える。

# 3. 古い文書をどう直すか

**1回目（注記）は2026-12-14に実施済み（Human承認）。** 注記を入れたのは、食い違い1〜3・5・7〜10の10文書（事件の証拠と脇役の表、5つの事件の資料、物の接続、決定の待ち行列、年齢の一覧、物語の本、群青残響録、S2・S3の海外、キャラクターの本、敵の資料）。2・3回目は未実施。

（以下は元の案）

## 3回目（データとテスト）の作業の範囲

5つの事件を4つにするには、次を同時に直す。どれか1つだけ直すと、検査が落ちる。

| 種類 | ファイル | 直すこと |
|---|---|---|
| データ | `src/game/data/core5EraCanon.ts` | トモリとミチルの時代を同じ60年代にする（今は別の時代のID） |
| データ | `src/game/data/eraMajorIncidentFamilyLens.ts` | 事件を5つから4つへ。60年代は1つに統合。S1・S2の事件の割り当てを直す |
| データ | `src/game/data/eraIncidentEvidenceSupportingCast.ts`、`sakuyazaEraIncidentStance.ts` | 事件の数と、事件IDの参照を直す |
| データ | `src/game/data/eraHouseholdOrdinaryLifeReservoir.ts`、`storyWorldMasterSource.ts` | 時代IDを直す |
| データ | `data/character-assets/manifests/visual-pre-game-fixed-master-rows.v1.json` | 時代IDを含む行がある。**絵の作業と関わるので、内容と検査（ハッシュ）を確認してから** |
| 検査 | `scripts/quality/check-era-major-incidents.ts`、`check-era-incident-evidence-supporting-cast.ts`、`check-sakuyaza-era-incident-stance.ts`、`check-world-setting-expansion.ts`、`check-era-household-ordinary-life-reservoir.ts`、`check-story-temporal-map-read-model.ts` | 「5つ」「5/5」の確認を、4つに直す |
| 文書 | `docs/world-historical-incident-ledger-v1.md` | 5つの事件名と時代IDの記述を、4つに直す |
| 検査の設定 | `.github/workflows/era-major-incidents.yml` | 対象ファイルは変わらない。確認のみ |

進め方：①時代IDと事件を設計どおりに決める（60年代の事件名は「隣の線路」）→ ②データ → ③検査 → ④文書 → ⑤すべての検査を実行。ハッシュで固定された文書とHeavy Designの `workflow-state.json` は触らない。

食い違いを、軽い順に3回に分けて直す。

1. **注記だけ入れる（安全）：** 上の1・2・3・5・9の文書に、「2026-12-14に変更。上流は正本0.2」を1行入れる。内容は変えない。
2. **文書の本文を直す：** 食い違い4・6・7・8・11を、新しい決定に合わせて書き直す。人の確認が要る（6と7は、年齢と表現の安全に関わる）。
3. **データとテストを直す：** 5つの事件を4つにし、`src/game/data` とテストを変える。大きい変更なので、独立して進める。

# 4. 「リトルバスターズ！のような」構成について

- **似ている所：** 仲間が、現実から離れた場所で関係を深め、そこで強くなって、現実の危機に向き合う。日常の積み重ねが、最後の力になる。
- **既存の決まり：** `story-book-v1.md` 120行は、日常の積み重ねの感情構造は参考にしてよいが、「一つの事故」「死後世界」「全員が同じ悲劇」はコピーしないとしている。`123-angel-beats-inspired-emotional-motifs.md` も、設定・固有名詞・台詞は使わないと書いている。
- **このリポジトリの違い：** 事件が4つ（別の時代・別の地域）、事件は社会の仕組みを風刺したもの、主人公が時代ごとに分かれる、夢が朝の来ない夜、星獣と紋章、続編の型がある。**共通点は、「夢の中で強くなる」「現実の危機を事前に防ぐ」という広い骨組みだけ。**
- **避けること：** 特定のキャラクター配置、野球チームという型、事故の描き方、世界の仕掛けの明かし方、名前。参考にする時は、元作品の固有の設定を、台詞や構造ごと写さない。
- 「夢で訓練し、事件の前に現実で解決する」は、広い骨組みとして使う。具体的な場面は、このリポジトリ独自のもの（4つの事件、ランタン、名札、夢の食堂）で作る。

# 5. 人が決めること

1. 古い文書を、3章の順で直してよいか。
2. （決定済み）年齢は各キャラの設定どおり。夢では飲酒・喫煙ができる。上の描き方の案でよいか。
3. 敵（朔夜座）と事件の関係：事件の戦闘役か、別の層か。
4. ユイのゲーム内の絵の見た目年齢（17歳に合うか）の確認。
