/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { ComparePlanetsModal } from './components/ComparePlanetsModal';
import { PlanetExplorationView } from './components/PlanetExplorationView';
import { SolarSystem3D } from './components/SolarSystem3D';
import { PLANETS_BY_ID } from './data/planetsBilingual';
import { Language, PlanetId } from './types/planet';
import { useReducedMotion } from './utils/useReducedMotion';

export default function App() {
  const reducedMotion = useReducedMotion();

  const [lang, setLang] = useState<Language>('en');
  const [selectedPlanetId, setSelectedPlanetId] = useState<PlanetId | null>(null);
  const [isTransitioningOut, setIsTransitioningOut] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const [exploredPlanets, setExploredPlanets] = useState<PlanetId[]>([]);
  const [completedQuizzes, setCompletedQuizzes] = useState<PlanetId[]>([]);

  // Synchronize HTML document dir (RTL/LTR) and lang attribute
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  const handleToggleLanguage = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
  }, []);

  const handleSelectPlanet = useCallback((planetId: PlanetId) => {
    setSelectedPlanetId(planetId);
    setExploredPlanets((prev) => (prev.includes(planetId) ? prev : [...prev, planetId]));
  }, []);

  const handleBackToSolarSystem = useCallback(() => {
    if (reducedMotion) {
      setSelectedPlanetId(null);
      return;
    }
    setIsTransitioningOut(true);
    window.setTimeout(() => {
      setSelectedPlanetId(null);
      setIsTransitioningOut(false);
    }, 320);
  }, [reducedMotion]);

  const handleQuizCompleted = useCallback((planetId: PlanetId) => {
    setCompletedQuizzes((prev) => (prev.includes(planetId) ? prev : [...prev, planetId]));
  }, []);

  const activePlanet = selectedPlanetId ? PLANETS_BY_ID[selectedPlanetId] : null;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#04060C] text-slate-100">
      {/* 3D Solar System Main Stage */}
      {!activePlanet && (
        <SolarSystem3D
          lang={lang}
          exploredPlanets={exploredPlanets}
          completedQuizzes={completedQuizzes}
          onToggleLanguage={handleToggleLanguage}
          onSelectPlanet={handleSelectPlanet}
          onOpenCompare={() => setCompareOpen(true)}
        />
      )}

      {/* Dedicated Bilingual 3D Planet Educational View */}
      {activePlanet && (
        <div
          className={`absolute inset-0 z-20 transition-all duration-300 ease-out ${
            isTransitioningOut ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
          }`}
        >
          <PlanetExplorationView
            key={activePlanet.id}
            planet={activePlanet}
            lang={lang}
            onToggleLanguage={handleToggleLanguage}
            onBackToSolarSystem={handleBackToSolarSystem}
            onOpenCompare={() => setCompareOpen(true)}
            onQuizCompleted={handleQuizCompleted}
          />
        </div>
      )}

      {/* Interactive Planet Comparison Modal */}
      {compareOpen && (
        <ComparePlanetsModal
          lang={lang}
          initialPlanetA={selectedPlanetId || 'earth'}
          onClose={() => setCompareOpen(false)}
        />
      )}
    </main>
  );
}
