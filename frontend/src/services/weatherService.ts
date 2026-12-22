export type WeatherIconKind = 'sun' | 'partly-cloudy' | 'cloudy' | 'rain' | 'snow';

export interface DailyForecastItem {
  day: string;
  dateStr?: string;
  weatherCode?: number;
  temp: number;
  iconKind: WeatherIconKind;
  cond: string;
}

export interface LiveWeatherResult {
  tempC: number;
  humidity: number;
  windKmH: number;
  weatherCode?: number;
  condition: string;
  iconKind: WeatherIconKind;
  weeklyForecast: DailyForecastItem[];
  fetchedAt: number;
}

const CACHE_TTL_MS = 5 * 60 * 1000;
const weatherCache = new Map<string, LiveWeatherResult>();

const UZ_WEEKDAYS = ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'];

export function mapWmoCode(code: number): { condition: string; iconKind: WeatherIconKind } {
  if (code === 0) return { condition: 'Ochiq osmon', iconKind: 'sun' };
  if (code === 1 || code === 2) return { condition: 'Biroz bulutli', iconKind: 'partly-cloudy' };
  if (code === 3) return { condition: 'Bulutli', iconKind: 'cloudy' };
  if (code === 45 || code === 48) return { condition: 'Tuman', iconKind: 'cloudy' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { condition: 'Yomg‘irli', iconKind: 'rain' };
  }
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) {
    return { condition: 'Qorli', iconKind: 'snow' };
  }
  if (code >= 95) return { condition: 'Momaqaldiroq', iconKind: 'rain' };
  return { condition: 'Bulutli', iconKind: 'partly-cloudy' };
}

const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string) ||
  (isLocalhost ? 'http://localhost:5050/api' : '/api');

export async function fetchLiveWeather(lat: number, lng: number): Promise<LiveWeatherResult | null> {
  const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  const cached = weatherCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }

  try {
    let data: any = null;
    try {
      const backendRes = await fetch(`${API_BASE_URL}/weather?lat=${lat}&lng=${lng}`);
      if (backendRes.ok) {
        data = await backendRes.json();
      }
    } catch {
      // ignore and try direct Open-Meteo
    }

    if (!data) {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max&timezone=auto`;
      const res = await fetch(url);
      if (!res.ok) return null;
      data = await res.json();
    }

    const current = data?.current;
    if (!current || typeof current.temperature_2m !== 'number') return null;

    const currentWmo = mapWmoCode(Number(current.weather_code ?? 0));
    const dailyTimes: string[] = Array.isArray(data?.daily?.time) ? data.daily.time : [];
    const dailyCodes: number[] = Array.isArray(data?.daily?.weather_code) ? data.daily.weather_code : [];
    const dailyMaxTemps: number[] = Array.isArray(data?.daily?.temperature_2m_max) ? data.daily.temperature_2m_max : [];

    const weeklyForecast: DailyForecastItem[] = dailyTimes.slice(0, 7).map((dateStr, idx) => {
      const dt = new Date(`${dateStr}T12:00:00`);
      const dayLabel = Number.isNaN(dt.getTime()) ? dateStr : UZ_WEEKDAYS[dt.getDay()];
      const wmo = mapWmoCode(Number(dailyCodes[idx] ?? 0));
      return {
        day: dayLabel,
        dateStr,
        weatherCode: Number(dailyCodes[idx] ?? 0),
        temp: Math.round(Number(dailyMaxTemps[idx] ?? current.temperature_2m)),
        iconKind: wmo.iconKind,
        cond: wmo.condition
      };
    });

    const result: LiveWeatherResult = {
      tempC: Math.round(current.temperature_2m),
      humidity: Math.round(Number(current.relative_humidity_2m ?? 50)),
      windKmH: Math.round(Number(current.wind_speed_10m ?? 5)),
      weatherCode: Number(current.weather_code ?? 0),
      condition: currentWmo.condition,
      iconKind: currentWmo.iconKind,
      weeklyForecast,
      fetchedAt: Date.now()
    };

    weatherCache.set(key, result);
    return result;
  } catch {
    return null;
  }
}
