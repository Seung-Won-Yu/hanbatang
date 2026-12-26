// The five colours, what two of them do together, and everything that can be picked up or chosen.
export const HUES = {
  red: {name: '불', colour: '#ea3f30', soak: '맞은 적에게 불이 붙어요'},
  gold: {name: '흙', colour: '#f3b52a', soak: '맞은 적이 엿처럼 느려져요'},
  white: {name: '쇠', colour: '#f3efe3', soak: '급소를 자주 때려요'},
  blue: {name: '나무', colour: '#3b93ea', soak: '맞은 적이 점점 더 아파해요'},
  black: {name: '물', colour: '#8071ea', soak: '구슬에서 더 많이 배워요'},
};
export const SOAK = 3;

// Each colour feeds the next one round the ring: fire, earth, metal, water, wood.
export const PAIRS = {
  clod: {name: '화생토', tag: '함께 터져요', of: ['red', 'gold'], line: '불붙은 적이 흙덩이로 뭉쳐 함께 터져요'},
  twice: {name: '토생금', tag: '두 번씩 나가요', of: ['gold', 'white'], line: '모든 공격이 한 번 더 나가요'},
  spring: {name: '금생수', tag: '샘이 솟아요', of: ['white', 'black'], line: '적들 발밑에서 샘이 솟구쳐요'},
  sprout: {name: '수생목', tag: '구슬이 날아가요', of: ['black', 'blue'], line: '주운 구슬이 적에게 날아가요'},
  wild: {name: '목생화', tag: '불이 번져요', of: ['blue', 'red'], line: '불이 옆에 있는 적에게 옮겨붙어요'},
};

// Weapons. `up` lists what one level adds; a card shows two of them. `grown` is what it becomes.
export const RIPE = 6;
export const ARMS = {
  ember: {name: '쥐불', hue: 'red', line: '불깡통이 둘레를 돌며 태워요', dmg: 8, every: 1, n: 2, size: 1, up: {dmg: 3, n: 0.5, size: 0.1, rate: 0.1}, grown: {name: '달집태우기', line: '불길이 두 겹으로 돌고 둘레가 불바다가 돼요'}},
  drum: {name: '북', hue: 'red', line: '둥! 사방으로 밀쳐 내요', dmg: 15, every: 2.4, n: 1, size: 1, up: {dmg: 5, size: 0.12, rate: 0.1}, grown: {name: '대북', line: '한 번 칠 때마다 울림이 세 번 퍼져요'}},
  syrup: {name: '조청 단지', hue: 'gold', line: '적 무리에 던져 바닥을 끈적하게 해요', dmg: 11, every: 2.1, n: 1, size: 1, up: {dmg: 3, n: 0.5, size: 0.14, last: 0.2}, grown: {name: '엿가마', line: '서 있는 자리까지 조청이 끓어올라요'}},
  jegi: {name: '제기', hue: 'white', line: '이 적 저 적으로 튀어요', dmg: 8, every: 0.75, n: 1, size: 1, bounce: 2, up: {dmg: 2, n: 0.5, bounce: 1, rate: 0.1}, grown: {name: '제기 소나기', line: '세 배로 쏟아지고 훨씬 오래 튀어요'}},
  kite: {name: '방패연', hue: 'blue', line: '모두 꿰뚫고 돌아와요', dmg: 10, every: 1.5, n: 1, size: 1, up: {dmg: 3, n: 0.5, size: 0.12, rate: 0.08}, grown: {name: '연싸움', line: '여덟 갈래로 날아 한 바퀴 돌고 와요'}},
  brush: {name: '먹붓', hue: 'black', line: '앞쪽에 먹물을 흩뿌려요', dmg: 7, every: 0.85, n: 5, size: 1, up: {dmg: 2, n: 1, size: 0.12, rate: 0.1}, grown: {name: '일필휘지', line: '한 바퀴 휘둘러 사방을 먹으로 덮어요'}},
};

