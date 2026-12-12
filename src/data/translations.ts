import { Language } from '../types/planet';

export interface UiStrings {
  brandTitle: string;
  solarSystemEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  comparePlanets: string;
  exploreRandom: string;
  pauseOrbits: string;
  resumeOrbits: string;
  resetCamera: string;
  backToSolarSystem: string;
  clickToExplore: string;
  exploredProgress: string;
  quizzesProgress: string;
  exploredBadge: string;
  quizPassedBadge: string;
  hidePanel: string;
  showPanel: string;
  focusPlanet: string;
  dragToRotateHint: string;
  venusRadarLabel: string;
  venusCloudLabel: string;
  tabOverview: string;
  tabFeatures: string;
  tabFacts: string;
  tabQuiz: string;
  diameterLabel: string;
  distanceSunLabel: string;
  temperatureLabel: string;
  rotationLabel: string;
  orbitalPeriodLabel: string;
  moonsLabel: string;
  gravityLabel: string;
  sizeVsEarthLabel: string;
  majorMoonsLabel: string;
  surfaceProfileLabel: string;
  gasEnvelopeNoticeTitle: string;
  gasEnvelopeNoticeBody: string;
  atmosphereCompositionLabel: string;
  internalStructureLabel: string;
  clickableFeaturesTitle: string;
  clickableFeaturesHint: string;
  scientificSignificanceLabel: string;
  observationSourceLabel: string;
  uniqueTraitsLabel: string;
  interestingFactsLabel: string;
  visualizationNoteLabel: string;
  quizTitle: string;
  quizSubtitle: string;
  quizQuestionProgress: string;
  quizScoreLabel: string;
  quizCorrect: string;
  quizIncorrect: string;
  quizNextQuestion: string;
  quizFinish: string;
  quizRetry: string;
  quizCompleteTitle: string;
  quizDifficultyEasy: string;
  quizDifficultyMedium: string;
  quizDifficultyChallenge: string;
  compareTitle: string;
  compareSubtitle: string;
  comparePlanetA: string;
  comparePlanetB: string;
  compareVisualScale: string;
  compareDistanceScale: string;
  compareTemperature: string;
  compareTimeAndOrbit: string;
  compareStructure: string;
  compareMoonsAndGravity: string;
  close: string;
  switchLanguageLabel: string;
  noSolidSurfaceShort: string;
  solidSurfaceShort: string;
  earthBaseline: string;
}

