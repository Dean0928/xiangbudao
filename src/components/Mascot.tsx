import type { Tier } from '../lib/scoring';

type Mood = Tier['mascot'];

interface MascotProps {
  mood?: Mood;
  tone?: 'yellow' | 'cream' | 'lilac';
  className?: string;
  title?: string;
}

const BODY_COLORS: Record<NonNullable<MascotProps['tone']>, string> = {
  yellow: '#FCE553',
  cream: '#FFF9E9',
  lilac: '#D9D0FF',
};

const INK = '#202020';
const ORANGE = '#FF593D';
const CREAM = '#F8F7F2';

function StarEye({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d="M0-22c1.5 12.5 8 19 21 21C8 1 1.5 7.5 0 20c-1.5-12.5-8-19-21-20C-8-2-1.5-8.5 0-22Z"
        fill={ORANGE}
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <circle cx="0" cy="0" r="3.2" fill={CREAM} />
    </g>
  );
}

function Eyes({ mood }: { mood: Mood }) {
  if (mood === 'wow') {
    return (
      <>
        <StarEye x={103} y={124} />
        <StarEye x={169} y={118} />
        <path d="M84 93c9-9 22-11 34-6M151 86c12-5 25-2 33 7" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      </>
    );
  }

  if (mood === 'smug') {
    return (
      <>
        <path d="M84 128c8-13 25-13 34 0" fill="none" stroke={INK} strokeWidth="7.5" strokeLinecap="round" />
        <path d="M152 122c8-13 25-13 34 0" fill="none" stroke={INK} strokeWidth="7.5" strokeLinecap="round" />
        <path d="M82 99c11-6 25-5 35 2M151 92c11-6 25-5 35 2" fill="none" stroke={INK} strokeWidth="6.5" strokeLinecap="round" />
      </>
    );
  }

  if (mood === 'meh' || mood === 'sleepy') {
    return (
      <>
        <circle cx="101" cy="124" r="8.5" fill={INK} />
        <circle cx="169" cy="119" r="8.5" fill={INK} />
        <circle cx="104" cy="121" r="2.6" fill={CREAM} />
        <circle cx="172" cy="116" r="2.6" fill={CREAM} />
        <path d="M86 98c9-4 21-4 30 0M152 92c9-4 21-4 30 0" fill="none" stroke={INK} strokeWidth="6.5" strokeLinecap="round" />
      </>
    );
  }

  return (
    <>
      <ellipse cx="102" cy="125" rx="19" ry="24" fill={CREAM} stroke={INK} strokeWidth="6.5" />
      <ellipse cx="168" cy="119" rx="18.5" ry="23" fill={CREAM} stroke={INK} strokeWidth="6.5" />
      <circle cx="108" cy="129" r="10" fill={INK} />
      <circle cx="175" cy="122" r="9.6" fill={INK} />
      <circle cx="112" cy="124" r="3.2" fill={CREAM} />
      <circle cx="179" cy="117" r="3" fill={CREAM} />
      <path d="M82 92c10-7 23-8 34-3M150 82c11-5 24-3 34 4" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
    </>
  );
}

function Mouth({ mood }: { mood: Mood }) {
  if (mood === 'wow') {
    return (
      <>
        <path
          d="M121 158c14 8 31 8 45 0 2 22-8 35-23 35s-24-13-22-35Z"
          fill={INK}
          stroke={INK}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path d="M130 181c8-4 17-4 26 0-3 8-8 12-13 12s-10-4-13-12Z" fill={ORANGE} />
      </>
    );
  }

  if (mood === 'smug') {
    return (
      <>
        <path d="M119 167c16 6 37 1 51-13" fill="none" stroke={INK} strokeWidth="7.5" strokeLinecap="round" />
        <path d="M170 154c4-2 8-1 11 2" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      </>
    );
  }

  if (mood === 'meh' || mood === 'sleepy') {
    return (
      <>
        <path d="M124 170c7-8 14-8 21 0s14 8 21 0" fill="none" stroke={INK} strokeWidth="7.5" strokeLinecap="round" />
        {mood === 'sleepy' && (
          <g fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round">
            <path d="M204 64h15l-15 18h16" />
            <path d="M224 38h11l-11 13h12" />
          </g>
        )}
      </>
    );
  }

  return (
    <>
      <path
        d="M121 159c15 7 32 7 46 0 1 22-9 34-23 34s-25-12-23-34Z"
        fill={INK}
        stroke={INK}
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path d="M132 180c7-3 15-3 23 0-2 7-6 11-11.5 11s-9.5-4-11.5-11Z" fill={ORANGE} />
    </>
  );
}

