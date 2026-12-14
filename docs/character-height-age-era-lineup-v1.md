# ヨルノシルベ — Height / Age / Era Lineup v4

> **2026-12-14の更新注記：** 5人は事件のとき**高校生（夢では全員17歳）**になった。ユイは**2009年ごろ生まれ**に変更。以下の年齢の記述（若者寄り、exact age OPEN、1990年代生まれ）は前の版。上流は `00-current-story-world-master.md` と `high-school-family-clue-design-v1.md`。

Date: 2026-08-11  
Status: **P0 VISUAL PRODUCTION LINEUP / CORE5 ERA BANDS CURRENT / RELATIVE PROPORTIONS CANDIDATE**

> 目的: Character master / TOP / event art / sprite / merchandiseで、毎回身長・年齢感・体格・年代が変わる事故を防ぐ。
> 最上位Authority: `docs/00-current-story-world-master.md`。
> Core5年代詳細: `docs/core5-era-character-master-v1.md`。
> **Core5はRealityで全員別Era band。exact year / exact chronological ageはOpen。初期の1940 / 1980 / 2000数字をVisual Canonへ固定しない。**

---

# 1. Four separate axes

混同禁止:

1. `chronologicalAge` — 実年齢。未確定なら未確定。
2. `ageImpression` — 外見 / 社会役割として見える年齢感。
3. `eraPlacement` — どの時代背景の人物か。
4. `dreamCoPresence` — Dream内で一緒に存在していること。

```txt
Dreamで同じテーブルを囲む
≠
Realityで同じ年代に生きている
```

- ゲンが高齢 = OLD eraの証明ではない。
- クロエが若い外見 = 最近生まれた証明ではない。
- ユイとアサが外見同年代 = Reality同世代の証明ではない。

---

# 2. Core5 era invariant and current bands

Status: `CURRENT HARD RULE`

```txt
Tomori  = 戦後復興・物資不足期
Michiru = 高度成長末期〜公害・石油危機の転換期
Nagi    = バブル崩壊後〜携帯Internet初期
Yui     = 現代日本
Asa     = 遠未来 Human / Android / Robot / Avatar共存社会
```

**5 / 5 distinct Reality eras**。

禁止:

- 5人を同じ現代へ戻す
- 同じ学校 / 同級生化
- 外見年齢から同年代と推測
- TOP / event artで全員を同一modern fashionへ均す
- アサを年代都合でAndroidへ変更する
- initial decade examplesを衣装年代へそのまま固定する

Open:

- exact year
- exact chronological age
- exact Reality location / school / occupation

---

# 3. Era ≠ Narrative role

- ユイ = overall viewpoint / present era lead。
- アサ = protagonist-grade buddy / future era lead。ユイ×アサ恋愛なし。
- ナギ / ミチル / トモリ = main cast。各Reality解決partではera leadになれる。

```txt
5 different Reality eras
≠
5人全員を毎chapter同じ尺にする
```

Era設定をscreen-time quotaへ変換しない。

---

# 4. Height bands

Human:

- `XS_CHILD` — 子ども
- `S` — 成人として小柄
- `M` — 中程度
- `L` — 高め
- `XL` — かなり大柄 / 高身長
- `SEATED` — wheelchair等、standing heightだけでcompositionしない

Enemy / nonhuman:

- `NONHUMAN_SMALL`
- `NONHUMAN_MEDIUM`
- `NONHUMAN_LARGE`
- `VARIABLE_FORM`

**exact cmはHuman visual review前にCanon化しない。**

---

# 5. Core5 visual anchors

| Character | Band | Candidate cm range | Age impression | Body / pose anchor | Current Era band |
|---|---:|---:|---|---|---|
| ユイ | M | 158–163 | 若者寄り / exact age OPEN | 柔らかい中心、前傾しすぎない | **現代日本** |
| アサ | S–M | 153–159 | 若者寄り / exact age OPEN | compact / quick / sharp | **遠未来 Human / Android / Robot / Avatar共存社会** |
| ナギ | M–L | 165–172 | 若者寄り / exact age OPEN | 縦長 / 閉じた姿勢 | **バブル崩壊後〜携帯Internet初期** |
| ミチル | M | 160–167 | 若者寄り / exact age OPEN | active / 横幅ある動き | **高度成長末期〜公害・石油危機の転換期** |
| トモリ | M–L | 165–172 | 若者〜成人 impression / exact age OPEN | 工具を使う安定した重心 | **戦後復興・物資不足期** |

Core5 silhouette target:

- 頭頂高
- 肩幅
- 髪mass
- stance
- object silhouette

の最低3軸で5/5識別。

さらにEra差を最低2軸以上で出す:

- stitching / textile
- fastener
- shoe construction
- bag hardware
- timekeeping habit
- repair method
- paper / ticket handling
- bottle / can familiarity
- match / lighter familiarity
- Reality prop knowledge

顔のhard landmarkを年代表現のために消さない。

---

# 6. Core5 era visual guard

## ユイ — Present

