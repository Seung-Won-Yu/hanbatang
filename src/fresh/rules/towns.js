// The three villages on the road, one a night. What a village is made of, who walks in it, what things cost there and who lies under its dolmen.
// The ground is built in land.js and the crowd in run.js; neither knows one village from another except through here.

// `ways` are the kinds of treasure a quarter gives up twice as easily; see RELICS. `lay` is how its ground is made.
// `n` is the quarter's number in the ground picture and on the paper map.
const quarter = (n, name, line, ways, places, dressing, lay) => ({n, name, line, ways, places, dressing, lay});
export const TOWNS = [
  {
    id: 'market', name: '장터골', moon: '초승달', lord: 'mite',
    quarters: {
      market: quarter(0, '장터', '돈 버는 보물과 막는 보물이 잘 나와요', ['coin', 'guard'],
        ['peddler', 'peddler', 'tavern', 'mortar', 'shrine', 'shrine', 'jar', 'jar', 'jar'],
        [['house', 5], ['mat', 3], ['lantern', 5], ['scarecrow', 2], ['reed', 4], ['rock', 3]],
        {hills: [1, 260, 320, 0.10, 0.15], street: true}),
      ridge: quarter(1, '은행나무 고개', '달리는 보물과 급소 보물이 잘 나와요', ['run', 'crit'],
        ['sotdae', 'sotdae', 'sotdae', 'grave', 'tavern', 'shrine', 'shrine', 'jar', 'jar', 'jar'],
        [['ginkgo', 8], ['cairn', 7], ['lantern', 2], ['rock', 9], ['reed', 5]],
        {hills: [9, 280, 400, 0.34, 0.42], folds: 13}),
      grove: quarter(2, '대숲', '많이 맞히는 보물과 버티는 보물이 잘 나와요', ['hit', 'stand'],
        ['grave', 'grave', 'well', 'mortar', 'peddler', 'shrine', 'shrine', 'jar', 'jar', 'jar'],
        [['spring', 3], ['cairn', 3], ['lantern', 1], ['rock', 5], ['reed', 5]],
        {hills: [3, 260, 360, 0.16, 0.24], folds: 7, bamboo: true}),
    },
    price: 20, worth: 1,
    // Two in three of the crowd are the village's own kind. `hp` and `many` run along the night by the minute; `might` is what a fair hand deals to one ghost in a second by then, and leaders and lords are cut to it. `blow` is what a lord takes off you when it means to.
    crowd: {own: 'crowd', also: ['wisp', 'drowned'], speed: 1, dmg: 7, hp: [9, 13, 24, 50, 94, 172, 290, 480, 740], many: [26, 60, 100, 155, 250, 380, 520, 620, 660]},
    blow: 40,
    might: [30, 50, 75, 130, 210, 320, 450, 600, 750],
  },
  {
    id: 'reeds', name: '갈대나루', moon: '반달', lord: 'thief',
    quarters: {
      marsh: quarter(3, '갈대밭', '물에서는 나도 귀신도 느려져요. 급소와 돈 보물이 잘 나와요', ['crit', 'coin'],
        ['peddler', 'tavern', 'grave', 'shrine', 'shrine', 'well', 'jar', 'jar', 'jar'],
        [['reedbed', 26], ['boat', 2], ['stonelamp', 2], ['rock', 4]],
        {hills: [2, 250, 320, 0.12, 0.18], pools: 24}),
      temple: quarter(4, '옛 절터', '돌탑이 귀신 떼를 갈라 줘요. 버티는 보물과 막는 보물이 잘 나와요', ['stand', 'guard'],
        ['grave', 'grave', 'mortar', 'peddler', 'shrine', 'shrine', 'jar', 'jar', 'jar'],
        [['pagoda', 11], ['plinth', 16], ['stonelamp', 5], ['rock', 5], ['cairn', 3]],
        {hills: [3, 260, 340, 0.14, 0.22], folds: 4}),
      bank: quarter(5, '나루 둑', '긴 내리막에서 가장 빨리 달려요. 달리는 보물과 맞히는 보물이 잘 나와요', ['run', 'hit'],
        ['sotdae', 'sotdae', 'sotdae', 'peddler', 'tavern', 'mortar', 'shrine', 'shrine', 'jar', 'jar', 'jar'],
        [['willow', 7], ['totem', 8], ['boat', 3], ['reedbed', 8], ['stonelamp', 1]],
        {hills: [5, 280, 380, 0.32, 0.40], levees: 4}),
    },
    price: 70, worth: 2.1,
    crowd: {own: 'drowned', also: ['crowd', 'wisp'], speed: 1.2, dmg: 13, hp: [1200, 1380, 1560, 1740, 1920, 2100, 2250, 2400, 2550], many: [150, 230, 320, 400, 460, 520, 580, 640, 660]},
    blow: 62,
    might: [850, 1100, 1400, 1750, 2150, 2600, 3050, 3550, 4100],
  },
  {
    id: 'fort', name: '가문 산성', moon: '보름달', lord: 'drake',
    quarters: {
      ruin: quarter(6, '무너진 성벽', '성벽은 뛰어넘거나 돌아가요. 막는 보물과 버티는 보물이 잘 나와요', ['guard', 'stand'],
        ['grave', 'grave', 'peddler', 'mortar', 'shrine', 'shrine', 'jar', 'jar', 'jar'],
        [['banner', 8], ['beaconfire', 6], ['gatehouse', 1], ['rock', 7], ['ribs', 3]],
        {hills: [2, 260, 330, 0.12, 0.20], ramparts: true}),
      paddy: quarter(7, '갈라진 논', '갈라진 틈은 뛰어 건너요. 맞히는 보물과 돈 보물이 잘 나와요', ['hit', 'coin'],
        ['peddler', 'peddler', 'tavern', 'well', 'mortar', 'shrine', 'shrine', 'jar', 'jar', 'jar'],
        [['ribs', 6], ['scarecrow', 5], ['deadtree', 4], ['beaconfire', 2], ['rock', 5]],
        {hills: [1, 260, 320, 0.10, 0.14], cracks: true}),
      silver: quarter(8, '억새 능선', '능선을 타면 산성을 가로질러요. 달리는 보물과 급소 보물이 잘 나와요', ['run', 'crit'],
        ['sotdae', 'sotdae', 'sotdae', 'grave', 'tavern', 'shrine', 'shrine', 'jar', 'jar', 'jar'],
        [['silvergrass', 26], ['deadtree', 5], ['banner', 3], ['cairn', 4], ['rock', 5]],
        {hills: [8, 280, 400, 0.34, 0.42], folds: 8, levees: 2, dry: true}),
    },
    price: 240, worth: 5.2,
    crowd: {own: 'wisp', also: ['crowd', 'drowned'], speed: 1.4, dmg: 22, hp: [7400, 7800, 8300, 8900, 9600, 10400, 11300, 12200, 13200], many: [260, 330, 400, 460, 520, 580, 640, 660, 660]},
    blow: 96,
    might: [4100, 5000, 6000, 7100, 8200, 9400, 10600, 11900, 13200],
  },
];
// Every quarter by name, whichever village it is in.
export const ZONES = Object.assign({}, ...TOWNS.map(t => t.quarters));
// The clock of one night. Leaders come at these minutes, the dolmen opens, the lord rises unasked, and the last minute that still earns a star.
export const CHIEFS = [80, 200, 340], OPENS = 240, NIGHT = 480, STAR = 540, STARS = 3;
export const LAST = TOWNS.length - 1;
// Something listed by the minute, read at any second. What multiplies is read along a curve that multiplies.
export function along(list, t, steep = true) {
  const m = Math.max(0, Math.min(list.length - 1, t / 60)), i = Math.min(list.length - 2, Math.floor(m)), k = m - i;
  return steep ? list[i] * (list[i + 1] / list[i]) ** k : list[i] + (list[i + 1] - list[i]) * k;
}
