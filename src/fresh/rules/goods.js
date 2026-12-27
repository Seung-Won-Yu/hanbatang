// Everything that can be picked up or chosen: weapons, skills, and the thirty-six treasures in their six ways.
// Each way has the same six seats: two common, two fine, one that chains, one that completes it.
export const WAYS = {
  hit: {name: '맞히기', colour: '#8f74e0', chain: 'rocket', line: '가장 빽빽한 곳으로 불화살이 떨어져요'},
  crit: {name: '급소', colour: '#b9c9dc', chain: 'bolt', line: '화면 끝의 귀신부터 벼락이 튀어요'},
  stand: {name: '서기', colour: '#4f9a72', chain: 'rope', line: '붙어 선 무리를 줄로 묶어 함께 터뜨려요'},
  run: {name: '달리기', colour: '#53b7e8', chain: 'tteok', line: '내려앉은 자리에서 땅이 물결쳐요'},
  coin: {name: '돈', colour: '#f0b52e', chain: 'coins', line: '바닥의 엽전으로 옮겨붙어요'},
  guard: {name: '막기', colour: '#b98350', chain: 'thorn', line: '나와 가장 가까운 귀신부터 뒤로 터져요'},
};

// Weapons. `up` lists what one level adds; a card shows two of them. `mate` is the skill that lets it ripen, `grown` what it becomes.
export const RIPE = 5;
export const ARMS = {
  ember: {name: '쥐불', mate: 'yard', c: '#ea3f30', line: '불깡통이 둘레를 돌며 태워요', dmg: 8, every: 1, n: 2, size: 1, up: {dmg: 3, n: 0.5, size: 0.1, rate: 0.1}, grown: {name: '달집태우기', line: '불길이 두 겹으로 돌고 둘레가 불바다가 돼요'}},
  drum: {name: '북', mate: 'tempo', c: '#ea3f30', line: '둥! 사방으로 밀쳐 내요', dmg: 15, every: 2.4, n: 1, size: 1, up: {dmg: 5, size: 0.12, rate: 0.1}, grown: {name: '대북', line: '한 번 칠 때마다 울림이 세 번 퍼져요'}},
  syrup: {name: '조청 단지', mate: 'tonic', c: '#f3b52a', line: '적 무리에 던져 바닥을 끈적하게 해요', dmg: 11, every: 2.1, n: 1, size: 1, up: {dmg: 3, n: 0.5, size: 0.14, last: 0.2}, grown: {name: '엿가마', line: '서 있는 자리까지 조청이 끓어올라요'}},
  jegi: {name: '제기', mate: 'shoes', c: '#cfd8e2', line: '이 적 저 적으로 튀어요', dmg: 8, every: 0.75, n: 1, size: 1, bounce: 2, up: {dmg: 2, n: 0.5, bounce: 1, rate: 0.1}, grown: {name: '제기 소나기', line: '세 배로 쏟아지고 훨씬 오래 튀어요'}},
  kite: {name: '방패연', mate: 'fortune', c: '#3b93ea', line: '모두 꿰뚫고 돌아와요', dmg: 10, every: 1.5, n: 1, size: 1, up: {dmg: 3, n: 0.5, size: 0.12, rate: 0.08}, grown: {name: '연싸움', line: '여덟 갈래로 날아 한 바퀴 돌고 와요'}},
  brush: {name: '먹붓', mate: 'letters', c: '#8071ea', line: '앞쪽에 먹물을 흩뿌려요', dmg: 7, every: 0.85, n: 5, size: 1, up: {dmg: 2, n: 1, size: 0.12, rate: 0.1}, grown: {name: '일필휘지', line: '한 바퀴 휘둘러 사방을 먹으로 덮어요'}},
};

export const SKILLS = {
  might: {name: '천하장사', line: '공격력', stat: 'dmg', by: 0.10, unit: '%'},
  tempo: {name: '휘모리', line: '공격 속도', stat: 'rate', by: 0.09, unit: '%'},
  yard: {name: '큰마당', line: '공격 크기', stat: 'size', by: 0.10, unit: '%'},
  twin: {name: '쌍박', line: '더 나가는 수', stat: 'n', by: 0.5, unit: ''},
  letters: {name: '글공부', line: '구슬 경험치', stat: 'xp', by: 0.10, unit: '%'},
  fortune: {name: '복주머니', line: '운', stat: 'luck', by: 0.12, unit: '%'},
  tonic: {name: '보약', line: '최대 기운', stat: 'hp', by: 18, unit: ''},
  shoes: {name: '꽃신', line: '달리는 속도', stat: 'speed', by: 0.07, unit: '%'},
};

