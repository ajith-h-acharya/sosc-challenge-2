import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icons.jsx';
import { CATEGORIES, STAGES, timeLabelFor } from '../lib/options.js';
import { getRecipeById, getSearchUrl } from '../lib/matcher.js';
import {
  countPlanDone,
  getTermsForRecipe,
  buildStaticPlan,
  buildRecipePlanText
} from '../lib/plan.js';
import { buildAiMessages } from '../lib/prompt.js';
import { requestProxyPlan, requestByokPlan } from '../lib/ai.js';
import { copyText } from '../lib/clipboard.js';

export const AI_PRESETS = [
  {
    id: 'openai',
    label: 'OpenAI',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o-mini'
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'openai/gpt-4o-mini'
  },
  {
    id: 'groq',
    label: 'Groq',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'llama-3.3-70b-versatile'
  },
  {
    id: 'ollama',
    label: 'Ollama (local, no key needed — any placeholder key works)',
    endpoint: 'http://localhost:11434/v1/chat/completions',
    model: 'llama3.2'
  },
  {
    id: 'custom',
    label: 'Custom endpoint',
    endpoint: '',
    model: ''
  }
];

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

export function PlanModal({
  recipe,
  answers,
  reasons = [],
  planChecks = {},
  aiSettings,
  onAiSettingsChange,
  onToggleCheck,
  onClose,
  onSelectRecipe
}) {
  const dialogRef = useRef(null);
  const backdropRef = useRef(null);
  const closeButtonRef = useRef(null);
  const fallbackRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fallbackText, setFallbackText] = useState(null);
  const [copyStatus, setCopyStatus] = useState('');

  const requestIdRef = useRef(0);
  const copyTimerRef = useRef(null);
  const backdropMouseDownRef = useRef(false);

  // Focus trap, Escape to close, background scroll lock, and focus restore.
  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (closeButtonRef.current) closeButtonRef.current.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;

      const root = dialogRef.current;
      if (!root) return;
      const focusables = Array.from(root.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        (element) => element.getClientRects().length > 0
      );
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !root.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !root.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      document.body.style.overflow = previousOverflow;
      if (previousFocus && typeof previousFocus.focus === 'function' && document.contains(previousFocus)) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  // Stop any in-flight request or pending copy timer when the modal closes.
  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (fallbackText !== null && fallbackRef.current) {
      fallbackRef.current.focus();
      fallbackRef.current.select();
    }
  }, [fallbackText]);

  const staticPlan = buildStaticPlan(recipe, answers);
  const currentPlan = aiResult ? aiResult.plan : staticPlan.plan;
  const currentTerms = aiResult ? aiResult.terms : staticPlan.terms;
  const checks = Array.isArray(planChecks[recipe.id]) ? planChecks[recipe.id] : [];
  const totalCount = currentPlan.length;
  const doneCount = countPlanDone(checks, totalCount);
  const progressPercent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const nextRecipe = recipe.nextRecipeId ? getRecipeById(recipe.nextRecipeId) : null;
  const category = CATEGORIES[recipe.category];
  const stage = STAGES[recipe.stage];
  const hasKey = Boolean(aiSettings.apiKey && aiSettings.apiKey.trim());

  function updateSettings(patch) {
    onAiSettingsChange({ ...aiSettings, ...patch });
  }

  function handlePresetChange(event) {
    const preset = AI_PRESETS.find((item) => item.id === event.target.value);
    if (!preset) return;
    if (preset.id === 'custom') {
      updateSettings({ presetId: 'custom' });
      return;
    }
    updateSettings({ presetId: preset.id, endpoint: preset.endpoint, model: preset.model });
  }

  function clearCopyUi() {
    window.clearTimeout(copyTimerRef.current);
    setCopied(false);
    setFallbackText(null);
    setCopyStatus('');
  }

  function handleUseBuiltIn() {
    requestIdRef.current += 1;
    setAiLoading(false);
    setAiResult(null);
    setAiError(null);
    clearCopyUi();
  }

  async function handlePersonalise() {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setAiLoading(true);
    setAiError(null);

    try {
      let result;
      if (hasKey) {
        const messages = buildAiMessages(recipe, answers, getTermsForRecipe(recipe));
        result = await requestByokPlan({
          endpoint: aiSettings.endpoint,
          model: aiSettings.model,
          apiKey: aiSettings.apiKey,
          messages
        });
      } else {
        result = await requestProxyPlan({ recipeId: recipe.id, answers });
      }

      if (requestIdRef.current !== requestId) return;
      setAiResult({ plan: result.plan, terms: result.terms });
      setCopied(false);
      setFallbackText(null);
      setCopyStatus('');
    } catch (error) {
      if (requestIdRef.current !== requestId) return;
      setAiError(
        error && error.message
          ? error.message
          : 'The AI request did not work. The built-in plan is still ready.'
      );
      if (error && error.code === 'PROXY_UNAVAILABLE') setShowSettings(true);
    } finally {
      if (requestIdRef.current === requestId) setAiLoading(false);
    }
  }

  async function handleCopy() {
    const text = buildRecipePlanText({
      recipe,
      answers,
      plan: currentPlan,
      terms: currentTerms,
      reasons
    });
    const ok = await copyText(text);
    window.clearTimeout(copyTimerRef.current);

    if (ok) {
      setFallbackText(null);
      setCopied(true);
      setCopyStatus('Plan copied to clipboard.');
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    } else {
      setCopied(false);
      setFallbackText(text);
      setCopyStatus('Clipboard is blocked here. Select the text below and copy it manually.');
    }
  }

  return (
    <div
      className="modal-backdrop"
      ref={backdropRef}
      onMouseDown={(event) => {
        backdropMouseDownRef.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (backdropMouseDownRef.current && event.target === event.currentTarget) {
          onCloseRef.current();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <div
        className="plan-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-modal-title"
        aria-describedby="plan-modal-desc"
        ref={dialogRef}
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              First-hour plan
            </p>
            <h2 className="modal-title" id="plan-modal-title">
              {recipe.title}
            </h2>
          </div>
          <button
            type="button"
            className="modal-close"
            ref={closeButtonRef}
            onClick={() => onCloseRef.current()}
            aria-label="Close plan"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="plan-meta">
          <span className="chip chip-category">
            <Icon name={category.icon} />
            {category.label}
          </span>
          <span className="chip chip-time">
            <Icon name="clock" />
            {timeLabelFor(recipe.timeMinutes)}
          </span>
          <span className="chip chip-stage">
            {stage.rung} · {stage.label}
          </span>
        </div>

        <p className="plan-summary" id="plan-modal-desc">
          {recipe.summary}
        </p>
        {!aiResult && <p className="plan-note">{staticPlan.note}</p>}

        <div className="ai-bar">
          <div className="ai-bar-copy">
            {aiResult ? (
              <p>
                <strong>Personalised by AI.</strong> Review it before relying on it — your three
                matches are still chosen by rules. These explanations replace the built-in glossary
                below.
              </p>
            ) : (
              <p>
                <strong>Optional: personalise your first hour.</strong> The built-in plan works
                without AI, and asking AI never changes your matches.
              </p>
            )}
            <p className="ai-bar-note">
              {hasKey
                ? 'Using your own key (kept in memory only).'
                : 'No key entered: tries the site proxy first.'}
            </p>
          </div>
          <div className="ai-bar-actions">
            {aiResult && (
              <button type="button" className="btn btn-secondary" onClick={handleUseBuiltIn}>
                <Icon name="book" />
                <span>Back to built-in plan</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handlePersonalise}
              disabled={aiLoading}
              aria-busy={aiLoading}
            >
              <Icon name="sparkles" />
              <span>
                {aiLoading ? 'Writing your plan…' : aiResult ? 'Try AI again' : 'Personalise with AI'}
              </span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowSettings((open) => !open)}
              aria-expanded={showSettings}
              aria-controls="ai-settings-panel"
            >
              <Icon name="settings" />
              <span>AI settings</span>
            </button>
          </div>
        </div>

        {showSettings && (
          <div className="ai-settings" id="ai-settings-panel">
            <p className="ai-settings-intro">
              AI is optional. Leave the key blank to try this site&rsquo;s serverless proxy (
              <code>/api/plan</code>) — it only works when the site owner has configured one. Or
              bring your own key for any OpenAI-compatible endpoint. The key stays in this
              tab&rsquo;s memory only, is never written to storage, and is sent only to the endpoint
              you enter. When you use the site proxy, the key stays on the server and your browser
              never sees it.
            </p>
            <div className="field-row">
              <label className="field" htmlFor="ai-preset">
                Provider preset
                <select id="ai-preset" value={aiSettings.presetId} onChange={handlePresetChange}>
                  {AI_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
                <span className="field-hint">
                  Presets are starting points only — providers change model names, so edit the
                  fields below if needed.
                </span>
              </label>
              <label className="field" htmlFor="ai-key">
                API key (optional, kept in memory)
                <input
                  id="ai-key"
                  type="password"
                  value={aiSettings.apiKey}
                  onChange={(event) => updateSettings({ apiKey: event.target.value })}
                  placeholder="Leave blank to try the site proxy"
                  autoComplete="off"
                  spellCheck="false"
                />
                <span className="field-hint">
                  Never saved to this browser&rsquo;s storage. Closing the tab clears it.
                </span>
              </label>
            </div>
            <div className="field-row">
              <label className="field" htmlFor="ai-endpoint">
                Endpoint URL
                <input
                  id="ai-endpoint"
                  type="url"
                  value={aiSettings.endpoint}
                  onChange={(event) =>
                    updateSettings({ presetId: 'custom', endpoint: event.target.value })
                  }
                  placeholder="https://…/v1/chat/completions"
                  autoComplete="off"
                  spellCheck="false"
                />
              </label>
              <label className="field" htmlFor="ai-model">
                Model
                <input
                  id="ai-model"
                  type="text"
                  value={aiSettings.model}
                  onChange={(event) =>
                    updateSettings({ presetId: 'custom', model: event.target.value })
                  }
                  placeholder="model-name"
                  autoComplete="off"
                  spellCheck="false"
                />
              </label>
            </div>
            <p className="field-hint">
              Some providers block direct browser requests (CORS). If yours does, leave the key
              blank and use the site proxy instead. Your key is never sent to this site.
            </p>
          </div>
        )}

        {aiError && (
          <p className="ai-error" role="alert">
            {aiError}
          </p>
        )}

        <h3 className="plan-section-title" id="plan-steps-title">
          <span>Your first hour</span>
          <span className="plan-progress">
            {doneCount} of {totalCount} done
          </span>
        </h3>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={totalCount}
          aria-valuenow={doneCount}
          aria-label="First-hour plan progress"
        >
          <span className="progress-fill" style={{ width: progressPercent + '%' }} />
        </div>
        <ol className="plan-steps" aria-labelledby="plan-steps-title">
          {currentPlan.map((step, index) => {
            const checked = Boolean(checks[index]);
            return (
              <li className={'plan-step' + (checked ? ' is-done' : '')} key={recipe.id + '-' + index}>
                <label className="plan-step-label">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleCheck(recipe.id, index)}
                  />
                  <span className="plan-check-box" aria-hidden="true">
                    <Icon name="check" />
                  </span>
                  <span className="plan-step-copy">
                    <span className="plan-step-time">{step.time}</span>
                    <span className="plan-step-title">{step.title}</span>
                    <span className="plan-step-detail">{step.detail}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ol>

        <h3 className="plan-section-title" id="plan-terms-title">
          <span>Terms to know</span>
          <span className="plan-terms-source">
            {aiResult ? 'AI explanations' : 'Built-in glossary'}
          </span>
        </h3>
        <dl className="term-list" aria-labelledby="plan-terms-title">
          {currentTerms.map((entry, index) => (
            <div className="term-item" key={entry.id || entry.term + '-' + index}>
              <dt>{entry.term}</dt>
              <dd>{entry.explanation}</dd>
            </div>
          ))}
        </dl>

        {nextRecipe && (
          <div className="next-rung">
            <p className="next-rung-copy">
              <strong>
                Next step on the ladder · {STAGES[nextRecipe.stage].label}
              </strong>
              {nextRecipe.title} ({timeLabelFor(nextRecipe.timeMinutes)})
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onSelectRecipe(nextRecipe.id)}
            >
              <span>Open next step</span>
              <Icon name="arrow-right" />
            </button>
          </div>
        )}

        <div className="modal-reminder">
          <Icon name="shield-check" />
          <p>
            <strong>Before you post:</strong> read the project&rsquo;s CONTRIBUTING guide, check the
            issue is still unclaimed, and keep the change small. Never share private information or
            spam maintainers.
          </p>
        </div>

        <div className="modal-actions">
          <a
            className="btn btn-primary"
            href={getSearchUrl(recipe, answers)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={recipe.linkLabel + ' (opens in a new tab)'}
          >
            <span>{recipe.linkLabel}</span>
            <Icon name="arrow-right" />
          </a>
          <button
            type="button"
            className={'btn btn-secondary' + (copied ? ' is-copied' : '')}
            onClick={handleCopy}
          >
            <Icon name={copied ? 'check' : 'copy'} />
            <span>{copied ? 'Copied!' : 'Copy this plan'}</span>
          </button>
        </div>

        {fallbackText !== null && (
          <div className="plan-fallback" role="region" aria-label="Copy this plan manually">
            <div className="plan-fallback-head">
              <p>
                <strong>Clipboard is blocked here.</strong> Select the text below and press{' '}
                <kbd>Ctrl</kbd> + <kbd>C</kbd> (or <kbd>⌘</kbd> + <kbd>C</kbd> on a Mac) to copy it.
              </p>
              <button
                type="button"
                className="text-link plan-fallback-close"
                onClick={() => {
                  setFallbackText(null);
                  setCopyStatus('');
                }}
              >
                Close
              </button>
            </div>
            <textarea
              className="plan-text"
              readOnly
              ref={fallbackRef}
              value={fallbackText}
              aria-label="First-hour plan text"
              onFocus={(event) => event.target.select()}
            />
          </div>
        )}

        <p className="visually-hidden" role="status" aria-live="polite">
          {copyStatus}
        </p>
      </div>
    </div>
  );
}
