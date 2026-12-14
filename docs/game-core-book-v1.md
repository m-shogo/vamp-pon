# ヨルノシルベ Game Core Book v2

Date: 2026-08-11  
Status: **CURRENT GAME IDENTITY / STORY-WORLD MASTER ALIGNED**  
Scope: design understanding only. This document does not automatically change Unity/runtime/U49/U50 readiness.

> Story / World前提は `00-current-story-world-master.md` が上位。
> Game Coreは「何を遊ぶゲームか」を守り、旧Dawn runtime tokenから世界観を逆流させない。

---

> **優先順位の更新（USER-DECIDED 2026-12-14）**：作品のいちばんの目的は、戦闘の面白さではなく、**キャラクターのかわいさと関係性**（`00-current-story-world-master.md` 0.1章）。この文書の「最初に面白いのは戦闘とbuild」「Storyより先に成立させる」は、遊びの作りの説明として残すが、作品の優先順位ではない。戦闘は、キャラと関係を見せる手段として作る。

---

# 1. 一文で言うと

## CURRENT / USER DIRECTION

**ヨルノシルベは、朝の来ない夢の夜で大量の影をほどき、記憶片を拾い、その1runだけの強いbuildを作り、仲間との組み合わせや危険な力を試しながら夢の深部を越えてResult / Wakingへ到達する、ヴァンサバ系の周回アクション。**

遊び続けると:

- 新しい武器 / 進化 / Character / Support / 組み合わせが増える
- 小さな永続成長が積み上がる
- Clear Getter型の達成盤が自然に埋まる
- 仲間との連携が強くなる
- Character / Era / World informationが副作用として蓄積する

最初に面白いのは**戦闘とbuild**。

長く好きになる理由として**Character / relation / era / world / mystery**が後ろから効く。

---

# 2. Core Experience Promise

## 2.1 1runの途中でどんどん強くなる

序盤は小さなattack。

数分後には:

- attack range
- synergy
- evolution
- Support
- 黒耀化decision
- screen control

が積み上がる。

Storyより先に成立させる。

## 2.2 毎回違う組み合わせを試したくなる

違いを作る:

- playable Character
- starter gear
- weapon / passive draw
- evolution
- Support
- Pair Trait / 灯合わせ
- 黒耀化 use / no-use
- Stage / enemy composition
- Clear Getter condition

Playerに:

> 次はこのCharacterで
> このSupportなら？
> 黒耀化なしでも？

と思わせる。

## 2.3 失敗しても完全な無駄ではない

Game Over ≠ Reality death。

残せるCandidate:

- small meta resource
- Enemy / Item / Stage discovery
- achievement partial progress
- hint
- Bond partial progress
- collection fragment

Clearは明確に嬉しくする。

失敗した方が得、にはしない。

## 2.4 Characterを使うこと自体がRelationになる

```txt
Supportで呼ぶ
↓
一緒に戦う
↓
助ける / 助けられる
↓
Bond
↓
Gameplay連携が変わる
↓
呼び方 / 敬語 / joke / ordinary behaviorも変わる
```

一次報酬 = Gameplay。
二次報酬 = Character attachment。

## 2.5 遊んだ後で「あれ全部意味があったのか」と思える

最初は:

- 敵をほどく
- 記憶片を拾う
- Level Up
- deep phaseへ進む

だけでも遊べる。

後から:

- 敵が小物を壊さなかった理由
- 呼び方の差
- Star Beastの先回り反応
- Eraの違うObject
- same stars / different constellation
- Game Overしても再挑戦できる意味
- Black Youka distortion

へ気づく。

Gameplayそのものが後でForeshadowになる。

---

# 3. Three Loops

## A. Run Loop

```txt
Stage start
↓
auto attack / movement / dodge
↓
enemyをほどく
↓
記憶片
↓
Level Up
↓
weapon / passive choice
↓
synergy
↓
evolution
↓
Support / 黒耀化decision
↓
Boss / late pressure / moonless depth candidate
↓
Result / Waking or Game Over
```

最重要:

> この1runだけでもまた遊びたいか。

### Important Story guard

- `Result / Waking` = physical sunriseではない。
- Boss encounter = 群青残響録memberとは限らない。
- moonless 朔 = fixed era boss roomではない。

## B. Meta Loop

```txt
Result
↓
small permanent growth
↓
new gear / evolution / Character / Support / Stage
↓
Clear Getter update
↓
next visible condition
↓
new build experiment
↓
next run
```

既存`夜明け星図`等の名称 / IDはcompatibility assetとして残り得るが、Dream cosmologyの物理朝を意味しない。

## C. Attachment Loop

```txt
play together
↓
small battle interaction
↓
Bond / Relation
↓
behavior / address changes
↓
ordinary life scene
↓
want to use Character again
↓
new gameplay relation
```

好きになった理由が、一緒に遊んだ時間と一致する。

---

# 4. Clear Getter

Clear Getter型achievement boardはCollectionだけでなく**次の遊び方を教えるMeta Gameplay**。

役割:

1. natural early unlock
2. Resultで複数node更新
3. nearby conditionがnext run goalになる
4. alternate Character / build / Supportへ誘導
5. gameplay rewardが返る

Reward Candidate:

- small permanent growth
- new gear
- evolution
- Character
- Support
- Pair Trait
- reroll / comfort
- Stage / special rule
- cosmetic / sound

副作用:

- Character record
- Enemy record
- World / Era report
- Lost-item meaning
- Mystery hint

### Constellation guard

Collection graphをDreamで全Era共通の唯一星座体系と同一視しない。

`夜明け星図`等existing namingはproduct / legacy namingとして再審査可能。

