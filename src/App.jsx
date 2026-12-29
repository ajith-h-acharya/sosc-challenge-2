import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header } from './components/Header.jsx';
import { Hero } from './components/Hero.jsx';
import { Quiz } from './components/Quiz.jsx';
import { Results } from './components/Results.jsx';
import { SavedShelf } from './components/SavedShelf.jsx';
import { Ladder } from './components/Ladder.jsx';
import { HowItWorks } from './components/HowItWorks.jsx';
import { Footer } from './components/Footer.jsx';
import { PlanModal, AI_PRESETS } from './components/PlanModal.jsx';
import { DEFAULT_ANSWERS, getMatches, getRecipeById, normalizeAnswers } from './lib/matcher.js';
import { buildPlanText } from './lib/plan.js';
import { copyText } from './lib/clipboard.js';
import { loadSavedState, saveState } from './lib/storage.js';

const DEFAULT_AI_SETTINGS = {
  presetId: AI_PRESETS[0].id,
  apiKey: '',
  endpoint: AI_PRESETS[0].endpoint,
  model: AI_PRESETS[0].model
};

export default function App() {
  const [initial] = useState(() => loadSavedState());

  const [answers, setAnswers] = useState(() =>
    initial ? initial.answers : normalizeAnswers(DEFAULT_ANSWERS)
  );
  const [showResults, setShowResults] = useState(() => (initial ? initial.showResults : false));
  const [savedRecipeIds, setSavedRecipeIds] = useState(() =>
    initial ? initial.savedRecipeIds : []
  );
  const [planChecks, setPlanChecks] = useState(() => (initial ? initial.planChecks : {}));
  const [planRecipeId, setPlanRecipeId] = useState(null);

  // Bring-your-own-key settings live in memory for this visit only — never in localStorage.
  const [aiSettings, setAiSettings] = useState(DEFAULT_AI_SETTINGS);

  const [statusMessage, setStatusMessage] = useState('');
  const [appStatus, setAppStatus] = useState('');
  const [copyState, setCopyState] = useState('idle');
  const [fallbackText, setFallbackText] = useState(null);
  const [scrollRequest, setScrollRequest] = useState(0);

  const copyTimerRef = useRef(null);
  const copyRequestRef = useRef(0);
  const resultsSectionRef = useRef(null);
  const resultsTitleRef = useRef(null);

  const result = useMemo(() => getMatches(answers), [answers]);
  const savedRecipes = useMemo(
    () => savedRecipeIds.map((id) => getRecipeById(id)).filter(Boolean),
    [savedRecipeIds]
  );
  const matchedIds = useMemo(
    () => new Set(showResults ? result.matches.map((match) => match.recipe.id) : []),
    [showResults, result]
  );
  const planRecipe = planRecipeId ? getRecipeById(planRecipeId) : null;
  const planReasons = useMemo(() => {
    if (!planRecipe) return [];
    const match = result.matches.find((entry) => entry.recipe.id === planRecipe.id);
    return match ? match.reasons : [];
  }, [planRecipe, result]);

  // Persist saved progress in this browser only.
  useEffect(() => {
    saveState({ answers, showResults, savedRecipeIds, planChecks });
  }, [answers, showResults, savedRecipeIds, planChecks]);

  // Scroll to and focus the results after the user asks for them.
  useEffect(() => {
    if (scrollRequest === 0) return undefined;
    const frame = window.requestAnimationFrame(() => {
      if (resultsTitleRef.current) resultsTitleRef.current.focus({ preventScroll: true });
      const reduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (resultsSectionRef.current) {
        resultsSectionRef.current.scrollIntoView({
          behavior: reduced ? 'auto' : 'smooth',
          block: 'start'
        });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [scrollRequest]);

  useEffect(() => {
    return () => window.clearTimeout(copyTimerRef.current);
  }, []);

  const handleAnswersChange = useCallback(
    (nextAnswers) => {
      setAnswers(normalizeAnswers(nextAnswers));
      if (showResults) setStatusMessage('Matches updated for your new answers.');

      copyRequestRef.current += 1;
      window.clearTimeout(copyTimerRef.current);
      setCopyState('idle');
      setFallbackText(null);
    },
    [showResults]
  );

  const handleFindPaths = useCallback(() => {
    setShowResults(true);
    setStatusMessage('Your three starting points are ready.');
    setScrollRequest((count) => count + 1);
  }, []);

  const handleCopyPlan = useCallback(async () => {
    const text = buildPlanText(result);
    const requestId = copyRequestRef.current + 1;
    copyRequestRef.current = requestId;
    window.clearTimeout(copyTimerRef.current);

    const ok = await copyText(text);
    if (requestId !== copyRequestRef.current) return;

    if (ok) {
      setCopyState('copied');
      setFallbackText(null);
      copyTimerRef.current = window.setTimeout(() => setCopyState('idle'), 2200);
    } else {
      setCopyState('idle');
      setFallbackText(text);
    }
  }, [result]);

  const handleCloseFallback = useCallback(() => setFallbackText(null), []);

  const handleToggleSaved = useCallback(
    (recipeId) => {
      const recipe = getRecipeById(recipeId);
      if (!recipe) return;

      const exists = savedRecipeIds.includes(recipeId);
      setSavedRecipeIds(
        exists ? savedRecipeIds.filter((id) => id !== recipeId) : [...savedRecipeIds, recipeId]
      );
      setAppStatus(
        exists
          ? 'Removed "' + recipe.title + '" from saved paths.'
          : 'Saved "' + recipe.title + '" to your shortlist.'
      );
    },
    [savedRecipeIds]
  );

  const handleResetSaved = useCallback(() => {
    setSavedRecipeIds([]);
    setPlanChecks({});
    setAppStatus('Saved paths and checklist progress cleared.');
  }, []);

  const handleTogglePlanCheck = useCallback((recipeId, index) => {
    setPlanChecks((current) => {
      const base = Array.isArray(current[recipeId]) ? current[recipeId] : [];
      const nextLength = Math.min(8, Math.max(index + 1, base.length, 4));
      const next = Array.from({ length: nextLength }, (_, position) => Boolean(base[position]));
      next[index] = !next[index];
      return { ...current, [recipeId]: next };
    });
  }, []);

  const handleOpenPlan = useCallback((recipeId) => {
    if (getRecipeById(recipeId)) setPlanRecipeId(recipeId);
  }, []);

  const handleClosePlan = useCallback(() => setPlanRecipeId(null), []);

  return (
    <>
      <Header />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Quiz
          answers={answers}
          hasResults={showResults}
          onAnswersChange={handleAnswersChange}
          onFindPaths={handleFindPaths}
          statusMessage={statusMessage}
        />
        {showResults && (
          <Results
            result={result}
            savedRecipeIds={savedRecipeIds}
            planChecks={planChecks}
            copyState={copyState}
            fallbackText={fallbackText}
            onToggleSave={handleToggleSaved}
            onOpenPlan={handleOpenPlan}
            onCopyPlan={handleCopyPlan}
            onCloseFallback={handleCloseFallback}
            sectionRef={resultsSectionRef}
            titleRef={resultsTitleRef}
          />
        )}
        {savedRecipes.length > 0 && (
          <SavedShelf
            recipes={savedRecipes}
            planChecks={planChecks}
            onOpenPlan={handleOpenPlan}
            onRemove={handleToggleSaved}
            onReset={handleResetSaved}
          />
        )}
        <Ladder onOpenPlan={handleOpenPlan} matchedIds={matchedIds} />
        <HowItWorks />
      </main>
      <Footer />

      {planRecipe && (
        <PlanModal
          key={planRecipe.id}
          recipe={planRecipe}
          answers={answers}
          reasons={planReasons}
          planChecks={planChecks}
          aiSettings={aiSettings}
          onAiSettingsChange={setAiSettings}
          onToggleCheck={handleTogglePlanCheck}
          onClose={handleClosePlan}
          onSelectRecipe={handleOpenPlan}
        />
      )}

      <p className="visually-hidden" role="status" aria-live="polite">
        {appStatus}
      </p>
    </>
  );
}