// The four cloths tied to a shrine tree.
export const VOWS = {
  dmg: {name: '흰 천', line: '공격력', by: 0.03, show: '+3%', colour: '#efe7d2'},
  rate: {name: '노란 천', line: '공격 속도', by: 0.03, show: '+3%', colour: '#f0b52e'},
  size: {name: '파란 천', line: '공격 크기', by: 0.03, show: '+3%', colour: '#3b86d8'},
  hp: {name: '초록 천', line: '최대 기운', by: 10, show: '+10', colour: '#4f9a72'},
};

export const GRADES = [
  {name: '보통', mul: 1, weight: 100, colour: '#efe4c8'},
  {name: '고급', mul: 1.35, weight: 34, colour: '#3f8f86'},
  {name: '특품', mul: 1.8, weight: 10, colour: '#c98a12'},
  {name: '명품', mul: 2.6, weight: 2.4, colour: '#c8321f'},
];

// Treasures stack without a limit. `grade` 0..3 is how rare a jar makes them, `word` names the night after them,
// `say` is what it does and `now` how much of it n of them give.
export const RELICS = {
  flint: {name: '부싯돌', way: 'hit', grade: 0, word: '불붙이는', say: '맞히면 가끔 불이 붙어요', now: n => `불붙을 확률 ${12 * n}%`},
  peach: {name: '복숭아 가지', way: 'hit', grade: 0, word: '귀신 쫓는', say: '맞은 귀신이 더 아파해요', now: n => `3초 동안 받는 피해 +${8 * n}%`},
  ice: {name: '석빙고 얼음', way: 'hit', grade: 1, word: '꽁꽁 얼리는', say: '맞은 귀신이 느려져요', now: n => `1.5초 동안 속도 -${pct(chill(n))}`},
  soul: {name: '넋전', way: 'hit', grade: 1, word: '넋을 부리는', say: '보낸 귀신의 넋이 다른 귀신을 쫓아요', now: n => `넋이 나올 확률 ${10 * n}%`},
  rocket: {name: '신기전', way: 'hit', grade: 2, word: '불비 내리는', say: '쓰러진 귀신이 솟았다가 떼 속에 떨어져요', now: link},
  pearl: {name: '여의주', way: 'hit', grade: 3, word: '여의주 문', say: '불과 넋이 더 자주 나오고 얼음은 더 느리게 해요', now: n => `불과 넋 확률, 얼음의 힘 +${50 * n}%`},

  dagger: {name: '은장도', way: 'crit', grade: 0, word: '날 선', say: '급소를 더 자주 때려요', now: n => `급소 확률 +${8 * n}%`},
  claw: {name: '호랑이 발톱', way: 'crit', grade: 0, word: '발톱 세운', say: '처음 때리는 귀신과 대장의 급소를 노려요', now: n => `그때 급소 확률 +${10 * n}%`},
  sword: {name: '사인검', way: 'crit', grade: 1, word: '베어 넘기는', say: '급소가 더 아파요', now: n => `급소 피해 +${35 * n}%`},
  ring: {name: '활깍지', way: 'crit', grade: 1, word: '멀리 쏘는', say: '멀리 있는 귀신의 급소를 때려요', now: n => `그때 급소 확률 +${12 * n}%`},
  bolt: {name: '벽조목', way: 'crit', grade: 2, word: '벼락 치는', say: '쓰러진 귀신에서 벼락이 튀어요', now: link},
  ledger: {name: '저승 명부', way: 'crit', grade: 3, word: '이름 적는', say: '급소로 보낼수록 끝없이 세져요', now: n => `급소로 보낸 3천 마리마다 공격력 +${n}%`},

  brazier: {name: '화로', way: 'stand', grade: 0, word: '불 쬐는', say: '서면 빨라지고, 선 시간의 세 배만큼 남아요', now: n => `공격 속도 +${15 * n}%`},
  straw: {name: '돗자리', way: 'stand', grade: 0, word: '자리 깐', say: '서면 커지고 기운이 돌아와요. 떠나도 남아요', now: n => `공격 크기 +${15 * n}%, 1초에 기운 ${(100 * rest(n)).toFixed(1)}%`},
  quern: {name: '맷돌', way: 'stand', grade: 1, word: '갈아 버리는', say: '서 있으면 둘레를 갈아요', now: n => `1초마다 모든 무기 힘의 ${40 * n}%`},
  post: {name: '장승 조각', way: 'stand', grade: 1, word: '버티고 선', say: '오래 설수록 세지고 덜 아파요', now: n => `10초를 서면 공격력 +${20 * n}%, 아픔 -${pct(brace(n))}`},
  rope: {name: '금줄', way: 'stand', grade: 2, word: '금줄 두른', say: '묶인 무리가 함께 터지고, 서면 줄이 떼를 늦춰요', also: '서면 떼가 느려지고 물벼락이 안 와요', now: link},
  gamtu: {name: '도깨비감투', way: 'stand', grade: 3, word: '안 보이는', say: '가만히 서면 안 보여요', now: n => `3초를 서면 ${veil(n)}초 동안 안 보여요`},

  sandals: {name: '짚신', way: 'run', grade: 0, word: '발 빠른', say: '빨라지고, 빨라진 만큼 세져요', now: n => `달리는 속도 +${Math.min(50, 5 * n)}%, 공격력 +${5 * n}%`},
  lamp: {name: '등잔', way: 'run', grade: 0, word: '불 밝힌', say: '끌려오는 구슬이 귀신을 때려요', now: n => `구슬마다 무기 힘의 ${6 * n}%`},
  plank: {name: '널판', way: 'run', grade: 1, word: '높이 뛰는', say: '떠 있으면 세져요', now: n => `그동안 공격력 +${35 * n}%`},
  bell: {name: '말방울', way: 'run', grade: 1, word: '방울 울리는', say: '달리면 울려서 둘레를 쳐요', now: n => `한 번에 모든 무기 힘의 ${12 * n}%`},
  tteok: {name: '떡메', way: 'run', grade: 2, word: '땅 울리는', say: '내려앉은 자리에서 땅이 물결쳐요', now: link},
  scroll: {name: '축지 두루마리', way: 'run', grade: 3, word: '땅 접는', say: '이어 뛰면 땅을 접어 나아가요', now: n => `세 번마다 길의 귀신에게 모든 무기 힘의 ${15 * n}%`},

  inkstone: {name: '벼루', way: 'coin', grade: 0, word: '글 읽는', say: '더 빨리 배워요', now: n => `구슬 경험치 +${10 * n}%`},
  feather: {name: '까치 깃털', way: 'coin', grade: 0, word: '운 좋은', say: '좋은 것이 더 자주 나와요', now: n => `운 +${20 * n}%`},
  mapae: {name: '마패', way: 'coin', grade: 1, word: '암행하는', say: '모든 값이 싸져요', now: n => `항아리, 장수, 주막 -${Math.round(100 - 100 * bargain(n))}%`},
  gourd: {name: '빈 쪽박', way: 'coin', grade: 1, word: '안 쓰고 버틴', say: '엽전을 쥐고 있으면 세져요', now: n => `항아리 값만큼 쥐면 공격력 +${12 * n}%`},
  coins: {name: '엽전 꾸러미', way: 'coin', grade: 2, word: '돈벼락 치는', say: '바닥의 엽전으로 옮겨붙어요', now: link},
  horn: {name: '화수분', way: 'coin', grade: 3, word: '퍼 주는', say: '얻은 보물이 하나 더 나와요', now: n => `확률 ${pct(plenty(n))}`},

  yakgwa: {name: '약과', way: 'guard', grade: 0, word: '잘 먹은', say: '기운이 조금씩 돌아와요', now: n => `1초에 최대 기운의 ${(100 * mending(n)).toFixed(1)}%`},
  lid: {name: '솥뚜껑', way: 'guard', grade: 0, word: '솥뚜껑 쓴', say: '가끔 한 대를 막아요', now: n => `막을 확률 ${pct(ward(n))}`},
  ginseng: {name: '산삼', way: 'guard', grade: 1, word: '기운 뻗친', say: '오래 묵힐수록 세져요', now: n => `1분마다 공격력 +${5 * n}%`},
  cheoyong: {name: '처용 그림', way: 'guard', grade: 1, word: '겁주는', say: '가까이 온 귀신이 겁을 먹어요', now: n => `${pct(awe(n))} 약하게 때리고 ${5 * n}% 더 아파해요`},
  thorn: {name: '엄나무', way: 'guard', grade: 2, word: '가시 돋친', say: '가까운 귀신부터 뒤로 줄지어 터져요', now: link},
  jamyeong: {name: '자명고', way: 'guard', grade: 3, word: '북 울리는', say: '저절로 울려 떼를 보내요', now: n => `${knell(n)}초마다. 5초 동안 공격 두 배`},
};
// What guards, slows or saves is taken from what is left, and stops somewhere.
export const NAMES = 3000;
export const chill = n => Math.min(0.5, 1 - 0.92 ** n), ward = n => Math.min(0.36, 1 - 0.92 ** n), awe = n => Math.min(0.32, 1 - 0.92 ** n), bargain = n => Math.max(0.5, 0.85 ** n);
export const brace = n => Math.min(0.5, 1 - 0.92 ** n);
export const plenty = n => n && Math.min(0.8, 0.4 + 0.1 * n), mending = n => Math.min(0.02, 0.004 * n), rest = n => Math.min(0.03, 0.003 * n), veil = n => Math.min(8, 4 + n), knell = n => Math.max(10, 53 - 8 * n);
function pct(v) { return `${Math.round(v * 100)}%`; }