- 現代のlayer / bag / fastener / casual travel practicalityを使える。
- **左右のエクボ**はhard landmark。
- smartphoneを常時持たせることをEra記号にしない。

## アサ — Far Future Human

- future fabric / closure / compact identification detailは使える。
- 横長吊り目 / fast silhouetteを維持。
- future = neon cyber suitへ固定しない。
- Android body seam等を足さない。
- Avatar / identity systemの影響はprop / constructionへ薄く出す。

## ナギ — Post-bubble / early mobile Internet

- closed collar / compact bag / lock / early-digital personal-item vocabularyと相性が良い。
- 細い水平眼を維持。
- 特定brand / specific phone modelへ固定しない。
- algorithmic social-media aestheticは現代Yui側へ残す。

## ミチル — Late growth / pollution / energy transition

- paper map / analog route / practical outdoor itemと相性が良い。
- ゲジ眉 / そばかす / outdoors skinを維持。
- Bubble caricatureにはしない。
- new-town / industrial / travel constructionを衣装へ過剰直訳しない。

## トモリ — Postwar recovery / scarcity

- repair seam / metal tool / natural-material workwear / reusable constructionと相性が良い。
- hooded half-lidded eye / repair marksを維持。
- 軍服 / 戦災記号へ固定しない。
- patched = poverty costume shorthandにしない。

Dream costumeは完全historical costume reproductionでなくてよいが、5人を同一modern fantasy衣装へ均さない。

---

# 7. Circle / Reserve lineup

| Character | Band | Candidate cm range | Existing age direction | Silhouette anchor | Era handling |
|---|---:|---:|---|---|---|
| セン | L | 172–180 | 成人 / 先生 | 長方形face + rolled sleeves | UNKNOWN |
| リツ | L | 175–183 | 年長の若者 / 兄 | square frame / protect-forward | UNKNOWN |
| コヨリ | XS_CHILD | 126–139 | 子ども | 丸い頬 / 小さいstep | UNKNOWN |
| ゲン | M–L | 165–173 standing base | 高齢者 | 年齢線 / 少し重心低い | OLD evidence Candidate only |
| ハナ | S | 150–158 | 高齢者 | ふっくら / soft broad mass | UNKNOWN |
| ユウビ | M | 160–168 | 若い成人 | mail bag / route-forward | TRANSIT evidence Candidate |
| マドカ | M | 157–165 | 若者寄り | window-observer / slight pause | UNKNOWN |
| シロ | M–L | 164–172 | 若者寄り | 丸眼鏡 / page-holding | UNKNOWN |
| トバリ | L–XL | 177–185 | 成人 | gatekeeper vertical mass | TRANSIT evidence Candidate |
| ネム | S–M | 154–162 | current profileを維持 | relaxed / wave / sleep-soft | UNKNOWN |
| レン | M–L | 167–175 | Reserve current | 差分を見る視線 / glasses | UNKNOWN |

---

# 8. Shadow5 lineup

Shadow5はCore5の「黒服版」にしない。

| Character | Band | Candidate cm range | Visual counterpoint | Hard body rule |
|---|---:|---:|---|---|
| クロオリ | M–L | 168–176 | folded / closed geometry | Current Appearance Source優先 |
| カナメ | XL | 183–192 | broad shield mass | **plus-size broad body hard lock** |
| カスミ | S–M | 156–165 | low-contrast / mist edge | silhouetteを細さだけに依存しない |
| トキ | L | 174–182 | measured / straight / clock geometry | postureで几帳面さを出す |
| ツムギ | M | 160–169 | thread / gap / asymmetry | thin-defaultへ均さない |

全員長身・細身・黒コートへ均さない。

---

# 9. Future15 lineup

FutureはCurrent21へ自動昇格しない。数値はCandidate。

| Future | Species / identity | Band | Candidate size | Age impression / note |
|---|---|---:|---:|---|
| ヒヨリ | human | M | 162–169 cm | 若い成人 |
| セリカ | human | M–L | 165–173 cm | 若い成人〜成人 |
| クロエ | long-lived human / witch-like | M | 158–166 cm | 外見成人、実年齢未LOCK |
| レンジ | human | M–L | 169–178 cm | 成人〜老年、登場時代で外見変化可 |
| トウマ | human | L | 175–184 cm | 成人〜中年 / craftsman |
| クウ | dog | NONHUMAN_MEDIUM | breed/size pending | Reality由来の犬 |
| ヨモ | cat | NONHUMAN_SMALL | domestic-cat scale | Reality由来の猫 |
| ノア | humanoid Robot A | M–L | 168–176 cm Candidate | same snapshot由来なら基本寸法共有可 |
| ルム | small maintenance Robot | NONHUMAN_SMALL | 55–85 cm Candidate | human chibi化しない |
| マキ | human | M–L | 168–177 cm | 成人女性 |
| スズ | human | M | 163–172 cm | 成人男性 / feminine presentation |
| イオ | human | M–L | 167–176 cm | 成人 / gender non-disclosed |
| カイ | human twin A | L | 171–180 cm | twin similarity meaningful |
| ナオ | human twin B | M–L | 169–178 cm | カイと±0–3cm程度Candidate |
| アマネ | human / wheelchair user | SEATED | 158–168 standing-equivalent Candidate | seated eye-line / chair geometry別管理 |

