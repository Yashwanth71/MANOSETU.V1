/**
 * Shared mood, goal, and journal metadata used across Home, MoodCheckIn,
 * Journal, Profile, Onboarding, and Settings so labels and scores stay consistent.
 */

export const MOOD_OPTIONS = [
  {
    id: 'great',
    label: 'Great',
    icon: 'sunny-outline',
    activeIcon: 'sunny',
    score: 5,
    description: 'Energised, steady, or uplifted',
    prompt: 'What helped bring this good moment into your day?',
  },
  {
    id: 'calm',
    label: 'Calm',
    icon: 'leaf-outline',
    activeIcon: 'leaf',
    score: 4,
    description: 'Grounded, quiet, or at ease',
    prompt: 'What is helping you feel grounded right now?',
  },
  {
    id: 'okay',
    label: 'Okay',
    icon: 'partly-sunny-outline',
    activeIcon: 'partly-sunny',
    score: 3,
    description: 'In the middle — getting through the day',
    prompt: 'Anything small on your mind you want to jot down?',
  },
  {
    id: 'low',
    label: 'Low',
    icon: 'rainy-outline',
    activeIcon: 'rainy',
    score: 2,
    description: 'Drained, flat, or carrying quiet weight',
    prompt: 'What feels tiring or heavy today? Even one line is enough.',
  },
  {
    id: 'rough',
    label: 'Rough',
    icon: 'thunderstorm-outline',
    activeIcon: 'thunderstorm',
    score: 1,
    description: 'Overwhelmed, anxious, or really struggling',
    prompt: 'Let it out without filtering. What do you need most right now?',
  },
];

export const MOOD_MAP = MOOD_OPTIONS.reduce((acc, item) => {
  acc[item.id] = item;
  return acc;
}, {});

export function getMoodMeta(moodId) {
  return MOOD_MAP[moodId] || null;
}

export const INTENSITY_LEVELS = [
  { value: 1, label: 'Gentle' },
  { value: 2, label: 'Mild' },
  { value: 3, label: 'Moderate' },
  { value: 4, label: 'Strong' },
  { value: 5, label: 'Intense' },
];

export const EMOTION_TAGS = [
  'Grateful',
  'Hopeful',
  'Peaceful',
  'Focused',
  'Tired',
  'Restless',
  'Stressed',
  'Anxious',
  'Overwhelmed',
  'Lonely',
  'Frustrated',
  'Sad',
];

export const MOOD_FACTORS = [
  { id: 'sleep', label: 'Sleep', icon: 'moon-outline' },
  { id: 'work', label: 'Work / Study', icon: 'briefcase-outline' },
  { id: 'relationships', label: 'Relationships', icon: 'people-outline' },
  { id: 'health', label: 'Body & Health', icon: 'fitness-outline' },
  { id: 'selfcare', label: 'Self-care', icon: 'heart-outline' },
  { id: 'social', label: 'Social time', icon: 'chatbubble-outline' },
  { id: 'finances', label: 'Finances', icon: 'wallet-outline' },
  { id: 'routine', label: 'Daily routine', icon: 'calendar-outline' },
];

export const GOAL_OPTIONS = [
  { id: 'stress', label: 'Ease stress' },
  { id: 'anxiety', label: 'Calm anxiety' },
  { id: 'sleep', label: 'Sleep better' },
  { id: 'mood', label: 'Lift mood' },
  { id: 'focus', label: 'Stay focused' },
  { id: 'talk', label: 'Talk it out' },
];

export const GOAL_LABELS = GOAL_OPTIONS.reduce((acc, g) => {
  acc[g.id] = g.label;
  return acc;
}, {});

export const JOURNAL_PROMPTS = [
  {
    id: 'mind',
    title: 'Clear the noise',
    prompt: "What's taking up the most space in your mind right now?",
    tone: 'blue',
  },
  {
    id: 'small-wins',
    title: 'Small wins',
    prompt: 'Name 2–3 small things that went okay today, no matter how tiny.',
    tone: 'green',
  },
  {
    id: 'heavy',
    title: 'Set it down',
    prompt: 'What feels heavy right now, and what part of it can wait until tomorrow?',
    tone: 'orange',
  },
  {
    id: 'kindness',
    title: 'Self-kindness',
    prompt: 'If a close friend felt the way you do today, what would you tell them?',
    tone: 'blue',
  },
];

export const JOURNAL_TAGS = [
  'Reflection',
  'Gratitude',
  'Vent',
  'Anxiety',
  'Sleep',
  'Work / Study',
  'Small win',
  'Self-care',
];
