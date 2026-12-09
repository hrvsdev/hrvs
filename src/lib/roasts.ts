/**
 * Behavior-aware roast engine for the crossed-out [Projects] box
 * + real-world distance comparisons for the whiteboard ink odometer.
 */

const INTRO_QUIPS = [
  "built a todo app in 4s. deleted it.",
  "built a markdown notes app. nobody needed it.",
  "built an AI wrapper. threw it away.",
  "built a URL shortener. why.",
  "stop clicking, there are no projects.",
];

const SPAM_QUIPS = [
  "calm down, you're rate-limiting a static HTML file.",
  "clicking faster won't summon a SaaS landing page.",
  "bro is DDoS-ing a crossed-out div.",
  "chill, my hobby tier can't handle this.",
  "autoclicker detected. still zero projects.",
  "testing my debounce or your mouse switch?",
  "okay speedrunner, still nothing here.",
  "this is a button, not Cookie Clicker.",
  "your APM is insane. your project count is still 0.",
  "slow down before you wear out the red X.",
  "429 Too Many Requests (still no projects).",
  "aggressive clicking won't make a CRUD app materialize.",
  "are you playing osu! on my portfolio?",
  "I can hear your trackpad crying from here.",
  "congrats on the click streak. prize: nothing.",
  "still empty, just faster now.",
  "rapid fire doesn't unlock a secret bento grid.",
  "you're burning more calories than my build pipeline.",
  "take a breath. hydrate. still no projects.",
  "if clicks were tokens you'd have built 4 startups by now.",
  "okay relax, it's just a <button>.",
  "spamming harder won't revive my 2022 calculator app.",
];

const DOUBLE_CLICK_QUIPS = [
  "double-clicking won't open a folder.",
  "this isn't Windows 95. still empty.",
  "nice double-tap. still not an executable.",
  "two quick clicks, zero projects.",
  "you tried opening it like a desktop icon, didn't you.",
  "double-click registered. nothing launched.",
  "no zip archive hidden inside here.",
  "tap-tap. anybody home? nope.",
];

const HOLD_QUIPS = [
  "holding it down won't charge up a portfolio.",
  "there is no long-press menu. let go.",
  "nice grip. still no projects.",
  "you can release the mouse whenever you're ready.",
  "solid hold. respect. still empty.",
  "charging... 100%... still nothing.",
  "this isn't an iOS home screen, nothing is going to jiggle.",
  "pressing harder doesn't send more HTTP.",
  "are you trying to force-touch a static site?",
  "you held onto that longer than most side projects live.",
  "deep press detected. shallow project list confirmed.",
  "let it go. I let my projects go too.",
];

const SLOW_QUIPS = [
  "came back to check if I shipped one? nope.",
  "took your time on that click. still nothing.",
  "still thinking about it? still crossed out.",
  "ah, the patient clicker. nothing changed.",
  "checked again just in case. still zero projects.",
  "waited a few seconds to see if an agent built one live. fair.",
  "slow, deliberate, and still empty.",
  "respect the patience. wrong button though.",
  "thought maybe it was on a cooldown? nope.",
  "you really stared at it and clicked again.",
  "dramatic pause... and still no projects.",
  "I admire the optimism.",
];

const METRONOME_QUIPS = [
  "steady tempo. are you keeping a beat on my empty box?",
  "nice 4/4 rhythm. still zero projects.",
  "bro is drumming on a crossed-out button.",
  "consistent interval detected. are you a cron job?",
  "good rhythm, terrible portfolio yield.",
  "metronome mode unlocked. projects still locked.",
];

const KEYBOARD_QUIPS = [
  "pressing Enter? really?",
  "hitting Enter won't submit a portfolio.",
  "tabbing to a crossed-out button for sport.",
  "keyboard warrior vs empty <button>.",
  "vim motions won't unlock hidden projects.",
  "respect for accessibility. still zero projects.",
  "keyboard smash detected. nothing deployed.",
];

const RIGHT_CLICK_QUIPS = [
  "nothing in DevTools either.",
  "inspecting a crossed-out button? bold.",
  "spoiler: it's literally just a <button>.",
  "no display:none projects hiding in the DOM.",
  "go ahead, Inspect Element. you'll find a comment though.",
  "right-clicking won't open 'View Hidden Portfolio'.",
];