Guard:

- 双子は同じ身長でもstance / shoulder / hair / gesture差を持つ。
- ルムを小さいから子ども人格にしない。
- アマネmasterをstanding turnaroundだけで済ませない。

---

# 10. 朔夜座 lineup

Current formal name: **朔夜座**。
Legacy `Sakumei` namespaceはmigration資産としてのみ保持。

| Call name | Band | Relative visual scale | Silhouette promise |
|---|---|---:|---|
| ナシロ | NONHUMAN_MEDIUM | 1.05 | 空白名札 / face-area absence |
| アサトジ | NONHUMAN_LARGE | 1.20 | 箱 / 蓋 / vertical enclosure |
| ミチグレ | NONHUMAN_LARGE | 1.35–1.55 | route-erasing giant / slow landmark mass |
| オリネ | VARIABLE_FORM | 0.95–1.15 | origami folds change attack silhouette |
| ハクマ | NONHUMAN_MEDIUM | 1.10 | blank-card plane / frontal negative space |
| ツグリ | NONHUMAN_MEDIUM | 1.10 | repair seam / reconstructed mass |
| ユラネ | VARIABLE_FORM | 1.00–1.20 | dream-wave / horizontal fluid silhouette |
| ペタ | NONHUMAN_SMALL–MEDIUM | 0.85–0.95 | layered labels / compact rival |

Recognition target:

- Full silhouette 1秒: 8/8
- grayscale: 8/8
- 共通symbolを隠しても識別可能
- shared uniformへ潰さない

---

# 11. Age diversity

- コヨリを縮小成人顔にしない。
- ゲン / ハナの年齢線をbeautifyで消さない。
- カナメ / ハナの体格を細くしない。
- Chloeの不老を子ども顔へ変換しない。
- Renji older versionを若返り補正しない。
- Core5は外見年齢が近くてもEra costume cloneへしない。

---

# 12. Era visual markers

Eraはコスプレ記号だけで出さない。

使う:

- stitching
- fastener
- shoe construction
- glasses shape
- bag closure
- paper / printing
- watch / timekeeping
- ticket / postal form
- repair material
- drink container familiarity
- match / lighter familiarity
- pipe / cigarette prop familiarity

使わない:

- OLD = 全員和服
- PRESENT = 全員smartphone
- FUTURE = 全員neon cyber suit

複数markerの組み合わせで見せる。

---

# 13. Dream social-life visual implication

Core5が別Eraなので、同じParty tableにいるだけで差が出る。

- 炭酸瓶の開け方
- 焼肉の焼き方
- 氷への感覚
- 酒器の持ち方（成人のみ）
- match / lighter
- cigarette / pipeへの反応
- 調味料
- 食器

などをEra伏線に使える。

一個のEvidenceだけでexact eraをRevealしない。

Sources:
- `docs/dream-feast-party-social-bible-v1.md`
- `docs/core5-era-character-master-v1.md`
- `docs/era-satire-cross-generation-dialogue-bible-v1.md`

---

# 14. Master board measurement fields

Character master完成時に必須:

```txt
headTop
chin
shoulderLine
elbow
wrist
handLength
waist
hip
knee
ankle
footLength
eyeLineStanding
eyeLineSeated if needed
namedObjectScale
starBeastScale
```

さらに front / 3/4 / profile / back / neutral stance / signature stanceを揃える。

---

# 15. Pair height composition

Relation artで毎回身長差を変えない。

Examples Candidate:

- ユイ × アサ: small gap
- リツ × コヨリ: clear sibling age/height gap
- ナギ × カナメ: Kaname visibly broader/larger
- カイ × ナオ: near-same height by design
- クロエ × older Renji: 弟子が外見年上になる視覚逆転

---

# 16. Adult social-content gate

飲酒 / 喫煙をFinal visual / eventへ入れる場合:

- adultであること
- Reality era / locationの制度と破綻しないこと
- exact age未LOCKならadult Directionが上流にあること

を確認する。

Current adult-direction examples:

- セン
- ゲン
- ハナ
- トバリ
- ユウビ

Smoking Direction:

- **主要喫煙Character 3人以上**
- **pipe smoker 1人以上**
- Candidate: ゲン=pipe / トバリ=cigarette / セン=cigarette

Final person assignmentはage / era review後。

---

# 17. Human approval gates

最終固定が必要:

1. exact cm
2. exact chronological age
3. Core5各人の**exact year / sub-era placement**
4. exact Reality location
5. animal breed / body size
6. wheelchair model dimensions
7. 朔夜座 final form scale
8. 飲酒 / 喫煙CharacterのFinal adult / era legality

Core5の**Era band assignmentはCurrent**。

それまでは:

> **relative lineup + Current Core5 Era bands + exact-year Open**

をCharacter master生成の上流として使う。