import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  AlertTriangle,
  Cloud,
  CloudDrizzle,
  CloudRain,
  CloudSun,
  Droplets,
  LocateFixed,
  RefreshCw,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
  Wind,
  Zap,
} from 'lucide-react';

type City = { name: string; latitude: number; longitude: number };
type WeatherResponse = {
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    precipitation: number;
    weather_code: number;
    cloud_cover: number;
    wind_speed_10m: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: number[];
    shortwave_radiation: number[];
    cloud_cover: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
    precipitation_sum: number[];
    shortwave_radiation_sum: number[];
    sunrise: string[];
    sunset: string[];
  };
};

const CITIES: City[] = [
  { name: 'Bhubaneswar', latitude: 20.2961, longitude: 85.8245 },
  { name: 'Cuttack', latitude: 20.4625, longitude: 85.883 },
  { name: 'Puri', latitude: 19.8135, longitude: 85.8312 },
  { name: 'Rourkela', latitude: 22.2604, longitude: 84.8536 },
  { name: 'Sambalpur', latitude: 21.4669, longitude: 83.9812 },
  { name: 'Berhampur', latitude: 19.3149, longitude: 84.7941 },
];

function weatherLabel(code: number) {
  if (code === 0) return 'Clear sky';
  if ([1, 2].includes(code)) return 'Mostly clear';
  if (code === 3) return 'Overcast';
  if ([45, 48].includes(code)) return 'Fog';
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow';
  if ([95, 96, 99].includes(code)) return 'Thunderstorm';
  return 'Current conditions';
}

function WeatherIcon({ code, className = 'h-7 w-7' }: { code: number; className?: string }) {
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return <CloudRain className={className} />;
  if ([51, 53, 55, 56, 57].includes(code)) return <CloudDrizzle className={className} />;
  if (code === 0) return <Sun className={className} />;
  if ([1, 2].includes(code)) return <CloudSun className={className} />;
  return <Cloud className={className} />;
}

function formatHour(value: string) {
  const hour = value.slice(11, 13);
  const number = Number(hour);
  return `${number % 12 || 12}${number >= 12 ? 'PM' : 'AM'}`;
}

