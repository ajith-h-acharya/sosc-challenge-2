import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icons.jsx';
import {
  SKILLS,
  CONFIDENCE,
  TIME_BY_VALUE,
  LANGUAGES,
  PROGRAMMING_LANGUAGES,
  INTERESTS,
  GOALS,
  CATEGORIES,
  STAGES,
  getSearchUrl,
  timeLabelFor
} from '../lib/matcher.js';
import { countPlanDone } from '../lib/plan.js';

function programmingLabels(answers) {
  return answers.programmingLanguages.map((code) => PROGRAMMING_LANGUAGES[code].label);
}

function buildSummary(answers) {
  const skills = answers.skills.map((skill) => SKILLS[skill].short).join(', ');
  const languages = answers.languages.map((code) => LANGUAGES[code].label).join(' + ');
  const codeLanguages = programmingLabels(answers);
  return (
    [
      skills,
      CONFIDENCE[answers.confidence].short,
      TIME_BY_VALUE[answers.time].label.toLowerCase(),
      languages,
      codeLanguages.length > 0 ? codeLanguages.join(' + ') : 'any programming language',
      INTERESTS[answers.interest].reason,
      GOALS[answers.goal].reason
    ].join(' · ') + '.'
  );
}

function ResultCard({ match, index, answers, saved, checks, onToggleSave, onOpenPlan }) {
  const recipe = match.recipe;
  const category = CATEGORIES[recipe.category];
  const stage = STAGES[recipe.stage];
  const total = recipe.firstHourPlan.length;
  const done = countPlanDone(checks, total);
  const url = getSearchUrl(recipe, answers);

  return (
    <article className="result-card" style={{ '--i': index }}>
      <div className="result-top">
        <div className="result-chips">
          <span className="chip chip-category">
            <Icon name={category.icon} />
            {category.label}
          </span>
          <span className="chip chip-time">
            <Icon name="clock" />
            {timeLabelFor(recipe.timeMinutes)}
          </span>
        </div>
        <span className="chip chip-stage">{stage.label}</span>
      </div>

      <h3 className="result-title">{recipe.title}</h3>
      <p className="result-summary">{recipe.summary}</p>

      <div className="result-why">
        <p className="result-label">
          <Icon name="sparkles" />
          Why it fits you
        </p>
        <ul>
          {match.reasons.map((reason) => (
            <li key={reason}>
              <Icon name="check" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="result-label result-label-steps">Your first steps</p>
      <ol className="result-steps">
        {recipe.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <p className="result-know">
        <strong>Good to know:</strong> {recipe.goodToKnow}
      </p>

      <div className="result-foot">
        <div className="result-actions">
          <button
            type="button"
            className="result-link result-plan-btn"
            onClick={() => onOpenPlan(recipe.id)}
            aria-label={'Open the first-hour plan for ' + recipe.title}
          >
            <span>Open first-hour plan</span>
            <Icon name="arrow-right" />
          </button>
          <button
            type="button"
            className="save-btn"
            aria-pressed={saved}
            onClick={() => onToggleSave(recipe.id)}
            aria-label={
              saved
                ? 'Remove ' + recipe.title + ' from saved paths'
                : 'Save ' + recipe.title + ' to your shortlist'
            }
          >
            <Icon name="bookmark" />
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
        <a
          className="result-search-link"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={recipe.linkLabel + ' (opens in a new tab)'}
        >
          {recipe.linkLabel}
          <Icon name="external" className="icon-inline" />
        </a>
        {done > 0 && (
          <p className="result-progress">
            {done === total
              ? 'All ' + total + ' plan steps done.'
              : 'Plan progress: ' + done + ' of ' + total + ' done'}
          </p>
        )}
      </div>
    </article>
  );
}

export function Results({
  result,
  savedRecipeIds,
  planChecks,
  copyState,
  fallbackText,
  onToggleSave,
  onOpenPlan,
  onCopyPlan,
  onCloseFallback,
  sectionRef,
  titleRef
}) {
  const [animate, setAnimate] = useState(true);
  const fallbackRef = useRef(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setAnimate(false), 750);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (fallbackText !== null && fallbackRef.current) {
      fallbackRef.current.focus();
      fallbackRef.current.select();
    }
  }, [fallbackText]);

  const answers = result.answers;
  const copied = copyState === 'copied';
  const codeLabels = programmingLabels(answers);
  const filterText = codeLabels.length > 0 ? codeLabels.join(' or ') : 'any programming language';

  return (
    <section
      className="results-section"
      id="results"
      ref={sectionRef}
      aria-labelledby="results-title"
    >
      <div className="wrap">
        <div className="results-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              Your matches
            </p>
            <h2 id="results-title" ref={titleRef} tabIndex={-1}>
              {TIME_BY_VALUE[answers.time].resultsTitle}
            </h2>
            <p className="results-sub">Based on: {buildSummary(answers)}</p>
            <p className="results-filter">
              <Icon name="code" />
              <span>
                GitHub search links are filtered to repositories in{' '}
                <strong>{filterText}</strong>.
              </span>
            </p>
          </div>
          <div className="results-actions">
            <button
              type="button"
              className={'btn btn-secondary' + (copied ? ' is-copied' : '')}
              onClick={onCopyPlan}
            >
              <Icon name={copied ? 'check' : 'copy'} />
              <span>{copied ? 'Copied!' : 'Copy my plan'}</span>
            </button>
            <span className="visually-hidden" role="status" aria-live="polite">
              {copied ? 'Plan copied to clipboard.' : ''}
            </span>
          </div>
        </div>

        {result.notice && (
          <p className="results-notice" role="note">
            {result.notice}
          </p>
        )}

        <div className={'results-grid' + (animate ? '' : ' no-animation')}>
          {result.matches.map((match, index) => (
            <ResultCard
              key={match.recipe.id}
              match={match}
              index={index}
              answers={answers}
              saved={savedRecipeIds.includes(match.recipe.id)}
              checks={planChecks[match.recipe.id]}
              onToggleSave={onToggleSave}
              onOpenPlan={onOpenPlan}
            />
          ))}
        </div>

        {fallbackText !== null && (
          <div className="plan-fallback" role="region" aria-label="Copy my plan manually">
            <div className="plan-fallback-head">
              <p>
                <strong>Clipboard is blocked here.</strong> Select the text below and press{' '}
                <kbd>Ctrl</kbd> + <kbd>C</kbd> (or <kbd>⌘</kbd> + <kbd>C</kbd> on a Mac) to copy it.
              </p>
              <button type="button" className="text-link plan-fallback-close" onClick={onCloseFallback}>
                Close
              </button>
            </div>
            <textarea
              className="plan-text"
              readOnly
              ref={fallbackRef}
              value={fallbackText}
              aria-label="Your three-path plan text"
              onFocus={(event) => event.target.select()}
            />
          </div>
        )}

        <div className="before-you-post">
          <span className="before-icon" aria-hidden="true">
            <Icon name="shield-check" />
          </span>
          <div>
            <h3>Before you post, read the room.</h3>
            <p>
              Skim the project&rsquo;s <strong>CONTRIBUTING guide</strong>, check the issue is still
              unclaimed, and keep your first change small.{' '}
              <strong>Two-Hour Contributor does not claim issues for you</strong> — these search
              links open GitHub in a new tab so you can check the latest state yourself.
            </p>
          </div>
        </div>

        <p className="results-footnote">
          Matches come from fixed rules and the curated recipe library — AI never picks or changes
          them. The programming-language choices only filter the GitHub search links, not the
          recipes. Your answers, saved paths, and checklist ticks are stored only in this browser.
        </p>
      </div>
    </section>
  );
}
