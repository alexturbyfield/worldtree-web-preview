export const waterfrontOptions = [
  {value: 'original', label: 'Original setting'},
  {value: 'lake', label: 'Lake'},
  {value: 'river', label: 'River'},
  {value: 'ocean', label: 'Ocean'},
] as const;

export type Waterfront = typeof waterfrontOptions[number]['value'];

export function readWaterfront(search: string): Waterfront {
  const value = new URLSearchParams(search).get('waterfront');
  return value === 'lake' || value === 'river' || value === 'ocean' ? value : 'original';
}
