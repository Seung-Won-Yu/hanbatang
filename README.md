<p align="center"><a href="https://seung-won-yu.github.io/hanbatang/"><img src="public/art/fresh/app/card.jpg" width="100%" alt="달밤의 마당에 선 도깨비와 구미호, 해태. 붓글씨로 쓴 한바탕"></a></p>

# 한바탕

한국 요괴 놀이패가 고을 셋을 넘어, 가뭄을 부르는 강철이를 잡는 웹 서바이버예요. 처음에는 귀신 떼에 쫓겨 다니고, 다 크면 한자리에 서서 그 떼를 녹여요.

**[브라우저에서 바로 놀기](https://seung-won-yu.github.io/hanbatang/)** · 설치 없음 · PC와 휴대폰 · 한 판 30분 안팎

<p align="center"><img src="docs/images/hanbatang-lobby.jpg" width="32%" alt="첫 화면. 구미호가 마당에 서 있다"> <img src="docs/images/hanbatang-play.jpg" width="32%" alt="저승사자가 갈대나루에서 귀신 떼에 둘러싸여 싸운다"> <img src="docs/images/hanbatang-win.jpg" width="32%" alt="강철이를 쓰러뜨리자 비가 내린다"></p>

## 이렇게 놀아요

<p align="center"><img src="docs/images/hanbatang-melt.webp" width="100%" alt="다 큰 상모꾼이 한자리에 서서 상모 띠를 돌리자 몰려든 귀신 떼가 녹는다"></p>

- **돌아다니며 커져요.** 항아리를 깨고, 장수에게 사고, 초롱을 켜며 보물을 모아요. 보물이 늘수록 귀신 하나가 쓰러질 때 옆 귀신도 따라 쓰러져요. 이걸 **꼬리물기**라고 불러요.
- **두목은 내가 불러요.** 일찍 부르면 덜 자란 채로 다음 고을에 가는 대신, 좋은 보물을 골라 받아요.
- **다 크면 서서 녹여요.** 꼬리물기가 80%를 넘으면 한바탕이 터지고, 보물을 더 모으면 ×2, ×3으로 커져요.

## 놀이패 여섯

<p align="center"><img src="docs/images/hanbatang-heroes.jpg" width="100%" alt="왼쪽부터 도깨비 뚝딱, 해태 으르렁, 달토끼 쿵덕, 상모꾼 빙글, 구미호 살랑, 저승사자 사각"></p>

| 주인공 | 노는 법 | 만나는 법 |
|---|---|---|
| **뚝딱** 도깨비 | 달리고 뛰어 신명을 채운 뒤 방망이로 땅을 쳐요 | 처음부터 |
| **으르렁** 해태 | 빠르게 들이받아 적을 돌로 굳혀요 | 처음부터 |
| **쿵덕** 달토끼 | 공중에서 잡으면 한 번 더 뛰어요 | 대장 다섯을 잡기 |
| **빙글** 상모꾼 | 상모 띠로 둘러싸서 한꺼번에 조여요 | 무기를 여덟 번 진화시키기 |
| **살랑** 구미호 | 스친 귀신을 홀려 내 편으로 데리고 다녀요 | 둘째 고을에서 찾기 |
| **사각** 저승사자 | 이름을 다 적으면 한꺼번에 데려가요 | 마지막 고을에서 찾기 |

## 조작

| | 달리기 | 뛰기 | 미끄러지기 | 카드 고르기 | 쉬기 |
|---|---|---|---|---|---|
| 휴대폰 | 왼쪽을 끌기 | 오른쪽 **뛰기** | **뛰기**를 누르고 있기 | 왼쪽 아래 카드 | 오른쪽 위 지도 |
| PC | `W` `A` `S` `D` 또는 방향키 | `Space` | `Space`를 누르고 있기 | `E` | `Esc` |

공격은 저절로 나가요. 내려앉는 순간 또 뛰면 점점 빨라져요.

## 앱처럼 쓰기

- **홈 화면에 두기**: 브라우저 메뉴에서 "홈 화면에 추가"를 누르면 주소창 없이 열려요.
- **인터넷 없이 놀기**: 한 번 열어 둔 뒤에는 끊겨도 열려요. 아직 안 써 본 주인공만 처음 한 번 인터넷이 필요해요.
- **기록**: 놀이 기록과 하던 판은 이 브라우저에만 저장돼요. 브라우저 데이터를 지우면 사라지고, 다른 기기로 옮겨지지 않아요.

## 만드는 사람에게

**Node.js 20 이상**만 있으면 돼요. 설치할 패키지도, 키나 비밀 값도 없어서 받자마자 돌아가요.

```sh
git clone --depth 1 https://github.com/Seung-Won-Yu/hanbatang.git   # 지난 기록까지 받으려면 --depth 1을 빼요
cd hanbatang
npm run dev         # http://127.0.0.1:5200/ 에서 놀아 보기. 다른 포트는 PORT=5300 npm run dev
npm test            # 규칙과 그리기 시험. 3분쯤 걸려요
npm run build       # dist/에 공개할 파일 만들기
npm run test:pages  # 공개할 파일의 주소, 버전, 오프라인 시험. build 다음에 돌려요
npm run preview     # 만든 파일을 공개 주소와 같은 길로 열기. http://127.0.0.1:5201/hanbatang/
```

| 어디에 | 무엇이 |
|---|---|
| `src/fresh/rules/` | 놀이 규칙. 화면 없이도 돌아요 |
| `src/fresh/view/` | WebGL2로 그리기 |
| `src/fresh/ui/` | 마당, 종이, 전투 정보 |
| `src/sw.js` | 인터넷 없이 열리게 하는 서비스 워커 |
| `scripts/cook/` | 그림과 붓글씨를 만드는 Blender, Python 스크립트 |
| `scripts/fresh-bots.mjs` | 사람 대신 끝까지 달려 보는 봇 |

공개할 때는 `main`에 합친 뒤 Actions의 `Test & deploy Pages`를 `main`에서 직접 실행해요. 합치기만 해서는 게임 주소가 안 바뀌어요. 시험과 빌드를 통과해야 올라가요.

다음에 할 일은 [기획서 12장](docs/HANBATANG-DESIGN.md#다음에-이어서-할-일)에 있어요.

<details>
<summary>그림을 다시 만들 때만 필요한 것</summary>

게임이 쓰는 그림은 모두 저장소에 들어 있어서, 모습을 바꿀 때만 필요해요. 모형은 전부 코드로 빚어서 따로 받을 원본 파일이 없어요. 쓰는 법은 스크립트마다 첫 줄에 있어요.

| 무엇 | 확인한 버전 | 어디에 |
|---|---|---|
| Blender | 5.1 | 인물, 귀신, 보물, 마당 (`bake.py`, `yard.py`) |
| Python과 Pillow, NumPy | 3.9, 11.3, 2.0 | 그림 모으기와 불·연기 이펙트 (`pack.py`, `porch.py`, `flow.py`) |
| `cwebp` (libwebp) | 1.6 | 그림 저장 (`pack.py`, `tight.py`) |
| fontTools와 [배민 연성체](https://fonts.google.com/specimen/Yeon+Sung) | | 새 붓글씨가 필요할 때 (`words.py`). 글꼴 파일은 저장소에 없어요 |

</details>

**문서** · [기획서](docs/HANBATANG-DESIGN.md) · [요소 사전](docs/HANBATANG-ELEMENTS.md) · [평가 기록](docs/HANBATANG-EVALUATION.md) · [메가봉크 깊게 보기](docs/MEGABONK-DEEP-DIVE.md)

이 저장소에 있던 이전 게임 RIFT와 그 전 시제품은 [22bd7fe](https://github.com/Seung-Won-Yu/hanbatang/tree/22bd7fe)까지의 기록에 남아 있어요.
