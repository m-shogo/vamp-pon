# ヨルノシルベのドット素材制作索引

候補制作を始めるときは、素材IDから契約・参照画像・現行素材を引き、修正範囲と比較条件を決める。採否と実行可否は下記の既存の正本で確認する。

## 制作リストと世界観

| 確認すること | 参照先 |
| --- | --- |
| 何を作るか、どの素材が先に必要か | [画像制作台帳](../../data/character-assets/manifests/visual-image-production-list.v1.json)、[生成バックログ・保留](../../data/character-assets/manifests/visual-image-generation-backlog.v1.json)、[画面別素材キュー](visual-asset-generation-queue.json) |
| 世界観、名称、灯具、黒耀化 | [制作の正本](../181-current-production-canon.md)、[採用ビジュアルの方向](../88-adopted-visual-direction.md)、[画面ごとの表現方針](../visual-production-system.md) |
| 素材の仕様と参照画像 | [生成契約](../../src/game/data/assetGenerationPolicy.ts)、[Golden Reference台帳](../../src/game/data/goldenReferenceRegistry.ts)、[Core5キャラ参照ボード](../../assets/reference/character-master/core5/) |
| 画面に出ている比較基準 | [U48採用素材](../unity-u48-human-asset-approval-2026-07-21.md)、[U48戦闘キャプチャ](../design-targets/generated/unity-u48/batch-a/live-captures/) |

## 素材ごとのルール

| 素材 | 制作で固定するもの | 比較で判断すること |
| --- | --- | --- |
| キャラ | [造形契約](../../src/game/data/characterAppearanceGenerationContracts.ts)の輪郭・衣装と、[持ち手・装備台帳](../../src/game/data/characterHandednessEquipmentRegistry.ts)の左右。基準ポーズ・接地点・承認済みセル。 | 実ゲームサイズでの同一性、持ち手、動作の予備と戻り。新規生成前に[キャラ参照ポリシー](../153-character-visual-reference-policy.md)とバックログを確認する。 |
| 敵 | [敵制作DB](../../src/game/data/enemyProductionDatabase.ts)の系統・輪郭・攻撃予兆。待機・移動・被弾・死亡の動作単位。 | 暗い戦闘背景での識別、動きの意図、複数体が重なったときの読みやすさ。 |
| アイテム・拾得物 | 生成契約の形・識別点・透過。形、ハイライト、発光のうち修正する箇所を指定する。 | 発光を弱めても形が読めるか。弾、回復、経験値を並べて区別できるか。 |
| 戦闘背景・地形 | 現行カメラで使う画角、プレイ領域、必要な遠景・地面・前景の分離。 | 地面の模様が弾や敵と競合していないか。縦画面の切り抜きと、タイルなら継ぎ目を確認する。 |
| UI・VFX | [UIデザインシステム](../unity-ui-design-system-v1.md)の応答状態、9-slice、画面サイズ別のレイアウト。文字と操作はUnityに置き、素材は紙・枠・印章・マスクなどに分ける。 | 状態の識別、可読性、演出の収束、Reduced Motion。 |

## 最初の比較対象

| 素材ID | 現行素材とレビュー資料 | 最初の比較 |
| --- | --- | --- |
| `pickup-exp` | [本番PNG](../../unity/VampPonUnity/Assets/_Project/Art/Production/U48/Gameplay/pickup-exp.png)・[比較キャプチャ](../design-targets/generated/unity-u48/batch-a/live-captures/exp-pickup/) | 記憶片の紙の形を保ち、発光を弱めた候補と並べる。弾と回復瓶を含む画面で確認する。 |
| `enemy-onbu` | [本番シート](../../unity/VampPonUnity/Assets/_Project/Art/Production/U48/Gameplay/enemy-onbu.png)・[Unityスライス](../../unity/VampPonUnity/Assets/_Project/Art/Production/U48/Gameplay/enemy-onbu.png.meta)・[比較キャプチャ](../design-targets/generated/unity-u48/batch-a/live-captures/enemy-onbu/) | 移動の指定セルで暗い胴体の輪郭を調整し、残りのセルのピクセル、タグ、フレーム時間を比較する。 |
| `stage1-background` | [本番背景](../../unity/VampPonUnity/Assets/_Project/Art/Production/U48/Gameplay/stage1-background.png)・[比較キャプチャ](../design-targets/generated/unity-u48/batch-a/live-captures/stage1-background/) | まず現行画面の問題点を特定する。改善が必要な場合に地面を候補にし、ユイ・オンブ・弾・拾得物を同じ位置に重ねて比較する。 |

この試作の対象は戦闘用の候補素材。TOPを対象外とし、ユイの設定シートと依存する新規派生は生成バックログの保留に従う。既存承認は [U48の採用記録](../unity-u48-human-asset-approval-2026-07-21.md) を参照し、新規出力の採否は個別に判断する。

## AIに渡す制作仕様

ChatGPTの画像生成チャットを同じ指示で続ける場合は、[固定メッセージと制作手順](CHATGPT_DOT_PRODUCTION.md)を使う。

[試作用ジョブ定義](dot-asset-pilot-jobs.json)には、記憶片・オンブ・Stage1背景の用途、比較元、視点、状態、納品寸法と枚数、生成指示、仕上げ、比較条件を記録した。角度に新しい数値を決める必要がない場合は、現行画像と同じ視点を指定する。

全素材へ広げる際は、契約と現在のUnity登録を素材IDで照合し、視点・向き・差分・状態別の枚数・レイヤーと出力先を素材ごとに埋める。未確定の角度や必要枚数は未確定として記録し、実制作に進む前に解消する。候補比較の枚数、方向数、シート内のフレーム数、ゲームへの納品ファイル数は別々に扱う。キャラの左右は身体基準の装備と画面上の見え方を記載する。

## 生成ループへの入力と受け渡し

1. 素材ID、生成契約、参照、現行素材、用途、修正箇所、固定範囲をジョブに渡す。参照と現行素材の版を記録する。
2. 生成候補とAseprite原稿を候補領域へ保存する。寸法・透過・セル端・タグ・フレーム時間・固定範囲の差分は、素材契約に応じて確認する。
3. 現行と候補を同じサイズ・背景・アニメーション速度で比較する。修正指示には対象セルまたはレイヤー、直す理由、固定範囲を記録する。
4. 次の試行は親候補を記録して別版に出力する。採用した候補は[Generation Lineage](../../data/asset-factory/generation-lineage.template.json)と対応づける。Unity採用は既存の承認・登録手順に従う。

共通の生成・再試行を扱う予定の場所は [figma-ai-project](https://github.com/m-shogo/figma-ai-project)。ゲーム固有の参照・判定はこのリポジトリから引く。Asepriteの試作ではオンブの移動タグ、8フレーム、100msのフレーム時間、指定外7フレームのピクセル一致を確認した。生成サービス、レビュー経由の自動再試行、背景のUnity比較は接続・検証が残っている。