const RAGE_SHAKE_QUIPS = [
  "hey!! you knocked the red X crooked.",
  "stop shaking it, nothing is going to fall out.",
  "great, now I have to straighten the red X.",
  "easy!! it's held together with hand-drawn SVG.",
  "you rattled the box loose. still zero projects inside.",
];

const USUAL_QUIPS = [
  "seriously, go read the one draft I never published.",
  "spared you my todo app.",
  "claude builds my old projects during your coffee break.",
  "fine: I built a weather app in 2021. happy now?",
  "also a calculator. it could add AND subtract.",
  "and a tic-tac-toe game. truly groundbreaking stuff.",
  "at this point you could have prompted 3 side projects yourself.",
  "the red X wasn't decorative.",
  "do you also click disabled buttons in production apps?",
  "this button already has more logic than my old portfolio projects.",
  "if you're a recruiter, hi — I promise I ship real things at work.",
  "imagine explaining to someone next to you what you're doing right now.",
  "okay fine, I'll add a project. (lying.)",
  'console.log("still no projects");',
  "you've spent more time clicking this than I spent deleting them.",
  "not even a sneaky Spotify clone hiding in here.",
  "404: side projects intentionally deleted.",
  "my click telemetry says you have way too much free time.",
  "plot twist: this roast engine IS the project.",
  "no, there's no Notion clone either.",
  "no Kanban board. no Pomodoro timer. just peace.",
  "remember when a dark-mode toggle was a whole portfolio piece?",
  "somewhere, an agent just one-shotted 12 portfolios while you read this.",
  "my GitHub still exists if you really want to see old commits.",
  "I deleted 5 markdown files for this bit. commit to the bit.",
  "even the 404 page makes fun of the deleted projects.",
  "why build a weather app when you can look out the window.",
  "still waiting for a shiny 3D bento grid to pop out?",
  "no glassmorphism cards behind this door.",
  "no 'built with Next.js + Tailwind + Supabase' badge here.",
  "honestly, deleting the projects section felt like therapy.",
  "you're just reading my thoughts in array order now.",
  "every click brings us closer to the heat death of the universe.",
  "still clicking? we're basically coworkers now.",
  "I had a password vault demo once. Claude rebuilt it in 40 seconds.",
  "okay I admire the commitment. still nothing.",
  "if this were an interview, you'd pass QA.",
  "fun fact: this box is also 3 pixels misaligned on purpose.",
  "have you tried dragging the empty circle yet?",
  "have you tried drawing on the page yet?",
  "have you hovered over 'I can code.' yet?",
  "zero projects, 100% hand-drawn nonsense.",
  "no AI chatbot widget in the bottom right either. you're welcome.",
  "pretend there's a very impressive dashboard screenshot here.",
  "imagine a Case Study with 'Key Learnings' and 'Impact: +40%'.",
  "alright, you're officially deeper in this array than I expected.",
];

const MILESTONES: Record<number, string> = {
  15: "click #15: you could have finished a LeetCode easy by now.",
  25: "click #25: a quarter-century of clicks on a crossed-out word.",
  40: "click #40: at this point you're QA-testing my humor.",
  60: "click #60: sixty clicks. genuinely impressive stubbornness.",
  85: "click #85: are we going for 100? we're going for 100.",
  100: "click #100: you win nothing. absolutely zero projects. go touch grass.",
};

const STORAGE_KEY = "hrvs:project-clicks";

function makeShuffledDeck(items: string[]) {
  let deck: string[] = [];
  let lastPicked = "";

  const refill = () => {
    deck = [...items];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    if (deck.length > 1 && deck[deck.length - 1] === lastPicked) {
      [deck[0], deck[deck.length - 1]] = [deck[deck.length - 1], deck[0]];
    }
  };

  return () => {
    if (deck.length === 0) refill();
    const pick = deck.pop()!;
    lastPicked = pick;
    return pick;
  };
}

function readLifetimeClicks(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeLifetimeClicks(n: number) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(n));
  } catch {}
}

export interface RoastEvent {
  holdMs?: number;
  source?: "pointer" | "keyboard" | "rightclick" | "rage";
}

export interface RoastResult {
  text: string;
  rattle?: boolean;
  totalClicks: number;
  lifetimeClicks: number;
}

export function getLifetimeProjectClicks(): number {
  return readLifetimeClicks();
}

