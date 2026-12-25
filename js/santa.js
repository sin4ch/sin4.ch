(function letSantaRideAcrossThePage() {
  const snowIsFalling = document.querySelector('.snow');
  if (!snowIsFalling) return;

  // '#' is ink, 'o' is paper, '.' is see-through. Night swaps ink and paper.
  const ART = {
    deer: `
.................#.....#..........
..............#..#..#..#..#.......
..............#..#..#..#..#.......
...............#.##..#.##.#.......
................####..#####.......
..................###..###........
....................#######.......
.................###.#######......
..................###########.....
....................###o#######...
.....................###########..
.....................############.
.....................#######.####.
....................########......
.#..................oooo###.......
.##....########....#oooooo........
.oo########################.......
..#########o###############.......
..#########o##############........
..#########o##############........
..#########o#############.........
...######..o...########...........`,
    santa: `
........######.........
......##########.......
.....############......
....#############......
...##############......
..##..###########......
.#oo#.############.....
.#oo##oooooooooooo#....
..##.#oooooooooooo#....
......############.....
......#ooooo#oo#o#.....
......#oooooooooo##....
.....#oooo#######oo#...
.....#ooo#oooooo###....
.....#ooooooooooo#.....
.....#ooooooooooo#.....
......#ooooooooo#......
....####ooooooo###.....
...#######ooo#######...
..###################..
..####################.
..####################.
..####################.
..####################.
..####################.`,
    santaShouting: `
........######.........
......##########.......
.....############......
....#############......
...##############......
..##..###########......
.#oo#.############.....
.#oo##oooooooooooo#....
..##.#oooooooooooo#....
......############.....
......#oooo##o##o#.....
......#oooooooooo##....
.....#oooo#######oo#...
.....#ooo#oooooo###....
.....#oooo#####oo#.....
.....#oooo#####oo#.....
......#oooo###oo#......
....####ooooooo###.....
...#######ooo#######...
..###################..
..####################.
..####################.
..####################.
..####################.
..####################.`,
    mitten: `
.###.
#ooo#
#ooo#
#ooo#
.###.`,
    sack: `
.......###............
......#####...........
.....#o##oo#..........
......#####...........
....#########.........
..#############.......
.################.....
.#################....
##o################...
##oo###############...
##oo################..
##ooo###############..
###oo################.
#####################.`,
    sleigh: `
.####...........................................
##..##..........................................
##.###...................................#####..
.######.................................##...##.
..######...............................##..#..##
..#######..............................##..##..#
..#oo#####............................##.....###
..##oo######........................####........
...##ooo#########..............########.........
...###oooo############################..........
...#####oooooooooooooooooooooooooooo##..........
...##################################...........
....######o####o####o####o####o######...........
....#####ooo##ooo##ooo##ooo##ooo####............
.....#####o####o####o####o####o####.............
......############################..............
........########################................
..........##........##.......##.................
..........##........##.......##............##...
.........##........##.......##..............##..
.#######################################...##...
..##########################################....`,
    tree: `
...........#...........
.........#####.........
..........###..........
..........#.#..........
.........#####.........
........##oo###........
.......#########.......
......###########......
........######.........
.......########........
......####ooo###.......
.....#############.....
....###############....
......##########.......
.....############......
....##ooo#########.....
...########ooooo###....
..###################..
.#####################.
..........###..........
..........###..........
..........###..........`,
    sapling: `
.....#.....
....###....
...##oo#...
..#######..
....###....
...#oo##...
..#######..
.#########.
.....#.....
.....#.....`,
    snowman: `
......#######.....
......#######.....
......#######.....
......#ooooo#.....
....###########...
.....#ooooooo#....
....#oo#ooo#oo#...
....#ooooo#####...
....#ooooooooo#...
.....#o#####o#....
......#######.##..
...###########....
.#.#oo##ooo##.....
..##ooooo#oooo##..
.#.#ooooooooooo.#.
...#ooooo#ooooo#..
....#ooooooooo#...
...#ooooooooooo#..
..#ooooooooooooo#.
..#oooooo#oooooo#.
..#ooooooooooooo#.
..#ooooooooooooo#.
...#ooooooooooo#..
....###########...`,
    chimney: `
..ooooooo..
.#ooooooo#.
###########
#ooooooooo#
###########
.#oo#ooo##.
.#########.
.#o#ooo#o#.
.#########.
.#oo#ooo##.
.#########.
.#o#ooo#o#.
.#########.
.#oo#ooo##.`,
    house: `
...................ooo......................
.................oo###oo....................
...............oo#######oo..................
.............oo###########oo................
...........oo###############oo..............
.........oo###################oo............
.......oo#######################oo..........
.....oo###########################oo........
...oo###############################oo......
.oo###################################oo....
oo######################################oo..
.########################################...
...##oooooooooooooooooooooooooooooooo##.....
...##oooooooooooooooooooooooooooooooo##.....
...##oo#########ooo########oo#########o#....
...##oo#ooo#ooo#ooo########oo#ooo#ooo#o#....
...##oo#ooo#ooo#ooo########oo#ooo#ooo#o#....
...##oo#########ooo########oo#########o#....
...##oo#ooo#ooo#ooo######o#oo#ooo#ooo#o#....
...##oo#ooo#ooo#ooo########oo#ooo#ooo#o#....
...##oo#########ooo########oo#########o#....
...##oooooooooooooo########ooooooooooo##....
...##oooooooooooooo########ooooooooooo##....`,
    gift: `
...##.##...
..#..#..#..
...#####...
###########
#oooo#oooo#
###########
.#ooo#ooo#.
.#ooo#ooo#.
.#########.`,
    cloud: `
..........######............
........##......##..........
......##..........####......
..####................##....
.#......................###.
#..........................#
############..##############`,
    caller: `
........##........##............................
...##...##...##...##....##......................
...##...##..##....##...##.......................
....##..##.##.....##..##..##....................
.....##.####......##.##..##.....................
......#####.......#######.......................
.......####......#####..........................
........####....####.......##...................
........####...####.......#o##..................
........###########.....##ooo##.................
.......##############..##ooo##..................
......################oo####....................
.....####ooo#############.......................
.....###ooooo##########.........................
.....###oo##o##########.........................
....####oo##o##########.........................
....####ooooo##########.........................
.###.####ooo############........................
#####.##################........................
#oo####o################........................
#o#####oo################.......................
#######ooo###############.......................
.#####ooooo##############.......................
..#ooooooooo##############......................
...#o#ooooo################.................##..
...##ooo####################...............####.
....#########oo##############..............#oo#.
.............#ooooooo##################...##oo#.
.............###oooooooo####################o#..
.............#####oooooooo##################....
............######oo######oo#################...
............#####oooo#########################..
...........#######o##o########################..
...........########oo#########################..
...........##ooo##############################..
...........##ooooo############################..
...........###oooo############################..
............###ooo###########################...
............####oo###########################...
.............################################...
..............######oooooooooooo#############...
................####............############....`,
  };

  const SMALL_LETTERS = {
    0: '.###.#...##..###.#.###..##...#.###.', 1: '..#...##....#....#....#....#...###.',
    2: '.###.#...#....#...#...#...#...#####', 3: '.###.#...#....#..##.....##...#.###.',
    4: '...#...##..#.#.#..#.#####...#....#.', 5: '######....####.....#....##...#.###.',
    6: '.###.#....#....####.#...##...#.###.', 7: '#####....#...#...#...#....#....#...',
    8: '.###.#...##...#.###.#...##...#.###.', 9: '.###.#...##...#.####....#....#.###.',
    A: '.###.#...##...#######...##...##...#', C: '.###.#...##....#....#....#...#.###.',
    E: '######....#....####.#....#....#####', G: '.###.#...##....#.####...##...#.###.',
    H: '#...##...##...#######...##...##...#', I: '.###...#....#....#....#....#...###.',
    K: '#...##..#.#.#..##...#.#..#..#.#...#', L: '#....#....#....#....#....#....#####',
    M: '#...###.###.#.##.#.##...##...##...#', N: '#...###..##.#.##..###...##...##...#',
    P: '####.#...##...#####.#....#....#....', T: '#####..#....#....#....#....#....#..',
    '!': '..#....#....#....#....#.........#..', '?': '.###.#...#....#...#...#.........#..',
    '+': '.......#....#..#####..#....#.......',
  };

  const BIG_LETTERS = {
    H: `
###..###
###..###
###..###
###..###
########
########
########
###..###
###..###
###..###
###..###`,
    O: `
.######.
########
###..###
###..###
###..###
###..###
###..###
###..###
###..###
########
.######.`,
    M: `
##....##
###..###
########
########
##.##.##
##.##.##
##....##
##....##
##....##
##....##
##....##`,
    E: `
########
########
###.....
###.....
######..
######..
###.....
###.....
###.....
########
########`,
    R: `
#######.
########
###..###
###..###
###..###
#######.
######..
###.###.
###..###
###..###
###..###`,
    Y: `
###..###
###..###
###..###
###..###
########
.######.
..####..
..####..
..####..
..####..
..####..`,
    C: `
.######.
########
###..###
###.....
###.....
###.....
###.....
###.....
###..###
########
.######.`,
    I: `
####
####
.##.
.##.
.##.
.##.
.##.
.##.
.##.
####
####`,
    S: `
.######.
########
###..###
###.....
#######.
.#######
.....###
.....###
###..###
########
.######.`,
    T: `
########
########
..####..
..####..
..####..
..####..
..####..
..####..
..####..
..####..
..####..`,
    A: `
..####..
.######.
###..###
###..###
###..###
########
########
###..###
###..###
###..###
###..###`,
    ',': `
...
...
...
...
...
...
...
...
###
###
##.`,
    '!': `
###
###
###
###
###
###
###
...
...
###
###`,
  };

  const SHOUT_FILE = 'assets/ho-ho-ho.mp3';
  const SHOUT_AT = 5.3;
  const SHOUT_LINES = [
    [['HO', 0], ['HO', 0.57], ['HO,', 0.93]],
    [['MERRY', 1.73], ['CHRISTMAS!', 2.28]],
  ];
  const LEAVE_AT = 9;
  const DISSOLVE_SECONDS = 0.6;
  const STILL_AT = 8.1;
  const STILL_SECONDS = 4.5;

  const FEWEST_COLUMNS = 190;
  const FEWEST_ROWS = 170;
  const COLUMNS_FOR_A_THIRD_DEER = 260;
  const SPEED = 150;
  const JUMP_REACH = 50;
  const JUMP_HEIGHT = 36;
  const HIGH_SCORE = 1224;
  const FINAL_SCORE = 1225;

  const INK = 1;
  const PAPER = 0;
  const CLEAR = 2;
  const BLACK = 3;
  const WHITE = 4;

  const root = document.documentElement;
  const wantsLessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const progress = (t, from, to) => clamp((t - from) / (to - from));
  const smooth = (x) => x * x * (3 - 2 * x);
  const slowDown = (x) => 1 - (1 - x) ** 3;
  const wrap = (x, size) => ((x % size) + size) % size;
  const noise = (n) => wrap(Math.sin(n * 127.1 + 11.7) * 43758.5453, 1);

  const DITHER = [
    0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26,
    12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
    15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
  ].map((n) => (n + 0.5) / 64);
  const ditherAt = (x, y) => DITHER[(y & 7) * 8 + (x & 7)];

  const readArt = (art) => {
    const rows = art.trim().split('\n');
    const dots = [];
    const filled = new Set();
    rows.forEach((row, y) => [...row].forEach((dot, x) => {
      if (dot === '.') return;
      dots.push([x, y, dot === '#' ? INK : PAPER]);
      filled.add(`${x},${y}`);
    }));
    const edge = new Map();
    for (const [x, y] of dots) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const key = `${x + dx},${y + dy}`;
          if (!filled.has(key)) edge.set(key, [x + dx, y + dy, PAPER]);
        }
      }
    }
    return { width: Math.max(...rows.map((row) => row.length)), height: rows.length, dots, edge: [...edge.values()] };
  };
  const readAll = (arts) => Object.fromEntries(Object.entries(arts).map(([name, art]) => [name, readArt(art)]));
  const sprites = readAll(ART);
  const bigLetters = readAll(BIG_LETTERS);
  const smallLetters = readAll(Object.fromEntries(
    Object.entries(SMALL_LETTERS).map(([letter, dots]) => [letter, dots.match(/.{5}/g).join('\n')])));

  const makeScreen = (canvas) => {
    const context = canvas.getContext('2d');
    let dots = new Uint8Array(0);
    let image = null;
    let colors = [];
    const screen = {
      width: 0,
      height: 0,
      resize(width, height) {
        canvas.width = screen.width = width;
        canvas.height = screen.height = height;
        dots = new Uint8Array(width * height);
        image = context.createImageData(width, height);
      },
      readColors() {
        const style = getComputedStyle(root);
        const packed = (name) => {
          context.fillStyle = style.getPropertyValue(name).trim();
          const value = parseInt(context.fillStyle.slice(1), 16);
          return [value >> 16, (value >> 8) & 255, value & 255];
        };
        const paper = packed('--bg');
        const ink = packed('--text');
        const isInkDarker = ink[0] < paper[0];
        colors[PAPER] = paper;
        colors[INK] = ink;
        colors[BLACK] = isInkDarker ? ink : paper;
        colors[WHITE] = isInkDarker ? paper : ink;
      },
      fill: (value) => dots.fill(value),
      dot(x, y, value) {
        if (x >= 0 && y >= 0 && x < screen.width && y < screen.height) dots[y * screen.width + x] = value;
      },
      sprite(sprite, x, y, dot = screen.dot, { edge = true } = {}) {
        if (edge) for (const [dx, dy, value] of sprite.edge) dot(x + dx, y + dy, value);
        for (const [dx, dy, value] of sprite.dots) dot(x + dx, y + dy, value);
      },
      line(x0, y0, x1, y1, dot = screen.dot, { thick = 1, value = INK } = {}) {
        const steps = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
        for (let i = 0; i <= steps; i++) {
          const x = Math.round(x0 + (x1 - x0) * i / steps);
          const y = Math.round(y0 + (y1 - y0) * i / steps);
          for (let dx = 0; dx < thick; dx++) for (let dy = 0; dy < thick; dy++) dot(x + dx, y + dy, value);
        }
      },
      text(text, x, y, options) {
        for (const letter of text) {
          if (smallLetters[letter]) screen.sprite(smallLetters[letter], x, y, screen.dot, options);
          x += 6;
        }
      },
      show({ isShown = () => true, isNight = () => false } = {}) {
        const { data } = image;
        for (let y = 0, i = 0; y < screen.height; y++) {
          for (let x = 0; x < screen.width; x++, i++) {
            const value = dots[i];
            const seen = value !== CLEAR && isShown(x, y);
            data[i * 4 + 3] = seen ? 255 : 0;
            if (seen) data.set(colors[value < CLEAR && isNight(x, y) ? 1 - value : value], i * 4);
          }
        }
        context.putImageData(image, 0, 0);
      },
    };
    return screen;
  };

  // Each step of a gallop: knee and hoof, measured from the hip.
  const FRONT_LEG = [[4, 3, 9, 6], [3, 4, 5, 10], [1, 5, -1, 11], [-2, 5, -6, 10], [1, 5, -4, 7], [4, 3, 1, 7]];
  const BACK_LEG = [[4, 4, 5, 9], [2, 5, 1, 11], [-1, 5, -4, 11], [-4, 4, -9, 8], [-3, 4, -8, 5], [2, 5, -2, 8]];
  const LEAP = { front: 5, back: 3 };

  const drawDeer = (screen, dot, stride, isLeaping) => {
    const leg = (steps, step, hipX, hipY) => {
      const [kneeX, kneeY, hoofX, hoofY] = steps[wrap(step, 6)];
      screen.line(hipX, hipY, hipX + kneeX, hipY + kneeY, dot, { thick: 2 });
      screen.line(hipX + kneeX, hipY + kneeY, hipX + hoofX, hipY + hoofY, dot, { thick: 2 });
    };
    const front = isLeaping ? LEAP.front : stride;
    const back = isLeaping ? LEAP.back : stride + 3;
    screen.sprite(sprites.deer, 0, 0, dot);
    leg(FRONT_LEG, front + 1, 21, 19);
    leg(BACK_LEG, back + 1, 7, 19);
    leg(FRONT_LEG, front, 18, 19);
    leg(BACK_LEG, back, 4, 19);
    screen.sprite(sprites.deer, 0, 0, dot, { edge: false });
  };

  const DEER_HOOVES = 31;
  const DEER_SPACING = 33;
  const SLEIGH_TOP = 9;
  const SLEIGH_WIDTH = sprites.sleigh.width;

  const drawSleigh = (screen, dot, dotOfSanta, t, { isShouting, isWaving }) => {
    const bounce = Math.floor(t * 9) % 2;
    screen.sprite(sprites.sack, 1, SLEIGH_TOP - 6, dot);
    const santaY = SLEIGH_TOP - 15 - (isShouting ? bounce : 0);
    screen.sprite(isShouting ? sprites.santaShouting : sprites.santa, 13, santaY, dotOfSanta);
    const [handX, handY] = isWaving ? [36 + 2 * bounce, santaY + 3 + bounce] : [36, santaY + 20];
    if (isWaving) screen.line(31, santaY + 21, handX, handY + 4, dotOfSanta, { thick: 4 });
    screen.sprite(sprites.sleigh, 0, SLEIGH_TOP, dot);
    if (!isWaving) screen.line(29, santaY + 20, handX, handY, dotOfSanta, { thick: 3 });
    screen.sprite(sprites.mitten, handX - 1, handY - 2, dotOfSanta);
    return [handX + 3, handY + 1];
  };

  const planScene = (width, height, margins) => {
    const deerCount = width >= COLUMNS_FOR_A_THIRD_DEER ? 3 : 2;
    const rigWidth = SLEIGH_WIDTH + 1 + deerCount * DEER_SPACING;
    const rigX = Math.round((width - rigWidth) * 0.3);
    const leadX = rigX + rigWidth - 17;
    const seenHeight = height - 2 * margins.reach;
    const ground = margins.reach + Math.round(seenHeight * (seenHeight > width ? 0.66 : 0.78));
    const cameraRise = Math.min(height - margins.reach - ground + 14, 64);
    const moonRadius = Math.round(Math.min(width * 0.3, seenHeight * 0.26));
    const moonY = margins.reach + Math.max(Math.round(seenHeight * 0.33), moonRadius + 10);
    const flightY = moonY + 17;
    const altitude = ground + cameraRise - flightY;
    const reachedBy = (seconds) => Math.round(SPEED * seconds + leadX);
    const houseX = reachedBy(4.15);
    return {
      width, height, margins, deerCount, rigWidth, rigX, ground, cameraRise, moonY, moonRadius, altitude,
      moonX: Math.round(width / 2),
      treeX: reachedBy(1.95),
      snowmanX: reachedBy(2.95),
      houseX,
      chimneyX: houseX + 9,
      takeOffX: houseX - 78,
      climb: Math.max(230, altitude * 1.45),
    };
  };

  const paintScene = (screen, plan, t) => {
    const { width, height, margins, ground, moonX, moonY, moonRadius } = plan;
    const scrolled = SPEED * t;
    const cameraY = plan.cameraRise * smooth(progress(t, 4.1, 5.6));
    const groundY = Math.round(ground + cameraY);
    const shout = t - SHOUT_AT;
    const spoken = SHOUT_LINES.flat().filter(([, at]) => shout >= at);
    const sinceWord = spoken.length ? shout - spoken.at(-1)[1] : Infinity;
    const shake = sinceWord < 0.12 ? 1 : 0;

    const pathAt = (x) => {
      const hop = (center) => Math.max(0, JUMP_HEIGHT * (1 - ((x - center) / JUMP_REACH) ** 2));
      const flight = clamp((x - plan.takeOffX) / plan.climb);
      const drift = 3 * flight * Math.sin(t * 4 - x / 40);
      return Math.max(hop(plan.treeX), hop(plan.snowmanX), plan.altitude * Math.sin(flight * Math.PI / 2) + drift);
    };

    screen.fill(PAPER);

    const starsIn = plan.isDarkTheme ? 1 : progress(t, 4.4, 5.2);
    for (let i = 0; i < width * height / 700; i++) {
      if (noise(i) > starsIn) continue;
      const x = Math.floor(wrap(noise(i + 0.3) * width - scrolled * 0.02, width));
      const y = Math.floor(noise(i + 0.6) * (groundY - 24));
      const twinkle = Math.floor(t * 3 + i * 1.7) % 7;
      if (twinkle) screen.dot(x, y, INK);
      if (i % 9 === 0 && twinkle > 1) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) screen.dot(x + dx, y + dy, INK);
    }

    const moonRise = slowDown(progress(t, 4.5, 5.7));
    const moonTop = Math.round(moonY + (1 - moonRise) * (height - moonY + moonRadius)) + shake;
    const isOnMoon = (x, y) => moonRise > 0 && (x - moonX) ** 2 + (y - moonTop) ** 2 <= moonRadius ** 2;
    if (moonRise > 0) {
      const CRATERS = [[-0.43, -0.35, 0.2], [0.35, -0.57, 0.13], [0.52, 0.13, 0.22], [-0.17, 0.52, 0.15], [-0.67, 0.22, 0.11], [0.09, -0.09, 0.09]];
      for (let dy = -moonRadius; dy <= moonRadius; dy++) {
        for (let dx = -moonRadius; dx <= moonRadius; dx++) {
          const x = moonX + dx;
          const y = moonTop + dy;
          if (!isOnMoon(x, y)) continue;
          const isCrater = CRATERS.some(([cx, cy, r]) => Math.hypot(dx / moonRadius - cx, dy / moonRadius - cy) <= r);
          const shade = Math.max(isCrater ? 0.28 : 0, (Math.hypot(dx + 10, dy + 10) - moonRadius + 4) / 26);
          screen.dot(x, y, ditherAt(x, y) < shade ? PAPER : INK);
        }
      }
    }

    const CLOUDS = [[0.15, 0.14], [0.62, 0.26], [0.95, 0.1], [1.35, 0.2]];
    for (const [x, y] of CLOUDS) {
      const cloudX = Math.round(wrap(x * width - scrolled * 0.12, width * 1.5 + 30)) - 29;
      const cloudY = Math.round(y * ground + cameraY * 1.6);
      if (moonRise === 0) screen.sprite(sprites.cloud, cloudX, cloudY, screen.dot, { edge: false });
    }

    const hillAt = (x) => {
      const far = x + scrolled * 0.25;
      return 17 + 7 * Math.sin(far / 31) + 5 * Math.sin(far / 13 + 2);
    };
    const hillFoot = Math.round(ground + cameraY * 0.85);
    for (let x = 0; x < width; x++) {
      const top = Math.round(hillFoot - hillAt(x));
      for (let y = top; y <= groundY; y++) {
        const depth = (y - top) / 26;
        screen.dot(x, y, y === top || ditherAt(x, y) < 0.22 - depth * 0.2 ? INK : PAPER);
      }
    }

    const groundDrawn = width * progress(t, 0.2, 0.75);
    for (let x = 0; x < width; x++) {
      const worldX = Math.floor(x + scrolled);
      const patch = Math.floor(worldX / 9);
      const bump = noise(patch) > 0.86 ? 1 : 0;
      for (let y = groundY - bump; y < height; y++) screen.dot(x, y, PAPER);
      if (x < groundDrawn) screen.dot(x, groundY - bump, INK);
    }
    for (let i = 0; i < width * Math.sqrt(height - groundY) / 20; i++) {
      const depth = noise(i + 0.45) ** 1.4;
      const x = Math.floor(wrap(noise(i + 0.15) * width - scrolled * (1 + depth * 0.25), width));
      const y = Math.floor(groundY + 4 + depth * (height - groundY));
      if (x < groundDrawn) for (let dx = 0; dx < 1 + 4 * noise(i + 0.8); dx++) screen.dot(x + dx, y, INK);
    }

    const stand = (sprite, worldX, dot) => {
      const x = Math.round(worldX - scrolled - sprite.width / 2);
      if (x > -sprite.width && x < width) screen.sprite(sprite, x, groundY - sprite.height + 1, dot);
    };
    stand(sprites.tree, plan.treeX);
    stand(sprites.sapling, plan.treeX + 78);
    stand(sprites.snowman, plan.snowmanX, (x, y, value) => screen.dot(x, y, value === INK ? BLACK : WHITE));

    const chimneyTop = groundY - 30;
    const GIFT_LANDS_AT = (plan.chimneyX - plan.rigX - 98) / SPEED;
    const GIFT_SECONDS = 0.55;
    const sleighCenter = SLEIGH_WIDTH / 2;
    const giftFlight = (t - GIFT_LANDS_AT) / GIFT_SECONDS + 1;
    if (giftFlight > 0 && giftFlight < 1) {
      const thrownAt = GIFT_LANDS_AT - GIFT_SECONDS;
      const fromX = SPEED * thrownAt + plan.rigX + sleighCenter;
      const fromY = groundY - pathAt(fromX) - 34;
      const x = fromX + (plan.chimneyX - fromX) * giftFlight;
      const y = fromY + (chimneyTop - fromY) * giftFlight - 90 * giftFlight * (1 - giftFlight);
      screen.sprite(sprites.gift, Math.round(x - scrolled - 5), Math.round(y - 4));
    }
    const chimneyX = Math.round(plan.chimneyX - scrolled);
    screen.sprite(sprites.chimney, chimneyX - 5, chimneyTop);
    stand(sprites.house, plan.houseX);
    const sinceGift = t - GIFT_LANDS_AT;
    if (sinceGift > 0 && sinceGift < 0.9) {
      screen.text('+100', chimneyX - 11, Math.round(chimneyTop - 12 - 14 * slowDown(sinceGift)));
      for (let i = 0; i < 8; i++) {
        const angle = Math.PI * (1.05 + 0.9 * i / 7);
        const far = 4 + 13 * slowDown(clamp(sinceGift * 2.5));
        if (sinceGift < 0.4) screen.dot(Math.round(chimneyX + Math.cos(angle) * far), Math.round(chimneyTop + Math.sin(angle) * far), INK);
      }
    }

    for (let i = 0; i < width * height / 900; i++) {
      const near = 0.4 + 0.6 * noise(i + 0.7);
      const x = Math.floor(wrap(noise(i + 0.2) * width - scrolled * near * 0.5 + 6 * Math.sin(t * 2 + i), width));
      const y = Math.floor(wrap(noise(i + 0.5) * height + t * 34 * near, height));
      screen.dot(x, y, isOnMoon(x, y) ? PAPER : INK);
      if (near > 0.85) screen.dot(x + 1, y, isOnMoon(x, y) ? PAPER : INK);
    }

    const rigXAt = (when) => {
      const hidden = plan.rigWidth + plan.rigX + 14;
      const entered = plan.rigX - hidden * (1 - slowDown(progress(when, 0.35, 1.5)));
      const centered = (moonX - plan.rigWidth / 2 - plan.rigX) * smooth(progress(when, 5, 6.2));
      const gone = Math.max(0, when - LEAVE_AT + 0.7);
      return entered + centered + 620 * gone * gone;
    };
    const rigX = rigXAt(t);
    const leaving = Math.max(0, t - LEAVE_AT + 0.7);
    const heightAt = (x) => pathAt(x + scrolled) + 90 * leaving * leaving * (1 + (x - rigX) / 120);
    const isFlying = (x) => x + scrolled > plan.takeOffX;

    for (let i = Math.floor(t * 34); i > t * 34 - 30 && i > 0; i--) {
      const born = i / 34;
      const age = t - born;
      const bornX = rigXAt(born) + noise(i) * 20;
      const worldX = bornX + SPEED * born;
      const inTheAir = worldX > plan.takeOffX;
      const lifted = pathAt(worldX);
      if (!inTheAir && lifted > 2) continue;
      const x = Math.round(bornX - age * (inTheAir ? 45 + 40 * noise(i + 0.1) : SPEED * 0.6));
      const y = Math.round(inTheAir
        ? groundY - lifted - 90 * leaving * leaving + 14 * age + 12 * (noise(i + 0.4) - 0.7)
        : groundY - 1 - 34 * age * noise(i + 0.4) + 60 * age * age);
      if (!inTheAir && (age > 0.45 || y >= groundY)) continue;
      const value = isOnMoon(x, y) ? PAPER : INK;
      screen.dot(x, y, value);
      if (age < (inTheAir ? 0.5 : 0.2)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) screen.dot(x + dx, y + dy, value);
    }

    // Every part of the team follows the same path, so the line bends over what it jumps.
    const partAt = (left, partWidth, feet) => {
      const x = Math.round(rigX + left);
      const middle = x + partWidth / 2;
      const slope = Math.max(-0.45, Math.min(0.45, (heightAt(middle + 9) - heightAt(middle - 9)) / 18 * 0.55));
      const lift = Math.max(heightAt(middle), Math.abs(slope) * partWidth * 0.42);
      const top = Math.round(groundY - lift) - feet + 1;
      const toScreen = (dx, dy) => [x + dx, top + dy - Math.round(slope * (dx - partWidth / 2))];
      const dot = (dx, dy, value) => {
        const [screenX, screenY] = toScreen(dx, dy);
        screen.dot(screenX, screenY, isOnMoon(screenX, screenY) ? 1 - value : value);
      };
      const dotOfSanta = (dx, dy, value) => screen.dot(...toScreen(dx, dy), value === INK ? BLACK : WHITE);
      return { middle, toScreen, dot, dotOfSanta };
    };
    const overMoon = (x, y, value) => screen.dot(x, y, isOnMoon(x, y) ? 1 - value : value);

    const sleigh = partAt(0, SLEIGH_WIDTH, SLEIGH_TOP + sprites.sleigh.height);
    const team = Array.from({ length: plan.deerCount }, (_, i) =>
      partAt(SLEIGH_WIDTH + 1 + i * DEER_SPACING, sprites.deer.width, DEER_HOOVES));
    let hitch = sleigh.toScreen(40, SLEIGH_TOP + 9);
    for (const deer of team) {
      const harness = deer.toScreen(11, 18);
      screen.line(...hitch, ...harness, overMoon);
      hitch = harness;
    }
    team.forEach((deer, i) => {
      const height = heightAt(deer.middle);
      const isLeaping = height > 5 && !isFlying(deer.middle);
      drawDeer(screen, deer.dot, Math.floor(t * 15) + i * 2, isLeaping);
    });
    const isShouting = sinceWord < 0.35;
    const isWaving = shout > -0.25;
    let reins = sleigh.toScreen(...drawSleigh(screen, sleigh.dot, sleigh.dotOfSanta, t, { isShouting, isWaving }));
    if (isWaving) reins = sleigh.toScreen(35, SLEIGH_TOP + 7);
    for (const deer of team) {
      const collar = deer.toScreen(20, 15);
      const sag = [(reins[0] + collar[0]) / 2, (reins[1] + collar[1]) / 2 + 3];
      screen.line(...reins, ...sag, overMoon);
      screen.line(...sag, ...collar, overMoon);
      reins = collar;
    }

    const lineWidth = (words) => words.reduce((sum, [word]) =>
      sum + [...word].reduce((w, letter) => w + bigLetters[letter].width + 2, 6), -8);
    SHOUT_LINES.forEach((words, line) => {
      let x = Math.round((width - lineWidth(words)) / 2);
      const lineY = moonY + moonRadius + 12 + line * 18;
      for (const [word, at] of words) {
        const age = shout - at;
        [...word].forEach((letter, i) => {
          const landed = progress(age - i * 0.025, 0, 0.14);
          if (landed > 0) {
            const y = lineY - Math.round(9 * (1 - landed));
            const sprite = bigLetters[letter];
            screen.sprite(sprite, x + 1, y + 1);
            screen.sprite(sprite, x + 2, y + 2, screen.dot, { edge: false });
            screen.sprite(sprite, x, y);
          }
          x += bigLetters[letter].width + 2;
        });
        x += 6;
      }
    });

    const score = Math.min(FINAL_SCORE, Math.floor(FINAL_SCORE * progress(t, 0.8, SHOUT_AT)));
    const padded = (n) => String(n).padStart(5, '0');
    const isNewRecord = score > HIGH_SCORE;
    const isBlinkedOut = isNewRecord && shout < 1.2 && Math.floor(shout * 6) % 2 === 1;
    const scoreX = width - margins.side - 11 * 6 - 18;
    screen.text(`HI ${padded(Math.max(HIGH_SCORE, isNewRecord ? score : 0))}`, scoreX, margins.top);
    if (!isBlinkedOut) screen.text(padded(score), scoreX + 9 * 6, margins.top);
  };

  const sound = (() => {
    let context = null;
    let volume = null;
    let bytes = null;
    const preload = () => {
      bytes ??= fetch(SHOUT_FILE).then((response) => {
        if (!response.ok) throw new Error(`${SHOUT_FILE}: ${response.status}`);
        return response.arrayBuffer();
      }).catch(() => { bytes = null; });
    };
    const shoutIn = async (seconds) => {
      context ??= new AudioContext();
      const now = context.currentTime;
      const ownVolume = volume = context.createGain();
      volume.connect(context.destination);
      const resumed = context.resume();
      preload();
      const loaded = await bytes;
      if (!loaded) return;
      const buffer = await context.decodeAudioData(loaded.slice(0));
      await resumed;
      if (ownVolume !== volume) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(ownVolume);
      const late = Math.max(0, context.currentTime - now - seconds);
      source.start(now + seconds, late);
    };
    const hush = () => {
      volume?.gain.setTargetAtTime(0, context.currentTime, 0.05);
      volume = null;
    };
    return { preload, shoutIn, hush };
  })();

  const ride = (onEnd) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'santa-ride';
    canvas.setAttribute('aria-hidden', 'true');
    const screen = makeScreen(canvas);
    const isStill = wantsLessMotion.matches;
    let leaveAt = isStill ? STILL_SECONDS : LEAVE_AT;
    let plan = null;
    let nextFrame = 0;

    const fitToWindow = () => {
      const deviceWidth = innerWidth * devicePixelRatio;
      const seenHeight = innerHeight * devicePixelRatio;
      const deviceHeight = seenHeight + 2 * tokens.number('--bar-reach') * devicePixelRatio;
      const pixel = Math.max(1, Math.floor(Math.min(deviceWidth / FEWEST_COLUMNS, seenHeight / FEWEST_ROWS)));
      const width = Math.ceil(deviceWidth / pixel);
      const height = Math.ceil(deviceHeight / pixel);
      screen.resize(width, height);
      canvas.style.width = `${width * pixel / devicePixelRatio}px`;
      canvas.style.height = `${height * pixel / devicePixelRatio}px`;
      const page = getComputedStyle(document.querySelector('.page'));
      const inPixels = (length) => Math.round(parseFloat(length) * devicePixelRatio / pixel);
      const reach = inPixels(tokens.raw('--bar-reach'));
      plan = planScene(width, height, { reach, top: reach + inPixels(page.paddingTop), side: inPixels(page.paddingRight) });
      plan.isDarkTheme = root.dataset.theme === 'dark';
    };

    const startedAt = performance.now();
    const elapsed = () => (performance.now() - startedAt) / 1000;

    const draw = () => {
      const t = elapsed();
      if (t > leaveAt + DISSOLVE_SECONDS) return finish();
      paintScene(screen, plan, isStill ? STILL_AT : t);
      const covered = progress(t, 0, DISSOLVE_SECONDS);
      const uncovered = progress(t, leaveAt, leaveAt + DISSOLVE_SECONDS);
      const nightfall = isStill ? 1 : progress(t, 4.2, 4.9);
      const swept = (amount, x, y) => amount * 1.5 - 0.5 * x / plan.width > ditherAt(x, y);
      screen.show({
        isShown: (x, y) => swept(covered, x, y) && !(uncovered && swept(uncovered, x, y)),
        isNight: (x, y) => !plan.isDarkTheme && nightfall > 0 && swept(nightfall, plan.width - x, y),
      });
      nextFrame = requestAnimationFrame(draw);
    };

    const leave = () => {
      leaveAt = Math.min(leaveAt, elapsed());
      sound.hush();
    };
    const leaveOnEscape = (e) => { if (e.key === 'Escape') leave(); };
    const life = new AbortController();
    const finish = () => {
      cancelAnimationFrame(nextFrame);
      life.abort();
      canvas.remove();
      pages.resume();
      onEnd();
    };

    const { signal } = life;
    canvas.addEventListener('click', leave, { signal });
    addEventListener('keydown', leaveOnEscape, { signal });
    addEventListener('resize', fitToWindow, { signal });
    document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); }, { signal });

    pages.pause();
    screen.readColors();
    fitToWindow();
    document.body.append(canvas);
    sound.shoutIn(isStill ? DISSOLVE_SECONDS : SHOUT_AT);
    draw();
    return leave;
  };

  (function letAReindeerPeekIn() {
    const FIRST_PEEK_MS = 2500;
    const NEXT_PEEK_MS = 6000;
    const FRAME_MS = 1000 / 15;
    const CALLER = sprites.caller;
    const CALLER_TOP = 4;
    const GROUND = CALLER_TOP + 54;
    const SEEN_WHEN_PEEKING = 25;
    const ARRIVES_AT = 3.2;
    const HIPS = { farFront: [20, 36], farBack: [43, 35], nearFront: [14, 36], nearBack: [37, 36] };
    // Knee and hoof, measured from the hip.
    const WALK = [[0, 7, 0, 14], [2, 7, 4, 13], [-2, 5, 1, 10], [-4, 6, -5, 13]];
    const BECKON = [[-6, 3, -7, 9], [-7, 2, -10, 6]];
    const isSmallScreen = window.matchMedia('(max-width: 767px), (max-height: 500px)');
    const isTouch = window.matchMedia('(pointer: coarse)');

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'santa-call';
    button.setAttribute('aria-label', 'Watch Santa ride by, with sound');
    button.hidden = true;
    const canvas = document.createElement('canvas');
    button.append(canvas);
    document.body.append(button);
    const screen = makeScreen(canvas);

    let words = [];
    let bubble = {};
    let peekedAt = 0;
    let timer = 0;
    let nextPeek = 0;
    let endRide = null;
    let homeVisit = null;

    const isOver = () => button.matches(':hover, :focus-visible');

    const drawLeg = ([hipX, hipY], [kneeX, kneeY, hoofX, hoofY], dot) => {
      for (const [grow, value] of [[1, PAPER], [0, INK]]) {
        const thick = 4 + 2 * grow;
        const knee = [hipX + kneeX - grow, hipY + kneeY - grow];
        const hoof = [hipX + hoofX - grow, hipY + hoofY - grow];
        screen.line(hipX - grow, hipY - grow, ...knee, dot, { thick, value });
        screen.line(...knee, ...hoof, dot, { thick, value });
      }
      for (let dx = 0; dx < 4; dx++) dot(hipX + hoofX + dx, hipY + hoofY, PAPER);
      dot(hipX + hoofX - 1, hipY + hoofY + 3, INK);
    };

    const drawSnowUnderfoot = (from) => {
      for (let x = Math.max(0, from); x < screen.width; x++) {
        const isEnd = x - from < 3;
        for (let y = GROUND; y < GROUND + 5; y++) if (!isEnd) screen.dot(x, y, PAPER);
        screen.dot(x, GROUND + (isEnd ? 1 : 0), INK);
        if (!isEnd && noise(x) > 0.72) screen.dot(x, GROUND + 2 + Math.floor(noise(x + 0.5) * 3), INK);
      }
    };

    const draw = () => {
      const t = wantsLessMotion.matches ? 10 : (performance.now() - peekedAt) / 1000;
      const reach = (from, to, start, end) => from + (to - from) * slowDown(progress(t, start, end));
      const allOfIt = CALLER.width + 2;
      const walked = progress(t, 2, ARRIVES_AT);
      const out = t < 1.3 ? reach(0, SEEN_WHEN_PEEKING, 0, 0.35) : t < 2 ? reach(SEEN_WHEN_PEEKING, 6, 1.3, 1.5) : 6 + (allOfIt - 6) * walked;
      const isWalking = walked > 0 && walked < 1;
      const isHere = walked === 1;
      const idle = (t - ARRIVES_AT) % 4;
      const isBeckoning = isHere && (isOver() || (idle > 0.3 && idle < 1.9));
      const isBlinking = (t > 0.8 && t < 0.93) || (isHere && idle > 2.6 && idle < 2.75);
      const noseGlows = isHere && Math.floor(t * 2) % 2 === 0;
      const step = isWalking ? Math.floor(t * 10) : 0;
      const pose = (offset) => WALK[isWalking ? wrap(step + offset, 4) : 0];

      const x = Math.round(screen.width - out);
      const nod = (isWalking && step % 2) || (isHere && idle > 2.2 && idle < 2.4) ? 1 : 0;
      const y = CALLER_TOP + nod;
      const planted = (dx, dy, value) => screen.dot(x + dx, CALLER_TOP + dy, value);

      screen.fill(CLEAR);
      if (walked > 0) drawSnowUnderfoot(x - 5);
      screen.sprite(CALLER, x, y);
      drawLeg(HIPS.farFront, pose(2), planted);
      drawLeg(HIPS.farBack, pose(0), planted);
      drawLeg(HIPS.nearBack, pose(2), planted);
      drawLeg(HIPS.nearFront, isBeckoning ? BECKON[Math.floor(t * 6) % 2] : pose(0), planted);
      screen.sprite(CALLER, x, y, screen.dot, { edge: false });
      if (isBlinking) for (let dy = 12; dy <= 17; dy++) for (let dx = 8; dx <= 12; dx++) screen.dot(x + dx, y + dy, dy === 15 ? PAPER : INK);
      if (noseGlows) {
        for (const [row, from, to] of [[18, 1, 3], [19, 1, 4], [20, 1, 4], [21, 1, 3]]) {
          for (let dx = from; dx <= to; dx++) screen.dot(x + dx, y + row, PAPER);
        }
        for (const [dx, dy] of [[-3, 17], [-2, 15], [-4, 20], [-3, 23], [-2, 25]]) screen.dot(x + dx, y + dy, INK);
      }

      const popped = t > ARRIVES_AT + 0.1;
      if (popped) {
        const { width, height } = bubble;
        const bubbleY = t < ARRIVES_AT + 0.2 ? 2 : 1;
        const paper = isOver() ? INK : PAPER;
        const ink = 1 - paper;
        for (let dy = 0; dy < height; dy++) {
          for (let dx = 0; dx < width; dx++) {
            const isCorner = (dx === 0 || dx === width - 1) && (dy === 0 || dy === height - 1);
            const isEdge = dx === 0 || dy === 0 || dx === width - 1 || dy === height - 1;
            if (!isCorner) screen.dot(dx, bubbleY + dy, isEdge ? INK : paper);
          }
        }
        for (let i = 0; i < 4; i++) {
          for (let dx = 0; dx <= 4 - i; dx++) {
            screen.dot(width - 9 + i + dx, bubbleY + height - 1 + i, dx === 0 || dx === 4 - i ? INK : paper);
          }
        }
        const ownInk = (dx, dy, value) => { if (value === INK) screen.dot(dx, dy, ink); };
        words.forEach((word, line) => [...word].forEach((letter, i) =>
          screen.sprite(smallLetters[letter], Math.round((width - word.length * 6 + 1) / 2) + i * 6, bubbleY + 4 + line * 9, ownInk, { edge: false })));
      }
      button.classList.toggle('is-out', popped);
      screen.show();
    };

    const layOut = () => {
      bubble = { width: Math.max(...words.map((word) => word.length)) * 6 + 7, height: words.length * 9 + 6 };
      screen.resize(bubble.width + CALLER.width + 5, GROUND + 5);
      const pixel = Math.max(1, Math.round((isSmallScreen.matches ? 2 / 3 : 1) * devicePixelRatio)) / devicePixelRatio;
      canvas.style.width = `${screen.width * pixel}px`;
      canvas.style.height = `${screen.height * pixel}px`;
      screen.readColors();
      draw();
    };

    const peek = (newWords) => {
      words = newWords;
      peekedAt = performance.now();
      button.hidden = false;
      layOut();
      sound.preload();
      timer = setInterval(() => { if (!document.hidden) draw(); }, FRAME_MS);
    };

    const hide = () => {
      clearInterval(timer);
      button.hidden = true;
      button.classList.remove('is-out');
    };

    const peekLater = (delay, newWords) => {
      nextPeek = setTimeout(peek, delay, newWords);
    };

    button.addEventListener('click', () => {
      const visit = homeVisit;
      hide();
      endRide = ride(() => {
        endRide = null;
        if (!visit.aborted) peekLater(NEXT_PEEK_MS, ['AGAIN?']);
      });
    });

    pages.setup('#photo', function callFromTheHomePageOnly({ signal, leave }) {
      homeVisit = signal;
      peekLater(FIRST_PEEK_MS, [isTouch.matches ? 'TAP' : 'CLICK', 'ME!']);
      leave(() => {
        clearTimeout(nextPeek);
        hide();
        endRide?.();
      });
    });

    const layOutIfSeen = () => { if (!button.hidden) layOut(); };
    addEventListener('resize', layOutIfSeen);
    addEventListener('theme-frame', layOutIfSeen);
    new MutationObserver(layOutIfSeen).observe(root, { attributeFilter: ['data-theme'] });
  })();
})();
