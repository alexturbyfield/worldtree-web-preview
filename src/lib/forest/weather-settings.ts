import snowMask from './weather-snow-mask.json';

export const weatherOptions = [
  {value: 'original', label: 'Scene weather'},
  {value: 'rain', label: 'Rain'},
  {value: 'snow', label: 'Snow'},
  {value: 'fog', label: 'Fog'},
] as const;

export type SceneWeather = typeof weatherOptions[number]['value'];

type WeatherLocation = {
  location: {lat: number; lon: number} | null;
  ecoregion: object | null;
};

export function allowsSnow({location, ecoregion}: WeatherLocation) {
  if (!location || !ecoregion) return false;
  // NOAA PSL GHCN+CAMS 1991–2020 coldest-month normals, in half-degree cells.
  const row = Math.min(359, Math.floor((90 - location.lat) * 2));
  const column = Math.floor(((location.lon + 360) % 360) * 2);
  const ranges = snowMask[row] ?? [];
  for (let i = 0; i < ranges.length; i += 2) {
    if (column >= ranges[i] && column < ranges[i + 1]) return true;
  }
  return false;
}

export function readWeather(search: string, context: WeatherLocation): SceneWeather {
  const value = new URLSearchParams(search).get('weather');
  if (value === 'rain' || value === 'fog' || (value === 'snow' && allowsSnow(context))) return value;
  return 'original';
}
