import { INNER_PLANETS } from './innerPlanets';
import { OUTER_PLANETS } from './outerPlanets';
import { PlanetData, PlanetId } from '../types/planet';

export const PLANETS: PlanetData[] = [...INNER_PLANETS, ...OUTER_PLANETS];

export const PLANETS_BY_ID: Record<PlanetId, PlanetData> = PLANETS.reduce(
  (acc, planet) => {
    acc[planet.id] = planet;
    return acc;
  },
  {} as Record<PlanetId, PlanetData>
);
