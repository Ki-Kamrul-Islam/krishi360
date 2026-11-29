// The 15 crop lifecycle stages (Module 03) in order.
export const LIFECYCLE = [
  'landPreparation', 'soilPreparation', 'seedSelection', 'seedSowing', 'seedlingPreparation',
  'transplanting', 'fertilization', 'irrigation', 'weedManagement', 'pestManagement',
  'diseaseManagement', 'monitoring', 'harvesting', 'storage', 'selling',
];

// Bangladesh seasons.
export const SEASONS = ['rabi', 'kharif1', 'kharif2'];

export const CROP_CATEGORIES = ['cereal', 'vegetable', 'pulse', 'oilseed', 'spice', 'fruit', 'fiber', 'other'];
export const OWNERSHIP = ['own', 'lease', 'share'];
export const SOIL_TYPES = ['clay', 'loam', 'sandy', 'siltLoam', 'other'];
// Phase 03
export const MATERIAL_KINDS = ['seed', 'fertilizer', 'pesticide'];
export const MATERIAL_UNITS = ['kg', 'g', 'l', 'ml', 'bag', 'packet', 'piece'];
export const FERTILIZER_TYPES = ['chemical', 'organic', 'biofertilizer', 'other'];
export const FERTILIZER_SUGGEST = ['Urea', 'TSP', 'DAP', 'MOP', 'Gypsum', 'Zinc', 'Boron', 'Organic Fertilizer', 'Vermicompost'];
export const PESTICIDE_CATEGORIES = ['insecticide', 'fungicide', 'herbicide', 'miticide', 'other'];
export const PPE_ITEMS = ['gloves', 'mask', 'goggles', 'boots', 'longSleeves'];
export const APPLICATION_METHODS = ['broadcast', 'sideDressing', 'foliar', 'spray', 'soil', 'drip', 'other'];
export const IRRIGATION_METHODS = ['flood', 'furrow', 'drip', 'sprinkler', 'alternateWetting', 'other'];
export const MONITOR_TYPES = ['general', 'pest', 'disease', 'weed', 'growth'];
export const SEVERITY = ['none', 'low', 'medium', 'high'];
// Which kind of material an activity type normally uses (used to filter the picker).
export const KIND_FOR_TYPE = {
  fertilization: 'fertilizer',
  pestManagement: 'pesticide',
  diseaseManagement: 'pesticide',
  weedManagement: 'pesticide',
  seedSelection: 'seed',
  seedSowing: 'seed',
};
export const TYPE_FOR_KIND = { seed: 'seedSowing', fertilizer: 'fertilization', pesticide: 'pestManagement' };
export const CYCLE_STATUS =['planned', 'active', 'completed', 'cancelled'];
export const ACTIVITY_STATUS = ['planned', 'done', 'skipped'];
