export const waterfrontOptions = [
  {value: 'original', label: 'Original setting'},
  {value: 'lake', label: 'Lake'},
  {value: 'river', label: 'River'},
  {value: 'ocean', label: 'Ocean'},
] as const;

export type Waterfront = typeof waterfrontOptions[number]['value'];

export const pugetRiverReferenceUrl = '/explore?lat=47.6062&lon=-122.3321&habitat=forest&seed=116&density=36&structure=grove-1&appearance=garden&wind=0&mode=painterly&encounter=1&camera=human&conditional=0&composition=C&groundLighting=B&illumination=on&waterfront=river';

export function readWaterfront(search: string): Waterfront {
  const value = new URLSearchParams(search).get('waterfront');
  return value === 'lake' || value === 'river' || value === 'ocean' ? value : 'original';
}
