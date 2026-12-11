/**
 * Self-care Explore content — already part of the ManoSetu product version
 * (Library / Resources / “Explore your space” in the product preview).
 * Kept off the primary tab bar so Community can own peer support (Amaha pattern).
 */
export const EXPLORE_RESOURCES = [
  {
    id: 'exam',
    title: 'When exams feel like everything',
    category: 'Student life',
    minutes: 4,
    kind: 'Read',
    tone: 'blue',
    body: 'Start by separating what needs doing today from everything that can wait. Choose one small task and one person you can speak to. Rest does not have to be earned by finishing everything.',
  },
  {
    id: 'sleep',
    title: 'Make room for a quieter evening',
    category: 'Sleep',
    minutes: 5,
    kind: 'Read',
    tone: 'orange',
    body: 'Consider one small, repeatable wind-down cue: putting tomorrow’s tasks on paper, lowering distractions, or taking a quiet break. This is general wellbeing content, not treatment for sleep problems.',
  },
  {
    id: 'ground',
    title: 'Notice what is around you',
    category: 'Grounding',
    minutes: 3,
    kind: 'Practice',
    tone: 'green',
    body: 'Look around and notice a few things you can see. Feel where your body meets the chair or floor. There is no need to force a particular feeling. Choose another activity if this does not feel comfortable.',
  },
  {
    id: 'friend',
    title: 'Starting a conversation with a friend',
    category: 'Connection',
    minutes: 4,
    kind: 'Read',
    tone: 'blue',
    body: 'You might begin with: “I’ve had a lot on my mind. Do you have a little time to listen?” You choose how much to share and when to stop.',
  },
  {
    id: 'journal',
    title: 'One thought, on paper',
    category: 'Reflection',
    minutes: 3,
    kind: 'Read',
    tone: 'orange',
    body: 'Try three lines: What is here for me today? What do I need? What is one gentle next step? You can skip a question or write something else.',
  },
  {
    id: 'focus',
    title: 'A pause between tasks',
    category: 'Focus',
    minutes: 2,
    kind: 'Practice',
    tone: 'green',
    body: 'Pause what you are doing. Notice one thing that feels finished, and choose one thing to begin next. A short break can simply be a break.',
  },
];

export const EXPLORE_FILTERS = ['All', 'Student life', 'Sleep', 'Grounding', 'Connection', 'Reflection', 'Focus'];
