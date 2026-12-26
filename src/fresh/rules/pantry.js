// Tastes, what they do together, and everything that can be picked up or chosen.
export const TASTES = {
  hot: {name: '매운맛', colour: '#e8402a', soak: '맞은 적에게 불이 붙어요'},
  sweet: {name: '단맛', colour: '#f07aa6', soak: '맞은 적이 끈적여 느려져요'},
  salt: {name: '짠맛', colour: '#dfe9f5', soak: '치명타가 자주 나요'},
  sour: {name: '신맛', colour: '#f5cf2e', soak: '맞은 적이 녹아 더 아파요'},
  umami: {name: '감칠맛', colour: '#b9743a', soak: '별사탕을 더 얻어요'},
};
export const SOAK = 3;

export const BLENDS = {
  dan: {name: '단짠', of: ['sweet', 'salt'], line: '모든 공격이 한 번 더 나가요'},
  maep: {name: '맵단', of: ['hot', 'sweet'], line: '양념 묻은 적이 엉겨 붙고, 불이 붙으면 덩어리째 터져요'},
  sae: {name: '새콤달콤', of: ['sour', 'sweet'], line: '주운 별사탕이 튀어 적에게 날아가요'},
  eol: {name: '얼큰', of: ['hot', 'salt'], line: '달려온 길에서 뜨거운 국물이 솟아요'},
};

// Attacks. `up` lists what one level adds; a card shows two of them.
export const ARMS = {
  salt: {name: '소금통', taste: 'salt', line: '앞쪽에 소금을 흩뿌려요', dmg: 7, every: 0.85, n: 5, size: 1, up: {dmg: 2, n: 1, size: 0.12, rate: 0.1}},
  oil: {name: '고추기름', taste: 'hot', line: '달린 자리에 불길이 남아요', dmg: 9, every: 1, n: 1, size: 1, up: {dmg: 3, size: 0.14, last: 0.2}},
  honey: {name: '꿀단지', taste: 'sweet', line: '적 무리에 던져 바닥을 끈적하게 해요', dmg: 11, every: 2.1, n: 1, size: 1, up: {dmg: 3, n: 0.5, size: 0.14, last: 0.2}},
  lemon: {name: '레몬 조각', taste: 'sour', line: '모두 꿰뚫고 돌아와요', dmg: 10, every: 1.5, n: 1, size: 1, up: {dmg: 3, n: 0.5, size: 0.12, rate: 0.08}},
  peas: {name: '완두콩', taste: 'umami', line: '이 적 저 적으로 튀어요', dmg: 8, every: 0.75, n: 1, size: 1, bounce: 2, up: {dmg: 2, n: 0.5, bounce: 1, rate: 0.1}},
  wasabi: {name: '와사비', taste: 'hot', line: '코끝까지 찡하게 사방을 밀쳐요', dmg: 16, every: 2.6, n: 1, size: 1, up: {dmg: 5, size: 0.12, rate: 0.1}},
};

export const RECIPES = {
  heat: {name: '센 불', line: '공격력', stat: 'dmg', by: 0.10, unit: '%'},
  knife: {name: '잰 칼질', line: '공격 속도', stat: 'rate', by: 0.09, unit: '%'},
  bowl: {name: '큰 그릇', line: '공격 크기', stat: 'size', by: 0.10, unit: '%'},
  double: {name: '곱빼기', line: '평균 더 나가는 수', stat: 'n', by: 0.5, unit: ''},
  ferment: {name: '발효', line: '별사탕 경험치', stat: 'xp', by: 0.10, unit: '%'},
  touch: {name: '손맛', line: '운', stat: 'luck', by: 0.12, unit: '%'},
  warm: {name: '보온', line: '최대 신선도', stat: 'hp', by: 18, unit: ''},
  slip: {name: '기름칠', line: '달리는 속도', stat: 'speed', by: 0.07, unit: '%'},
};

export const GRADES = [
  {name: '보통', mul: 1, weight: 100, colour: '#f3ecd9'},
  {name: '상급', mul: 1.35, weight: 34, colour: '#8fd0c4'},
  {name: '특급', mul: 1.8, weight: 10, colour: '#f2b63c'},
  {name: '명품', mul: 2.6, weight: 2.4, colour: '#ef6a4a'},
];

// Ingredients stack without a limit. grade 0..2 sets how rare a box makes them.
export const FOODS = {
  gochu: {name: '고춧가루', taste: 'hot', grade: 0, line: n => `맞히면 ${pct(chance(n, 0.16))} 확률로 불이 붙어요`},
  cheong: {name: '청양고추', taste: 'hot', grade: 1, line: n => `빨리 달릴수록 공격이 빨라져요 (최대 +${n * 45}%)`},
  capsa: {name: '캡사이신', taste: 'hot', grade: 2, line: n => `불붙은 적이 쓰러지면 터져요 (피해 ${20 + n * 14})`},
  cube: {name: '각설탕', taste: 'sweet', grade: 0, line: n => `달리는 속도 +${n * 7}%`},
  floss: {name: '솜사탕', taste: 'sweet', grade: 1, line: n => `더 높이, 더 오래 떠요 (+${n * 14}%)`},
  jelly: {name: '젤리', taste: 'sweet', grade: 2, line: n => `내려앉을 때 충격파가 퍼져요 (피해 ${16 + n * 16})`},
  sea: {name: '천일염', taste: 'salt', grade: 0, line: n => `치명타 확률 +${n * 8}%`},
  soy: {name: '간장', taste: 'salt', grade: 1, line: n => `치명타 피해 +${n * 35}%`},
  crystal: {name: '소금 결정', taste: 'salt', grade: 2, line: n => `쓰러진 적이 결정 ${2 + n}조각으로 튀어요`},
  juice: {name: '레몬즙', taste: 'sour', grade: 0, line: n => `맞은 적이 피해를 ${n * 7}% 더 받아요`},
  kimchi: {name: '신 김치', taste: 'sour', grade: 2, line: n => `1분 익을 때마다 공격력 +${n * 9}%`},
  vinegar: {name: '식초', taste: 'sour', grade: 1, line: n => `큰 적에게 피해 +${n * 30}%`},
  kelp: {name: '다시마', taste: 'umami', grade: 0, line: n => `별사탕 경험치 +${n * 12}%`},
  anchovy: {name: '멸치', taste: 'umami', grade: 1, line: n => `운 +${n * 15}%`},
  msg: {name: 'MSG', taste: 'umami', grade: 2, line: n => `맞힐 때 효과를 ${Math.min(3, n)}번 더 굴려요`},
  foil: {name: '은박지', taste: null, grade: 0, line: n => `${Math.max(5, 16 - n * 2)}초마다 공격을 한 번 막아요`},
  pack: {name: '얼음팩', taste: null, grade: 0, line: n => `신선도가 1초에 ${(n * 0.7).toFixed(1)} 돌아와요`},
  coupon: {name: '쿠폰', taste: null, grade: 1, line: n => `과자 상자 값 -${Math.round(100 - 100 * 0.88 ** n)}%`},
};
export const chance = (n, k) => (n * k) / (n * k + 0.5);
const pct = v => `${Math.round(v * 100)}%`;
