/*
 * Two-Hour Contributor — quiz options and display metadata.
 * Pure data so it can be shared by the app, tests, and the serverless proxy.
 */

export const SKILLS = {
  writing: {
    label: 'Write clearly',
    hint: 'Docs, explanations, examples',
    short: 'writing',
    icon: 'pen'
  },
  testing: {
    label: 'Run & test apps',
    hint: 'Reproduce bugs, try setup steps',
    short: 'testing apps',
    icon: 'play'
  },
  design: {
    label: 'Spot design issues',
    hint: 'Accessibility, layout, clarity',
    short: 'design',
    icon: 'layout'
  },
  code: {
    label: 'Code a little',
    hint: 'Small fixes, tests, examples',
    short: 'coding',
    icon: 'code'
  },
  languages: {
    label: 'Know a second language',
    hint: 'Translate docs or interface text',
    short: 'another language',
    icon: 'globe'
  },
  organising: {
    label: 'Ask good questions',
    hint: 'Triage, clarify, connect dots',
    short: 'asking good questions',
    icon: 'chat'
  },
  unsure: {
    label: "I'm not sure yet",
    hint: 'Show me easy ways to start',
    short: 'trying something new',
    icon: 'sparkles'
  }
};

export const CONFIDENCE = {
  new: {
    label: 'This would be my first contribution',
    short: 'first contribution',
    hint: 'Show me the gentlest start',
    icon: 'sparkles'
  },
  some: {
    label: 'I have tried a little',
    short: 'some experience',
    hint: 'I can follow a guide',
    icon: 'book'
  },
  ready: {
    label: "I'm comfortable with the basics",
    short: 'ready for more',
    hint: 'Fork, branch, and PR basics',
    icon: 'trend'
  }
};

export const TIME_OPTIONS = [
  {
    value: 30,
    label: 'About 30 minutes',
    short: '30 minutes',
    hint: 'A quick win',
    timeNoun: '30-minute',
    resultsTitle: 'Your 30-minute starting points'
  },
  {
    value: 120,
    label: 'About 2 hours',
    short: '2 hours',
    hint: 'A focused evening',
    timeNoun: '2-hour',
    resultsTitle: 'Your 2-hour starting points'
  },
  {
    value: 240,
    label: 'A weekend',
    short: 'weekend',
    hint: 'Room to dig in',
    timeNoun: 'weekend',
    resultsTitle: 'Your weekend starting points'
  }
];

export const TIME_BY_VALUE = Object.fromEntries(TIME_OPTIONS.map((option) => [option.value, option]));

export const LANGUAGES = {
  english: { label: 'English' },
  hindi: { label: 'Hindi' },
  spanish: { label: 'Spanish' },
  french: { label: 'French' },
  german: { label: 'German' },
  portuguese: { label: 'Portuguese' },
  arabic: { label: 'Arabic' },
  bengali: { label: 'Bengali' },
  japanese: { label: 'Japanese' },
  chinese: { label: 'Chinese' },
  russian: { label: 'Russian' },
  other: { label: 'Another language' }
};

// Programming languages used to filter repository searches on GitHub.
// `query` is the exact value GitHub's `language:` qualifier expects.
export const PROGRAMMING_LANGUAGES = {
  python: { label: 'Python', query: 'Python' },
  javascript: { label: 'JavaScript', query: 'JavaScript' },
  typescript: { label: 'TypeScript', query: 'TypeScript' },
  java: { label: 'Java', query: 'Java' },
  c: { label: 'C', query: 'C' },
  cpp: { label: 'C++', query: 'C++' },
  csharp: { label: 'C#', query: 'C#' },
  go: { label: 'Go', query: 'Go' },
  rust: { label: 'Rust', query: 'Rust' },
  ruby: { label: 'Ruby', query: 'Ruby' },
  php: { label: 'PHP', query: 'PHP' },
  swift: { label: 'Swift', query: 'Swift' },
  kotlin: { label: 'Kotlin', query: 'Kotlin' },
  shell: { label: 'Shell / Bash', query: 'Shell' },
  html: { label: 'HTML', query: 'HTML' },
  css: { label: 'CSS', query: 'CSS' }
};

export const INTERESTS = {
  docs: {
    label: 'Docs & writing',
    hint: 'Fix, clarify, explain',
    reason: 'documentation & writing',
    icon: 'pen'
  },
  triage: {
    label: 'Triage & community',
    hint: 'Reproduce, clarify, welcome',
    reason: 'triage & community',
    icon: 'chat'
  },
  testing: {
    label: 'Testing & QA',
    hint: 'Check builds, add tests',
    reason: 'testing',
    icon: 'play'
  },
  design: {
    label: 'Design & accessibility',
    hint: 'Make things easier to use',
    reason: 'design & accessibility',
    icon: 'layout'
  },
  translation: {
    label: 'Translation',
    hint: 'Help more people use it',
    reason: 'translation',
    icon: 'globe'
  },
  code: {
    label: 'Small code fixes',
    hint: 'Tiny, useful changes',
    reason: 'small code fixes',
    icon: 'code'
  },
  mix: {
    label: 'A mix, please',
    hint: 'Show me a few good options',
    reason: 'a mix of paths',
    icon: 'sparkles'
  }
};

export const GOALS = {
  'quick-win': {
    label: 'A quick win',
    hint: 'Something I can finish today',
    reason: 'a quick win',
    icon: 'bolt'
  },
  learn: {
    label: 'Learn how open source works',
    hint: 'Practise on a real project',
    reason: 'learning how open source works',
    icon: 'book'
  },
  'help-projects': {
    label: 'Help a project I use',
    hint: 'Give back to something useful',
    reason: 'helping a project you use',
    icon: 'heart'
  },
  confidence: {
    label: 'Build confidence',
    hint: 'Prepare for bigger contributions',
    reason: 'building your confidence',
    icon: 'trend'
  }
};

export const CATEGORIES = {
  docs: { label: 'Documentation', icon: 'pen' },
  triage: { label: 'Triage', icon: 'chat' },
  testing: { label: 'Testing', icon: 'play' },
  translation: { label: 'Translation', icon: 'globe' },
  design: { label: 'Design & accessibility', icon: 'layout' },
  code: { label: 'Code', icon: 'code' }
};

export const STAGES = {
  1: {
    label: 'First step',
    short: 'Starter',
    rung: 'Rung 1',
    description: 'Small, low-pressure tasks that teach you how a project works.'
  },
  2: {
    label: 'Building up',
    short: 'Next step',
    rung: 'Rung 2',
    description: 'A bit more ownership — clarify docs, verify issues, add examples.'
  },
  3: {
    label: 'Taking on a change',
    short: 'Stretch',
    rung: 'Rung 3',
    description: 'Small test, code, or visual changes with a clear scope.'
  }
};

export function formatList(items) {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return items[0] + ' and ' + items[1];
  return items.slice(0, -1).join(', ') + ', and ' + items[items.length - 1];
}

export function timeLabelFor(minutes) {
  if (minutes <= 30) return 'About 30 minutes';
  if (minutes <= 60) return 'About 1 hour';
  if (minutes <= 120) return 'About 2 hours';
  return 'A weekend';
}
