/**
 * Explore catalog — ManoSetu self-care library.
 * Primary tab remains Community; Explore is the detailed content destination.
 */

export const EXPLORE_NEEDS = [
  { id: 'calm', label: 'Feel calmer', colorKey: 'blue', hint: 'Breathing & grounding' },
  { id: 'sleep', label: 'Sleep better', colorKey: 'orange', hint: 'Wind-down rituals' },
  { id: 'focus', label: 'Find focus', colorKey: 'green', hint: 'Steady attention' },
  { id: 'stress', label: 'Ease stress', colorKey: 'orange', hint: 'Release the day' },
  { id: 'student', label: 'Student life', colorKey: 'blue', hint: 'Exams & pressure' },
];

/** Interactive breathing techniques (from ManoSetu product Library) */
export const BREATHING_TECHNIQUES = [
  {
    id: 'gentle',
    name: 'Gentle breathing',
    category: 'Begin',
    description: 'An unhurried rhythm without breath holds — a soft place to start.',
    phases: [4, 0, 6, 0],
    labels: ['Breathe in', '', 'Breathe out', ''],
    tag: 'No holds',
    minutes: 3,
    available: true,
    need: ['calm', 'stress'],
    tone: 'blue',
  },
  {
    id: 'box',
    name: 'Box breathing',
    category: 'Focus',
    description: 'Four equal phases, one clear rhythm. Steady the mind without force.',
    phases: [4, 4, 4, 4],
    labels: ['Breathe in', 'Hold gently', 'Breathe out', 'Rest gently'],
    tag: '4 · 4 · 4 · 4',
    minutes: 5,
    available: true,
    need: ['focus', 'calm'],
    tone: 'green',
  },
  {
    id: 'equal',
    name: 'Equal breathing',
    category: 'Balance',
    description: 'Equal time for the inhale and the exhale — a balanced reset.',
    phases: [5, 0, 5, 0],
    labels: ['Breathe in', '', 'Breathe out', ''],
    tag: 'No holds',
    minutes: 4,
    available: true,
    need: ['calm', 'focus'],
    tone: 'blue',
  },
  {
    id: 'extended',
    name: 'Longer exhale',
    category: 'Unwind',
    description: 'A slower outward breath to signal safety to the body.',
    phases: [4, 0, 8, 0],
    labels: ['Breathe in', '', 'Breathe out', ''],
    tag: '4 · 8',
    minutes: 5,
    available: true,
    need: ['calm', 'sleep', 'stress'],
    tone: 'orange',
  },
];

export const GROUNDING_PRACTICES = [
  {
    id: '54321',
    title: '5–4–3–2–1 senses',
    category: 'Grounding',
    minutes: 3,
    kind: 'Practice',
    tone: 'green',
    need: ['calm', 'stress'],
    steps: [
      'Name 5 things you can see',
      'Name 4 things you can touch',
      'Name 3 things you can hear',
      'Name 2 things you can smell',
      'Name 1 thing you can taste',
    ],
    body: 'Move slowly through each sense. There is no perfect answer — noticing is enough.',
  },
  {
    id: 'feet',
    title: 'Feet on the floor',
    category: 'Grounding',
    minutes: 2,
    kind: 'Practice',
    tone: 'blue',
    need: ['calm', 'focus'],
    steps: [
      'Feel where your feet meet the ground',
      'Press gently, then soften',
      'Notice weight in your heels and toes',
      'Take one easy breath',
    ],
    body: 'A quick body cue when thoughts feel far ahead of the moment.',
  },
  {
    id: 'hand',
    title: 'Warm palm pause',
    category: 'Body calm',
    minutes: 2,
    kind: 'Practice',
    tone: 'orange',
    need: ['stress', 'calm'],
    steps: [
      'Place one palm on your chest or belly',
      'Feel the rise and fall for three breaths',
      'Loosen your jaw and shoulders',
      'Open your eyes when ready',
    ],
    body: 'A small physical anchor when screens and deadlines blur together.',
  },
];

export const SLEEP_WINDDOWNS = [
  {
    id: 'evening-cue',
    title: 'One evening cue',
    category: 'Sleep',
    minutes: 5,
    kind: 'Ritual',
    tone: 'orange',
    need: ['sleep'],
    body: 'Pick one repeatable wind-down: dim a light, put tomorrow’s tasks on paper, or leave the phone outside reach for ten minutes. This is general wellbeing content, not treatment for sleep problems.',
  },
  {
    id: 'body-scan-short',
    title: 'Soft body scan',
    category: 'Sleep',
    minutes: 6,
    kind: 'Practice',
    tone: 'blue',
    need: ['sleep', 'calm'],
    steps: [
      'Lie or sit comfortably',
      'Notice your forehead soften',
      'Unclench your jaw',
      'Drop your shoulders',
      'Feel your hands rest',
      'Let the next breath be a little slower',
    ],
    body: 'A gentle tour from head to hands — stop anytime it feels uncomfortable.',
  },
  {
    id: 'worry-park',
    title: 'Park the worry list',
    category: 'Sleep',
    minutes: 4,
    kind: 'Write',
    tone: 'green',
    need: ['sleep', 'stress'],
    body: 'Write three lines: what is unfinished, what can wait until morning, and one kind sentence for yourself. Close the note and leave it for tomorrow’s you.',
  },
];

export const SHORT_READS = [
  {
    id: 'exam',
    title: 'When exams feel like everything',
    category: 'Student life',
    minutes: 4,
    kind: 'Read',
    tone: 'blue',
    need: ['student', 'stress'],
    body: 'Start by separating what needs doing today from everything that can wait. Choose one small task and one person you can speak to. Rest does not have to be earned by finishing everything.',
  },
  {
    id: 'friend',
    title: 'Starting a conversation with a friend',
    category: 'Connection',
    minutes: 4,
    kind: 'Read',
    tone: 'green',
    need: ['stress'],
    body: 'You might begin with: “I’ve had a lot on my mind. Do you have a little time to listen?” You choose how much to share and when to stop.',
  },
  {
    id: 'journal',
    title: 'One thought, on paper',
    category: 'Reflection',
    minutes: 3,
    kind: 'Write',
    tone: 'orange',
    need: ['focus', 'calm'],
    body: 'Try three lines: What is here for me today? What do I need? What is one gentle next step? You can skip a question or write something else.',
  },
  {
    id: 'focus-pause',
    title: 'A pause between tasks',
    category: 'Focus',
    minutes: 2,
    kind: 'Practice',
    tone: 'green',
    need: ['focus'],
    body: 'Pause what you are doing. Notice one thing that feels finished, and choose one thing to begin next. A short break can simply be a break.',
  },
];

export const SECTION_META = [
  {
    id: 'breathing',
    title: 'Calming techniques',
    subtitle: 'Guided breath rhythms you can start in under a minute',
  },
  {
    id: 'grounding',
    title: 'Grounding & body',
    subtitle: 'Come back to the senses when thoughts race',
  },
  {
    id: 'sleep',
    title: 'Sleep & unwind',
    subtitle: 'Soft evening rituals — not medical advice',
  },
  {
    id: 'reads',
    title: 'Short reads & reflections',
    subtitle: 'Student life, connection, and quiet focus',
  },
];