export function Mascot({ mood = 'curious', tone = 'yellow', className = '', title }: MascotProps) {
  const body = BODY_COLORS[tone];
  const armsUp = mood === 'wow';
  const armsDown = mood === 'meh' || mood === 'sleepy';
  const leftArm = armsUp ? 'M62 160C32 146 16 122 18 92' : armsDown ? 'M60 178C38 186 26 202 24 220' : 'M60 166C34 154 22 132 22 108';
  const rightArm = armsUp ? 'M200 140C228 118 242 92 240 62' : armsDown ? 'M200 166C222 178 234 196 236 214' : 'M200 142C226 128 238 106 236 82';
  const leftHand = armsUp ? { x: 18, y: 89 } : armsDown ? { x: 24, y: 221 } : { x: 22, y: 106 };
  const rightHand = armsUp ? { x: 240, y: 59 } : armsDown ? { x: 236, y: 215 } : { x: 236, y: 80 };

  return (
    <svg
      className={`mascot ${className}`}
      viewBox="0 0 260 280"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}

      {/* 手臂 */}
      <g fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
        <path d={leftArm} />
        <path d={rightArm} />
      </g>
      <g stroke={INK} strokeWidth="6.5">
        <circle cx={leftHand.x} cy={leftHand.y} r="14" fill={CREAM} />
        <circle cx={rightHand.x} cy={rightHand.y} r="14" fill={CREAM} />
      </g>
      <path d={`M${leftHand.x - 5} ${leftHand.y - 2}l5 5M${rightHand.x - 5} ${rightHand.y - 2}l5 5`} stroke={INK} strokeWidth="3.5" strokeLinecap="round" fill="none" />

      {/* 脚 */}
      <g stroke={INK} strokeWidth="6.5">
        <ellipse cx="97" cy="225" rx="26" ry="13" fill={ORANGE} />
        <ellipse cx="162" cy="225" rx="26" ry="13" fill={ORANGE} />
      </g>
      <path d="M84 225h13M150 225h13" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />

      {/* 身体 */}
      <path
        d="M56 118C52 64 106 46 152 55c52 10 73 64 52 117-17 42-70 57-116 37-30-13-40-49-32-91Z"
        fill={body}
        stroke={INK}
        strokeWidth="7.5"
        strokeLinejoin="round"
      />

      {/* 呆毛问号 */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M130 63c-8-17 1-34 21-39 23-6 42 9 40 29-2 17-17 23-27 32-7 6-9 12-8 20" stroke={INK} strokeWidth="22" />
        <path d="M130 63c-8-17 1-34 21-39 23-6 42 9 40 29-2 17-17 23-27 32-7 6-9 12-8 20" stroke={ORANGE} strokeWidth="11" />
      </g>

      {/* 脸颊 */}
      <ellipse cx="76" cy="156" rx="13" ry="8" fill={ORANGE} opacity="0.72" transform="rotate(-12 76 156)" />
      <ellipse cx="191" cy="146" rx="13" ry="8" fill={ORANGE} opacity="0.72" transform="rotate(-12 191 146)" />

      <Eyes mood={mood} />
      <Mouth mood={mood} />
    </svg>
  );
}
