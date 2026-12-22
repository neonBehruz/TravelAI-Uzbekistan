import React, { useState, useEffect } from 'react';
import { ENABLE_AI_GUIDE, ENABLE_DESTINATIONS } from '../config/features';
import {
  Sparkles,
  MapPin,
  Bot,
  Hotel,
  Globe,
  ArrowRight,
  Clock,
  TrendingUp,
  TrendingDown,
  Utensils,
  Coins,
  Train,
  ShieldAlert,
  ShieldCheck,
  Crown,
  Wallet,
  CloudSun,
  Eye,
  Newspaper,
  ChevronLeft,
  ChevronRight,
  X,
  Zap,
  Activity,
  Languages,
  Camera,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useLocation, CITIES } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';
import { useAudioGuide } from '../context/AudioGuideContext';
import { Place, NearbyPlace } from '../types';
import { api } from '../services/api';
import { signalRService } from '../services/signalr';
import { fetchLiveWeather, LiveWeatherResult } from '../services/weatherService';
import { UzbekFlag } from '../components/UzbekFlag';
import {
  DASHBOARD_STRINGS,
  getDashboardLangKey
} from '../i18n/dashboardTranslations';

interface DashboardPageProps {
  onNavigate: (tab: string, params?: any) => void;
}

interface LiveNewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
  category: string;
  imageUrl?: string | null;
}

interface LiveRateItem {
  code: string;
  name: string;
  rate: number;
  diff: number;
  trend: string;
  date: string;
  isLive: boolean;
}