// ---- how one fallen ghost takes the next with it
// The first of a chaining treasure gives FIRST and each one more NEXT. Its own way feeds it: common ones a little, fine ones twice that,
// and the one that completes the way makes it half as much again. Every way you carry adds to one chance, which never passes MOST.
// What will not fit under that is not lost: when all of it together comes to FOLDS, every go of the chain takes twice as many, and then three times.
export const FIRST = 0.15, NEXT = 0.06, MOST = 0.9, BURST = 0.8, FOLDS = [1.8, 4];
export function share(relics, way) {
  const n = relics[WAYS[way].chain] || 0, held = [0, 0, 0, 0];
  if (!n) return 0;
  for (const k in RELICS) if (RELICS[k].way === way) held[RELICS[k].grade] += relics[k] || 0;
  return (FIRST + NEXT * (n - 1)) * (1 + held[0] * 0.05 + held[1] * 0.1) * (held[3] ? 1.5 : 1);
}
export function links(relics) {
  const by = {};
  let sum = 0;
  for (const way in WAYS) { const v = share(relics, way); if (v) { by[way] = v; sum += v; } }
  return {by, sum, all: Math.min(MOST, sum), fold: sum < BURST ? 0 : 1 + FOLDS.filter(v => sum >= v).length};
}
// How far a full chain is on its way to doubling again, 0 to 1.
export function onward(sum) {
  const at = [MOST, ...FOLDS], i = at.findIndex(v => sum < v);
  return i < 0 ? 1 : i ? (sum - at[i - 1]) / (at[i] - at[i - 1]) : 0;
}
function link(n) { return `이어질 확률 ${pct(FIRST + NEXT * (n - 1))}`; }
// The treasure a night is called after: the chain that carried it once it burst, otherwise whatever there is most of.
export function namesake(relics, burst) {
  const {by} = links(relics), top = (keys, v) => keys.sort((a, b) => v(b) - v(a))[0];
  if (burst && Object.keys(by).length) return WAYS[top(Object.keys(by), k => by[k])].chain;
  return top(Object.keys(relics).filter(k => relics[k] && RELICS[k]), k => relics[k] + RELICS[k].grade * 0.1);
}

// ---- what did the work tonight
// A weapon found or a treasure is itself, a firework to nobody, and everything else a hero does counts as the weapon they came with.
const NOBODY = new Set(['firework', 'etc']);
export function credit(run, most = 3) {
  const [sig] = run.arms, sum = {};
  let all = 0;
  for (const [src, v] of Object.entries(run.tally.dmg)) if (!NOBODY.has(src)) { const id = ARMS[src] || RELICS[src] ? src : sig.id; sum[id] = (sum[id] || 0) + v; all += v; }
  const name = id => (run.arms.find(a => a.id === id) || RELICS[id] || ARMS[id]).name;
  return Object.entries(sum).sort((a, b) => b[1] - a[1]).slice(0, most).filter(([, v]) => v / all >= 0.01).map(([id, v]) => ({id, name: name(id), part: v / all}));
}
