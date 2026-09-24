// ─────────────────────────────────────────────────────────────
// WEATHER SERVICE — Open-Meteo (free, keyless) + food strategy
// ─────────────────────────────────────────────────────────────
import { WeatherSnapshot } from './types';

const WMO: Record<number, string> = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Fog', 48: 'Depositing rime fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Dense drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Heavy freezing rain',
  71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains',
  80: 'Rain showers', 81: 'Rain showers', 82: 'Violent rain showers',
  85: 'Snow showers', 86: 'Heavy snow showers', 95: 'Thunderstorm',
  96: 'Thunderstorm with hail', 99: 'Severe thunderstorm with hail',
};

function bandOf(t: number): WeatherSnapshot['band'] {
  if (t >= 32) return 'hot';
  if (t >= 24) return 'warm';
  if (t >= 15) return 'mild';
  if (t >= 3) return 'cold';
  return 'freezing';
}

const STRATEGY: Record<WeatherSnapshot['band'], WeatherSnapshot['foodStrategy']> = {
  hot: 'cooling', warm: 'light', mild: 'balanced', cold: 'warming', freezing: 'hearty',
};

export async function fetchWeather(lat: number, lon: number): Promise<WeatherSnapshot | null> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const j = (await res.json()) as { current?: { temperature_2m?: number; weather_code?: number; is_day?: number } };
    const cur = j.current;
    if (!cur || typeof cur.temperature_2m !== 'number') return null;
    const temperature = Math.round(cur.temperature_2m * 10) / 10;
    const code = cur.weather_code ?? 0;
    const band = bandOf(temperature);
    return {
      temperature,
      weatherCode: code,
      description: WMO[code] ?? 'Cloudy',
      isDay: cur.is_day !== 0,
      band,
      foodStrategy: STRATEGY[band],
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

/**
 * CITY-level weather. The assessment used to fetch the COUNTRY centroid
 * (Anuradhapura was reading Kandy-area temps). Open-Meteo's free geocoder
 * resolves the actual city; falls back to the country coords on any miss.
 */
export async function fetchWeatherForCity(
  city: string,
  country: string,
  fallbackLat: number,
  fallbackLon: number,
): Promise<WeatherSnapshot | null> {
  try {
    const q = new URLSearchParams({ name: city, count: '1', language: 'en', format: 'json' });
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${q}`, { signal: AbortSignal.timeout(4000) });
    if (r.ok) {
      const j = (await r.json()) as { results?: { latitude: number; longitude: number; country?: string }[] };
      const hit = j.results?.[0];
      if (hit) return fetchWeather(hit.latitude, hit.longitude);
    }
  } catch { /* fall through to country coords */ }
  return fetchWeather(fallbackLat, fallbackLon);
}
