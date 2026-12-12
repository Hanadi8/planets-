import React, { useState } from 'react';
import { X } from 'lucide-react';
import { PLANETS, PLANETS_BY_ID } from '../data/planetsBilingual';
import { UI_TEXT } from '../data/translations';
import { Language, PlanetId } from '../types/planet';

interface ComparePlanetsModalProps {
  lang: Language;
  initialPlanetA?: PlanetId;
  onClose: () => void;
}

export const ComparePlanetsModal: React.FC<ComparePlanetsModalProps> = ({
  lang,
  initialPlanetA = 'earth',
  onClose,
}) => {
  const strings = UI_TEXT[lang];
  const [planetAId, setPlanetAId] = useState<PlanetId>(initialPlanetA);
  const [planetBId, setPlanetBId] = useState<PlanetId>(
    initialPlanetA === 'jupiter' ? 'earth' : 'jupiter'
  );

  const a = PLANETS_BY_ID[planetAId];
  const b = PLANETS_BY_ID[planetBId];

  const maxDia = Math.max(a.metrics.diameterKm, b.metrics.diameterKm);
  const sizeA = Math.max(18, Math.round((a.metrics.diameterKm / maxDia) * 124));
  const sizeB = Math.max(18, Math.round((b.metrics.diameterKm / maxDia) * 124));

  const maxDist = 30.05;
  const distPctA = Math.max(4, Math.min(100, (a.metrics.distanceAu / maxDist) * 100));
  const distPctB = Math.max(4, Math.min(100, (b.metrics.distanceAu / maxDist) * 100));

  // Map temperature [-220, 480] to [0, 100]%
  const tempPct = (t: number) => Math.max(3, Math.min(98, ((t + 220) / 700) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={strings.compareTitle}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-800 bg-[#0B101C] text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800 bg-[#080C16]">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-semibold text-white">
              {strings.compareTitle}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{strings.compareSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={strings.close}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 px-6 py-4 border-b border-slate-800 bg-[#090D18]">
          <div>
            <label
              htmlFor="compare-a"
              className="block text-xs font-medium text-slate-400 mb-1.5"
            >
              {strings.comparePlanetA}
            </label>
            <select
              id="compare-a"
              value={planetAId}
              onChange={(e) => setPlanetAId(e.target.value as PlanetId)}
              className="w-full rounded-lg border border-slate-700 bg-[#0B101C] px-3 py-2 text-sm font-medium text-white focus:outline-none focus:border-sky-400"
            >
              {PLANETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name[lang]} ({p.planetType[lang]})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="compare-b"
              className="block text-xs font-medium text-slate-400 mb-1.5"
            >
              {strings.comparePlanetB}
            </label>
            <select
              id="compare-b"
              value={planetBId}
              onChange={(e) => setPlanetBId(e.target.value as PlanetId)}
              className="w-full rounded-lg border border-slate-700 bg-[#0B101C] px-3 py-2 text-sm font-medium text-white focus:outline-none focus:border-sky-400"
            >
              {PLANETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name[lang]} ({p.planetType[lang]})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Comparison Content */}
        <div className="flex-1 overflow-y-auto atlas-scroll p-6 space-y-6">
          {/* 1. Relative Size Scale */}
          <section className="rounded-xl border border-slate-800 bg-[#080C16] p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-4">
              {strings.compareVisualScale}
            </h3>
            <div className="grid grid-cols-2 gap-6 items-center">
              <div className="flex flex-col items-center text-center gap-3">
                <div className="h-36 flex items-center justify-center">
                  <div
                    className="rounded-full border border-white/20 transition-all duration-300"
                    style={{
                      width: sizeA,
                      height: sizeA,
                      background: `radial-gradient(circle at 35% 35%, ${a.visual.accentHex}, ${a.visual.baseHex}, ${a.visual.secondaryHex})`,
                    }}
                  />
                </div>
                <div>
                  <p className="font-[family-name:var(--font-display)] text-base font-semibold text-white">
                    {a.name[lang]}
                  </p>
                  <p className="font-mono text-xs text-sky-400 tabular-nums">
                    {a.diameterText[lang]} ({a.metrics.earthSizeRatio}x)
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-center text-center gap-3">
                <div className="h-36 flex items-center justify-center">
                  <div
                    className="rounded-full border border-white/20 transition-all duration-300"
                    style={{
                      width: sizeB,
                      height: sizeB,
                      background: `radial-gradient(circle at 35% 35%, ${b.visual.accentHex}, ${b.visual.baseHex}, ${b.visual.secondaryHex})`,
                    }}
                  />
                </div>
                <div>
                  <p className="font-[family-name:var(--font-display)] text-base font-semibold text-white">
                    {b.name[lang]}
                  </p>
                  <p className="font-mono text-xs text-amber-400 tabular-nums">
                    {b.diameterText[lang]} ({b.metrics.earthSizeRatio}x)
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Distance from Sun */}
          <section className="rounded-xl border border-slate-800 bg-[#080C16] p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {strings.compareDistanceScale}
            </h3>
            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-slate-200">{a.name[lang]}</span>
                  <span className="font-mono text-sky-400 tabular-nums">
                    {a.distanceText[lang]}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-all duration-300"
                    style={{ width: `${distPctA}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-slate-200">{b.name[lang]}</span>
                  <span className="font-mono text-amber-400 tabular-nums">
                    {b.distanceText[lang]}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${distPctB}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 3. Temperature */}
          <section className="rounded-xl border border-slate-800 bg-[#080C16] p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {strings.compareTemperature}
            </h3>
            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-slate-200">{a.name[lang]}</span>
                  <span className="font-mono text-sky-300 tabular-nums">
                    {a.temperatureText[lang]}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-orange-400 transition-all duration-300"
                    style={{ width: `${tempPct(a.metrics.meanTempC)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-slate-200">{b.name[lang]}</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {b.temperatureText[lang]}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-orange-400 transition-all duration-300"
                    style={{ width: `${tempPct(b.metrics.meanTempC)}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 4. Structured Property Table */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="rounded-xl border border-slate-800 bg-[#080C16] p-4 space-y-2">
              <h3 className="font-semibold text-slate-400 uppercase tracking-wider">
                {strings.compareTimeAndOrbit}
              </h3>
              <p className="text-slate-200">
                <strong className="text-sky-400">{a.name[lang]}:</strong>{' '}
                {a.rotationText[lang]} · {a.orbitalPeriodText[lang]}
              </p>
              <p className="text-slate-200">
                <strong className="text-amber-400">{b.name[lang]}:</strong>{' '}
                {b.rotationText[lang]} · {b.orbitalPeriodText[lang]}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#080C16] p-4 space-y-2">
              <h3 className="font-semibold text-slate-400 uppercase tracking-wider">
                {strings.compareStructure}
              </h3>
              <p className="text-slate-200">
                <strong className="text-sky-400">{a.name[lang]}:</strong>{' '}
                {a.planetType[lang]} ·{' '}
                {a.hasSolidSurface ? strings.solidSurfaceShort : strings.noSolidSurfaceShort}
              </p>
              <p className="text-slate-200">
                <strong className="text-amber-400">{b.name[lang]}:</strong>{' '}
                {b.planetType[lang]} ·{' '}
                {b.hasSolidSurface ? strings.solidSurfaceShort : strings.noSolidSurfaceShort}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#080C16] p-4 space-y-2">
              <h3 className="font-semibold text-slate-400 uppercase tracking-wider">
                {strings.compareMoonsAndGravity}
              </h3>
              <p className="text-slate-200 tabular-nums">
                <strong className="text-sky-400">{a.name[lang]}:</strong>{' '}
                {a.moonsSummary[lang]} · {a.metrics.gravityMs2} m/s²
              </p>
              <p className="text-slate-200 tabular-nums">
                <strong className="text-amber-400">{b.name[lang]}:</strong>{' '}
                {b.moonsSummary[lang]} · {b.metrics.gravityMs2} m/s²
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
