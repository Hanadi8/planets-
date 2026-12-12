import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Sparkles,
  Layers,
  BookOpen,
  HelpCircle,
  Info,
  Wind,
} from 'lucide-react';
import { UI_TEXT } from '../data/translations';
import { Language, PlanetData, PlanetFeature, PlanetId } from '../types/planet';

interface PlanetDetailPanelProps {
  planet: PlanetData;
  lang: Language;
  selectedFeatureId: string | null;
  onSelectFeature: (feature: PlanetFeature) => void;
  onQuizCompleted: (planetId: PlanetId) => void;
}

type DetailTab = 'overview' | 'features' | 'facts' | 'quiz';

export const PlanetDetailPanel: React.FC<PlanetDetailPanelProps> = ({
  planet,
  lang,
  selectedFeatureId,
  onSelectFeature,
  onQuizCompleted,
}) => {
  const strings = UI_TEXT[lang];
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [activeLayerIdx, setActiveLayerIdx] = useState<number>(planet.layers.length - 1);

  // Quiz state
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Reset local tab/quiz state when switching planets
  useEffect(() => {
    setActiveLayerIdx(planet.layers.length - 1);
    setQuestionIdx(0);
    setSelectedOption(null);
    setScore(0);
    setQuizFinished(false);
  }, [planet.id, planet.layers.length]);

  // Switch automatically to Features tab when user clicks a 3D marker directly
  useEffect(() => {
    if (selectedFeatureId) {
      setActiveTab('features');
    }
  }, [selectedFeatureId]);

  const activeFeature =
    planet.features.find((f) => f.id === selectedFeatureId) || planet.features[0];
  const currentQuestion = planet.quiz[questionIdx];

  const handleSelectOption = (idx: number) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(idx);
    if (idx === currentQuestion.correctIndex) {
      setScore((s) => s + 1);
    }
  };

  const handleNextQuestion = () => {
    if (questionIdx < planet.quiz.length - 1) {
      setQuestionIdx((i) => i + 1);
      setSelectedOption(null);
    } else {
      setQuizFinished(true);
      onQuizCompleted(planet.id);
    }
  };

  const handleRetryQuiz = () => {
    setQuestionIdx(0);
    setSelectedOption(null);
    setScore(0);
    setQuizFinished(false);
  };

  const difficultyLabel = (diff: 'easy' | 'medium' | 'challenge') => {
    if (diff === 'easy') return strings.quizDifficultyEasy;
    if (diff === 'medium') return strings.quizDifficultyMedium;
    return strings.quizDifficultyChallenge;
  };

  // Visual Earth comparison scale (clamp cleanly so Jupiter & Mercury both fit well)
  const earthPx = planet.metrics.earthSizeRatio > 3 ? 12 : 28;
  const planetPx = Math.max(10, Math.min(84, earthPx * planet.metrics.earthSizeRatio));

  return (
    <aside
      aria-label={planet.name[lang]}
      className="flex flex-col w-full lg:w-[408px] max-h-[48vh] lg:max-h-[calc(100vh-110px)] rounded-xl border border-slate-800 bg-[#0B101C]/96 text-slate-100 shadow-2xl overflow-hidden"
    >
      {/* 4 Interactive Educational Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1.5 border-b border-slate-800 bg-[#080C16]">
        {(
          [
            { id: 'overview', label: strings.tabOverview, icon: Info },
            { id: 'features', label: strings.tabFeatures, icon: Layers },
            { id: 'facts', label: strings.tabFacts, icon: BookOpen },
            { id: 'quiz', label: strings.tabQuiz, icon: HelpCircle },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === id
                ? 'bg-slate-800 text-sky-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {/* Scrollable Educational Body */}
      <div className="flex-1 overflow-y-auto atlas-scroll p-5 space-y-5">
        {activeTab === 'overview' && (
          <>
            <div>
              <p className="text-xs font-mono text-sky-400">
                {planet.planetType[lang]} ·{' '}
                {planet.hasSolidSurface
                  ? strings.solidSurfaceShort
                  : strings.noSolidSurfaceShort}
              </p>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-semibold text-white">
                {planet.name[lang]}
              </h2>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                {planet.intro[lang]}
              </p>
            </div>

            {!planet.hasSolidSurface && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                  <Wind className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{strings.gasEnvelopeNoticeTitle}</span>
                </div>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  {strings.gasEnvelopeNoticeBody}
                </p>
              </div>
            )}

            {/* Key Quantitative Specs */}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-800 pt-4 text-xs">
              <div>
                <dt className="text-slate-400">{strings.diameterLabel}</dt>
                <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                  {planet.diameterText[lang]}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">{strings.distanceSunLabel}</dt>
                <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                  {planet.distanceText[lang]}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">{strings.temperatureLabel}</dt>
                <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                  {planet.temperatureText[lang]}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">{strings.gravityLabel}</dt>
                <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                  {planet.metrics.gravityMs2} m/s²
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">{strings.rotationLabel}</dt>
                <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                  {planet.rotationText[lang]}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">{strings.orbitalPeriodLabel}</dt>
                <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                  {planet.orbitalPeriodText[lang]}
                </dd>
              </div>
            </dl>

            {/* Visual Size vs Earth Comparison */}
            <div className="border-t border-slate-800 pt-4">
              <div className="flex items-center justify-between text-xs mb-3">
                <span className="font-semibold text-slate-300">
                  {strings.sizeVsEarthLabel}
                </span>
                <span className="font-mono text-sky-400 tabular-nums">
                  {planet.metrics.earthSizeRatio}x
                </span>
              </div>
              <div className="flex items-center justify-around rounded-lg border border-slate-800/80 bg-[#070B14] py-4 px-3">
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className="rounded-full bg-blue-500 border border-sky-300/40"
                    style={{ width: earthPx, height: earthPx }}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-mono text-slate-400">
                    {strings.earthBaseline}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className="rounded-full border border-white/20"
                    style={{
                      width: planetPx,
                      height: planetPx,
                      background: `radial-gradient(circle at 35% 35%, ${planet.visual.accentHex}, ${planet.visual.baseHex}, ${planet.visual.secondaryHex})`,
                    }}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-mono text-slate-200">
                    {planet.name[lang]}
                  </span>
                </div>
              </div>
            </div>

            {/* Surface & Moons */}
            <div className="space-y-3 border-t border-slate-800 pt-4 text-xs">
              <div>
                <h3 className="font-semibold text-slate-200 mb-1">
                  {strings.surfaceProfileLabel}
                </h3>
                <p className="text-slate-300 leading-relaxed">
                  {planet.surfaceOrEnvelopeText[lang]}
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-slate-200 mb-1">
                  {strings.majorMoonsLabel} ({planet.moonsSummary[lang]})
                </h3>
                <p className="text-slate-300 leading-relaxed">
                  {planet.majorMoons[lang]}
                </p>
              </div>
            </div>
          </>
        )}

        {activeTab === 'features' && (
          <>
            {/* Clickable 3D Scientific Features */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {strings.clickableFeaturesTitle}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                {strings.clickableFeaturesHint}
              </p>

              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {planet.features.map((feat) => {
                  const isActive = activeFeature?.id === feat.id;
                  return (
                    <button
                      key={feat.id}
                      type="button"
                      onClick={() => onSelectFeature(feat)}
                      className={`flex items-center gap-2 text-start px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-sky-400/15 border-sky-400 text-sky-200'
                          : 'bg-[#080C16] border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <Sparkles
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-sky-400' : 'text-slate-500'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{feat.name[lang]}</span>
                    </button>
                  );
                })}
              </div>

              {activeFeature && (
                <div className="mt-3 rounded-lg border border-slate-800 bg-[#080C16] p-3.5 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="font-[family-name:var(--font-display)] text-base font-semibold text-white">
                      {activeFeature.name[lang]}
                    </h4>
                    <span className="text-[11px] font-mono text-sky-400 shrink-0">
                      {activeFeature.metricBadge[lang]}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-400">
                    {activeFeature.categoryLabel[lang]} · {activeFeature.coordinatesLabel}
                  </p>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {activeFeature.summary[lang]}
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed pt-1 border-t border-slate-800/80">
                    <strong className="text-slate-200">
                      {strings.scientificSignificanceLabel}:
                    </strong>{' '}
                    {activeFeature.scientificSignificance[lang]}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {strings.observationSourceLabel}: {activeFeature.observationSource[lang]}
                  </p>
                </div>
              )}
            </div>

            {/* Interactive Internal Structure Explorer */}
            <div className="border-t border-slate-800 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                {strings.internalStructureLabel}
              </h3>

              <div className="space-y-1.5">
                {planet.layers.map((layer, idx) => {
                  const selected = idx === activeLayerIdx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveLayerIdx(idx)}
                      className={`w-full text-start p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-slate-800/80 border-slate-600'
                          : 'bg-[#080C16] border-slate-800/80 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-sm shrink-0"
                            style={{ backgroundColor: layer.colorHex }}
                            aria-hidden="true"
                          />
                          <span className="text-xs font-semibold text-slate-100">
                            {layer.name[lang]}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">
                          {layer.depthOrExtent[lang]}
                        </span>
                      </div>
                      {selected && (
                        <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                          {layer.composition[lang]}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Atmospheric Composition Bars */}
            <div className="border-t border-slate-800 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                {strings.atmosphereCompositionLabel}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed mb-3">
                {planet.atmosphereSummary[lang]}
              </p>
              <div className="space-y-2">
                {planet.atmosphereBreakdown.map((gas) => (
                  <div key={gas.formula} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-200">
                        <span className="font-mono text-sky-300">{gas.formula}</span>{' '}
                        {gas.name[lang]}
                      </span>
                      <span className="font-mono text-slate-300 tabular-nums">
                        {gas.percentage}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(4, gas.percentage)}%`,
                          backgroundColor: gas.colorHex,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'facts' && (
          <>
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {strings.uniqueTraitsLabel}
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-200 leading-relaxed list-disc ps-4">
                {planet.uniqueCharacteristics.map((trait, idx) => (
                  <li key={idx}>{trait[lang]}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5 border-t border-slate-800 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {strings.interestingFactsLabel}
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-300 leading-relaxed list-disc ps-4">
                {planet.interestingFacts.map((fact, idx) => (
                  <li key={idx}>{fact[lang]}</li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-800 pt-4 text-xs text-slate-400 space-y-1">
              <p className="font-semibold text-slate-300">
                {strings.visualizationNoteLabel}
              </p>
              <p className="leading-relaxed">{planet.observationNote[lang]}</p>
            </div>
          </>
        )}

        {activeTab === 'quiz' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
                  {strings.quizTitle}
                </h3>
                <p className="text-xs text-slate-400">{strings.quizSubtitle}</p>
              </div>
              <span className="font-mono text-xs text-sky-400 tabular-nums">
                {strings.quizScoreLabel}: {score}/{planet.quiz.length}
              </span>
            </div>

            {quizFinished ? (
              <div className="rounded-xl border border-slate-800 bg-[#080C16] p-5 text-center space-y-3">
                <p className="text-xs font-mono uppercase tracking-wider text-sky-400">
                  {strings.quizCompleteTitle}
                </p>
                <p className="font-[family-name:var(--font-display)] text-3xl font-semibold text-white tabular-nums">
                  {score} / {planet.quiz.length}
                </p>
                <p className="text-xs text-slate-300">
                  {planet.name[lang]}
                </p>
                <button
                  type="button"
                  onClick={handleRetryQuiz}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-400 hover:bg-sky-300 text-slate-950 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{strings.quizRetry}</span>
                </button>
              </div>
            ) : currentQuestion ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-mono tabular-nums">
                    {strings.quizQuestionProgress} {questionIdx + 1} / {planet.quiz.length}
                  </span>
                  <span className="font-mono text-amber-300">
                    {difficultyLabel(currentQuestion.difficulty)}
                  </span>
                </div>

                <p className="text-sm font-medium text-white leading-relaxed">
                  {currentQuestion.question[lang]}
                </p>

                <div className="space-y-2">
                  {currentQuestion.options.map((opt, idx) => {
                    const isAnswered = selectedOption !== null;
                    const isCorrect = idx === currentQuestion.correctIndex;
                    const isChosen = idx === selectedOption;

                    let styleClass =
                      'border-slate-700 bg-[#080C16] text-slate-200 hover:border-sky-400';
                    if (isAnswered) {
                      if (isCorrect) {
                        styleClass =
                          'border-emerald-500 bg-emerald-950/40 text-emerald-200';
                      } else if (isChosen) {
                        styleClass = 'border-rose-500 bg-rose-950/40 text-rose-200';
                      } else {
                        styleClass = 'border-slate-800 bg-[#080C16] text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handleSelectOption(idx)}
                        className={`w-full flex items-center justify-between gap-2 text-start px-3.5 py-2.5 rounded-lg border text-xs leading-relaxed transition-colors cursor-pointer disabled:cursor-default ${styleClass}`}
                      >
                        <span>{opt[lang]}</span>
                        {isAnswered && isCorrect && (
                          <CheckCircle2
                            className="w-4 h-4 text-emerald-400 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {isAnswered && isChosen && !isCorrect && (
                          <XCircle
                            className="w-4 h-4 text-rose-400 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="rounded-lg border border-slate-800 bg-[#080C16] p-3 space-y-2">
                    <p
                      className={`text-xs font-semibold ${
                        selectedOption === currentQuestion.correctIndex
                          ? 'text-emerald-400'
                          : 'text-amber-300'
                      }`}
                    >
                      {selectedOption === currentQuestion.correctIndex
                        ? strings.quizCorrect
                        : strings.quizIncorrect}
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {currentQuestion.explanation[lang]}
                    </p>
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="mt-1 w-full py-2 rounded-lg text-xs font-semibold bg-sky-400 hover:bg-sky-300 text-slate-950 transition-colors cursor-pointer"
                    >
                      {questionIdx < planet.quiz.length - 1
                        ? strings.quizNextQuestion
                        : strings.quizFinish}
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </aside>
  );
};
