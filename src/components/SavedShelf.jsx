import { Icon } from './Icons.jsx';
import { CATEGORIES, timeLabelFor } from '../lib/options.js';
import { countPlanDone } from '../lib/plan.js';

export function SavedShelf({ recipes, planChecks, onOpenPlan, onRemove, onReset }) {
  return (
    <section className="saved-section" id="saved" aria-labelledby="saved-title">
      <div className="wrap">
        <div className="saved-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              Your shortlist
            </p>
            <h2 id="saved-title">Saved paths</h2>
            <p className="saved-sub">
              Kept in this browser only. Checklist ticks stay with each path, so you can come back
              later.
            </p>
          </div>
          <button type="button" className="saved-reset" onClick={onReset}>
            Reset saved progress
          </button>
        </div>

        <ul className="saved-grid">
          {recipes.map((recipe) => {
            const total = recipe.firstHourPlan.length;
            const done = countPlanDone(planChecks[recipe.id], total);
            const category = CATEGORIES[recipe.category];
            return (
              <li className="saved-card" key={recipe.id}>
                <div className="saved-top">
                  <span className="chip chip-category">
                    <Icon name={category.icon} />
                    {category.label}
                  </span>
                  <span className="chip chip-time">
                    <Icon name="clock" />
                    {timeLabelFor(recipe.timeMinutes)}
                  </span>
                </div>
                <h3 className="saved-title">{recipe.title}</h3>
                <p className="saved-progress">
                  {done === total && total > 0
                    ? 'All ' + total + ' plan steps done — nice work.'
                    : 'Plan progress: ' + done + ' of ' + total + ' done'}
                </p>
                <div className="saved-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => onOpenPlan(recipe.id)}
                  >
                    Open plan
                    <Icon name="arrow-right" />
                  </button>
                  <button
                    type="button"
                    className="saved-remove"
                    onClick={() => onRemove(recipe.id)}
                    aria-label={'Remove ' + recipe.title + ' from saved paths'}
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