export function createProjectRoastEngine() {
  const nextSpam = makeShuffledDeck(SPAM_QUIPS);
  const nextDouble = makeShuffledDeck(DOUBLE_CLICK_QUIPS);
  const nextHold = makeShuffledDeck(HOLD_QUIPS);
  const nextSlow = makeShuffledDeck(SLOW_QUIPS);
  const nextMetronome = makeShuffledDeck(METRONOME_QUIPS);
  const nextKeyboard = makeShuffledDeck(KEYBOARD_QUIPS);
  const nextRightClick = makeShuffledDeck(RIGHT_CLICK_QUIPS);
  const nextRage = makeShuffledDeck(RAGE_SHAKE_QUIPS);
  const nextUsual = makeShuffledDeck(USUAL_QUIPS);

  const priorLifetime = readLifetimeClicks();
  let lifetimeClicks = priorLifetime;
  let totalClicks = 0;
  let lastClickAt = 0;
  let comebackUsed = false;
  const recentTimes: number[] = [];
  const recentGaps: number[] = [];

  return (event: RoastEvent = {}): RoastResult => {
    const { holdMs = 0, source = "pointer" } = event;

    if (source === "rightclick") {
      return {
        text: nextRightClick(),
        totalClicks,
        lifetimeClicks,
      };
    }

    if (source === "rage") {
      return {
        text: nextRage(),
        rattle: true,
        totalClicks,
        lifetimeClicks,
      };
    }

    const now = performance.now();
    const gap = lastClickAt > 0 ? now - lastClickAt : 0;
    lastClickAt = now;

    if (gap > 0) {
      recentGaps.push(gap);
      if (recentGaps.length > 4) recentGaps.shift();
    }

    recentTimes.push(now);
    while (recentTimes.length > 0 && now - recentTimes[0] > 1150) {
      recentTimes.shift();
    }

    totalClicks += 1;
    lifetimeClicks += 1;
    writeLifetimeClicks(lifetimeClicks);

    if (!comebackUsed && totalClicks === 1 && priorLifetime >= 5) {
      comebackUsed = true;
      const comebacks = [
        `you came back and STILL clicked it. (${lifetimeClicks} lifetime clicks, 0 projects.)`,
        `welcome back. still zero projects since last time.`,
        `refreshed the page hoping a project spawned? nope.`,
        `click #${lifetimeClicks} across visits. genuinely loyal to nothing.`,
      ];
      const text = comebacks[priorLifetime % comebacks.length];
      return { text, totalClicks, lifetimeClicks };
    }

    if (MILESTONES[totalClicks]) {
      return { text: MILESTONES[totalClicks], totalClicks, lifetimeClicks };
    }

    if (source === "keyboard") {
      return { text: nextKeyboard(), totalClicks, lifetimeClicks };
    }

    if (holdMs >= 2000) {
      return {
        text: `held it for ${(holdMs / 1000).toFixed(1)}s. still zero projects.`,
        totalClicks,
        lifetimeClicks,
      };
    }
    if (holdMs >= 520) {
      return { text: nextHold(), totalClicks, lifetimeClicks };
    }

    if (totalClicks <= INTRO_QUIPS.length && recentTimes.length < 5) {
      return { text: INTRO_QUIPS[totalClicks - 1], totalClicks, lifetimeClicks };
    }

    if (recentTimes.length >= 6 && totalClicks % 4 === 0) {
      return { text: nextRage(), rattle: true, totalClicks, lifetimeClicks };
    }

    if (
      recentTimes.length === 2 &&
      gap > 0 &&
      gap < 260 &&
      recentGaps.length >= 2 &&
      recentGaps[recentGaps.length - 2] > 900
    ) {
      return { text: nextDouble(), totalClicks, lifetimeClicks };
    }

    if (recentGaps.length === 4) {
      const avg = recentGaps.reduce((a, b) => a + b, 0) / 4;
      const spread = Math.max(...recentGaps) - Math.min(...recentGaps);
      if (avg >= 320 && avg <= 1200 && spread < 85) {
        recentGaps.length = 0;
        return { text: nextMetronome(), totalClicks, lifetimeClicks };
      }
    }

    if (recentTimes.length >= 4 || (gap > 0 && gap < 210)) {
      return { text: nextSpam(), totalClicks, lifetimeClicks };
    }

    if (gap >= 4500) {
      return { text: nextSlow(), totalClicks, lifetimeClicks };
    }

    return { text: nextUsual(), totalClicks, lifetimeClicks };
  };
}

