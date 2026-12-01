export type TokenType =
  | 'keyword'
  | 'ident'
  | 'method'
  | 'arg'
  | 'error'
  | 'dot'
  | 'paren1'
  | 'paren2'
  | 'paren3'
  | 'semi'
  | 'space';

export interface TokenDef {
  text: string;
  type: TokenType;
  squiggly?: boolean;
}

export interface SegmentDef {
  start: number;
  end: number;
  tokens: TokenDef[];
}

export interface AutoPair {
  openIdx: number;
  closeIdx: number;
  text: string;
  color: string;
}

export interface LineTilt {
  rx: number;
  ry: number;
  rz: number;
  zoom: number;
}

export interface BadgeDef {
  text: string;
  icon: 'ban' | 'warn';
  variant: 'error' | 'warn';
  appearAt: number;
}

export interface LineDef {
  id: number;
  lineNum: string;
  preTyped?: boolean;
  gitAdded?: boolean;
  climax?: boolean;
  startTime: number;
  endTime: number;
  tilt: LineTilt;
  autoPairs?: AutoPair[];
  segments: SegmentDef[];
  badge?: BadgeDef;
}

export interface TimedChar {
  ch: string;
  type: TokenType;
  color: string;
  squiggly: boolean;
  time: number;
  index: number;
}

export interface BuiltSegment {
  start: number;
  end: number;
  startCharIdx: number;
  endCharIdx: number;
}

export interface BuiltLine extends LineDef {
  activateAt: number;
  chars: TimedChar[];
  builtSegments: BuiltSegment[];
}

export interface EditorTab {
  name: string;
  icon: 'dev' | 'fm';
  active: boolean;
  dirty: boolean;
}

export interface EditorMeta {
  tabs: EditorTab[];
  pathLabel: string;
  bpmLabel: string;
}

export const DURATION = 23.0;
export const FPS = 60;

export const EDITOR_META: EditorMeta = {
  tabs: [
    { name: 'fucchi.dev', icon: 'dev', active: true, dirty: true },
    { name: 'die_on_this_hill.fm', icon: 'fm', active: false, dirty: false },
  ],
  pathLabel: '~/fucchi / tracks',
  bpmLabel: '82 BPM · Fm',
};

export const PALETTE: Record<TokenType, string> = {
  keyword: '#c07cff',
  ident: '#42e892',
  method: '#39b8ff',
  arg: '#ff9442',
  error: '#ff3b4f',
  dot: '#6c7bff',
  paren1: '#f7c844',
  paren2: '#c77dff',
  paren3: '#38bdf8',
  semi: '#f7c844',
  space: '#cbd5e1',
};

