export type Language = 'en' | 'ar';

export interface LocalizedText {
  en: string;
  ar: string;
}

export type PlanetId =
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune';

export type PlanetCategory = 'terrestrial' | 'gas-giant' | 'ice-giant';

export interface PlanetFeature {
  id: string;
  name: LocalizedText;
  categoryLabel: LocalizedText;
  coordinatesLabel: string;
  lat: number;
  lon: number;
  metricBadge: LocalizedText;
  summary: LocalizedText;
  scientificSignificance: LocalizedText;
  observationSource: LocalizedText;
}

export interface PlanetLayer {
  name: LocalizedText;
  depthOrExtent: LocalizedText;
  composition: LocalizedText;
  colorHex: string;
}

export interface AtmosphericComponent {
  formula: string;
  name: LocalizedText;
  percentage: number;
  colorHex: string;
}

export interface PlanetQuizQuestion {
  id: string;
  difficulty: 'easy' | 'medium' | 'challenge';
  question: LocalizedText;
  options: LocalizedText[];
  correctIndex: number;
  explanation: LocalizedText;
}

export interface PlanetNumericMetrics {
  diameterKm: number;
  earthSizeRatio: number;
  distanceAu: number;
  distanceMillionKm: number;
  meanTempC: number;
  rotationHours: number;
  orbitalDays: number;
  moonsCount: number;
  gravityMs2: number;
}

export interface PlanetVisualConfig {
  baseHex: string;
  secondaryHex: string;
  accentHex: string;
  atmosphereHex: string;
  atmosphereIntensity: number;
  solarSystemRadius: number;
  orbitRadius: number;
  orbitalSpeed: number;
  initialAngle: number;
  axialTiltDeg: number;
  hasRings?: boolean;
  ringInnerRatio?: number;
  ringOuterRatio?: number;
  ringHex?: string;
}

export interface PlanetData {
  id: PlanetId;
  order: number;
  name: LocalizedText;
  planetType: LocalizedText;
  category: PlanetCategory;
  hasSolidSurface: boolean;
  intro: LocalizedText;
  diameterText: LocalizedText;
  distanceText: LocalizedText;
  temperatureText: LocalizedText;
  rotationText: LocalizedText;
  orbitalPeriodText: LocalizedText;
  moonsSummary: LocalizedText;
  majorMoons: LocalizedText;
  surfaceOrEnvelopeText: LocalizedText;
  atmosphereSummary: LocalizedText;
  uniqueCharacteristics: LocalizedText[];
  interestingFacts: LocalizedText[];
  observationNote: LocalizedText;
  metrics: PlanetNumericMetrics;
  layers: PlanetLayer[];
  atmosphereBreakdown: AtmosphericComponent[];
  features: PlanetFeature[];
  quiz: PlanetQuizQuestion[];
  visual: PlanetVisualConfig;
}
