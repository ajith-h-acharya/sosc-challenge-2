import { Icon } from './Icons.jsx';
import {
  SKILLS,
  CONFIDENCE,
  TIME_OPTIONS,
  LANGUAGES,
  PROGRAMMING_LANGUAGES,
  INTERESTS,
  GOALS,
  hasNonEnglish
} from '../lib/matcher.js';

function OptionCard({ type, name, value, checked, onChange, icon, title, hint, extraClass = '', wide = false }) {
  return (
    <label className={'option' + (extraClass ? ' ' + extraClass : '') + (wide ? ' option--wide' : '')}>
      <input type={type} name={name} value={value} checked={checked} onChange={() => onChange(value)} />
      <span className="option-body">
        <span className="option-icon">
          <Icon name={icon} />
        </span>
        <span className="option-copy">
          <span className="option-title">{title}</span>
          <span className="option-hint">{hint}</span>
        </span>
        <span className="option-tick" aria-hidden="true">
          <Icon name="check" />
        </span>
      </span>
    </label>
  );
}

export function Quiz({ answers, hasResults, onAnswersChange, onFindPaths, statusMessage }) {
  function toggleSkill(value) {
    if (value === 'unsure') {
      onAnswersChange({ ...answers, skills: ['unsure'] });
      return;
    }

    const active = new Set(answers.skills.filter((skill) => skill !== 'unsure'));
    if (active.has(value)) active.delete(value);
    else active.add(value);

    if (active.size === 0) {
      onAnswersChange({ ...answers, skills: ['unsure'] });
      return;
    }

    const ordered = Object.keys(SKILLS).filter((skill) => skill !== 'unsure' && active.has(skill));
    onAnswersChange({ ...answers, skills: ordered });
  }

  function toggleLanguage(code) {
    const has = answers.languages.includes(code);
    // Keep at least one language selected so the answer stays meaningful.
    if (has && answers.languages.length === 1) return;

    const next = new Set(answers.languages);
    if (has) next.delete(code);
    else next.add(code);

    const ordered = Object.keys(LANGUAGES).filter((language) => next.has(language));
    onAnswersChange({ ...answers, languages: ordered.length > 0 ? ordered : ['english'] });
  }

  function toggleProgrammingLanguage(code) {
    const next = new Set(answers.programmingLanguages);
    if (next.has(code)) next.delete(code);
    else next.add(code);

    const ordered = Object.keys(PROGRAMMING_LANGUAGES).filter((language) => next.has(language));
    onAnswersChange({ ...answers, programmingLanguages: ordered });
  }

  const translationNeedsLanguage = answers.interest === 'translation' && !hasNonEnglish(answers.languages);

  return (
    <section className="quiz-section" id="quiz" aria-labelledby="quiz-title">
      <div className="wrap">
        <div className="section-heading">
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            Seven quick questions
          </p>
          <h2 id="quiz-title">Tell us what fits your life right now.</h2>
          <p>
            There are no wrong answers, and nothing leaves this browser. Every choice updates your
            three starting points instantly once they are shown.
          </p>
        </div>

        <div className="quiz-card">
          <fieldset className="question">
            <legend>
              <span className="q-number">01</span>
              <span className="q-title">What can you offer right now?</span>
              <span className="q-note">Pick any that fit</span>
            </legend>
            <div className="option-grid option-grid-skills">
              {Object.entries(SKILLS).map(([value, meta]) => (
                <OptionCard
                  key={value}
                  type="checkbox"
                  name="skills"
                  value={value}
                  checked={answers.skills.includes(value)}
                  onChange={toggleSkill}
                  icon={meta.icon}
                  title={meta.label}
                  hint={meta.hint}
                  extraClass={value === 'unsure' ? 'option--unsure' : ''}
                />
              ))}
            </div>
          </fieldset>

          <fieldset className="question">
            <legend>
              <span className="q-number">02</span>
              <span className="q-title">How much open-source experience do you have?</span>
              <span className="q-note">No wrong answer</span>
            </legend>
            <div className="option-grid option-grid-three">
              {Object.entries(CONFIDENCE).map(([value, meta]) => (
                <OptionCard
                  key={value}
                  type="radio"
                  name="confidence"
                  value={value}
                  checked={answers.confidence === value}
                  onChange={(nextValue) => onAnswersChange({ ...answers, confidence: nextValue })}
                  icon={meta.icon}
                  title={meta.label}
                  hint={meta.hint}
                />
              ))}
            </div>
          </fieldset>

          <fieldset className="question">
            <legend>
              <span className="q-number">03</span>
              <span className="q-title">How much time do you have to give?</span>
              <span className="q-note">Pick one</span>
            </legend>
            <div className="option-grid option-grid-three">
              {TIME_OPTIONS.map((option) => (
                <OptionCard
                  key={option.value}
                  type="radio"
                  name="time"
                  value={option.value}
                  checked={answers.time === option.value}
                  onChange={(nextValue) => onAnswersChange({ ...answers, time: nextValue })}
                  icon="clock"
                  title={option.label}
                  hint={option.hint}
                />
              ))}
            </div>
          </fieldset>

          <fieldset className="question">
            <legend>
              <span className="q-number">04</span>
              <span className="q-title">Which human languages do you read or write?</span>
              <span className="q-note">Pick all that apply · not programming languages</span>
            </legend>
            <div className="lang-grid">
              {Object.entries(LANGUAGES).map(([code, meta]) => {
                const checked = answers.languages.includes(code);
                return (
                  <label className="lang-pill" key={code}>
                    <input
                      type="checkbox"
                      name="languages"
                      value={code}
                      checked={checked}
                      onChange={() => toggleLanguage(code)}
                    />
                    <span className="lang-pill-body">
                      <Icon name="check" />
                      {meta.label}
                    </span>
                  </label>
                );
              })}
            </div>
            <p className="q-help">
              Spoken and written human languages only — not programming languages. English is
              selected by default; keep at least one selected. Add another language you can write
              comfortably to unlock translation paths.
            </p>
            {translationNeedsLanguage && (
              <p className="q-inline-note" role="status">
                Translation recipes need at least one human language other than English — add one
                above or pick another interest.
              </p>
            )}
          </fieldset>

          <fieldset className="question">
            <legend>
              <span className="q-number">05</span>
              <span className="q-title">Which programming languages can you work in?</span>
              <span className="q-note">Pick any · optional</span>
            </legend>
            <div className="lang-grid">
              {Object.entries(PROGRAMMING_LANGUAGES).map(([code, meta]) => {
                const checked = answers.programmingLanguages.includes(code);
                return (
                  <label className="lang-pill" key={code}>
                    <input
                      type="checkbox"
                      name="programmingLanguages"
                      value={code}
                      checked={checked}
                      onChange={() => toggleProgrammingLanguage(code)}
                    />
                    <span className="lang-pill-body">
                      <Icon name="check" />
                      {meta.label}
                    </span>
                  </label>
                );
              })}
            </div>
            <p className="q-help">
              These filter your GitHub search links to repositories written in the languages you
              pick (any one of them counts). Leave all unselected to search every language. This
              does not change your three matches.
            </p>
          </fieldset>

          <fieldset className="question">
            <legend>
              <span className="q-number">06</span>
              <span className="q-title">What would you like to work on?</span>
              <span className="q-note">Pick one</span>
            </legend>
            <div className="option-grid option-grid-interest">
              {Object.entries(INTERESTS).map(([value, meta]) => (
                <OptionCard
                  key={value}
                  type="radio"
                  name="interest"
                  value={value}
                  checked={answers.interest === value}
                  onChange={(nextValue) => onAnswersChange({ ...answers, interest: nextValue })}
                  icon={meta.icon}
                  title={meta.label}
                  hint={meta.hint}
                  wide={value === 'mix'}
                />
              ))}
            </div>
          </fieldset>

          <fieldset className="question">
            <legend>
              <span className="q-number">07</span>
              <span className="q-title">What do you want to get out of it?</span>
              <span className="q-note">Pick one</span>
            </legend>
            <div className="option-grid option-grid-two">
              {Object.entries(GOALS).map(([value, meta]) => (
                <OptionCard
                  key={value}
                  type="radio"
                  name="goal"
                  value={value}
                  checked={answers.goal === value}
                  onChange={(nextValue) => onAnswersChange({ ...answers, goal: nextValue })}
                  icon={meta.icon}
                  title={meta.label}
                  hint={meta.hint}
                />
              ))}
            </div>
          </fieldset>

          <div className="quiz-actions">
            <button type="button" className="btn btn-primary btn-large" onClick={onFindPaths}>
              {hasResults ? 'Show my three paths' : 'Find my three paths'}
              <Icon name="arrow-right" />
            </button>
            <p className="quiz-footnote">
              <Icon name="lock" />
              <span>
                Rules choose your matches, not AI. Answers stay in this browser and are used only
                when you ask for AI help.
              </span>
            </p>
            <p className="visually-hidden" role="status" aria-live="polite">
              {statusMessage}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
