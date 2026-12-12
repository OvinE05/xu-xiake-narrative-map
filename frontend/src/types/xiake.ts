export type TravelPhase = 'phase1_mountains' | 'phase2_north_south' | 'phase3_southwest';
export type ThemeCategory = 'karst' | 'volcano_geothermal' | 'river_source' | 'famous_mountain' | 'human_story';
export type CoordinatePrecision = 'exact_poi' | 'county_center' | 'approximate_area';
export type AppMode = 'story' | 'explore' | 'labs';
export type UiTheme = 'antique-silk' | 'ming-woodblock';
export type MapBasemapMode = 'antique-silk' | 'ming-woodblock';

export type JourneySceneType =
  | 'rain'
  | 'tiger'
  | 'snow'
  | 'boat'
  | 'bandit'
  | 'cave'
  | 'hardship'
  | 'volcano';

export type JourneyWeatherEffect =
  | 'rain'
  | 'snow'
  | 'torch'
  | 'steam'
  | 'mist'
  | 'ripples'
  | 'leaves';

export type SymbolSpriteId =
  | '01_karst_cave'
  | '02_karst_peaks'
  | '03_underground_river'
  | '04_volcano_geothermal'
  | '05_ancient_pass'
  | '06_mountain_temple'
  | '07_ancient_postroad'
  | '08_river_ferry'
  | '09_bandit_ambush'
  | '10_starvation_hardship'
  | '11_jingwen_stupa'
  | '12_famous_revisit';

export interface AnchorProperties {
  id: string;
  sequence: number;
  precision: CoordinatePrecision;
  ancientName: string;
  modernName: string;
  coordSource: string;
  year: number;
  ganzhiDate: string;
  essayTitle: string;
  originalQuote: string;
  xiakeObservation: string;
  modernGeoScience: string;
  scenicOverview?: string;
  xiakeDetailedNarrative?: string;
  highlights?: string[];
  modernComparison: {
    scenicOrTransport: string;
    imageUrl?: string;
    imageLicense?: string;
    gallery?: Array<{
      url: string;
      caption: string;
      license: string;
    }>;
  };
  phase: TravelPhase;
  categories: ThemeCategory[];
  elevationMeters?: number;
  companion?: 'alone' | 'jingwen' | 'gupu' | 'both' | 'local_guide';
  eventBadge?: 'robbery' | 'starvation' | 'burial' | 'revisit' | 'none';
  audioAmbience?: 'mountain_wind' | 'cave_drip' | 'river_rush' | 'temple_bell';
  modernTranslation?: string;
  cameraPreset?: {
    zoom: number;
    pitch: number;
    bearing: number;
  };
}

export interface AnchorFeature {
  type: 'Feature';
  id: string;
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
  properties: AnchorProperties;
}

export interface AnchorsCollection {
  type: 'FeatureCollection';
  name: string;
  metadata: {
    totalCount: number;
    crs: string;
    textSource: string;
    generatedAt: string;
  };
  features: AnchorFeature[];
}

export interface RouteFeature {
  type: 'Feature';
  id: string;
  geometry: {
    type: 'LineString';
    coordinates: [number, number][];
  };
  properties: {
    phase: TravelPhase;
    name: string;
    color: string;
    years: string;
    description: string;
    anchorCount: number;
    note: string;
  };
}

export interface CitationsData {
  datasetComputed: {
    anchorCount: number;
    phase1Anchors: number;
    phase2Anchors: number;
    phase3Anchors: number;
    fetchedWikisourceTextsCount: number;
    fetchedWikisourceTotalChars: number;
    yunnanSectionChars: number;
    yunnanSharePercent: number;
  };
  institutionalAndPublicCitations: Array<{
    metric: string;
    value: string;
    source: string;
  }>;
}

export interface JourneyInterlude {
  id: string;
  sceneType: JourneySceneType;
  weatherEffect: JourneyWeatherEffect;
  title: string;
  subtitle: string;
  dateLabel: string;
  locationSpan: string;
  weatherOrEventTag: string;
  quote: string;
  sourceBook: string;
  vernacularStory: string;
  historicalNote: string;
  matchToIds: string[];
  fallbackPhase?: TravelPhase;
}

export interface AnchorExtraExcerpt {
  book: string;
  dateNote: string;
  text: string;
}

export interface HistoricalCommentary {
  author: string;
  era: string;
  work: string;
  quote: string;
  significance: string;
}

export interface BiographyMilestone {
  year: string;
  ganzhi: string;
  title: string;
  detail: string;
}

export interface HistoricalSourcesBundle {
  generatedAt: string;
  sourceBasis: string;
  journeyInterludes: JourneyInterlude[];
  anchorExtraExcerpts: Record<string, AnchorExtraExcerpt>;
  historicalArchive: {
    commentaries: HistoricalCommentary[];
    biographyTimeline: BiographyMilestone[];
    manuscriptTransmission: string[];
  };
}