export const LINES: LineDef[] = [
  {
    id: 0,
    lineNum: '01',
    preTyped: true,
    gitAdded: true,
    startTime: -2.0,
    endTime: -0.1,
    tilt: { rx: 8.2, ry: -6.5, rz: -3.8, zoom: 1.0 },
    segments: [
      {
        start: -2.0,
        end: -0.1,
        tokens: [
          { text: 'export', type: 'keyword' },
          { text: ' ', type: 'space' },
          { text: 'function', type: 'keyword' },
          { text: ' ', type: 'space' },
          { text: 'dieOnThisHill', type: 'method' },
          { text: '()', type: 'paren1' },
          { text: ' {', type: 'paren1' },
        ],
      },
    ],
  },
  {
    id: 1,
    lineNum: '02',
    gitAdded: true,
    startTime: 0.35,
    endTime: 4.15,
    tilt: { rx: 8.5, ry: -8.0, rz: -4.5, zoom: 1.02 },
    autoPairs: [
      { openIdx: 8, closeIdx: 16, text: ')', color: PALETTE.paren1 },
      { openIdx: 27, closeIdx: 34, text: ')', color: PALETTE.paren2 },
    ],
    segments: [
      {
        start: 0.35,
        end: 1.95,
        tokens: [
          { text: '  ', type: 'space' },
          { text: 'i', type: 'ident' },
          { text: '.', type: 'dot' },
          { text: 'take', type: 'method' },
          { text: '(', type: 'paren1' },
          { text: 'myPride', type: 'arg' },
          { text: ')', type: 'paren1' },
        ],
      },
      {
        start: 2.32,
        end: 4.15,
        tokens: [
          { text: '.', type: 'dot' },
          { text: 'standHere', type: 'method' },
          { text: '(', type: 'paren2' },
          { text: 'forYou', type: 'ident' },
          { text: ')', type: 'paren2' },
          { text: ';', type: 'semi' },
        ],
      },
    ],
  },
  {
    id: 2,
    lineNum: '03',
    gitAdded: true,
    startTime: 4.55,
    endTime: 8.35,
    tilt: { rx: 7.2, ry: 7.8, rz: 4.2, zoom: 1.04 },
    autoPairs: [{ openIdx: 30, closeIdx: 38, text: ')', color: PALETTE.paren1 }],
    segments: [
      {
        start: 4.55,
        end: 6.12,
        tokens: [
          { text: '  ', type: 'space' },
          { text: 'no:', type: 'keyword' },
          { text: ' ', type: 'space' },
          { text: '!', type: 'keyword' },
          { text: 'amBlind', type: 'arg' },
          { text: ',', type: 'semi' },
        ],
      },
      {
        start: 6.50,
        end: 8.35,
        tokens: [
          { text: ' ', type: 'space' },
          { text: 'just', type: 'keyword' },
          { text: '.', type: 'dot' },
          { text: 'seeingIt', type: 'method' },
          { text: '(', type: 'paren1' },
          { text: 'through', type: 'keyword' },
          { text: ')', type: 'paren1' },
          { text: ';', type: 'semi' },
        ],
      },
    ],
  },
  {
    id: 3,
    lineNum: '04',
    gitAdded: true,
    startTime: 8.75,
    endTime: 12.55,
    tilt: { rx: 8.8, ry: -8.5, rz: -4.8, zoom: 1.03 },
    autoPairs: [
      { openIdx: 10, closeIdx: 37, text: ')', color: PALETTE.paren1 },
      { openIdx: 19, closeIdx: 36, text: '}', color: PALETTE.paren2 },
    ],
    segments: [
      {
        start: 8.75,
        end: 10.38,
        tokens: [
          { text: '  ', type: 'space' },
          { text: 'you', type: 'ident' },
          { text: '.', type: 'dot' },
          { text: 'take', type: 'method' },
          { text: '(', type: 'paren1' },
          { text: 'myLife', type: 'arg' },
          { text: ',', type: 'semi' },
          { text: ' ', type: 'space' },
        ],
      },
      {
        start: 10.72,
        end: 12.55,
        tokens: [
          { text: '{ ', type: 'paren2' },
          { text: 'for:', type: 'keyword' },
          { text: ' ', type: 'space' },
          { text: 'theThrill', type: 'arg' },
          { text: ' ', type: 'space' },
          { text: '}', type: 'paren2' },
          { text: ')', type: 'paren1' },
          { text: ';', type: 'semi' },
        ],
      },
    ],
  },
  {
    id: 4,
    lineNum: '05',
    gitAdded: true,
    startTime: 12.95,
    endTime: 17.32,
    climax: true,
    tilt: { rx: 6.4, ry: 8.2, rz: 4.5, zoom: 1.09 },
    autoPairs: [
      { openIdx: 8, closeIdx: 16, text: ')', color: PALETTE.paren1 },
      { openIdx: 26, closeIdx: 37, text: ')', color: PALETTE.paren1 },
      { openIdx: 27, closeIdx: 36, text: '"', color: PALETTE.error },
    ],
    segments: [
      {
        start: 12.95,
        end: 14.52,
        tokens: [
          { text: '  ', type: 'space' },
          { text: 'i', type: 'ident' },
          { text: '.', type: 'dot' },
          { text: 'take', type: 'method' },
          { text: '(', type: 'paren1' },
          { text: 'tonight', type: 'arg' },
          { text: ')', type: 'paren1' },
        ],
      },
      {
        start: 14.92,
        end: 17.32,
        tokens: [
          { text: ' ', type: 'space' },
          { text: '&&', type: 'keyword' },
          { text: ' ', type: 'space' },
          { text: 'dieOn', type: 'error', squiggly: true },
          { text: '(', type: 'paren1' },
          { text: '"thisHill"', type: 'error', squiggly: true },
          { text: ')', type: 'paren1' },
          { text: ';', type: 'semi' },
        ],
      },
    ],
    badge: {
      text: 'no return',
      icon: 'ban',
      variant: 'error',
      appearAt: 17.36,
    },
  },
  {
    id: 5,
    lineNum: '06',
    gitAdded: true,
    startTime: 18.28,
    endTime: 20.95,
    tilt: { rx: 7.8, ry: -6.0, rz: -3.4, zoom: 1.02 },
    autoPairs: [{ openIdx: 21, closeIdx: 22, text: ')', color: PALETTE.paren3 }],
    segments: [
      {
        start: 18.28,
        end: 19.05,
        tokens: [
          { text: '  ', type: 'space' },
          { text: 'return', type: 'keyword' },
          { text: ' ', type: 'space' },
        ],
      },
      {
        start: 19.20,
        end: 20.95,
        tokens: [
          { text: 'i', type: 'ident' },
          { text: '.', type: 'dot' },
          { text: 'alwaysWill', type: 'ident' },
          { text: '(', type: 'paren3' },
          { text: ')', type: 'paren3' },
          { text: ';', type: 'semi' },
        ],
      },
    ],
  },
];

