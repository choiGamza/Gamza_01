import { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Timer,
  Utensils,
  Wind,
} from 'lucide-react';

type BriefingTab = 'weather' | 'pomodoro' | 'lunch';

interface WeatherState {
  loading: boolean;
  error: boolean;
  temp: number;
  maxTemp: number;
  minTemp: number;
  humidity: number;
  windSpeed: number;
  code: number;
}

interface LunchMenu {
  name: string;
  category: string;
  tag: string;
}

const LUNCH_MENUS: LunchMenu[] = [
  { name: '김치찌개 + 계란말이', category: '한식', tag: '실패 없는 국룰' },
  { name: '등심 돈까스', category: '일식', tag: '바삭한 행복' },
  { name: '직화 제육볶음', category: '한식', tag: '든든한 밥도둑' },
  { name: '소고기 쌀국수', category: '아시안', tag: '따뜻한 국물' },
  { name: '연어 · 모둠 초밥', category: '일식', tag: '가볍고 깔끔하게' },
  { name: '마라탕 / 꿔바로우', category: '중식', tag: '스트레스 해소' },
  { name: '얼큰 순대국밥', category: '한식', tag: '속이 확 풀리는 맛' },
  { name: '투움바 파스타', category: '양식', tag: '기분 전환 점심' },
  { name: '수제 치즈버거 세트', category: '양식', tag: '빠르고 맛있게' },
  { name: '돌솥 비빔밥', category: '한식', tag: '건강한 한 끼' },
  { name: '감자탕 · 뼈해장국', category: '한식', tag: '감자 코딩국 추천' },
  { name: '짬뽕 + 탕수육', category: '중식', tag: '비 오는 날 최고' },
];

const POMODORO_PRESETS = [
  { label: '집중 25분', seconds: 25 * 60 },
  { label: '휴식 5분', seconds: 5 * 60 },
  { label: '긴 휴식 15분', seconds: 15 * 60 },
];

function describeWeatherCode(code: number): { label: string; tip: string } {
  if (code === 0) return { label: '맑음', tip: '산뜻한 날씨! 점심 산책하기 딱 좋아요.' };
  if (code <= 3) return { label: '구름 조금', tip: '눈부시지 않고 쾌적한 업무 날씨예요.' };
  if (code <= 48) return { label: '안개', tip: '시야가 흐려요. 퇴근길 안전 운전하세요.' };
  if (code <= 57) return { label: '이슬비', tip: '가벼운 우산을 챙기면 좋아요.' };
  if (code <= 67) return { label: '비', tip: '비 오는 날엔 따뜻한 국물과 집중 코딩!' };
  if (code <= 77) return { label: '눈', tip: '눈길 미끄럼 주의! 따뜻한 음료 한 잔 어때요?' };
  if (code <= 82) return { label: '소나기', tip: '갑작스런 소나기에 대비해 우산 챙기세요.' };
  return { label: '뇌우', tip: '오늘은 실내에서 안전하게 업무에 집중해요.' };
}

function WeatherIcon({ code }: { code: number }) {
  if (code === 0) return <Sun className="h-9 w-9 text-amber-500" />;
  if (code <= 2) return <CloudSun className="h-9 w-9 text-amber-500" />;
  if (code === 3) return <Cloud className="h-9 w-9 text-slate-400" />;
  if (code <= 48) return <CloudFog className="h-9 w-9 text-slate-400" />;
  if (code <= 57) return <CloudDrizzle className="h-9 w-9 text-sky-500" />;
  if (code <= 67 || (code >= 80 && code <= 82)) return <CloudRain className="h-9 w-9 text-sky-600" />;
  if (code <= 77) return <CloudSnow className="h-9 w-9 text-cyan-500" />;
  return <CloudLightning className="h-9 w-9 text-indigo-500" />;
}