const WORLD_CLOCK_CITIES = [
  { label: 'Toshkent', flag: '🇺🇿', tz: 'Asia/Tashkent' },
  { label: 'London', flag: '🇬🇧', tz: 'Europe/London' },
  { label: 'Istanbul', flag: '🇹🇷', tz: 'Europe/Istanbul' },
  { label: 'Dubai', flag: '🇦🇪', tz: 'Asia/Dubai' },
  { label: 'Moskva', flag: '🇷🇺', tz: 'Europe/Moscow' },
  { label: 'Tokio', flag: '🇯🇵', tz: 'Asia/Tokyo' }
];

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { t, currentLanguage } = useLanguage();
  const { location } = useLocation();
  const { user } = useAuth();
  const { playAudio } = useAudioGuide();
  const isAdmin = user?.role === 'Admin';

  const langKey = getDashboardLangKey(currentLanguage);
  const dStr = DASHBOARD_STRINGS[langKey] || DASHBOARD_STRINGS.en;

  const [places, setPlaces] = useState<Place[]>([]);
  const [nearby, setNearby] = useState<NearbyPlace[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Dynamic Live Ticker State
  const [tickerIndex, setTickerIndex] = useState(0);

  // Live News State
  const [liveNews, setLiveNews] = useState<LiveNewsItem[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [newsLastUpdated, setNewsLastUpdated] = useState<string | null>(null);
  const [newsIsStale, setNewsIsStale] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedNews, setSelectedNews] = useState<LiveNewsItem | null>(null);

  // Live Currency State
  const [liveRates, setLiveRates] = useState<LiveRateItem[]>([]);
  const [currencyLoading, setCurrencyLoading] = useState(true);
  const [currencyError, setCurrencyError] = useState<string | null>(null);
  const [currencyLastUpdated, setCurrencyLastUpdated] = useState<string | null>(null);

  // Live Rotating City Weather State
  const [cityTickerIndex, setCityTickerIndex] = useState(0);
  const cityList = Object.keys(CITIES);
  const [cityWeatherMap, setCityWeatherMap] = useState<Record<string, LiveWeatherResult | null>>({});

  // Real-time World Clock State
  const [nowTime, setNowTime] = useState(() => new Date());

  const loadLiveNews = async (force = false) => {
    setNewsLoading(true);
    setNewsError(null);
    const res = await api.getLiveNews(force);
    if (res && Array.isArray(res.items) && res.items.length > 0) {
      setLiveNews(res.items);
      setNewsLastUpdated(res.lastUpdatedUtc);
      setNewsIsStale(Boolean(res.isStale));
      if (res.isStale && res.errorMessage) {
        setNewsError(res.errorMessage);
      }
    } else {
      setNewsError(res?.errorMessage || "Jonli yangiliklarni yuklab bo'lmadi.");
    }
    setNewsLoading(false);
  };

  const loadLiveCurrency = async (force = false) => {
    setCurrencyLoading(true);
    setCurrencyError(null);
    const res = force ? await api.refreshCurrencyRates().catch(() => null) : await api.getLiveCurrencyRates();
    if (res && Array.isArray(res.rates) && res.rates.length > 0) {
      setLiveRates(res.rates);
      setCurrencyLastUpdated(res.lastSuccessUtc || res.lastCheckedUtc);
      if (!res.isLive && res.errorMessage) {
        setCurrencyError(res.errorMessage);
      }
    } else {
      setCurrencyError(res?.errorMessage || "Markaziy bank kurslari vaqtincha mavjud emas.");
    }
    setCurrencyLoading(false);
  };

  useEffect(() => {
    void loadLiveNews();
    void loadLiveCurrency();

    // Real-time SignalR news push whenever new articles are published
    signalRService.startConnection();
    const unsubNews = signalRService.onNewsUpdated((payload) => {
      if (payload && Array.isArray(payload.items) && payload.items.length > 0) {
        setLiveNews(payload.items);
        setNewsLastUpdated(payload.lastUpdatedUtc || new Date().toISOString());
        setNewsIsStale(Boolean(payload.isStale));
        setTickerIndex(0);
      }
    });

    // Backup 60-second poll for automatic news updates
    const newsPollTimer = window.setInterval(() => {
      void loadLiveNews(false);
    }, 60000);

    const clockTimer = window.setInterval(() => setNowTime(new Date()), 1000);
    return () => {
      unsubNews();
      window.clearInterval(newsPollTimer);
      window.clearInterval(clockTimer);
    };
  }, []);

  // Auto-rotate ticker headlines every 4.5 seconds
  useEffect(() => {
    if (liveNews.length === 0) return;
    const timer = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % liveNews.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [liveNews.length]);

  // Auto-rotate city weather/spotlight every 6 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCityTickerIndex((prev) => (prev + 1) % cityList.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [cityList.length]);

  const currentCityName = cityList[cityTickerIndex] || 'Samarkand';
  const currentCityInfo = CITIES[currentCityName] || CITIES.Samarkand;

  useEffect(() => {
    let active = true;
    const fetchCity = async () => {
      if (cityWeatherMap[currentCityName] !== undefined) return;
      const w = await fetchLiveWeather(currentCityInfo.lat, currentCityInfo.lng);
      if (active) {
        setCityWeatherMap((prev) => ({ ...prev, [currentCityName]: w }));
      }
    };
    void fetchCity();
    return () => { active = false; };
  }, [currentCityName, currentCityInfo.lat, currentCityInfo.lng]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [placesData, nearbyData] = await Promise.all([
          api.getPlaces(location.city),
          api.getNearbyPlaces(location.latitude, location.longitude, 5)
        ]);
        setPlaces(placesData);
        setNearby(nearbyData);
      } catch (err) {
        console.error('Error fetching dashboard info:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [location.latitude, location.longitude, location.city]);

  const activeCityWeather = cityWeatherMap[currentCityName] || null;

  const filteredNews: LiveNewsItem[] = selectedCategory === 'all'
    ? liveNews
    : liveNews.filter((n) => n.category === selectedCategory);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', maxWidth: '1200px', margin: '0 auto', paddingBottom: '40px' }}>
      
      {/* 🔴 LIVE REAL-TIME DYNAMIC NEWS TICKER */}
      <div style={{
        background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.16), rgba(7, 13, 30, 0.95), rgba(0, 168, 150, 0.16))',
        border: '1px solid rgba(245, 184, 56, 0.35)',
        borderRadius: 'var(--radius-full)',
        padding: '14px 22px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '14px',
        boxShadow: '0 6px 24px rgba(0,0,0,0.35)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            background: '#EF4444',
            color: '#fff',
            fontSize: '12px',
            fontWeight: 900,
            padding: '5px 13px',
            borderRadius: 'var(--radius-full)',
            letterSpacing: '0.5px',
            flexShrink: 0
          }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#fff', animation: 'pulse 1.5s infinite' }} />
            {dStr.liveNewsBadge}
          </span>

          <div
            onClick={() => {
              if (liveNews.length > 0) {
                setSelectedNews(liveNews[tickerIndex % liveNews.length]);
              }
            }}
            style={{
              fontSize: '15px',
              color: '#fff',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              transition: 'all 0.4s ease',
              cursor: liveNews.length > 0 ? 'pointer' : 'default'
            }}
          >
            {liveNews.length > 0
              ? `${liveNews[tickerIndex % liveNews.length].source}: ${liveNews[tickerIndex % liveNews.length].title}`
              : (newsLoading ? "Jonli yangiliklar yuklanmoqda..." : (newsError || "Yangiliklar vaqtincha mavjud emas"))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <button
            onClick={() => liveNews.length > 0 && setTickerIndex((prev) => (prev - 1 + liveNews.length) % liveNews.length)}
            style={{ background: 'rgba(255,255,255,0.08)', border: 'none', color: '#fff', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', cursor: 'pointer' }}
            title={dStr.prevNews}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => liveNews.length > 0 && setTickerIndex((prev) => (prev + 1) % liveNews.length)}
            style={{ background: 'rgba(255,255,255,0.08)', border: 'none', color: '#fff', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', cursor: 'pointer' }}
            title={dStr.nextNews}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Exclusive Administrator Executive Strip */}
      {isAdmin && (
        <div className="admin-dash-strip">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, var(--accent-gold), #991B1B)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 15px rgba(212, 175, 55, 0.4)',
              flexShrink: 0
            }}>
              <Crown size={22} color="#FFD700" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span className="badge-admin-crown">
                  <ShieldCheck size={12} /> {dStr.adminActive}
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                  {dStr.adminDesc}
                </span>
              </div>
              <div style={{ color: '#fff', fontWeight: 700, fontSize: '15px', marginTop: '2px' }}>
                {dStr.adminCenter}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => onNavigate('admin')}
              className="btn-gold"
              style={{ padding: '10px 18px', fontSize: '13px' }}
            >
              <ShieldCheck size={16} />
              <span>{dStr.toAdminPanel}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="glass-panel" style={{
        padding: '32px',
        borderRadius: 'var(--radius-xl)',
        background: 'linear-gradient(135deg, rgba(0, 168, 150, 0.15), rgba(13, 22, 48, 0.9))',
        border: '1px solid var(--border-active)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '24px'
      }}>
        <div style={{ maxWidth: '640px' }}>
          <div className="badge-turquoise" style={{ marginBottom: '10px', display: 'inline-flex', gap: '6px' }}>
            <Sparkles size={12} /> {t('appName')} • {dStr.smartPlatformBadge}
          </div>
          <h1 style={{ fontSize: '28px', color: '#fff', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontWeight: 800 }}>
            {t('greeting')}, {user ? user.name.split(' ')[0] : 'Traveler'}! <UzbekFlag size={26} />
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14.5px', lineHeight: 1.6 }}>
            {t('heroSubtitle')}
          </p>
        </div>

        <div className="banner-action-buttons" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button onClick={() => onNavigate('plan-trip')} className="btn-primary" style={{ padding: '12px 22px' }}>
            <Sparkles size={18} />
            <span>{t('generateItinerary')}</span>
          </button>
          <button onClick={() => onNavigate('map')} className="btn-secondary" style={{ padding: '12px 18px' }}>
            <MapPin size={18} color="var(--accent-turquoise)" />
            <span>{t('openMap')}</span>
          </button>
        </div>
      </div>

      {/* 🔄 DYNAMIC ROTATING HIGHLIGHTS & LIVE WIDGETS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        
        {/* Widget 1: Auto-Rotating City Spotlight */}
        <div className="glass-panel" style={{
          padding: '20px',
          borderRadius: 'var(--radius-lg)',
          background: 'linear-gradient(135deg, rgba(0, 168, 150, 0.12), rgba(13, 22, 48, 0.85))',
          border: '1px solid rgba(0, 168, 150, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--accent-turquoise)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Activity size={13} /> {dStr.regionalRadarTitle}
              </span>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{dStr.rotatesEvery6s}</span>
            </div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <MapPin size={18} color="var(--accent-gold)" /> {currentCityName}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {currentCityInfo.region} • {activeCityWeather
                ? `${activeCityWeather.tempC}°C ${activeCityWeather.condition} • 💧 ${activeCityWeather.humidity}% • 💨 ${activeCityWeather.windKmH} km/h`
                : 'Jonli ob-havo yuklanmoqda...'}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>GPS: {currentCityInfo.lat.toFixed(2)}, {currentCityInfo.lng.toFixed(2)}</span>
            <button
              onClick={() => onNavigate(ENABLE_DESTINATIONS ? 'destinations' : 'weather-seasons')}
              style={{ background: 'transparent', border: 'none', color: 'var(--accent-turquoise)', fontSize: '12px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              {dStr.viewBtn} <ArrowRight size={12} />
            </button>
          </div>
        </div>

        {/* Widget 2: Live Currency Rates */}
        <div className="glass-panel" style={{
          padding: '18px 20px',
          borderRadius: 'var(--radius-lg)',
          background: 'linear-gradient(135deg, rgba(245, 184, 56, 0.1), rgba(13, 22, 48, 0.9))',
          border: '1px solid var(--border-gold)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: '#FFD700', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Coins size={13} /> {dStr.liveCurrencyTitle}
              </span>
              <button
                onClick={() => void loadLiveCurrency(true)}
                disabled={currencyLoading}
                style={{
                  fontSize: '10px',
                  color: currencyError ? '#FCA5A5' : '#10B981',
                  fontWeight: 700,
                  background: currencyError ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.1)',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  border: currencyError ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(16, 185, 129, 0.25)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
                title="Markaziy bank kursini yangilash"
              >
                <RefreshCw size={10} /> {currencyLoading ? '...' : (currencyError ? 'Qayta urinish' : 'CBU Jonli')}
              </button>
            </div>

            {currencyError && liveRates.length === 0 ? (
              <div style={{ padding: '12px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', fontSize: '12px', color: '#FCA5A5' }}>
                ⚠️ {currencyError}
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {liveRates.slice(0, 3).map((cr) => {
                  const isUp = cr.diff >= 0;
                  const diffLabel = `${cr.diff >= 0 ? '+' : ''}${cr.diff.toFixed(2)}`;
                  return (
                    <div key={cr.code} style={{
                      padding: '8px 6px',
                      borderRadius: '10px',
                      background: isUp ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                      border: isUp ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid rgba(239, 68, 68, 0.25)',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '4px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 800, color: '#fff' }}>1 {cr.code}</span>
                        {isUp ? (
                          <TrendingUp size={13} color="#10B981" />
                        ) : (
                          <TrendingDown size={13} color="#EF4444" />
                        )}
                      </div>

                      <div style={{ fontSize: '13px', fontWeight: 800, color: '#FFD700' }}>
                        {Math.round(cr.rate).toLocaleString()}
                      </div>

                      <div style={{
                        fontSize: '9.5px',
                        fontWeight: 700,
                        color: isUp ? '#10B981' : '#EF4444',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '2px'
                      }}>
                        <span>{diffLabel}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <span style={{ fontSize: '10.5px', color: '#10B981', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10B981' }} />
              {dStr.ratesUpDown}
            </span>
            <button
              onClick={() => onNavigate('bazaar-calculator')}
              style={{ background: 'transparent', border: 'none', color: 'var(--accent-gold)', fontSize: '12px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              {dStr.calculator} <ArrowRight size={12} />
            </button>
          </div>
        </div>

        {/* Widget 3: World Clock (Accurate IANA Timezones) */}
        <div className="glass-panel" style={{
          padding: '18px 20px',
          borderRadius: 'var(--radius-lg)',
          background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.12), rgba(13, 22, 48, 0.88))',
          border: '1px solid rgba(168, 85, 247, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: '#c084fc', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Clock size={13} /> Dunyo Soatlari (World Clock)
              </span>
              <span className="badge-turquoise" style={{ fontSize: '10px', padding: '2px 8px' }}>Jonli</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {WORLD_CLOCK_CITIES.map((wc) => {
                const timeStr = new Intl.DateTimeFormat('en-GB', {
                  timeZone: wc.tz,
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                  hour12: false
                }).format(nowTime);
                return (
                  <div key={wc.tz} style={{
                    padding: '6px 8px',
                    borderRadius: '8px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 700 }}>
                      {wc.flag} {wc.label}
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#fff', fontVariantNumeric: 'tabular-nums', marginTop: '2px' }}>
                      {timeStr}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {currencyLastUpdated ? `Kurs: ${new Date(currencyLastUpdated).toLocaleTimeString()}` : 'Aniq vaqt mintaqalari'}
            </span>
            {ENABLE_AI_GUIDE && (
              <button
                onClick={() => onNavigate('ai-guide')}
                style={{ background: 'transparent', border: 'none', color: '#c084fc', fontSize: '12px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                {dStr.askAiGuide} <ArrowRight size={12} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 📰 YANGILIKLAR VA E'LONLAR MARKAZI (DIVERSE NEWS HUB) */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '16px' }}>
          <div>
            <h2 style={{ fontSize: '22px', color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Newspaper size={22} color="var(--accent-turquoise)" /> {dStr.newsSectionTitle}
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              {dStr.newsSectionSubtitle}
            </p>
          </div>

          {/* Category / Source Filter Pills */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            {[
              { id: 'all', label: dStr.catAll },
              { id: 'kunuz', label: 'Kun.uz' },
              { id: 'gazetauz', label: 'Gazeta.uz' },
              { id: 'spotuz', label: 'Spot.uz' },
              { id: 'bbc', label: 'BBC World' },
              { id: 'travel', label: 'Xalqaro Turizm' }
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                style={{
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '12px',
                  fontWeight: selectedCategory === cat.id ? 700 : 500,
                  background: selectedCategory === cat.id ? 'var(--accent-turquoise)' : 'rgba(255,255,255,0.04)',
                  color: selectedCategory === cat.id ? '#070D1E' : 'var(--text-secondary)',
                  border: selectedCategory === cat.id ? '1px solid var(--accent-turquoise)' : '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                {cat.label}
              </button>
            ))}
            <button
              onClick={() => void loadLiveNews(true)}
              disabled={newsLoading}
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-full)',
                fontSize: '12px',
                fontWeight: 700,
                background: 'rgba(255,255,255,0.06)',
                color: '#fff',
                border: '1px solid var(--border-subtle)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <RefreshCw size={12} /> {newsLoading ? 'Yuklanmoqda...' : 'Yangilash'}
            </button>
          </div>
        </div>

        {newsError && (
          <div style={{
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#FCA5A5',
            fontSize: '13px',
            marginBottom: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px'
          }}>
            <span>⚠️ {newsIsStale ? `Oxirgi saqlangan yangiliklar ko'rsatilmoqda (${newsError})` : newsError}</span>
            <button onClick={() => void loadLiveNews(true)} className="btn-secondary" style={{ padding: '5px 12px', fontSize: '12px' }}>
              Qayta urinish
            </button>
          </div>
        )}

        {/* News Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '20px'
        }}>
          {filteredNews.map((news) => (
            <div
              key={news.id}
              onClick={() => setSelectedNews(news)}
              className="glass-panel"
              style={{
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: '1px solid var(--border-subtle)'
              }}
            >
              <div>
                <div style={{ position: 'relative', height: '150px', overflow: 'hidden', background: 'linear-gradient(135deg, rgba(0,168,150,0.22), rgba(13,22,48,0.95))' }}>
                  {news.imageUrl ? (
                    <img
                      src={news.imageUrl}
                      alt={news.title}
                      loading="lazy"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-turquoise)' }}>
                      <Newspaper size={42} opacity={0.45} />
                    </div>
                  )}

                  {/* Source Tag */}
                  <div style={{
                    position: 'absolute',
                    top: '12px',
                    left: '12px',
                    background: 'rgba(7, 13, 30, 0.85)',
                    backdropFilter: 'blur(8px)',
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '11px',
                    fontWeight: 800,
                    color: news.category === 'kunuz' || news.category === 'gazetauz' || news.category === 'spotuz' ? '#38BDF8' : '#F59E0B',
                    border: '1px solid rgba(255,255,255,0.15)'
                  }}>
                    {news.source}
                  </div>

                  {/* Published Time */}
                  <div style={{
                    position: 'absolute',
                    bottom: '10px',
                    right: '10px',
                    background: 'rgba(0, 0, 0, 0.75)',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    fontSize: '10px',
                    color: '#e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    <Clock size={10} /> {news.publishedAt ? new Date(news.publishedAt).toLocaleDateString() : 'Bugun'}
                  </div>
                </div>

                <div style={{ padding: '18px' }}>
                  <h3 style={{ fontSize: '15.5px', fontWeight: 800, color: '#fff', lineHeight: 1.4, marginBottom: '8px' }}>
                    {news.title}
                  </h3>
                  <p style={{
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.5,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {news.summary}
                  </p>
                </div>
              </div>

              <div style={{
                padding: '12px 18px',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'rgba(255,255,255,0.01)'
              }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  {newsLastUpdated ? `Yangilandi: ${new Date(newsLastUpdated).toLocaleTimeString()}` : news.source}
                </span>

                <span style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: 'var(--accent-turquoise)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}>
                  {dStr.detailsText} <ArrowRight size={13} />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* NEWS DETAIL MODAL */}
      {selectedNews && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(10px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-panel" style={{
            maxWidth: '650px',
            width: '100%',
            borderRadius: 'var(--radius-xl)',
            background: 'linear-gradient(135deg, rgba(13, 22, 48, 0.98), rgba(7, 13, 30, 0.99))',
            border: '1px solid var(--border-gold)',
            maxHeight: '90vh',
            overflowY: 'auto',
            position: 'relative'
          }}>
            <button
              onClick={() => setSelectedNews(null)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'rgba(0, 0, 0, 0.6)',
                border: 'none',
                color: '#fff',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10
              }}
            >
              <X size={18} />
            </button>

            <div style={{ padding: '28px 24px 24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '10px' }}>
                <span style={{ color: 'var(--accent-turquoise)', fontWeight: 800 }}>{selectedNews.source}</span>
                <span>•</span>
                <span><Clock size={12} style={{ display: 'inline', marginRight: '4px' }} /> {selectedNews.publishedAt}</span>
              </div>

              <h2 style={{ fontSize: '21px', fontWeight: 800, color: '#fff', marginBottom: '14px', lineHeight: 1.35 }}>
                {selectedNews.title}
              </h2>

              <p style={{ fontSize: '14.5px', color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '24px' }}>
                {selectedNews.summary}
              </p>

              <div style={{ display: 'flex', gap: '12px', borderTop: '1px solid var(--border-subtle)', paddingTop: '18px' }}>
                <a
                  href={selectedNews.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                  style={{ flex: 1, justifyContent: 'center', gap: '8px', textDecoration: 'none' }}
                >
                  <span>Manbada o'qish</span>
                  <ExternalLink size={16} />
                </a>

                <button
                  onClick={() => setSelectedNews(null)}
                  className="btn-secondary"
                  style={{ padding: '12px 20px', justifyContent: 'center' }}
                >
                  {dStr.closeBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
