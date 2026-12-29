import { Icon } from './Icons.jsx';
import { STAGES, timeLabelFor } from '../lib/options.js';
import { getRecipeById } from '../lib/matcher.js';

const RUNGS = [
  {
    stage: 1,
    ids: ['docs-link', 'triage-bug', 'a11y-audit', 'translate-strings']
  },
  {
    stage: 2,
    ids: ['docs-clarify', 'usage-example', 'stale-issue-check', 'test-setup', 'translate-docs']
  },
  {
    stage: 3,
    ids: ['a11y-css-fix', 'add-test', 'small-bug-fix']
  }
];

export function Ladder({ onOpenPlan, matchedIds }) {
  return (
    <section className="ladder-section" id="ladder" aria-labelledby="ladder-title">
      <div className="wrap">
        <div className="section-heading">
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            Skill-building ladder
          </p>
          <h2 id="ladder-title">From a first docs fix to a small code change.</h2>
          <p>
            You do not have to climb in order — the ladder is a map, not a rule. Each plan suggests a
            next step when you are ready, and every rung is a real, useful contribution on its own.
          </p>
        </div>

        <div className="ladder-grid">
          {RUNGS.map((rung) => {
            const stage = STAGES[rung.stage];
            return (
              <article className="ladder-rung" key={rung.stage}>
                <div className="ladder-rung-top">
                  <span className="ladder-rung-num">{stage.rung}</span>
                  <span className="ladder-rung-stage">{stage.label}</span>
                </div>
                <h3>{stage.description}</h3>
                <ul className="ladder-list">
                  {rung.ids.map((id) => {
                    const recipe = getRecipeById(id);
                    if (!recipe) return null;
                    const matched = matchedIds.has(id);
                    return (
                      <li className="ladder-item" key={id}>
                        <button
                          type="button"
                          className="ladder-link"
                          onClick={() => onOpenPlan(id)}
                          aria-label={'Open the first-hour plan for ' + recipe.title}
                        >
                          {recipe.title}
                        </button>
                        <span className="ladder-item-time">
                          {timeLabelFor(recipe.timeMinutes)}
                          {matched && <span className="ladder-fit">Suggested for you</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </article>
            );
          })}
        </div>

        <p className="ladder-foot">
          <Icon name="sparkles" />
          Open any rung to see its built-in first-hour plan. Next-step suggestions appear at the
          bottom of each plan.
        </p>
      </div>
    </section>
  );
}