const DISTANCE_COMPARISONS: { cm: number; label: string }[] = [
  { cm: 0, label: "a speck of dust" },
  { cm: 1.2, label: "a grain of rice" },
  { cm: 3.2, label: "a paperclip" },
  { cm: 7.5, label: "a sticky note" },
  { cm: 14, label: "a Bic pen" },
  { cm: 22, label: "a banana" },
  { cm: 34, label: "a MacBook" },
  { cm: 60, label: "an arm's length" },
  { cm: 110, label: "a guitar" },
  { cm: 175, label: "one Harsh" },
  { cm: 280, label: "a ping-pong table" },
  { cm: 460, label: "a Honda Civic" },
  { cm: 700, label: "a giraffe" },
  { cm: 1000, label: "a school bus" },
  { cm: 1250, label: "a T-Rex" },
  { cm: 1550, label: "a bowling lane" },
  { cm: 1900, label: "a semi truck" },
  { cm: 2350, label: "a tennis court" },
  { cm: 2800, label: "a blue whale" },
  { cm: 3400, label: "a Boeing 737" },
  { cm: 4200, label: "a subway train" },
  { cm: 5000, label: "an Olympic pool" },
  { cm: 6000, label: "the Leaning Tower" },
  { cm: 7500, label: "a Boeing 747" },
  { cm: 9300, label: "the Statue of Liberty" },
  { cm: 10500, label: "a football pitch" },
  { cm: 13800, label: "the Great Pyramid" },
  { cm: 18000, label: "a city block" },
  { cm: 25000, label: "a cruise ship" },
  { cm: 33000, label: "the Eiffel Tower" },
  { cm: 44300, label: "the Empire State" },
  { cm: 60000, label: "two Eiffel Towers" },
  { cm: 82800, label: "the Burj Khalifa" },
  { cm: 100000, label: "1 km (wrist check)" },
  { cm: 160900, label: "a whole mile" },
  { cm: 200000, label: "a full Bic pen's ink" },
  { cm: 500000, label: "a 5K you didn't run" },
  { cm: 4219500, label: "a marathon (seek help)" },
];

export function formatInkDistance(cm: number): string {
  const mm = Math.max(1, Math.round(cm * 10));
  if (mm < 10) return `${mm} mm`;
  const roundedCm = Math.round(cm);
  if (roundedCm < 100) return `${roundedCm} cm`;
  const m = cm / 100;
  if (m < 99.95) return `${m.toFixed(1)} m`;
  const roundedM = Math.round(m);
  if (roundedM < 1000) return `${roundedM} m`;
  const km = m / 1000;
  return `${km < 9.995 ? km.toFixed(2) : km.toFixed(1)} km`;
}

export interface InkMeterSnapshot {
  tierIndex: number;
  label: string;
  text: string;
  nextTeaser: string | null;
}

export function describeInkDistance(cm: number): InkMeterSnapshot {
  let idx = 0;
  for (let i = 0; i < DISTANCE_COMPARISONS.length; i++) {
    if (cm >= DISTANCE_COMPARISONS[i].cm) idx = i;
    else break;
  }
  const current = DISTANCE_COMPARISONS[idx];
  const next = DISTANCE_COMPARISONS[idx + 1];

  let nextTeaser: string | null = null;
  if (cm >= 1000 && next) {
    const remainingCm = Math.max(0, next.cm - cm);
    nextTeaser = `${formatInkDistance(remainingCm)} to ${next.label}`;
  }

  return {
    tierIndex: idx,
    label: current.label,
    text: `${formatInkDistance(cm)} · ${current.label}`,
    nextTeaser,
  };
}

export function createClearInkQuip() {
  const generic = makeShuffledDeck([
    "back to blank paper.",
    "the museum is crying.",
    "that one was actually good.",
    "clean slate (for 3 seconds).",
    "evidence destroyed.",
  ]);
  let clears = 0;

  return (cm: number): string => {
    clears += 1;
    if (clears === 1 || clears % 2 === 1) {
      if (cm < 12) return `wiped ${formatInkDistance(cm)} of hesitation.`;
      if (cm < 100) return `erased ${formatInkDistance(cm)} of modern art.`;
      if (cm < 1000) return `destroyed ${formatInkDistance(cm)} of priceless work.`;
      return `vaporized ${formatInkDistance(cm)} of pure dedication.`;
    }
    return generic();
  };
}
