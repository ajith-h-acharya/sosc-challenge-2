/*
 * Two-Hour Contributor — browser interface.
 * The data and matching rules live in matcher.js (window.TwoHourMatcher).
 */
(function () {
  'use strict';

  const M = window.TwoHourMatcher;
  if (!M) {
    console.error('Two-Hour Contributor: matcher.js failed to load.');
    return;
  }

  const form = document.getElementById('quiz-form');
  const findButton = document.getElementById('find-button');
  const skillsOptionsEl = document.getElementById('skills-options');
  const timeOptionsEl = document.getElementById('time-options');
  const interestOptionsEl = document.getElementById('interest-options');
  const goalOptionsEl = document.getElementById('goal-options');

  const resultsSection = document.getElementById('results');
  const resultsTitle = document.getElementById('results-title');
  const resultsSummary = document.getElementById('results-summary');
  const resultsNotice = document.getElementById('results-notice');
  const resultsGrid = document.getElementById('results-grid');
  const resultsStatus = document.getElementById('results-status');
  const copyPlanButton = document.getElementById('copy-plan-button');
  const planFallback = document.getElementById('plan-fallback');
  const planText = document.getElementById('plan-text');
  const closePlanFallback = document.getElementById('close-plan-fallback');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const GOAL_ICONS = {
    'quick-win': 'bolt',
    learn: 'book',
    'help-projects': 'heart',
    confidence: 'trend'
  };

  const RESULTS_TITLES = {
    30: 'Your 30-minute starting points',
    120: 'Your 2-hour starting points',
    240: 'Your weekend starting points'
  };

  const state = {
    skills: M.DEFAULT_ANSWERS.skills.slice(),
    time: M.DEFAULT_ANSWERS.time,
    interest: M.DEFAULT_ANSWERS.interest,
    goal: M.DEFAULT_ANSWERS.goal
  };

  let hasResults = false;
  let lastResult = null;
  let copyResetTimer = null;

  function icon(name) {
    return '<svg class="icon" aria-hidden="true"><use href="#icon-' + name + '"></use></svg>';
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function optionMarkup(options) {
    return options.map((option) => {
      const inputType = option.type;
      const checked = option.checked ? ' checked' : '';
      const extraClass = option.extraClass ? ' ' + option.extraClass : '';
      const tick = inputType === 'checkbox' || inputType === 'radio'
        ? '<span class="option-tick" aria-hidden="true">' + icon('check') + '</span>'
        : '';

      return '<label class="option' + extraClass + '">' +
        '<input type="' + inputType + '" name="' + option.name + '" value="' + escapeHtml(option.value) + '"' + checked + '>' +
        '<span class="option-body">' +
          '<span class="option-icon">' + icon(option.icon) + '</span>' +
          '<span class="option-copy">' +
            '<span class="option-title">' + escapeHtml(option.title) + '</span>' +
            '<span class="option-hint">' + escapeHtml(option.hint) + '</span>' +
          '</span>' +
          tick +
        '</span>' +
      '</label>';
    }).join('');
  }

  function renderChoices() {
    skillsOptionsEl.innerHTML = optionMarkup(Object.entries(M.SKILLS).map(([value, meta]) => ({
      type: 'checkbox',
      name: 'skills',
      value: value,
      checked: state.skills.includes(value),
      extraClass: value === 'unsure' ? 'option--unsure' : '',
      icon: meta.icon,
      title: meta.label,
      hint: meta.hint
    })));

    timeOptionsEl.innerHTML = optionMarkup(M.TIME_OPTIONS.map((option) => ({
      type: 'radio',
      name: 'time',
      value: option.value,
      checked: state.time === option.value,
      icon: 'clock',
      title: option.label,
      hint: option.hint
    })));

    interestOptionsEl.innerHTML = optionMarkup(Object.entries(M.INTERESTS).map(([value, meta]) => ({
      type: 'radio',
      name: 'interest',
      value: value,
      checked: state.interest === value,
      icon: meta.icon,
      title: meta.label,
      hint: meta.hint
    })));

    goalOptionsEl.innerHTML = optionMarkup(Object.entries(M.GOALS).map(([value, meta]) => ({
      type: 'radio',
      name: 'goal',
      value: value,
      checked: state.goal === value,
      icon: GOAL_ICONS[value] || 'sparkles',
      title: meta.label,
      hint: meta.hint
    })));
  }

  function setCopyButton(label, iconName, copied) {
    copyPlanButton.innerHTML = icon(iconName) + '<span>' + escapeHtml(label) + '</span>';
    copyPlanButton.classList.toggle('is-copied', Boolean(copied));
  }

  function resetCopyButton() {
    window.clearTimeout(copyResetTimer);
    copyResetTimer = null;
    setCopyButton('Copy my plan', 'copy', false);
  }

  function hidePlanFallback() {
    planFallback.hidden = true;
    planText.value = '';
  }

  function showPlanFallback(text) {
    planText.value = text;
    planFallback.hidden = false;
    planText.focus();
    planText.select();
  }

  function cardMarkup(match, index) {
    const recipe = match.recipe;
    const categoryIcon = M.CATEGORY_ICONS[recipe.category] || 'sparkles';
    const reasons = match.reasons.map((reason) =>
      '<li>' + icon('check') + '<span>' + escapeHtml(reason) + '</span></li>'
    ).join('');
    const steps = recipe.steps.map((step) => '<li>' + escapeHtml(step) + '</li>').join('');
    const url = M.getSearchUrl(recipe);

    return '<article class="result-card" style="--i:' + index + '">' +
      '<div class="result-top">' +
        '<span class="chip chip-category">' + icon(categoryIcon) + escapeHtml(recipe.categoryLabel) + '</span>' +
        '<span class="chip chip-time">' + icon('clock') + escapeHtml(recipe.timeLabel) + '</span>' +
      '</div>' +
      '<h3 class="result-title">' + escapeHtml(recipe.title) + '</h3>' +
      '<p class="result-summary">' + escapeHtml(recipe.summary) + '</p>' +
      '<div class="result-why">' +
        '<p class="result-label">' + icon('sparkles') + 'Why it fits you</p>' +
        '<ul>' + reasons + '</ul>' +
      '</div>' +
      '<p class="result-label result-label-steps">Your first steps</p>' +
      '<ol class="result-steps">' + steps + '</ol>' +
      '<p class="result-know"><strong>Good to know:</strong> ' + escapeHtml(recipe.goodToKnow) + '</p>' +
      '<div class="result-foot">' +
        '<a class="result-link" href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + escapeHtml(recipe.linkLabel) + ' (opens in a new tab)">' +
          '<span>' + escapeHtml(recipe.linkLabel) + '</span>' + icon('arrow-right') +
        '</a>' +
      '</div>' +
    '</article>';
  }

  function renderResults(result, animate) {
    const answers = result.answers;
    const skillLabels = answers.skills.map((skill) => M.SKILLS[skill].label.toLowerCase());

    resultsTitle.textContent = RESULTS_TITLES[answers.time] || 'Your starting points';
    resultsSummary.textContent = 'Based on: ' +
      skillLabels.join(', ') + ' · ' +
      M.TIME_BY_VALUE[answers.time].label.toLowerCase() + ' · ' +
      M.INTERESTS[answers.interest].label.toLowerCase() + ' · ' +
      M.GOALS[answers.goal].label.toLowerCase() + '.';

    if (result.notice) {
      resultsNotice.textContent = result.notice;
      resultsNotice.hidden = false;
    } else {
      resultsNotice.textContent = '';
      resultsNotice.hidden = true;
    }

    resultsGrid.innerHTML = result.matches.map(cardMarkup).join('');
    resultsGrid.classList.toggle('no-animation', !animate);
    hidePlanFallback();
    resetCopyButton();
  }

  function updateResults(animate) {
    lastResult = M.getMatches({
      skills: state.skills.slice(),
      time: state.time,
      interest: state.interest,
      goal: state.goal
    });
    renderResults(lastResult, animate);
  }

  function showResults() {
    updateResults(true);
    if (!hasResults) {
      hasResults = true;
      resultsSection.hidden = false;
      resultsStatus.textContent = 'Your three starting points are ready.';
    }

    window.requestAnimationFrame(() => {
      resultsTitle.focus({ preventScroll: true });
      resultsSection.scrollIntoView({
        behavior: reducedMotion.matches ? 'auto' : 'smooth',
        block: 'start'
      });
    });
  }

  function readCheckedSkills() {
    return Array.from(form.querySelectorAll('input[name="skills"]:checked')).map((input) => input.value);
  }

  function handleSkillsChange(changedInput) {
    const inputs = Array.from(form.querySelectorAll('input[name="skills"]'));

    if (changedInput.value === 'unsure' && changedInput.checked) {
      inputs.forEach((input) => {
        if (input.value !== 'unsure') input.checked = false;
      });
    } else if (changedInput.value !== 'unsure' && changedInput.checked) {
      const unsure = inputs.find((input) => input.value === 'unsure');
      if (unsure) unsure.checked = false;
    }

    let checked = readCheckedSkills();
    if (checked.length === 0) {
      const unsure = inputs.find((input) => input.value === 'unsure');
      if (unsure) unsure.checked = true;
      checked = ['unsure'];
    }

    state.skills = checked;
  }

  function handleFormChange(event) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;

    if (target.name === 'skills') {
      handleSkillsChange(target);
    } else if (target.name === 'time') {
      state.time = Number(target.value);
    } else if (target.name === 'interest') {
      state.interest = target.value;
    } else if (target.name === 'goal') {
      state.goal = target.value;
    } else {
      return;
    }

    if (hasResults) {
      updateResults(false);
      resultsStatus.textContent = 'Matches updated for your new answers.';
    }
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        // Fall through to the older clipboard method below.
      }
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();

    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (error) {
      copied = false;
    }
    textarea.remove();
    return copied;
  }

  async function handleCopyPlan() {
    if (!lastResult) return;

    const planTextValue = M.buildPlanText(lastResult);
    const copied = await copyText(planTextValue);
    window.clearTimeout(copyResetTimer);
    copyResetTimer = null;

    if (copied) {
      hidePlanFallback();
      setCopyButton('Copied to clipboard', 'check', true);
      resultsStatus.textContent = 'Your plan was copied to the clipboard.';
      copyResetTimer = window.setTimeout(resetCopyButton, 2400);
    } else {
      resetCopyButton();
      showPlanFallback(planTextValue);
      resultsStatus.textContent = 'Clipboard access is blocked here. Your plan is selected on the page so you can copy it manually.';
    }
  }

  closePlanFallback.addEventListener('click', () => {
    hidePlanFallback();
    copyPlanButton.focus();
    resultsStatus.textContent = 'Plan text hidden.';
  });

  findButton.addEventListener('click', showResults);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    showResults();
  });

  form.addEventListener('change', handleFormChange);
  copyPlanButton.addEventListener('click', handleCopyPlan);

  renderChoices();
})();
