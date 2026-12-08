# Unity で使う画像の一覧と移行手順

2026-12-08 時点。生成した候補を Unity の本番素材へ入れるときの、置き場所・取り込み設定・ドットの作りをまとめる。数値は実ファイルとリポジトリの定義から測った値。生成指示の注意点は [DOT_GENERATION_GUIDE.md](DOT_GENERATION_GUIDE.md)。

## 1. 今 Unity が本番で使っている画像（U48、46群）

正本は `docs/design-targets/generated/unity-u48/approved-production-set.json`（46群すべて runtime-approved）。置き場所は `unity/VampPonUnity/Assets/_Project/Art/Production/U48/{Gameplay,UI}/<素材>.png`。差し替えは同じパス・同じ `.meta`（GUID）のまま中身だけを入れ替える。

「2×2の粒」は、偶数位置の 2×2 画素がすべて同じ色の割合（100% なら半分の解像度のドットを2倍にした絵）。「半透明の縁」は見えている画素のうち不透明度が 1〜254 の割合。

| 素材 | 区分 | 寸法 | 分割 | PPU | 補間 | 2×2の粒 | 色数 | 半透明の縁 | 生成ループ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| player-yui | ゲーム | 1440×1080 | Multiple | 150 | Point | 0% | 156502 | 9% | 未着手 |
| enemy-onbu | ゲーム | 1440×1080 | Multiple | 120 | Point | 45% | 6894 | 14% | 作業表あり |
| stage1-background | ゲーム | 390×844 | Single | 64 | Point | 97% | 3553 | 0% | 作業表あり |
| pickup-exp | ゲーム | 180×180 | Single | 100 | Point | 100% | 3 | 0% | 作業表あり |
| pickup-healing | ゲーム | 180×180 | Single | 100 | Point | 100% | 5 | 0% | 未着手 |
| common-projectile | ゲーム | 180×180 | Single | 100 | Point | 100% | 2 | 9% | 未着手 |
| hit-effect | ゲーム | 180×180 | Single | 100 | Point | 100% | 1 | 0% | 未着手 |
| enemy-death-effect | ゲーム | 180×180 | Single | 100 | Point | 100% | 3 | 0% | 未着手 |
| movement-trail | ゲーム | 180×180 | Single | 100 | Point | 100% | 1 | 50% | 未着手 |
| ground-area-black-ink-bottle | ゲーム | 180×180 | Single | 180 | Point | 100% | 3 | 50% | 未着手 |
| ground-area-streetlamp-ring | ゲーム | 180×180 | Single | 180 | Point | 100% | 2 | 55% | 未着手 |
| ground-area-dawn-ink-lamp | ゲーム | 180×180 | Single | 180 | Point | 100% | 5 | 50% | 未着手 |
| kokuyou-charging | ゲーム | 180×180 | Single | 180 | Point | 100% | 0 | 0% | 未着手 |
| kokuyou-ready | ゲーム | 180×180 | Single | 180 | Point | 100% | 1 | 50% | 未着手 |
| kokuyou-active | ゲーム | 180×180 | Single | 180 | Point | 100% | 2 | 50% | 未着手 |
| kokuyou-recovery | ゲーム | 180×180 | Single | 180 | Point | 100% | 1 | 50% | 未着手 |
| hud-hp-frame | UI | 240×120 | Sliced | 100 | Bilinear | 89% | 7 | 50% | 未着手 |
| hud-inventory-passive-slot | UI | 240×120 | Sliced | 100 | Bilinear | 88% | 6 | 50% | 未着手 |
| hud-inventory-weapon-slot | UI | 240×120 | Sliced | 100 | Bilinear | 87% | 6 | 50% | 未着手 |
| hud-kokuyou-gauge-frame | UI | 240×120 | Sliced | 100 | Bilinear | 86% | 8 | 50% | 未着手 |
| hud-rare-slot | UI | 240×120 | Sliced | 100 | Bilinear | 86% | 8 | 50% | 未着手 |
| hud-timer-frame | UI | 240×120 | Sliced | 100 | Bilinear | 89% | 7 | 50% | 未着手 |
| hud-top-status-frame | UI | 240×120 | Sliced | 100 | Bilinear | 89% | 7 | 50% | 未着手 |
| levelup-card-background | UI | 240×120 | Sliced | 100 | Bilinear | 86% | 8 | 50% | 未着手 |
| levelup-decline-button | UI | 240×120 | Sliced | 100 | Bilinear | 89% | 7 | 50% | 未着手 |
| levelup-description-area | UI | 240×120 | Sliced | 100 | Bilinear | 89% | 7 | 50% | 未着手 |
| levelup-icon-frame | UI | 240×120 | Sliced | 100 | Bilinear | 89% | 7 | 50% | 未着手 |
| levelup-selection-feedback | UI | 240×120 | Sliced | 100 | Bilinear | 87% | 6 | 50% | 未着手 |
| levelup-title-area | UI | 240×120 | Sliced | 100 | Bilinear | 86% | 8 | 50% | 未着手 |
| replacement-cancel-button | UI | 240×120 | Sliced | 100 | Bilinear | 89% | 7 | 50% | 未着手 |
| replacement-confirm-button | UI | 240×120 | Sliced | 100 | Bilinear | 89% | 7 | 50% | 未着手 |
| replacement-incoming-candidate-panel | UI | 240×120 | Sliced | 100 | Bilinear | 86% | 8 | 50% | 未着手 |
| replacement-modal-background | UI | 240×120 | Sliced | 100 | Bilinear | 86% | 8 | 50% | 未着手 |
| replacement-owned-slot-row | UI | 240×120 | Sliced | 100 | Bilinear | 88% | 6 | 50% | 未着手 |
| replacement-selected-slot-state | UI | 240×120 | Sliced | 100 | Bilinear | 88% | 6 | 50% | 未着手 |
| result-evolution-awakening-row | UI | 240×120 | Sliced | 100 | Bilinear | 87% | 6 | 50% | 未着手 |
| result-inventory-row | UI | 240×120 | Sliced | 100 | Bilinear | 88% | 6 | 50% | 未着手 |
| result-main-panel | UI | 240×120 | Sliced | 100 | Bilinear | 86% | 8 | 50% | 未着手 |
| result-retry-button | UI | 240×120 | Sliced | 100 | Bilinear | 89% | 7 | 50% | 未着手 |
| result-return-button | UI | 240×120 | Sliced | 100 | Bilinear | 89% | 7 | 50% | 未着手 |
| result-summary-header | UI | 240×120 | Sliced | 100 | Bilinear | 86% | 8 | 50% | 未着手 |
| stage-select-locked-unlocked-state | UI | 240×120 | Sliced | 100 | Bilinear | 86% | 8 | 50% | 未着手 |
| stage-select-metadata-row | UI | 240×120 | Sliced | 100 | Bilinear | 86% | 8 | 50% | 未着手 |
| stage-select-primary-button | UI | 240×120 | Sliced | 100 | Bilinear | 89% | 7 | 50% | 未着手 |
| stage-select-stage-card | UI | 240×120 | Sliced | 100 | Bilinear | 86% | 8 | 50% | 未着手 |
| stage-select-title-frame | UI | 240×120 | Sliced | 100 | Bilinear | 86% | 8 | 50% | 未着手 |