export function DailyBriefingWidget() {
  const [tab, setTab] = useState<BriefingTab>('weather');

  /* ===== 1. 서울 실시간 날씨 (Open-Meteo 무료 API, 키 불필요) ===== */
  const [weather, setWeather] = useState<WeatherState>({
    loading: true,
    error: false,
    temp: 0,
    maxTemp: 0,
    minTemp: 0,
    humidity: 0,
    windSpeed: 0,
    code: 0,
  });

  useEffect(() => {
    let active = true;
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.9780&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FSeoul';

    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error('weather fetch failed');
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setWeather({
          loading: false,
          error: false,
          temp: Math.round(data?.current?.temperature_2m ?? 0),
          humidity: Math.round(data?.current?.relative_humidity_2m ?? 0),
          windSpeed: Number((data?.current?.wind_speed_10m ?? 0).toFixed(1)),
          code: Number(data?.current?.weather_code ?? 0),
          maxTemp: Math.round(data?.daily?.temperature_2m_max?.[0] ?? 0),
          minTemp: Math.round(data?.daily?.temperature_2m_min?.[0] ?? 0),
        });
      })
      .catch(() => {
        if (!active) return;
        setWeather((prev) => ({ ...prev, loading: false, error: true }));
      });

    return () => {
      active = false;
    };
  }, []);

  /* ===== 2. 뽀모도로 집중 타이머 ===== */
  const [presetIdx, setPresetIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(POMODORO_PRESETS[0].seconds);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const totalSec = POMODORO_PRESETS[presetIdx].seconds;
  const progressRatio = totalSec > 0 ? (totalSec - remainingSec) / totalSec : 0;
  const mm = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const ss = String(remainingSec % 60).padStart(2, '0');

  const handleSelectPreset = (idx: number) => {
    setPresetIdx(idx);
    setTimerRunning(false);
    setRemainingSec(POMODORO_PRESETS[idx].seconds);
  };

  /* ===== 3. 오늘의 점심 메뉴 룰렛 ===== */
  const [lunchIdx, setLunchIdx] = useState<number>(() => new Date().getDate() % LUNCH_MENUS.length);
  const [spinning, setSpinning] = useState(false);
  const spinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) {
        window.clearInterval(spinTimerRef.current);
      }
    };
  }, []);

  const handleSpinLunch = () => {
    if (spinning) return;
    setSpinning(true);
    let ticks = 0;
    const targetTicks = 14 + Math.floor(Math.random() * 8);

    spinTimerRef.current = window.setInterval(() => {
      ticks += 1;
      setLunchIdx((prev) => (prev + 1 + Math.floor(Math.random() * 3)) % LUNCH_MENUS.length);
      if (ticks >= targetTicks) {
        if (spinTimerRef.current !== null) {
          window.clearInterval(spinTimerRef.current);
          spinTimerRef.current = null;
        }
        setSpinning(false);
      }
    }, 75);
  };

  const weatherMeta = describeWeatherCode(weather.code);
  const currentLunch = LUNCH_MENUS[lunchIdx];

  return (
    <section className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
      {/* 헤더 + 탭 스위치 */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
        <div className="flex items-center gap-2 font-bold text-slate-900">
          <Sparkles className="h-[18px] w-[18px] text-indigo-600" />
          <span>데일리 브리핑</span>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setTab('weather')}
            className={`rounded-lg px-2 py-1 transition-colors ${
              tab === 'weather' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            날씨
          </button>
          <button
            type="button"
            onClick={() => setTab('pomodoro')}
            className={`rounded-lg px-2 py-1 transition-colors ${
              tab === 'pomodoro' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            집중
          </button>
          <button
            type="button"
            onClick={() => setTab('lunch')}
            className={`rounded-lg px-2 py-1 transition-colors ${
              tab === 'lunch' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            점심
          </button>
        </div>
      </div>

      {/* 본문 */}
      <div className="flex flex-1 flex-col justify-between p-5">
        {tab === 'weather' && (
          <div className="flex flex-1 flex-col justify-between space-y-4">
            {weather.loading ? (
              <div className="flex flex-1 items-center justify-center py-8 text-sm text-slate-400">
                서울 날씨 불러오는 중...
              </div>
            ) : weather.error ? (
              <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
                <CloudSun className="h-9 w-9 text-amber-400" />
                <p className="mt-2 text-sm font-bold text-slate-700">날씨 정보를 불러오지 못했습니다</p>
                <p className="mt-1 text-xs text-slate-400">
                  네트워크 상태를 확인하거나 상단 집중 · 점심 탭을 이용해 보세요.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between rounded-2xl bg-gradient-to-br from-sky-50 via-indigo-50/60 to-white p-4 border border-sky-100">
                  <div>
                    <p className="text-xs font-semibold text-sky-700">서울특별시 · 실시간</p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold tracking-tight text-slate-900">
                        {weather.temp}°C
                      </span>
                      <span className="text-xs font-bold text-slate-600">{weatherMeta.label}</span>
                    </div>
                    <p className="mt-1 text-[11px] font-medium text-slate-500">
                      최저 <strong className="text-sky-600">{weather.minTemp}°</strong> / 최고{' '}
                      <strong className="text-rose-500">{weather.maxTemp}°</strong>
                    </p>
                  </div>
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-xs">
                    <WeatherIcon code={weather.code} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5">
                    <Droplets className="h-4 w-4 text-sky-500" />
                    <div>
                      <p className="text-[10px] text-slate-400">습도</p>
                      <p className="font-bold text-slate-700">{weather.humidity}%</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5">
                    <Wind className="h-4 w-4 text-indigo-500" />
                    <div>
                      <p className="text-[10px] text-slate-400">풍속</p>
                      <p className="font-bold text-slate-700">{weather.windSpeed} m/s</p>
                    </div>
                  </div>
                </div>

                <p className="rounded-xl bg-amber-50/80 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                  💡 {weatherMeta.tip}
                </p>
              </>
            )}
          </div>
        )}

        {tab === 'pomodoro' && (
          <div className="flex flex-1 flex-col items-center justify-between space-y-3">
            {/* 프리셋 선택 */}
            <div className="flex w-full gap-1.5">
              {POMODORO_PRESETS.map((p, idx) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => handleSelectPreset(idx)}
                  className={`flex-1 rounded-xl px-2 py-1.5 text-[11px] font-bold transition-colors ${
                    presetIdx === idx
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* 원형 타이머 */}
            <div className="relative flex h-32 w-32 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="8"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke={timerRunning ? '#4f46e5' : '#94a3b8'}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 52}
                  strokeDashoffset={2 * Math.PI * 52 * (1 - progressRatio)}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="font-mono text-2xl font-extrabold text-slate-900">
                  {mm}:{ss}
                </span>
                <span className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                  <Timer className="h-3 w-3" />
                  {remainingSec === 0 ? '완료!' : timerRunning ? '집중 중' : '대기 중'}
                </span>
              </div>
            </div>

            {/* 제어 버튼 */}
            <div className="flex w-full gap-2">
              <button
                type="button"
                onClick={() => {
                  if (remainingSec === 0) {
                    setRemainingSec(totalSec);
                  }
                  setTimerRunning((prev) => !prev);
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition-colors ${
                  timerRunning
                    ? 'bg-amber-500 hover:bg-amber-600'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {timerRunning ? '일시정지' : '시작하기'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setRemainingSec(totalSec);
                }}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-600 transition-colors hover:bg-slate-100"
                title="초기화"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {tab === 'lunch' && (
          <div className="flex flex-1 flex-col justify-between space-y-4">
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-orange-50/60 to-white px-4 py-6 text-center">
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-amber-700 shadow-2xs">
                <Utensils className="h-3 w-3" />
                {currentLunch.category}
              </span>
              <p
                className={`mt-3 text-xl font-extrabold tracking-tight text-slate-900 transition-transform ${
                  spinning ? 'scale-105 text-indigo-600' : ''
                }`}
              >
                {currentLunch.name}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">#{currentLunch.tag}</p>
            </div>

            <button
              type="button"
              disabled={spinning}
              onClick={handleSpinLunch}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-indigo-500/20 transition-all hover:brightness-110 disabled:opacity-70"
            >
              <Sparkles className={`h-4 w-4 ${spinning ? 'animate-spin' : ''}`} />
              {spinning ? '오늘의 점심 고르는 중...' : '오늘 점심 룰렛 돌리기'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