function formatDay(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

function solarRating(mj: number) {
  if (mj >= 18) return { label: 'Excellent', tone: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
  if (mj >= 14) return { label: 'Good', tone: 'text-lime-700 bg-lime-50 border-lime-200' };
  if (mj >= 9) return { label: 'Moderate', tone: 'text-amber-700 bg-amber-50 border-amber-200' };
  return { label: 'Low', tone: 'text-slate-700 bg-slate-100 border-slate-200' };
}

function MetricCard({ icon, label, value, detail }: { icon: ReactNode; label: string; value: string; detail: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">{icon}<span>{label}</span></div>
      <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">{value}</div>
      <div className="mt-1 text-xs text-slate-500">{detail}</div>
    </div>
  );
}

export function WeatherSolarPage() {
  const [city, setCity] = useState<City>(CITIES[0]);
  const [locationLabel, setLocationLabel] = useState('Bhubaneswar, Odisha');
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [panelCapacity, setPanelCapacity] = useState(3);
  const [lastUpdated, setLastUpdated] = useState('');

  const loadWeather = useCallback(async (selectedCity: City, signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({
      latitude: String(selectedCity.latitude),
      longitude: String(selectedCity.longitude),
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,wind_speed_10m',
      hourly: 'temperature_2m,precipitation_probability,shortwave_radiation,cloud_cover',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,shortwave_radiation_sum,sunrise,sunset',
      timezone: 'auto',
      forecast_days: '7',
    });
    try {
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, { signal });
      if (!response.ok) throw new Error(`Weather service returned ${response.status}. Please try again.`);
      const data = (await response.json()) as WeatherResponse;
      if (!data.current || !data.daily || !data.hourly) throw new Error('Weather data is incomplete for this location.');
      setWeather(data);
      setLastUpdated(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unable to load weather right now.');
      setWeather(null);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadWeather(city, controller.signal);
    return () => controller.abort();
  }, [city, loadWeather]);

  const today = weather?.daily;
  const current = weather?.current;
  const currentDayIndex = today ? Math.max(0, today.time.findIndex((date) => date === current?.time.slice(0, 10))) : 0;
  const radiationToday = today?.shortwave_radiation_sum[currentDayIndex] ?? 0;
  const estimatedEnergy = (radiationToday / 3.6) * panelCapacity * 0.8;
  const rating = solarRating(radiationToday);

  const nextHours = useMemo(() => {
    if (!weather) return [];
    const start = Math.max(0, weather.hourly.time.findIndex((time) => time >= weather.current.time.slice(0, 13)));
    return weather.hourly.time.slice(start, start + 8).map((time, offset) => ({
      time,
      temperature: weather.hourly.temperature_2m[start + offset],
      rain: weather.hourly.precipitation_probability[start + offset],
      radiation: weather.hourly.shortwave_radiation[start + offset],
      clouds: weather.hourly.cloud_cover[start + offset],
    }));
  }, [weather]);

  const advisories = useMemo(() => {
    if (!weather) return [];
    const first = weather.daily;
    const index = currentDayIndex;
    const rainChance = first.precipitation_probability_max[index] ?? 0;
    const rainAmount = first.precipitation_sum[index] ?? 0;
    const cloud = current?.cloud_cover ?? 0;
    const wind = current?.wind_speed_10m ?? 0;
    const items: { title: string; description: string; tone: string }[] = [];
    if (rainChance >= 70 || rainAmount >= 15) {
      items.push({ title: 'Rain and waterlogging watch', description: `Forecast rain chance is ${rainChance}% with ${rainAmount.toFixed(1)} mm expected. Review known low-lying and drainage hotspots.`, tone: 'border-amber-200 bg-amber-50 text-amber-900' });
    }
    if (radiationToday < 10 || cloud >= 80) {
      items.push({ title: 'Reduced solar generation expected', description: 'Cloud cover or forecast solar radiation may reduce rooftop solar output. Plan flexible loads where possible.', tone: 'border-sky-200 bg-sky-50 text-sky-900' });
    }
    if (wind >= 35) {
      items.push({ title: 'Wind advisory for outdoor work', description: `Current wind speed is ${wind.toFixed(0)} km/h. Take care with temporary structures and exposed work sites.`, tone: 'border-orange-200 bg-orange-50 text-orange-900' });
    }
    if (items.length === 0) {
      items.push({ title: 'No major weather-driven advisory', description: 'Current forecast indicators do not cross the demo advisory thresholds. Continue normal monitoring.', tone: 'border-emerald-200 bg-emerald-50 text-emerald-900' });
    }
    return items;
  }, [weather, currentDayIndex, current, radiationToday]);

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Location access is not supported by this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextCity = { name: 'My location', latitude: position.coords.latitude, longitude: position.coords.longitude };
        setLocationLabel('Your current location');
        setCity(nextCity);
      },
      () => setError('Location permission was denied or unavailable. Choose a city from the list instead.'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const chooseCity = (name: string) => {
    const selected = CITIES.find((item) => item.name === name);
    if (selected) {
      setCity(selected);
      setLocationLabel(`${selected.name}, Odisha`);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-sky-950 to-emerald-950 p-5 text-white shadow-lg sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-100"><Sun className="h-3.5 w-3.5" /> City climate & solar intelligence</div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Weather that helps cities plan smarter.</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-200">Live weather conditions, solar generation outlook and simple weather-driven civic advisories for Odisha cities.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Choose city" value={CITIES.some((item) => item.name === city.name) ? city.name : ''} onChange={(event) => chooseCity(event.target.value)} className="rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm text-white outline-none [&>option]:text-slate-900">
              {!CITIES.some((item) => item.name === city.name) && <option value="">Custom location</option>}
              {CITIES.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
            </select>
            <button type="button" onClick={useMyLocation} className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm font-medium hover:bg-white/20"><LocateFixed className="h-4 w-4" /> My location</button>
            <button type="button" onClick={() => loadWeather(city)} disabled={loading} className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-60"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-5 border-t border-white/15 pt-5">
          <div>
            <p className="text-sm text-slate-300">{locationLabel}</p>
            {loading && !current ? <p className="mt-1 text-3xl font-bold">Loading weather…</p> : current ? <div className="mt-1 flex items-center gap-3"><WeatherIcon code={current.weather_code} className="h-10 w-10 text-amber-300" /><span className="text-5xl font-bold tracking-tight tabular-nums">{Math.round(current.temperature_2m)}°</span><span className="pb-1 text-sm text-slate-200">{weatherLabel(current.weather_code)}</span></div> : <p className="mt-1 text-2xl font-bold">Weather unavailable</p>}
          </div>
          <div className="text-xs text-slate-300">{lastUpdated ? `Updated ${lastUpdated} local time` : 'Live forecast'} · Powered by Open-Meteo</div>
        </div>
      </section>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}

      {current && (
        <>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard icon={<Thermometer className="h-4 w-4 text-orange-600" />} label="Feels like" value={`${Math.round(current.apparent_temperature)}°C`} detail="Apparent temperature" />
            <MetricCard icon={<Droplets className="h-4 w-4 text-sky-600" />} label="Humidity" value={`${Math.round(current.relative_humidity_2m)}%`} detail="Relative humidity" />
            <MetricCard icon={<Wind className="h-4 w-4 text-teal-600" />} label="Wind speed" value={`${Math.round(current.wind_speed_10m)} km/h`} detail="At 10 metres" />
            <MetricCard icon={<Cloud className="h-4 w-4 text-slate-600" />} label="Cloud cover" value={`${Math.round(current.cloud_cover)}%`} detail={`${current.precipitation.toFixed(1)} mm precipitation now`} />
          </section>

          <section className="grid gap-5 lg:grid-cols-12">
            <div className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Zap className="h-4 w-4 text-amber-500" /> Solar generation outlook</div><p className="mt-1 text-xs text-slate-500">Forecast solar radiation converted into an indicative rooftop PV estimate.</p></div>
                <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${rating.tone}`}>{rating.label} solar potential</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 p-4"><p className="text-xs font-medium text-amber-900">Estimated energy today</p><p className="mt-1 text-3xl font-bold text-slate-900 tabular-nums">{estimatedEnergy.toFixed(1)} <span className="text-base font-semibold">kWh</span></p><p className="mt-1 text-xs text-slate-600">For a {panelCapacity.toFixed(1)} kWp system</p></div>
                <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-medium text-slate-500">Daily solar radiation</p><p className="mt-1 text-3xl font-bold text-slate-900 tabular-nums">{radiationToday.toFixed(1)} <span className="text-base font-semibold">MJ/m²</span></p><p className="mt-1 text-xs text-slate-500">Forecast global shortwave radiation</p></div>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-3"><label htmlFor="panel-capacity" className="text-sm font-semibold text-slate-800">Your solar panel capacity</label><span className="text-sm font-bold text-emerald-700 tabular-nums">{panelCapacity.toFixed(1)} kWp</span></div>
                <input id="panel-capacity" type="range" min="0.5" max="20" step="0.5" value={panelCapacity} onChange={(event) => setPanelCapacity(Number(event.target.value))} className="mt-3 w-full accent-emerald-700" />
                <div className="flex justify-between text-[11px] text-slate-500"><span>0.5 kWp</span><span>20 kWp</span></div>
                <p className="mt-3 text-xs leading-5 text-slate-500">Estimate = forecast irradiation ÷ 3.6 × system capacity × 0.80 performance factor. Actual output depends on panel tilt, orientation, shading, temperature and equipment.</p>
              </div>
            </div>

            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
              <div><h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900"><AlertTriangle className="h-4 w-4 text-amber-600" /> City weather advisories</h2><p className="mt-1 text-xs text-slate-500">Rule-based planning hints from the forecast, not official warnings.</p></div>
              <div className="space-y-3">{advisories.map((item) => <div key={item.title} className={`rounded-xl border p-3 ${item.tone}`}><p className="text-sm font-semibold">{item.title}</p><p className="mt-1 text-xs leading-5 opacity-90">{item.description}</p></div>)}</div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-base font-semibold text-slate-900">Next 8 hours</h2><p className="mt-1 text-xs text-slate-500">Temperature, rain probability and available solar radiation.</p></div><span className="text-xs text-slate-500">Local time</span></div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">{nextHours.map((hour) => <div key={hour.time} className="rounded-xl bg-slate-50 p-3 text-center"><p className="text-xs font-semibold text-slate-600">{formatHour(hour.time)}</p><p className="mt-2 text-xl font-bold text-slate-900 tabular-nums">{Math.round(hour.temperature)}°</p><div className="mt-3 h-16 rounded-md bg-slate-200/70 p-1 flex items-end"><div className="w-full rounded-sm bg-amber-400" style={{ height: `${Math.max(4, Math.min(100, hour.radiation / 900 * 100))}%` }} /></div><p className="mt-1 text-[10px] text-slate-500">{Math.round(hour.radiation)} W/m²</p><p className="mt-1 text-[10px] text-sky-700">Rain {Math.round(hour.rain)}%</p></div>)}</div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-base font-semibold text-slate-900">7-day weather & solar outlook</h2><p className="mt-1 text-xs text-slate-500">Use this forecast to plan energy use and city operations.</p></div><div className="flex items-center gap-3 text-xs text-slate-500"><span className="inline-flex items-center gap-1"><Sunrise className="h-3.5 w-3.5" /> Sunrise</span><span className="inline-flex items-center gap-1"><Sunset className="h-3.5 w-3.5" /> Sunset</span></div></div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-7">{today?.time.map((day, index) => { const mj = today.shortwave_radiation_sum[index] ?? 0; const dayRating = solarRating(mj); const dayEnergy = (mj / 3.6) * panelCapacity * 0.8; return <article key={day} className="rounded-xl border border-slate-200 p-3"><p className="text-xs font-semibold text-slate-700">{formatDay(day)}</p><div className="mt-3 flex items-center justify-between"><WeatherIcon code={today.weather_code[index]} className="h-6 w-6 text-sky-600" /><span className="text-sm font-semibold text-slate-900">{Math.round(today.temperature_2m_max[index])}° <span className="font-normal text-slate-500">/ {Math.round(today.temperature_2m_min[index])}°</span></span></div><p className="mt-3 text-[11px] text-slate-600">{weatherLabel(today.weather_code[index])}</p><div className="mt-2 border-t border-slate-100 pt-2"><p className="text-[11px] text-slate-500">Solar potential</p><span className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${dayRating.tone}`}>{dayRating.label}</span><p className="mt-2 text-sm font-bold text-emerald-800">{dayEnergy.toFixed(1)} kWh</p><p className="text-[10px] text-slate-500">Estimated for {panelCapacity.toFixed(1)} kWp</p></div><div className="mt-2 space-y-1 text-[10px] text-slate-500"><p>Rain chance: {Math.round(today.precipitation_probability_max[index] ?? 0)}%</p><p>Rain: {(today.precipitation_sum[index] ?? 0).toFixed(1)} mm</p><p>Sunrise: {today.sunrise[index]?.slice(11, 16) ?? '—'}</p><p>Sunset: {today.sunset[index]?.slice(11, 16) ?? '—'}</p></div></article>; })}</div>
          </section>
        </>
      )}

      {loading && current && <p className="text-center text-xs text-slate-500">Refreshing forecast…</p>}
      <p className="text-center text-[11px] leading-5 text-slate-500">Weather and solar forecast data: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="font-semibold text-sky-700 underline">Open-Meteo</a>. Solar output is an indicative planning estimate, not a guaranteed production figure. Forecasts may change.</p>
    </div>
  );
}