---

# 5. Bond / Support is Core Gameplay

Dating side modeに隔離しない。

### Low relation
- basic Assist
-まだ噛み合わない
- distance in voice

### Grown relation
- signature Assist
- coordination
- Pair Trait
- rescue / shared effects

### High relation + Story condition
- 灯合わせ
- Character-specific complete coordination
- voice / action change

### Conflict relation

仲が悪い = weakにしない。

- high power
- high risk
- unstable
- unusual build

を作れる。

Android Characterは親密度上昇が遅い方向を、Gameplay feelにも後で落とせる。

---

# 6. 黒耀化 = dangerous choice

Run中に:

> 今ここでriskを取って強くなるか？

を作る。

- Character-specific direction
- power beyond normal build
- short-term cost / soot-back
- timing decision
- no-use route viable
- Bond interaction possible

Avoid:

- Attack +50%だけ
- all Characters same
- always optimal
- use = evil
- permanent death

Story pattern:

```txt
strength / wish
+ fear / urgency
→ one-answer fixation
→ Black Youka
```

社会大事件にもmirrorする。

---

# 7. Collection / Lore = Core Side Effect

```txt
Gameplay
↓
Result / Achievement / Bond / Discovery
↓
information increases
↓
curious Player reads
```

Reading Candidate:

- Character record
- Enemy archive
- Lost-item cards
- words / call-name records
- Dream observation reports
- Era evidence
- constellations
- Black Youka
- person-specific mystery
- Reality incident records

読まないPlayer:
- Main Game clear可能
- Main Story理解可能
- Gameplay rewards available

読むPlayer:
- Character attachment
- Era deduction
- series Mystery speculation

全文既読をPower gateにしない。

---

# 8. Story role in Game Core

Storyはplayを止めるものではなく、**遊んだ時間へ後から意味を与える**。

Current world constraints:

- endless-night Dream
- Waking, not sunrise-return
- cross-era Characters
- weak explicit time tags
- era-dependent constellations
- moon = incident depth
- Sakuyaza current enemy identity
- Gunjo Zankyoroku non-fixed incident-central label
- Humans / animals / Androids can relate as individuals
- Happy End

Main Mystery answerを早くLOCKしない。

---

# 9. Emotional Core

旧:
> 暗い夜を何度も一緒に越えたから、その人たちと迎える朝が嬉しい。

Story Master更新後のCurrent:

> **朝の来ない夜を何度も一緒に越えたから、目覚めた後も理由を説明できない変化が残り、最後に記憶を取り戻した時、その時間が本当に自分のものだったと分かる。**

戦闘中growthとCharacter growthを分けない。

- one-person burden
- distrust
- rushing ahead
- closing to protect
- repairing everything

等をAssist / Pair Trait / Support behaviorへ出し、成長後に戦い方も変える。

---

# 10. Game Coreではない可変仕様

- exact final Dream mechanism
- exact Character profiles
- exact Bond points
- Support slots
- all Black Youka names
- Clear Getter dimensions
- permanent upgrade multipliers
- report count
- Stage count
- UI final visual
- exact combat Boss per incident
- 群青残響録formal members
- sequel title / protagonist

Coreを守るなら変更可能。

---

# 11. Feature decision questions

新featureが何を良くするか:

1. run爽快感
2. build choices
3. next-run motivation
4. Character / Support differentiation
5. Player skill / knowledge reward
6. Achievement experimentation
7. Character attachment through play
8. later reinterpretation
9. Era / Dream identityを自然に体験できるか

どれにも寄与せず説明量だけ増えるfeatureはCoreから遠い。

---

# 12. Anti-Core

避ける:

- Story readingが主目的
- long dialogue mandatory for power
- affection item spam optimal
- daily login obligation
- giant stat tree kills build choice
- one optimal build
- Character difference = visual only
- Bond = attack % only
- Black Youka same for all
- Collection grind becomes Main Game
- Happy End requires 100% lore
- sequel makes Title1 incomplete
- setting bloat hurts combat tempo
- run goalをphysical sunriseへ戻す
- every Era forced to one final boss

---

# 13. Books relationship

```txt
STORY / WORLD MASTER
= 世界と物語の不変前提

GAME CORE BOOK
= 何を遊ぶゲームか

Character Book
= 誰と遊ぶか

Story Book
= 遊んだ時間にどんな意味が残るか

Idea Book
= Open / Candidate possibilities
```

Story / World MasterとGame Coreが衝突した場合、旧Game wordingをMasterへ追従させる。

Gameplay stable IDは必要ならmigrationで守る。

---

# 14. Detail entrypoints

- `docs/00-current-story-world-master.md`
- `docs/WORLD.md`
- `docs/GAMEPLAY-META-PROGRESSION.md`
- `docs/BOND.md`
- `docs/BLACK-YOUKA.md`
- `docs/PROGRESSION-ARCHIVE.md`
- `docs/STORY-ENGINE.md`
- `docs/story-book-v1.md`
- `docs/181-current-production-canon.md`

---

# 15. Still tune by playtest

- run length
- enemy density
- Level Up frequency
- weapon / passive slots
- Support slots
- Bond speed
- permanent growth budget
- Black Youka cost / duration
- achievement density
- Story beat frequency

World Masterから固定しない。

---

# 16. 最重要

> **戦って、拾って、組み合わせて、そのrunだけ圧倒的に強くなる。**
>
> **遊ぶほど次の遊び方が増え、仲間との戦い方も変わる。**
>
> **そして気づけば、朝の来ないこの夢の夜と、この人たちと、彼らが本当は違う時代を生きていたことをもっと知りたくなっている。**

この順番を逆にしない。
