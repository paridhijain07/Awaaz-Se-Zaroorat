/**
 * Fetches live current weather for Indore via free Open-Meteo API (no key required).
 * Falls back safely to typical Indore winter-night temperature (9°C).
 */

export async function fetchIndoreLiveWeather() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    const url =
      "https://api.open-meteo.com/v1/forecast?latitude=22.7196&longitude=75.8577&current=temperature_2m,apparent_temperature,wind_speed_10m";
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error("Weather fetch failed");
    const data = await res.json();
    const current = data?.current;
    if (typeof current?.temperature_2m === "number") {
      return {
        tempCelsius: Math.round(current.temperature_2m),
        feelsLike: Math.round(current.apparent_temperature ?? current.temperature_2m),
        windKmh: Math.round(current.wind_speed_10m ?? 6),
        isLive: true,
      };
    }
  } catch {
    // fallback below
  } finally {
    clearTimeout(timeout);
  }
  return { tempCelsius: 9, feelsLike: 7, windKmh: 8, isLive: false };
}