読み取れること:

- ゲーム画面の小物（拾得物・弾・効果・範囲・黒耀）はすべて 2×2 の粒で、色は 1〜5 色。今の多くは図形に近い仮素材で、作り直すなら同じ粒と少ない色に合わせる。
- ユイとオンブのシートは粒の格子がなく、縁が半透明のなめらかな絵。差し替えたコマだけ縁を硬くすると、アニメで縁がちらつく。
- 背景は 2×2 の粒（195×422 のドットを2倍）。
- UI は Bilinear・九分割（Sliced）。ドットの粒より、九分割の枠（border）と伸ばしたときの崩れを確認する。

## 2. U48 以外に Unity のコードが読む画像

| 場所 | 読むコード | 枚数 | 扱い |
| --- | --- | --- | --- |
| `Resources/U45Candidates/UI/` | `AppQualityAssetProvider.cs` | 12 | 本番で使う（2026-12-08 にコードで確認）。最初の画面・ステージ選択・初回案内・設定の紙ボタンと灯りの飾り、`U1Stage1SceneBootstrap` の地図パネル・墨の区切り・ステージカード枠・戦闘上部の枠・持ち物枠・仮想スティックの輪。移行対象 |
| `Resources/U46Candidates/UI/{Collection,Result,Common}` | `U46UiAssetCatalog.cs` | 22 | 本番で使う（同日確認）。結果画面・灯録（コレクション）画面・`U46RuntimeShell`。移行対象 |
| `Resources/RuntimeVisuals/Stage1/` | `RuntimeVisualAssetProvider.cs` | 4 ほか | 本番の提供元は U48 を使う設定（`unity-runtime-visual-readiness`）。旧経路として残っている |
| `Resources/U8Candidates`、`U10Candidates` | 証拠撮影・Prefab 試作のエディタ用スクリプトだけ | — | ゲーム本体の移行対象ではない |
| `Resources/U48Preview` | U48 の比較撮影用 | — | 比較用。本番ではない |