export const SKILLS = {
  might: {name: '천하장사', line: '공격력', stat: 'dmg', by: 0.10, unit: '%'},
  tempo: {name: '휘모리', line: '공격 속도', stat: 'rate', by: 0.09, unit: '%'},
  yard: {name: '큰마당', line: '공격 크기', stat: 'size', by: 0.10, unit: '%'},
  twin: {name: '쌍박', line: '평균 더 나가는 수', stat: 'n', by: 0.5, unit: ''},
  letters: {name: '글공부', line: '구슬 경험치', stat: 'xp', by: 0.10, unit: '%'},
  fortune: {name: '복주머니', line: '운', stat: 'luck', by: 0.12, unit: '%'},
  tonic: {name: '보약', line: '최대 기운', stat: 'hp', by: 18, unit: ''},
  shoes: {name: '꽃신', line: '달리는 속도', stat: 'speed', by: 0.07, unit: '%'},
};

export const GRADES = [
  {name: '보통', mul: 1, weight: 100, colour: '#efe4c8'},
  {name: '상품', mul: 1.35, weight: 34, colour: '#3f8f86'},
  {name: '특품', mul: 1.8, weight: 10, colour: '#c98a12'},
  {name: '명품', mul: 2.6, weight: 2.4, colour: '#c8321f'},
];

// Treasures stack without a limit. grade 0..2 sets how rare a jar makes them; `way` is the quarter that gives them up most easily.
export const RELICS = {
  flint: {name: '부싯돌', hue: 'red', way: 'hit', grade: 0, line: n => `맞히면 ${pct(chance(n, 0.16))} 확률로 불이 붙어요`},
  ribbon: {name: '붉은 댕기', hue: 'red', way: 'stand', grade: 1, line: n => `흥이 오를수록 공격이 빨라져요 (최대 +${n * 30}%)`},
  rocket: {name: '신기전', hue: 'red', way: 'hit', grade: 2, line: n => `불붙은 적이 쓰러지면 터져요 (피해 ${16 + n * 10})`},
  sandals: {name: '짚신', hue: 'gold', way: 'run', grade: 0, line: n => `달리는 속도 +${n * 7}%`},
  plank: {name: '널판', hue: 'gold', way: 'run', grade: 1, line: n => `더 높이, 더 오래 떠요 (+${n * 14}%)`},
  tteok: {name: '떡메', hue: 'gold', way: 'run', grade: 2, line: n => `내려앉을 때 땅이 울려요 (피해 ${16 + n * 16})`},
  dagger: {name: '은장도', hue: 'white', way: 'crit', grade: 0, line: n => `급소를 때릴 확률 +${n * 8}%`},
  sword: {name: '사인검', hue: 'white', way: 'crit', grade: 1, line: n => `급소 피해 +${n * 35}%`},
  coins: {name: '엽전 꾸러미', hue: 'white', way: 'coin', grade: 2, line: n => `쓰러진 적이 엽전 ${2 + n}닢으로 튀어요`},
  peach: {name: '복숭아 가지', hue: 'blue', way: 'hit', grade: 0, line: n => `맞은 귀신이 피해를 ${n * 7}% 더 받아요`},
  thorn: {name: '엄나무', hue: 'blue', way: 'guard', grade: 1, line: n => `큰 적에게 피해 +${n * 30}%`},
  ginseng: {name: '산삼', hue: 'blue', way: 'guard', grade: 2, line: n => `1분 묵을 때마다 공격력 +${n * 9}%`},
  inkstone: {name: '벼루', hue: 'black', way: 'coin', grade: 0, line: n => `구슬 경험치 +${n * 12}%`},
  feather: {name: '까치 깃털', hue: 'black', way: 'coin', grade: 1, line: n => `운 +${n * 15}%`},
  pearl: {name: '여의주', hue: 'black', way: 'hit', grade: 2, line: n => `맞힐 때 효과를 ${Math.min(3, n)}번 더 굴려요`},
  mask: {name: '하회탈', hue: null, way: 'guard', grade: 0, line: n => `${Math.max(5, 16 - n * 2)}초마다 공격을 한 번 웃어넘겨요`},
  yakgwa: {name: '약과', hue: null, way: 'guard', grade: 0, line: n => `기운이 1초에 ${(n * 0.7).toFixed(1)} 돌아와요`},
  mapae: {name: '마패', hue: null, way: 'coin', grade: 1, line: n => `항아리 값 -${Math.round(100 - 100 * 0.88 ** n)}%`},
};
export const chance = (n, k) => (n * k) / (n * k + 0.5);
const pct = v => `${Math.round(v * 100)}%`;
