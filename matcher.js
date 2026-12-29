/*
 * Two-Hour Contributor — data and matching logic.
 *
 * This file has no DOM or network code, so it can run in the browser and in
 * Node tests. `app.js` handles everything visible on the page.
 */
(function (global) {
  'use strict';

  const SKILLS = {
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
      label: 'Know another language',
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

  const TIME_OPTIONS = [
    { value: 30, label: 'About 30 minutes', short: '30 minutes', hint: 'A quick win' },
    { value: 120, label: 'About 2 hours', short: '2 hours', hint: 'A focused evening' },
    { value: 240, label: 'A weekend', short: 'weekend', hint: 'Room to dig in' }
  ];

  const INTERESTS = {
    docs: {
      label: 'Docs & examples',
      hint: 'Fix, clarify, explain',
      reason: 'documentation & examples',
      icon: 'pen'
    },
    testing: {
      label: 'Testing & triage',
      hint: 'Reproduce, verify, report',
      reason: 'testing & triage',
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

  const GOALS = {
    'quick-win': {
      label: 'A quick win',
      hint: 'Something I can finish today',
      reason: 'a quick win'
    },
    learn: {
      label: 'Learn how open source works',
      hint: 'Practise on a real project',
      reason: 'learning how open source works'
    },
    'help-projects': {
      label: 'Help a project I use',
      hint: 'Give back to something useful',
      reason: 'helping a project you use'
    },
    confidence: {
      label: 'Build confidence',
      hint: 'Prepare for bigger contributions',
      reason: 'building your confidence'
    }
  };

  const CATEGORY_ICONS = {
    docs: 'pen',
    testing: 'play',
    design: 'layout',
    translation: 'globe'
  };

  const RECIPES = [
    {
      id: 'docs-link',
      title: 'Patch a broken documentation link',
      category: 'docs',
      categoryLabel: 'Documentation',
      timeMinutes: 30,
      timeLabel: 'About 30 minutes',
      summary: 'Find one dead link in a project’s docs, confirm the right destination, and offer a small, specific fix.',
      skills: ['writing'],
      interests: ['docs'],
      goals: ['quick-win', 'help-projects', 'learn'],
      steps: [
        'Pick a project you use and look for a docs issue or a broken link you can verify.',
        'Find where the link should actually point — or whether the sentence should change.',
        'Open a tiny issue or PR with the file, the old link, and the corrected one.'
      ],
      goodToKnow: 'One clearly described fix is easier to review than a mass edit of every link in a repository.',
      searchQuery: 'is:issue is:open label:documentation no:assignee',
      linkLabel: 'Browse documentation issues'
    },
    {
      id: 'triage-bug',
      title: 'Reproduce and triage a fresh bug report',
      category: 'testing',
      categoryLabel: 'Testing & triage',
      timeMinutes: 30,
      timeLabel: 'About 30 minutes',
      summary: 'Turn a thin bug report into something maintainers can act on — without writing a line of code.',
      skills: ['testing', 'organising'],
      interests: ['testing'],
      goals: ['quick-win', 'learn', 'help-projects'],
      steps: [
        'Find a recent issue that needs reproduction or more details.',
        'Follow its steps, note your environment and result, and search for obvious duplicates first.',
        'Leave one short comment: what you tried, what happened, and what is still unclear.'
      ],
      goodToKnow: 'If you cannot reproduce it, say so clearly. That is useful information too.',
      searchQuery: 'is:issue is:open label:"needs reproduction" no:assignee',
      linkLabel: 'Find issues needing reproduction'
    },
    {
      id: 'translate-strings',
      title: 'Translate a handful of interface strings',
      category: 'translation',
      categoryLabel: 'Translation',
      timeMinutes: 30,
      timeLabel: 'About 30 minutes',
      summary: 'Help a project speak your language by translating a small, well-defined batch of strings or docs.',
      skills: ['languages', 'writing'],
      interests: ['translation'],
      goals: ['quick-win', 'help-projects', 'confidence'],
      steps: [
        'Look for a translation guide or an open issue asking for a language you know.',
        'Translate a small batch only — keep placeholders, product names, and tone intact.',
        'Ask a fluent speaker or maintainer to review, noting any terms you were unsure about.'
      ],
      goodToKnow: 'Machine translation is a draft, not a finished contribution. Review every string yourself.',
      searchQuery: 'is:issue is:open label:translation no:assignee',
      linkLabel: 'Find translation issues'
    },
    {
      id: 'a11y-audit',
      title: 'Report one specific accessibility barrier',
      category: 'design',
      categoryLabel: 'Design & accessibility',
      timeMinutes: 30,
      timeLabel: 'About 30 minutes',
      summary: 'Use an app or docs site with a keyboard and turn one real blocker into a clear, actionable report.',
      skills: ['design', 'organising'],
      interests: ['design'],
      goals: ['quick-win', 'help-projects', 'learn'],
      steps: [
        'Choose a project you use and try one short flow with only a keyboard or at 200% zoom.',
        'Write down the exact screen, what you pressed, what happened, and what you expected.',
        'Check existing issues first, then open one focused report with those steps.'
      ],
      goodToKnow: 'A specific, respectful report beats a long checklist. If it is already reported, add a useful detail instead.',
      searchQuery: 'is:issue is:open (accessibility OR a11y) no:assignee',
      linkLabel: 'Browse accessibility issues'
    },
    {
      id: 'test-setup',
      title: "Test a setup guide on Windows",
      category: 'testing',
      categoryLabel: 'Testing & documentation',
      timeMinutes: 120,
      timeLabel: 'About 2 hours',
      summary: "Follow a project's install steps exactly as written and report the first place a Windows user gets stuck.",
      skills: ['testing', 'writing'],
      interests: ['testing', 'docs'],
      goals: ['learn', 'help-projects', 'confidence'],
      steps: [
        'Choose a small project with a README or CONTRIBUTING setup section and start from a clean folder.',
        'Follow the steps exactly. When something breaks, record your tool versions, the command, and the error.',
        'Open one focused issue (or a docs PR if you are sure of the fix) with a suggested correction.'
      ],
      goodToKnow: 'This is a real contribution even if you never edit source code. Do not change the project just to make your own run.',
      searchQuery: 'is:issue is:open label:"good first issue" (setup OR install OR windows) no:assignee',
      linkLabel: 'Find setup-related issues'
    },
    {
      id: 'a11y-css-fix',
      title: 'Polish a small accessibility or CSS issue',
      category: 'design',
      categoryLabel: 'Design & code',
      timeMinutes: 120,
      timeLabel: 'About 2 hours',
      summary: 'Make one screen easier to use with a small, reviewable change — a focus ring, contrast fix, or layout repair.',
      skills: ['design', 'code'],
      interests: ['design', 'code'],
      goals: ['confidence', 'help-projects', 'learn'],
      steps: [
        'Pick one unclaimed issue labelled good first issue, accessibility, or CSS in a repo with a CONTRIBUTING guide.',
        'Reproduce the problem, then make the smallest change that fixes it without reformatting unrelated files.',
        'If the change is visual, include before/after screenshots and run any checks the project lists.'
      ],
      goodToKnow: 'Match the project’s existing style. If the fix keeps growing beyond the issue, ask whether to split it.',
      searchQuery: 'is:issue is:open label:"good first issue" (css OR accessibility OR design) no:assignee',
      linkLabel: 'Find small design or CSS issues'
    },
    {
      id: 'usage-example',
      title: 'Write a missing usage example',
      category: 'docs',
      categoryLabel: 'Documentation & code',
      timeMinutes: 120,
      timeLabel: 'About 2 hours',
      summary: 'Show the next person how to use a function, command, or feature by adding one clear, tested example.',
      skills: ['writing', 'code'],
      interests: ['docs', 'code'],
      goals: ['learn', 'help-projects', 'confidence'],
      steps: [
        'Find a small project where one public feature has no example or a confusing one. Read its docs style first.',
        'Write the shortest example that works. Run it, and note the version or setup you used.',
        'Open an issue or PR explaining where the example belongs and what it adds.'
      ],
      goodToKnow: 'A short tested example is better than a long one copied from elsewhere. Credit your sources.',
      searchQuery: 'is:issue is:open label:"good first issue" (example OR documentation OR docs) no:assignee',
      linkLabel: 'Find documentation tasks'
    },
    {
      id: 'add-test',
      title: 'Add a test for a reported bug',
      category: 'testing',
      categoryLabel: 'Testing & code',
      timeMinutes: 240,
      timeLabel: 'A weekend',
      summary: 'Turn a bug report into a small failing test that proves the problem — or confirms it is already fixed.',
      skills: ['testing', 'code'],
      interests: ['testing', 'code'],
      goals: ['learn', 'confidence', 'help-projects'],
      steps: [
        'Pick an open bug with clear steps and a guide explaining how to run tests. Check nobody is already on it.',
        'Run the relevant test suite and add one focused test that reproduces the bug, using nearby tests as a style guide.',
        'If it fails as expected, open a draft PR or issue with the test; if it passes, share that finding.'
      ],
      goodToKnow: 'Check first that maintainers want a test for this bug — some prefer to fix certain bugs directly.',
      searchQuery: 'is:issue is:open label:bug label:"good first issue" no:assignee',
      linkLabel: 'Find bugs marked good first issue'
    }
  ];

  const TIME_BY_VALUE = Object.fromEntries(TIME_OPTIONS.map((option) => [option.value, option]));

  function formatList(items) {
    if (items.length === 0) return '';
    if (items.length === 1) return items[0];
    if (items.length === 2) return items[0] + ' and ' + items[1];
    return items.slice(0, -1).join(', ') + ', and ' + items[items.length - 1];
  }

  function getSearchUrl(recipe) {
    return 'https://github.com/search?q=' + encodeURIComponent(recipe.searchQuery) + '&type=issues';
  }

  /**
   * Keep the app safe if answers arrive incomplete or unexpected.
   * If "unsure" is combined with real skills, the real skills win.
   */
  function normalizeAnswers(input) {
    const source = input && typeof input === 'object' ? input : {};
    const rawSkills = Array.isArray(source.skills) ? source.skills : [];
    const realSkills = rawSkills.filter((skill) => skill in SKILLS && skill !== 'unsure');
    const uniqueSkills = Array.from(new Set(realSkills));

    return {
      skills: uniqueSkills.length > 0 ? uniqueSkills : ['unsure'],
      time: TIME_BY_VALUE[source.time] ? source.time : 120,
      interest: INTERESTS[source.interest] ? source.interest : 'mix',
      goal: GOALS[source.goal] ? source.goal : 'learn'
    };
  }

  /**
   * Scores one recipe against the answers. Returns null when the recipe
   * cannot fit inside the available time.
   */
  function scoreRecipe(recipe, answers) {
    if (recipe.timeMinutes > answers.time) return null;

    let score = 0;

    // Time fit: reward using the available window without leaving too much unused.
    const unusedHours = (answers.time - recipe.timeMinutes) / 60;
    score += 6 - Math.min(3, Math.floor(unusedHours));

    // Interest: direct match matters most; "mix" gives a small nudge.
    if (answers.interest === 'mix') {
      score += 1.5;
    } else if (recipe.interests.includes(answers.interest)) {
      score += 4;
    } else {
      score -= 1.5;
    }

    // Skills: each overlap adds value; a total mismatch still appears as a stretch if needed.
    if (answers.skills.includes('unsure')) {
      score += 1;
    } else {
      const overlap = recipe.skills.filter((skill) => answers.skills.includes(skill));
      score += overlap.length * 3;
      if (overlap.length === 0) score -= 1;
    }

    // Goal: bonus for matching; tiny penalty for mismatch.
    score += recipe.goals.includes(answers.goal) ? 2.5 : -0.5;

    // "Quick win" should favour 30-minute paths even when a longer window is available.
    if (answers.goal === 'quick-win' && recipe.timeMinutes === 30) {
      score += 1.5;
    }

    return score;
  }

  function buildReasons(recipe, answers) {
    const reasons = [];

    if (answers.skills.includes('unsure')) {
      reasons.push('A low-pressure place to start');
    } else {
      const overlap = recipe.skills.filter((skill) => answers.skills.includes(skill));
      if (overlap.length > 0) {
        reasons.push('Plays to your strengths: ' + formatList(overlap.map((skill) => SKILLS[skill].short)));
      } else {
        reasons.push('A gentle stretch: brings in ' + formatList(recipe.skills.map((skill) => SKILLS[skill].short)));
      }
    }

    if (answers.interest !== 'mix' && recipe.interests.includes(answers.interest)) {
      reasons.push('Matches your interest in ' + INTERESTS[answers.interest].reason);
    }

    if (recipe.goals.includes(answers.goal)) {
      reasons.push('Fits your goal: ' + GOALS[answers.goal].reason);
    }

    reasons.push('Fits your ' + TIME_BY_VALUE[answers.time].short);

    return reasons.slice(0, 3);
  }

  function buildNotice(answers, eligibleRecipes) {
    if (answers.interest === 'mix') return null;
    const hasDirectFit = eligibleRecipes.some((recipe) => recipe.interests.includes(answers.interest));
    if (hasDirectFit) return null;

    const timeNoun = answers.time === 30 ? '30-minute' : answers.time === 120 ? '2-hour' : 'weekend';
    return 'No ' + timeNoun + ' path matches ' + INTERESTS[answers.interest].label.toLowerCase() +
      ' directly, so these are the closest fits for now.';
  }

  /**
   * Returns the top three recipes for the given answers.
   * Each match is { recipe, score, reasons }.
   */
  function getMatches(inputAnswers) {
    const answers = normalizeAnswers(inputAnswers);
    const eligible = RECIPES.filter((recipe) => recipe.timeMinutes <= answers.time);

    const ranked = eligible
      .map((recipe, index) => ({
        recipe,
        score: scoreRecipe(recipe, answers),
        index
      }))
      .filter((item) => item.score !== null)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        const aGap = Math.abs(a.recipe.timeMinutes - answers.time);
        const bGap = Math.abs(b.recipe.timeMinutes - answers.time);
        if (aGap !== bGap) return aGap - bGap;
        return a.index - b.index;
      });

    // Prefer variety: never let three results share the same primary category
    // when alternatives exist.
    const picked = [];
    const skipped = [];
    for (const item of ranked) {
      if (picked.length === 3) break;
      const sameCategory = picked.filter((entry) => entry.recipe.category === item.recipe.category).length;
      if (sameCategory >= 2) {
        skipped.push(item);
      } else {
        picked.push(item);
      }
    }
    for (const item of skipped) {
      if (picked.length === 3) break;
      picked.push(item);
    }

    const matches = picked.map((item) => ({
      recipe: item.recipe,
      score: Math.round(item.score * 100) / 100,
      reasons: buildReasons(item.recipe, answers)
    }));

    return {
      answers,
      matches,
      notice: buildNotice(answers, eligible)
    };
  }

  function buildPlanText(result) {
    const lines = ['Two-Hour Contributor — my plan', ''];

    result.matches.forEach((match, index) => {
      lines.push((index + 1) + '. ' + match.recipe.title + ' (' + match.recipe.timeLabel + ')');
      lines.push('   Why it fits: ' + match.reasons.join('. ') + '.');
      match.recipe.steps.forEach((step, stepIndex) => {
        lines.push('   ' + (stepIndex + 1) + '. ' + step);
      });
      lines.push('   Start here: ' + getSearchUrl(match.recipe));
      lines.push('');
    });

    lines.push('Before you post: read CONTRIBUTING, check the issue is unclaimed, and keep the change small.');
    return lines.join('\n');
  }

  const api = {
    SKILLS,
    TIME_OPTIONS,
    TIME_BY_VALUE,
    INTERESTS,
    GOALS,
    CATEGORY_ICONS,
    RECIPES,
    DEFAULT_ANSWERS: { skills: ['unsure'], time: 120, interest: 'mix', goal: 'learn' },
    getMatches,
    getSearchUrl,
    normalizeAnswers,
    buildPlanText
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.TwoHourMatcher = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
