export interface ArcadeGateSpec {
  k: 'AND' | 'OR' | 'NAND' | 'NOR' | 'XOR' | 'XNOR';
  a: number;
  b: number;
}

export interface ResistorSpec {
  bands: Array<{ name: string; color: string }>;
  label: string;
}

export interface ArcadeQuestion {
  kind: 'choice' | 'bits';
  promptText?: string;
  bigValue?: string;
  codeText?: string;
  gate?: ArcadeGateSpec;
  resistor?: ResistorSpec;
  flipWidth?: number;
  answer: string | number;
  options: Array<string | number>;
}

export interface ArcadeGame {
  id: string;
  category: string;
  icon: string;
  title: string;
  description: string;
  generate: (level: number) => ArcadeQuestion;
}

const randInt = (max: number) => Math.floor(Math.random() * max);
const pick = <T,>(arr: T[]): T => arr[randInt(arr.length)];

const GATES: Record<ArcadeGateSpec['k'], (a: number, b: number) => number> = {
  AND: (a, b) => a & b,
  OR: (a, b) => a | b,
  NAND: (a, b) => 1 - (a & b),
  NOR: (a, b) => 1 - (a | b),
  XOR: (a, b) => a ^ b,
  XNOR: (a, b) => 1 - (a ^ b),
};

function numericDistractors(answer: number): number[] {
  return [answer + 1, answer - 1, answer + 2, answer - 2, answer + 4, answer - 3, answer * 2].filter(
    (v) => v >= 0 && v !== answer,
  );
}

function formatOhms(ohms: number): string {
  if (ohms >= 1_000_000) return `${+(ohms / 1_000_000).toFixed(2)} MΩ`;
  if (ohms >= 1_000) return `${+(ohms / 1_000).toFixed(2)} kΩ`;
  return `${ohms} Ω`;
}