## 3. ヨルノシルベ1 の全体で必要になる画像

生成契約（`src/game/data/assetGenerationPolicy.ts` の 977 件）に寸法と形式がある。Unity に入るのは主にゲーム用の行。

| 種類 | 対象数 | 寸法・形式（契約） | Unity での用途 |
| --- | --- | --- | --- |
| キャラクターのシート `sprite_sheet_180` | 20 | 1440×1080 RGBA、8列×6行、180px のセル | 操作キャラ（ユイの U48 と同じ作り） |
| キャラクターのカットイン（通常・夜明け・黒耀） | 20×3 | 1440×360 RGBA | 演出 |
| キャラクターの紋章 | 20×4 | 512×512、#00FF00 背景を抜く | UI |
| 敵のシート `sprite_sheet_180` / `attack_sheet` | 48 / 48 | 1440×1080 RGBA、180px のセル | 敵（オンブの U48 と同じ作り） |
| 敵の図鑑アイコン | 48 | 512×512、#00FF00 背景を抜く | 図鑑 |
| ステージ背景 `background_390x844` | 20 | 390×844 | 戦闘背景（Stage1 の U48 と同じ作り） |
| 多重スクロール層・サムネイル・床の模様 | 20×3 | 契約による | 背景・ステージ選択 |
| アイテム（アイコン64・カード512・拾得32・進化・枠128） | 105×5 | 契約による、RGBA | HUD・カード・拾得物 |

ほかに、ステージ20・敵48・Base 武器24・戦闘アイテム18・変身38・状態異常16・属性14・実績14 がゲーム内容の正本にある（`docs/title1-content-master-integrity-v1.md`）。武器の弾・状態異常と属性のアイコン・変身の演出に専用の生成契約があるかは未確認（UNKNOWN）。

設定画（キャラクターの設定シート4枚 × 36人など、`visual-image-production-list.v1.json` の 486 件）は生成の参照に使う資料で、Unity には入らない。

## 4. 生成した候補を Unity へ入れる手順

全部の生成が終わってからまとめて行う（Human 決定 2026-12-08）。

1. 作業表の `candidateVxx.processing.pngSha256` が付いた比較画像（`review.png`）を選ぶ。加工は素材ごとの `dotStandard`（粒・縁）に合わせ済みであること。
2. `docs/design-targets/generated/unity-u48/human-production-overrides.json` に上書きの記録を足す（置き換える候補・本番の SHA-256・元の SHA-256・GUID を保つこと）。
3. 本番 PNG だけを入れ替える。`.meta` は触らない（PPU・補間・分割・九分割の枠が変わらない）。シートは 1440×1080 と 180px のセルの並びを保つ。
4. `approved-production-set.json` の `productionSha256` とカタログの SHA-256 を更新し、`check-unity-u48-approved-production-set.ts` を通す。
5. `capture-u48-production-visuals-simulator.py --only <群>` で撮り直し、現行との横並びで確認する。

## 5. 移行前に片付けること

- 経験値の拾得物 v02 は、粒・二値の縁・色数をそろえる加工（`pixelScale: 2`、`alphaThreshold: 128`、`maxColors: 3`）で本番と同じ作りにできる（2026-12-08 に試験で確認）。ただし v02 の細い青緑の光の線は 2×2 の粒より細く、加工で消える。差し替え用に、太く濃い折り目で描き直す v03 を生成一覧へ入れた（本番の折り目が数字の7に見える点も直す）。
- Stage1 背景 v12 の比較画像は 2×2 の粒を保たない旧加工で作った。新しい加工（`pixelScale: 2`）で原本から作り直せば粒の一致は 100% になる（2026-12-08 に試験で確認）。
- 2 の表の U45・U46 の画像は本番で使う。U48 と別の置き場なので、生成ループの作業表へ載せるかを決める（未着手）。
