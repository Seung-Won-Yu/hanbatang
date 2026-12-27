# 한바탕

한국 요괴 놀이패가 고을 셋을 넘어 가뭄을 부르는 강철이를 잡는 웹 서바이버예요. 처음에는 쫓겨 다녀요. 항아리와 장수에게서 보물을 모으면 귀신 하나가 쓰러질 때 옆 귀신이 따라 쓰러지고, 다 크면 한자리에 서서 떼를 녹여요.

**[브라우저에서 바로 플레이](https://seung-won-yu.github.io/woodland-survivors/)** · 설치 없음 · PC와 휴대폰 · 한 판 30분 안팎

<p><img src="docs/images/hanbatang-lobby.jpg" width="32%" alt="한바탕 첫 화면. 도깨비가 마당에 서 있다"> <img src="docs/images/hanbatang-play.jpg" width="32%" alt="저승사자가 갈대나루에서 귀신 떼에 둘러싸여 싸우는 화면"> <img src="docs/images/hanbatang-win.jpg" width="32%" alt="강철이를 쓰러뜨린 뒤 비가 내리는 이긴 화면"></p>

- **주인공 여섯이 저마다 다르게 놀아요.** 도깨비는 뛰어들고, 해태는 들이받고, 달토끼는 내려찧고, 상모꾼은 띠로 둘러요. 구미호와 저승사자는 맵에서 직접 찾아야 해요.
- **두목은 내가 불러요.** 일찍 부르면 덜 자란 채로 다음 고을에 가는 대신 좋은 보물을 골라 받아요.
- **다 크면 서서 녹여요.** 꼬리물기가 가득 차면 한바탕이 터지고, 그 뒤로도 두 번 더 커져요.

## 조작

| 기기 | 달리기 | 뛰기 | 쉬기 |
|---|---|---|---|
| 휴대폰 | 왼쪽을 끌기 | 오른쪽 뛰기 | 오른쪽 위 지도 |
| PC | WASD / 방향키 | 스페이스 | ESC |

공격은 저절로 나가요. 기록과 진행 중인 판은 **이 브라우저에만** 저장돼요. 브라우저 데이터를 지우면 사라지고, 다른 기기와 맞춰지지 않아요.

## 더 보기

- [기획서](docs/HANBATANG-DESIGN.md): 한 판의 흐름, 난도, 만드는 순서
- [요소 사전](docs/HANBATANG-ELEMENTS.md): 주인공, 보물, 귀신, 화면의 규칙과 값
- [평가 기록](docs/BEST-BEFORE-EVALUATION.md) · [메가봉크 깊게 보기](docs/MEGABONK-DEEP-DIVE.md)

## 개발

```sh
npm run dev
npm test
npm run build
npm run test:pages
```

의존성은 없어요. 개발 주소는 `http://127.0.0.1:5200/`이에요. 코드는 `src/fresh/`에 있고, 규칙은 `rules/`, 그리기는 `view/`, 화면은 `ui/`예요. 그림과 붓글씨는 `scripts/cook/`의 Blender와 Python 스크립트로 만들어 `public/art/fresh/`에 넣어요. 사람 대신 끝까지 달려 보는 봇은 `scripts/fresh-bots.mjs`에 있어요.

GitHub Pages에는 Actions의 `Test & deploy Pages`를 `main`에서 실행해 올려요. 테스트, 빌드, 경로 검사를 통과해야 올라가요.

이 저장소에 있던 이전 게임 RIFT와 그 전 시제품은 [22bd7fe](https://github.com/Seung-Won-Yu/woodland-survivors/tree/22bd7fe)까지의 기록에 남아 있어요.