function buildChoice(
  base: Omit<ArcadeQuestion, 'kind' | 'answer' | 'options'>,
  answer: string | number,
  pool: Array<string | number>,
): ArcadeQuestion {
  const unique = [...new Set(pool.filter((p) => String(p) !== String(answer)))];
  for (let i = unique.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [unique[i], unique[j]] = [unique[j], unique[i]];
  }
  const options = [answer, ...unique.slice(0, 3)];
  for (let i = options.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { ...base, kind: 'choice', answer, options };
}

export const ARCADE_GAMES: ArcadeGame[] = [
  {
    id: 'gate',
    category: 'Digital logic',
    icon: '⚡',
    title: 'Gate Rush',
    description: 'Read the gate, tap its output',
    generate: () => {
      const keys = Object.keys(GATES) as ArcadeGateSpec['k'][];
      const k = pick(keys);
      const a = randInt(2);
      const b = randInt(2);
      return { kind: 'choice', gate: { k, a, b }, answer: GATES[k](a, b), options: [0, 1] };
    },
  },
  {
    id: 'chain',
    category: 'Digital logic',
    icon: '🔗',
    title: 'Circuit Chain',
    description: 'Solve two gates in a row',
    generate: () => {
      const keys = Object.keys(GATES) as ArcadeGateSpec['k'][];
      const g1 = pick(keys);
      const g2 = pick(keys);
      const a = randInt(2);
      const b = randInt(2);
      const c = randInt(2);
      return {
        kind: 'choice',
        bigValue: `(${a} ${g1} ${b}) ${g2} ${c}`,
        answer: GATES[g2](GATES[g1](a, b), c),
        options: [0, 1],
      };
    },
  },
  {
    id: 'bool',
    category: 'Digital logic',
    icon: '🧠',
    title: 'Boolean Buster',
    description: 'Simplify the expression',
    generate: () => {
      const pair = pick([
        ['A + A·B', 'A'],
        ['A·(A + B)', 'A'],
        ['A + A′·B', 'A + B'],
        ['A + A′', '1'],
        ['A·A′', '0'],
        ['A + 1', '1'],
        ['A·0', '0'],
        ['(A + B)′', 'A′·B′'],
        ['(A·B)′', 'A′ + B′'],
        ['A·B + A·B′', 'A'],
        ['(A′)′', 'A'],
        ['A·(A′ + B)', 'A·B'],
        ['A·B + A', 'A'],
        ['(A + B)·(A + B′)', 'A'],
        ['A ⊕ A', '0'],
        ['A ⊕ 0', 'A'],
        ['A ⊕ 1', 'A′'],
        ['A + A·B′', 'A'],
        ['A′ + A·B', 'A′ + B'],
        ['A·B + A′·B', 'B'],
        ['(A′ + B′)′', 'A·B'],
        ['A·A', 'A'],
        ['A′·B′ + A′·B', 'A′'],
      ]);
      return buildChoice(
        { bigValue: pair[0] },
        pair[1],
        ['A', 'B', '0', '1', 'A + B', 'A·B', 'A′·B′', 'A′ + B′', 'A′', 'A′ + B'],
      );
    },
  },
  {
    id: 'bin',
    category: 'Number systems',
    icon: '💾',
    title: 'Bit Blitz',
    description: 'Binary to decimal',
    generate: (lvl) => {
      const n = 1 + randInt([15, 31, 255][Math.min(lvl, 2)]);
      return buildChoice({ promptText: 'What is this in decimal?', bigValue: n.toString(2) }, n, numericDistractors(n));
    },
  },
  {
    id: 'hex',
    category: 'Number systems',
    icon: '🔷',
    title: 'Hex Hunter',
    description: 'Hexadecimal to decimal',
    generate: (lvl) => {
      const n = 10 + randInt([22, 246, 4086][Math.min(lvl, 2)]);
      return buildChoice(
        { promptText: 'What is this hex number in decimal?', bigValue: `0x${n.toString(16).toUpperCase()}` },
        n,
        [...numericDistractors(n), n + 16, n - 6],
      );
    },
  },
  {
    id: 'twos',
    category: 'Number systems',
    icon: '➖',
    title: "Two's Complement",
    description: 'Decode signed 8-bit numbers',
    generate: (lvl) => {
      const n = 1 + randInt([8, 64, 128][Math.min(lvl, 2)]);
      return buildChoice(
        { promptText: 'Signed 8-bit value?', bigValue: (256 - n).toString(2) },
        -n,
        [256 - n, n, -n - 1, 1 - n, -n - 2],
      );
    },
  },
  {
    id: 'flip',
    category: 'Number systems',
    icon: '🎚️',
    title: 'Bit Flipper',
    description: 'Switch bits to hit the target',
    generate: (lvl) => {
      const width = [4, 6, 8][Math.min(lvl, 2)];
      return {
        kind: 'bits',
        promptText: 'Switch bits on to make',
        flipWidth: width,
        answer: 1 + randInt(2 ** width - 1),
        options: [],
      };
    },
  },
  {
    id: 'ohm',
    category: 'Circuits',
    icon: '🔌',
    title: "Ohm's Law",
    description: 'Find V, I or R',
    generate: (lvl) => {
      const iVal = 1 + randInt([5, 10, 20][Math.min(lvl, 2)]);
      const rVal = 2 + randInt([9, 20, 50][Math.min(lvl, 2)]);
      const vVal = iVal * rVal;
      const idx = randInt(3);
      const ans = [vVal, iVal, rVal][idx];
      const unit = ['V', 'A', 'Ω'][idx];
      const q = [
        `I = ${iVal} A, R = ${rVal} Ω. V?`,
        `V = ${vVal} V, R = ${rVal} Ω. I?`,
        `V = ${vVal} V, I = ${iVal} A. R?`,
      ][idx];
      return buildChoice({ bigValue: q }, `${ans} ${unit}`, numericDistractors(ans).map((d) => `${d} ${unit}`));
    },
  },
  {
    id: 'res',
    category: 'Circuits',
    icon: '🌈',
    title: 'Resistor Code',
    description: 'Read four color bands',
    generate: (lvl) => {
      const colors: Array<[string, string]> = [
        ['Black', '#111111'],
        ['Brown', '#7a4a21'],
        ['Red', '#d22222'],
        ['Orange', '#ff8800'],
        ['Yellow', '#ffdd00'],
        ['Green', '#22aa44'],
        ['Blue', '#2266cc'],
        ['Violet', '#8833cc'],
        ['Gray', '#888888'],
        ['White', '#ffffff'],
      ];
      const b1 = 1 + randInt(9);
      const b2 = randInt(10);
      const mult = randInt([3, 4, 6][Math.min(lvl, 2)]);
      const val = (b1 * 10 + b2) * 10 ** mult;
      const tol = pick([
        ['Gold', '#c79a12', ' ±5%', ' ±10%'],
        ['Silver', '#c4c9ce', ' ±10%', ' ±5%'],
      ]);
      return buildChoice(
        {
          resistor: {
            bands: [
              { name: colors[b1][0], color: colors[b1][1] },
              { name: colors[b2][0], color: colors[b2][1] },
              { name: colors[mult][0], color: colors[mult][1] },
              { name: tol[0], color: tol[1] },
            ],
            label: [colors[b1][0], colors[b2][0], colors[mult][0], tol[0]].join(', '),
          },
        },
        formatOhms(val) + tol[2],
        [
          formatOhms(val) + tol[3],
          formatOhms(val * 10) + tol[2],
          formatOhms((b2 * 10 + b1) * 10 ** mult + 10 ** mult * 100) + tol[2],
          formatOhms(val + 10 ** mult) + tol[2],
        ],
      );
    },
  },
  {
    id: 'par',
    category: 'Circuits',
    icon: '🪢',
    title: 'Series or Parallel',
    description: 'Total resistance',
    generate: () => {
      const [a, b, par] = pick([
        [6, 3, 2],
        [4, 4, 2],
        [12, 4, 3],
        [20, 5, 4],
        [30, 15, 10],
        [12, 6, 4],
        [10, 10, 5],
        [60, 30, 20],
      ]);
      const isSeries = randInt(2) === 1;
      const ans = isSeries ? a + b : par;
      return buildChoice(
        { bigValue: `${a} Ω and ${b} Ω in ${isSeries ? 'series' : 'parallel'}` },
        `${ans} Ω`,
        [a + b, par, a - b, a, b, par + 1, a * b].filter((v) => v > 0).map((v) => `${v} Ω`),
      );
    },
  },
  {
    id: 'cpp',
    category: 'Programming',
    icon: '💻',
    title: 'C++ Tracer',
    description: 'Predict the output',
    generate: (lvl) => {
      const n = 4 + randInt([5, 10, 20][Math.min(lvl, 2)]);
      const b = 2 + randInt(4);
      const scenarios: Array<[string, number]> = [
        [`int x = 0;\nfor (int i = 1; i <= ${n}; i++) x += i;\ncout << x;`, (n * (n + 1)) / 2],
        [`int a = ${n * 3}, b = ${b};\ncout << a / b + a % b;`, Math.trunc((n * 3) / b) + ((n * 3) % b)],
        [`int x = ${n * 4}, c = 0;\nwhile (x > 1) { x /= 2; c++; }\ncout << c;`, Math.trunc(Math.log2(n * 4))],
        [`int v[] = {${n}, ${b}, ${n + b}, ${n * 2}};\nint *p = v + 1;\ncout << *p + *(p + 2);`, b + n * 2],
      ];
      const chosen = pick(scenarios);
      return buildChoice({ codeText: chosen[0] }, chosen[1], numericDistractors(chosen[1]));
    },
  },
  {
    id: 'stack',
    category: 'Programming',
    icon: '📚',
    title: 'Stack vs Queue',
    description: 'What comes out next?',
    generate: () => {
      const isQueue = randInt(2) === 1;
      const arr: number[] = [];
      const pushed: number[] = [];
      const ops: string[] = [];
      for (let i = 0; i < 6; i++) {
        if (arr.length > 1 && randInt(3) === 0) {
          if (isQueue) arr.shift();
          else arr.pop();
          ops.push(isQueue ? 'dequeue()' : 'pop()');
        } else {
          const val = 10 + randInt(90);
          arr.push(val);
          pushed.push(val);
          ops.push(`${isQueue ? 'enqueue' : 'push'}(${val})`);
        }
      }
      const ans = isQueue ? arr[0] : arr[arr.length - 1];
      return buildChoice(
        {
          promptText: isQueue ? 'Queue: which value is dequeued next?' : 'Stack: which value is popped next?',
          codeText: ops.join('\n'),
        },
        ans,
        [...arr, ...pushed, arr[0] + 1, arr[0] - 1, arr[0] + 10],
      );
    },
  },
  {
    id: 'bigo',
    category: 'Programming',
    icon: '⏱️',
    title: 'Big-O Duel',
    description: 'Name the time complexity',
    generate: () => {
      const pair = pick([
        ['Binary search', 'O(log n)'],
        ['Linear search', 'O(n)'],
        ['Array access by index', 'O(1)'],
        ['Merge sort', 'O(n log n)'],
        ['Bubble sort, worst case', 'O(n²)'],
        ['Quick sort, worst case', 'O(n²)'],
        ['Stack push', 'O(1)'],
        ['Balanced BST lookup', 'O(log n)'],
        ['Naive recursive Fibonacci', 'O(2ⁿ)'],
        ['Heap sort', 'O(n log n)'],
        ['Traversing a linked list', 'O(n)'],
        ['Hash table lookup, average', 'O(1)'],
        ['Insertion sort, worst case', 'O(n²)'],
        ['Selection sort', 'O(n²)'],
        ['Queue enqueue', 'O(1)'],
        ['Balanced BST insert', 'O(log n)'],
        ['Two nested loops over n', 'O(n²)'],
        ['Max of an unsorted array', 'O(n)'],
        ['Loop that halves n each step', 'O(log n)'],
        ['Generating all subsets', 'O(2ⁿ)'],
        ['Insert at head of a linked list', 'O(1)'],
      ]);
      return buildChoice({ bigValue: pair[0] }, pair[1], ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n²)', 'O(2ⁿ)']);
    },
  },
  {
    id: 'net',
    category: 'Networks and math',
    icon: '🌐',
    title: 'Packet Master',
    description: 'Ports and subnets',
    generate: () => {
      if (randInt(2)) {
        const pair = pick([
          ['HTTP', 80],
          ['HTTPS', 443],
          ['FTP control', 21],
          ['SSH', 22],
          ['Telnet', 23],
          ['SMTP', 25],
          ['DNS', 53],
          ['POP3', 110],
          ['IMAP', 143],
        ]);
        return buildChoice(
          { promptText: 'Default port for', bigValue: String(pair[0]) },
          pair[1],
          [80, 443, 21, 22, 23, 25, 53, 110, 143],
        );
      }
      const cidr = 24 + randInt(7);
      const hosts = (c: number) => 2 ** (32 - c) - 2;
      const ans = hosts(cidr);
      return buildChoice(
        { promptText: 'Usable hosts in this subnet?', bigValue: `/${cidr}` },
        ans,
        [24, 25, 26, 27, 28, 29, 30].map(hosts).concat(ans + 2),
      );
    },
  },
  {
    id: 'calc',
    category: 'Networks and math',
    icon: '∫',
    title: 'Derivative Dash',
    description: 'Differentiate fast',
    generate: (lvl) => {
      const a = 2 + randInt([4, 8, 12][Math.min(lvl, 2)]);
      const p = 2 + randInt([3, 4, 6][Math.min(lvl, 2)]);
      const fmt = (coeff: number, exp: number) => (exp === 1 ? `${coeff}x` : `${coeff}x^${exp}`);
      return buildChoice(
        { promptText: 'd/dx of', bigValue: fmt(a, p) },
        fmt(a * p, p - 1),
        [fmt(a, p - 1), fmt(a * p, p), fmt(a * (p - 1), p - 1), fmt(a * p, p + 1), fmt(a + p, p - 1)],
      );
    },
  },
  {
    id: 'os',
    category: 'Operating systems',
    icon: '🖥️',
    title: 'CPU Scheduler',
    description: 'Average waiting time',
    generate: () => {
      const bursts = [1 + randInt(9), 1 + randInt(9), 1 + randInt(9)];
      const isSjf = randInt(2) === 1;
      const ordered = isSjf ? [...bursts].sort((x, y) => x - y) : bursts;
      const ans = Number(((2 * ordered[0] + ordered[1]) / 3).toFixed(2));
      return buildChoice(
        { promptText: `${isSjf ? 'SJF' : 'FCFS'}, all arrive at time 0. Burst times ${bursts.join(', ')}. Average waiting time?` },
        ans,
        [ans + 1, ans + 2, ans + 3, Number((ans + 0.33).toFixed(2)), Number(((bursts[0] + bursts[1] + bursts[2]) / 3).toFixed(2))],
      );
    },
  },
  {
    id: 'page',
    category: 'Operating systems',
    icon: '📄',
    title: 'Page Faults',
    description: 'FIFO page replacement',
    generate: () => {
      const refs = Array.from({ length: 7 }, () => 1 + randInt(5));
      const frames: number[] = [];
      let faults = 0;
      refs.forEach((r) => {
        if (!frames.includes(r)) {
          faults += 1;
          frames.push(r);
          if (frames.length > 3) frames.shift();
        }
      });
      return buildChoice(
        { promptText: 'FIFO with 3 empty frames. How many page faults?', codeText: refs.join(' ') },
        faults,
        [faults + 1, faults - 1, faults + 2, faults - 2, 8, 9].filter((v) => v > 0),
      );
    },
  },
  {
    id: 'reg',
    category: 'Microprocessors',
    icon: '🗂️',
    title: 'Register Tracer',
    description: 'Trace 8086 instructions',
    generate: () => {
      const ax = 2 + randInt(20);
      const bx = 1 + randInt(9);
      const shifts = 1 + randInt(2);
      const ans = ((ax + bx) << shifts) - bx;
      const code = [
        `MOV AX, ${ax}`,
        `MOV BX, ${bx}`,
        'ADD AX, BX',
        ...Array(shifts).fill('SHL AX, 1'),
        'SUB AX, BX',
      ].join('\n');
      return buildChoice({ promptText: 'Value of AX in decimal?', codeText: code }, ans, numericDistractors(ans));
    },
  },
  {
    id: 'elec',
    category: 'Circuits',
    icon: '🔋',
    title: 'Electronics Basics',
    description: 'Dividers, op-amps, RC',
    generate: () => {
      const kind = randInt(3);
      const a = 2 + randInt(8);
      const b = 1 + randInt(9);
      if (kind === 1) {
        return buildChoice(
          { promptText: `Inverting op-amp: Rf = ${a * b} kΩ, Rin = ${b} kΩ. Voltage gain?` },
          -a,
          [a, -a - 1, -a + 1, -a - 2],
        );
      }
      const val = kind ? b * a : b;
      const unit = kind ? ' ms' : ' V';
      return buildChoice(
        {
          promptText: kind
            ? `RC time constant for R = ${b} kΩ and C = ${a} µF?`
            : `Divider: Vin = ${(a + 1) * b} V, R1 = ${a} kΩ, R2 = 1 kΩ. Vout across R2?`,
        },
        val + unit,
        [val + 1, val + 2, val * 2, val + 5].map((u) => u + unit),
      );
    },
  },
  {
    id: 'econ',
    category: 'Engineering economics',
    icon: '💰',
    title: 'Interest Rush',
    description: 'Simple and compound',
    generate: () => {
      const principal = 400 * (1 + randInt(20));
      const rate = pick([5, 10, 20]);
      const isCompound = randInt(2) === 1;
      const simple = principal + (principal * rate) / 50;
      const compound = Math.round(principal * (1 + rate / 100) ** 2);
      const ans = isCompound ? compound : simple;
      return buildChoice(
        { promptText: `₱${principal} at ${rate}% ${isCompound ? 'compound' : 'simple'} interest for 2 years. Total amount?` },
        `₱${ans}`,
        [isCompound ? simple : compound, principal + (principal * rate) / 100, (principal * rate) / 50, ans + 100, ans + 200].map(
          (v) => `₱${v}`,
        ),
      );
    },
  },
];

export const ARCADE_CATEGORIES = [...new Set(ARCADE_GAMES.map((g) => g.category))];