export function buildTimeline(): BuiltLine[] {
  return LINES.map((line, lineArrIdx) => {
    const timedChars: TimedChar[] = [];
    const builtSegments: BuiltSegment[] = [];
    const activateAt = lineArrIdx <= 1 ? 0 : Math.max(0, line.startTime - 0.22);

    if (line.preTyped) {
      let idx = 0;
      for (const seg of line.segments) {
        const startIdx = idx;
        for (const tok of seg.tokens) {
          for (let i = 0; i < tok.text.length; i++) {
            timedChars.push({
              ch: tok.text[i],
              type: tok.type,
              color: PALETTE[tok.type],
              squiggly: Boolean(tok.squiggly),
              time: -1,
              index: idx++,
            });
          }
        }
        builtSegments.push({
          start: seg.start,
          end: seg.end,
          startCharIdx: startIdx,
          endCharIdx: idx,
        });
      }
      return { ...line, activateAt, chars: timedChars, builtSegments };
    }

    let charGlobalIdx = 0;
    for (const seg of line.segments) {
      const segStartIdx = charGlobalIdx;
      const rawChars: Omit<TimedChar, 'time' | 'index'>[] = [];
      for (const tok of seg.tokens) {
        for (let i = 0; i < tok.text.length; i++) {
          rawChars.push({
            ch: tok.text[i],
            type: tok.type,
            color: PALETTE[tok.type],
            squiggly: Boolean(tok.squiggly),
          });
        }
      }

      const weights = rawChars.map((c, idx) => {
        if (charGlobalIdx + idx < 2 && c.ch === ' ') return 0.10;
        if (c.ch === ' ') return 1.22;
        if (c.ch === '.' || c.ch === '(' || c.ch === ':' || c.ch === ',') return 1.15;
        return 0.86 + 0.28 * Math.abs(Math.sin((line.id * 37 + (charGlobalIdx + idx) * 7.1) * 1.6));
      });

      const totalWeight = weights.reduce((a, b) => a + b, 0);
      const span = Math.max(0.05, seg.end - seg.start);
      let acc = 0;

      for (let idx = 0; idx < rawChars.length; idx++) {
        const c = rawChars[idx];
        const t = seg.start + (acc / totalWeight) * span;
        acc += weights[idx];
        timedChars.push({
          ...c,
          time: t,
          index: charGlobalIdx++,
        });
      }

      builtSegments.push({
        start: seg.start,
        end: seg.end,
        startCharIdx: segStartIdx,
        endCharIdx: charGlobalIdx,
      });
    }

    return { ...line, activateAt, chars: timedChars, builtSegments };
  });
}