export const UI_TEXT: Record<Language, UiStrings> = {
  en: {
    brandTitle: 'Helios Atlas',
    solarSystemEyebrow: 'Interactive 3D Solar System',
    heroTitle: 'Explore our Solar System in 3D',
    heroSubtitle:
      'Orbit the Sun, rotate the camera, and click any of the eight planets to inspect its structure, surface or cloud features, comparisons, and quizzes.',
    comparePlanets: 'Compare Planets',
    exploreRandom: 'Explore Earth',
    pauseOrbits: 'Pause',
    resumeOrbits: 'Resume',
    resetCamera: 'Reset View',
    backToSolarSystem: 'Solar System',
    clickToExplore: 'Click planet to explore',
    exploredProgress: 'Explored',
    quizzesProgress: 'Quizzes',
    exploredBadge: 'Explored',
    quizPassedBadge: 'Quiz done',
    hidePanel: 'Hide Panel',
    showPanel: 'Show Panel',
    focusPlanet: 'Center View',
    dragToRotateHint: 'Drag to rotate · Scroll to zoom · Click markers to inspect',
    venusRadarLabel: 'Magellan Radar',
    venusCloudLabel: 'Sulfuric Clouds',
    tabOverview: 'Overview',
    tabFeatures: 'Features & Layers',
    tabFacts: 'Facts',
    tabQuiz: 'Quiz',
    diameterLabel: 'Diameter',
    distanceSunLabel: 'Distance from Sun',
    temperatureLabel: 'Temperature',
    rotationLabel: 'Day (Rotation)',
    orbitalPeriodLabel: 'Year (Orbit)',
    moonsLabel: 'Moons',
    gravityLabel: 'Gravity',
    sizeVsEarthLabel: 'Size compared to Earth',
    majorMoonsLabel: 'Notable Moons',
    surfaceProfileLabel: 'Composition & Structure',
    gasEnvelopeNoticeTitle: 'No Solid Surface',
    gasEnvelopeNoticeBody:
      'Unlike rocky worlds, this giant planet has no solid crust to stand on. Its atmosphere transitions gradually into dense fluid and metallic layers.',
    atmosphereCompositionLabel: 'Atmospheric Composition',
    internalStructureLabel: 'Internal Structure (Click layer to inspect)',
    clickableFeaturesTitle: 'Clickable Scientific Features',
    clickableFeaturesHint: 'Select a feature below or click its marker directly on the 3D planet.',
    scientificSignificanceLabel: 'Why scientists study it',
    observationSourceLabel: 'Observation basis',
    uniqueTraitsLabel: 'Unique Characteristics',
    interestingFactsLabel: 'Interesting Scientific Facts',
    visualizationNoteLabel: '3D Model & Data Note',
    quizTitle: 'Knowledge Check',
    quizSubtitle: 'Test what you learned about this planet.',
    quizQuestionProgress: 'Question',
    quizScoreLabel: 'Score',
    quizCorrect: 'Correct!',
    quizIncorrect: 'Not quite — here is why:',
    quizNextQuestion: 'Next Question',
    quizFinish: 'See Results',
    quizRetry: 'Try Again',
    quizCompleteTitle: 'Quiz Completed',
    quizDifficultyEasy: 'Easy',
    quizDifficultyMedium: 'Medium',
    quizDifficultyChallenge: 'Challenge',
    compareTitle: 'Planet Comparison Lab',
    compareSubtitle: 'Select any two planets to compare scale, distance, temperature, and composition.',
    comparePlanetA: 'First Planet',
    comparePlanetB: 'Second Planet',
    compareVisualScale: 'Relative Size & Diameter',
    compareDistanceScale: 'Distance from the Sun',
    compareTemperature: 'Temperature Comparison',
    compareTimeAndOrbit: 'Day & Year Length',
    compareStructure: 'Type & Surface Structure',
    compareMoonsAndGravity: 'Moons & Surface Gravity',
    close: 'Close',
    switchLanguageLabel: 'العربية',
    noSolidSurfaceShort: 'Fluid / No solid surface',
    solidSurfaceShort: 'Solid rocky surface',
    earthBaseline: 'Earth = 1.0x',
  },
  ar: {
    brandTitle: 'أطلس هيليوس',
    solarSystemEyebrow: 'النظام الشمسي التفاعلي ثلاثي الأبعاد',
    heroTitle: 'استكشف نظامنا الشمسي بتقنية ثلاثية الأبعاد',
    heroSubtitle:
      'در حول الشمس، حرّك الكاميرا بحرية، واضغط على أي كوكب من الكواكب الثمانية لاستكشاف بنيته، ومعالمه العلمية، ومقارناته، واختباراته التعليمية.',
    comparePlanets: 'مقارنة الكواكب',
    exploreRandom: 'استكشف الأرض',
    pauseOrbits: 'إيقاف مؤقت',
    resumeOrbits: 'تشغيل',
    resetCamera: 'إعادة ضبط العرض',
    backToSolarSystem: 'النظام الشمسي',
    clickToExplore: 'اضغط على الكوكب للاستكشاف',
    exploredProgress: 'المستكشفة',
    quizzesProgress: 'الاختبارات',
    exploredBadge: 'تم الاستكشاف',
    quizPassedBadge: 'أُنجز الاختبار',
    hidePanel: 'إخفاء اللوحة',
    showPanel: 'إظهار اللوحة',
    focusPlanet: 'توسيط الكوكب',
    dragToRotateHint: 'اسحب للتدوير · مرّر للتقريب · اضغط على المعالم للتفاصيل',
    venusRadarLabel: 'رادار ماجلان',
    venusCloudLabel: 'الغيوم الكبريتية',
    tabOverview: 'نظرة عامة',
    tabFeatures: 'المعالم والبنية',
    tabFacts: 'حقائق علمية',
    tabQuiz: 'اختبار',
    diameterLabel: 'القطر',
    distanceSunLabel: 'البعد عن الشمس',
    temperatureLabel: 'درجة الحرارة',
    rotationLabel: 'طول اليوم (الدوران)',
    orbitalPeriodLabel: 'طول السنة (المدار)',
    moonsLabel: 'الأقمار',
    gravityLabel: 'الجاذبية',
    sizeVsEarthLabel: 'الحجم مقارنة بالأرض',
    majorMoonsLabel: 'أبرز الأقمار',
    surfaceProfileLabel: 'التركيب والبنية الفيزيائية',
    gasEnvelopeNoticeTitle: 'لا يوجد سطح صلب',
    gasEnvelopeNoticeBody:
      'على عكس الكواكب الصخرية، لا يمتلك هذا الكوكب العملاق قشرة صلبة للوقوف عليها؛ بل يتدرج غلافه الجوي نحو طبقات سائلة وكثيفة ومضغوطة في العمق.',
    atmosphereCompositionLabel: 'مكونات الغلاف الجوي',
    internalStructureLabel: 'البنية الداخلية (اضغط على الطبقة للتفاصيل)',
    clickableFeaturesTitle: 'معالم علمية تفاعلية',
    clickableFeaturesHint: 'اختر معلماً أدناه أو اضغط على علامته مباشرة فوق الكوكب ثلاثي الأبعاد.',
    scientificSignificanceLabel: 'الأهمية العلمية',
    observationSourceLabel: 'مصدر الرصد',
    uniqueTraitsLabel: 'الخصائص الفريدة',
    interestingFactsLabel: 'حقائق علمية مثيرة',
    visualizationNoteLabel: 'ملاحظة علمية حول النموذج',
    quizTitle: 'اختبر معلوماتك',
    quizSubtitle: 'تحقق مما تعلمته عن هذا الكوكب.',
    quizQuestionProgress: 'السؤال',
    quizScoreLabel: 'النتيجة',
    quizCorrect: 'إجابة صحيحة!',
    quizIncorrect: 'ليست دقيقة — إليك التوضيح:',
    quizNextQuestion: 'السؤال التالي',
    quizFinish: 'عرض النتيجة',
    quizRetry: 'أعد المحاولة',
    quizCompleteTitle: 'اكتمل الاختبار',
    quizDifficultyEasy: 'سهل',
    quizDifficultyMedium: 'متوسط',
    quizDifficultyChallenge: 'تحدٍ',
    compareTitle: 'مختبر مقارنة الكواكب',
    compareSubtitle: 'اختر أي كوكبين لمقارنة الحجم، والبعد عن الشمس، ودرجة الحرارة، والتركيب.',
    comparePlanetA: 'الكوكب الأول',
    comparePlanetB: 'الكوكب الثاني',
    compareVisualScale: 'الحجم النسبي والقطر',
    compareDistanceScale: 'المسافة عن الشمس',
    compareTemperature: 'مقارنة درجات الحرارة',
    compareTimeAndOrbit: 'طول اليوم وطول السنة',
    compareStructure: 'النوع والبنية السطحية',
    compareMoonsAndGravity: 'الأقمار والجاذبية',
    close: 'إغلاق',
    switchLanguageLabel: 'English',
    noSolidSurfaceShort: 'غلاف مائع / بلا سطح صلب',
    solidSurfaceShort: 'سطح صخري صلب',
    earthBaseline: 'الأرض = 1.0x',
  },
};
