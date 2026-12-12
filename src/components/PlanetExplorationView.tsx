import React, { useCallback, useState } from 'react';
import {
  ArrowLeft,
  Crosshair,
  Eye,
  EyeOff,
  GitCompare,
  Languages,
  Radar,
} from 'lucide-react';
import { UI_TEXT } from '../data/translations';
import { Language, PlanetData, PlanetFeature, PlanetId } from '../types/planet';
import { PlanetDetailPanel } from './PlanetDetailPanel';
import { PlanetExplorer3D } from './PlanetExplorer3D';

interface PlanetExplorationViewProps {
  planet: PlanetData;
  lang: Language;
  onToggleLanguage: () => void;
  onBackToSolarSystem: () => void;
  onOpenCompare: () => void;
  onQuizCompleted: (planetId: PlanetId) => void;
}

export const PlanetExplorationView: React.FC<PlanetExplorationViewProps> = ({
  planet,
  lang,
  onToggleLanguage,
  onBackToSolarSystem,
  onOpenCompare,
  onQuizCompleted,
}) => {
  const strings = UI_TEXT[lang];
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null);
  const [focusTriggerKey, setFocusTriggerKey] = useState(0);
  const [hudHidden, setHudHidden] = useState(false);
  const [venusRadarMode, setVenusRadarMode] = useState(true);

  const handleSelectFeature = useCallback((feature: PlanetFeature) => {
    setSelectedFeatureId(feature.id);
    setFocusTriggerKey((k) => k + 1);
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#05070D]">
      {/* Interactive 3D Planet Stage */}
      <PlanetExplorer3D
        planet={planet}
        lang={lang}
        selectedFeatureId={selectedFeatureId}
        focusTriggerKey={focusTriggerKey}
        venusRadarMode={venusRadarMode}
        hudVisible={!hudHidden}
        onSelectFeature={handleSelectFeature}
      />

      {/* Top Exploration Bar */}
      <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between gap-3 sm:gap-6 px-4 sm:px-6 py-3.5 border-b border-slate-800/80 bg-[#05070D]/95">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToSolarSystem}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-100 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{strings.backToSolarSystem}</span>
          </button>

          <div className="flex items-baseline gap-2 min-w-0 truncate">
            <h1 className="font-[family-name:var(--font-display)] text-base sm:text-lg font-semibold text-white whitespace-nowrap shrink-0">
              {planet.name[lang]}
            </h1>
            <span className="hidden md:inline text-xs text-slate-400 truncate">
              · {planet.planetType[lang]} · {planet.distanceText[lang]}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {planet.id === 'venus' && (
            <button
              type="button"
              onClick={() => setVenusRadarMode((r) => !r)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-700 bg-[#0B101C] text-amber-300 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
            >
              <Radar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {venusRadarMode ? strings.venusRadarLabel : strings.venusCloudLabel}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setSelectedFeatureId(null);
              setFocusTriggerKey((k) => k + 1);
            }}
            title={strings.focusPlanet}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-700 bg-[#0B101C] text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
          >
            <Crosshair className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
            <span>{strings.focusPlanet}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCompare}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-700 bg-[#0B101C] text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
          >
            <GitCompare className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
            <span>{strings.comparePlanets}</span>
          </button>

          <button
            type="button"
            onClick={() => setHudHidden((h) => !h)}
            aria-label={hudHidden ? strings.showPanel : strings.hidePanel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-700 bg-[#0B101C] text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
          >
            {hudHidden ? (
              <>
                <Eye className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                <span className="hidden sm:inline">{strings.showPanel}</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                <span className="hidden sm:inline">{strings.hidePanel}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-400 hover:bg-sky-300 text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
          >
            <Languages className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{strings.switchLanguageLabel}</span>
          </button>
        </div>
      </header>

      {/* Bilingual Educational Panel (Side drawer on desktop, bottom panel on mobile) */}
      {!hudHidden && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 lg:inset-x-auto lg:top-[76px] lg:end-5 lg:bottom-auto z-20 flex justify-end">
          <div className="pointer-events-auto w-full lg:w-auto">
            <PlanetDetailPanel
              planet={planet}
              lang={lang}
              selectedFeatureId={selectedFeatureId}
              onSelectFeature={handleSelectFeature}
              onQuizCompleted={onQuizCompleted}
            />
          </div>
        </div>
      )}

      {/* Subtle Interaction Hint */}
      <div className="pointer-events-none hidden lg:block absolute bottom-4 start-6 z-10 text-xs text-slate-400/90 bg-[#05070D]/80 px-3 py-1.5 rounded-lg border border-slate-800/80">
        {strings.dragToRotateHint}
      </div>
    </div>
  );
};
