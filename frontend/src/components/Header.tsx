import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Sparkles,
  SunMedium,
  Cloud,
  CloudSun,
  CloudRain,
  Snowflake,
  Globe,
  Crown,
  Menu,
  Moon,
  Sun
} from 'lucide-react';
import { useLocation, CITIES, CITY_WEATHER_DATA } from '../context/LocationContext';
import { fetchLiveWeather, WeatherIconKind } from '../services/weatherService';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { UzbekFlag } from './UzbekFlag';
import { signalRService } from '../services/signalr';
import { LiveTouristSignal } from '../types';

interface HeaderProps {
  onOpenPlanner: () => void;
  onOpenTranslator?: () => void;
  onOpenAdmin?: () => void;
  onToggleMobileMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenPlanner,
  onOpenTranslator,
  onOpenAdmin,
  onToggleMobileMenu
}) => {
  const { location, setManualCity } = useLocation();
  const { currentLanguage, setLanguage, languages, t } = useLanguage();
  const { user } = useAuth();
  const isAdmin = user?.role === 'Admin';
  const [liveStats, setLiveStats] = useState<LiveTouristSignal | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('safar_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('safar_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const fallbackWeather = CITY_WEATHER_DATA[location.city] || { tempC: 11, condition: 'Bulutli' };
  const [liveWeather, setLiveWeather] = useState<{ tempC: number; condition: string; iconKind: WeatherIconKind } | null>(null);

  useEffect(() => {
    let active = true;
    const loadWeather = async () => {
      const cityCoords = CITIES[location.city];
      const lat = cityCoords?.lat ?? location.latitude;
      const lng = cityCoords?.lng ?? location.longitude;
      const res = await fetchLiveWeather(lat, lng);
      if (active && res) {
        setLiveWeather({ tempC: res.tempC, condition: res.condition, iconKind: res.iconKind });
      }
    };
    void loadWeather();
    const timer = window.setInterval(() => { void loadWeather(); }, 5 * 60 * 1000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [location.city, location.latitude, location.longitude]);

  const activeWeather = liveWeather || { ...fallbackWeather, iconKind: 'partly-cloudy' as WeatherIconKind };

  const renderWeatherIcon = (kind: WeatherIconKind) => {
    if (kind === 'sun') return <SunMedium size={14} color="var(--accent-gold)" />;
    if (kind === 'partly-cloudy') return <CloudSun size={14} color="var(--accent-gold)" />;
    if (kind === 'rain') return <CloudRain size={14} color="#38BDF8" />;
    if (kind === 'snow') return <Snowflake size={14} color="#BAE6FD" />;
    return <Cloud size={14} color="var(--text-secondary)" />;
  };

  useEffect(() => {
    signalRService.startConnection();
    const unsub = signalRService.onLiveStats((signal) => {
      setLiveStats(signal);
    });
    return () => {
      unsub();
    };
  }, []);

  return (
    <header className="app-header">
      {/* City Switcher & GPS Status */}
      <div className="header-left-bar">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="mobile-menu-toggle-btn"
            title="Menyuni ochish"
          >
            <Menu size={20} color="var(--accent-turquoise)" />
          </button>
        )}

        <div className="city-selector-pill">
          <UzbekFlag size={18} />
          <MapPin size={14} color="var(--accent-turquoise)" />
          <select
            value={location.city}
            onChange={(e) => {
              const val = e.target.value;
              const found = CITIES[val];
              if (found) {
                setManualCity(val, found.lat, found.lng);
              }
            }}
            className="city-select-dropdown"
          >
            {Object.entries(CITIES).map(([cityName]) => (
              <option key={cityName} value={cityName}>
                {cityName} {cityName === 'Samarkand' ? '(MVP)' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Live Weather Badge */}
        <div className="weather-badge" title={`Jonli ob-havo: ${activeWeather.tempC}°C • ${activeWeather.condition} • ${location.city}`}>
          {renderWeatherIcon(activeWeather.iconKind)}
          <span>{activeWeather.tempC}°C</span>
        </div>

        {/* Live WebSocket SignalR Pulse Badge */}
        <div
          className="badge-live-pulse"
          title={liveStats ? `Oxirgi harakat: ${liveStats.action} (${liveStats.activeTouristsCount} sayyoh faol)` : 'SignalR Real-time Hub ulangan'}
        >
          <span className="live-dot"></span>
          <span className="live-pulse-text">{liveStats ? `${liveStats.activeTouristsCount}` : 'Live'}</span>
        </div>

        {/* Exclusive Header Badge if Admin */}
        {isAdmin && onOpenAdmin && (
          <button
            onClick={onOpenAdmin}
            className="admin-portal-header-pill"
            title="Admin Boshqaruv Paneliga o'tish"
          >
            <Crown size={14} color="#FFD700" />
            <span className="admin-pill-text">ADMIN</span>
          </button>
        )}
      </div>

      {/* Right Controls */}
      <div className="header-right-controls">
        {/* Day / Night Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Kunduzgi rejim (Light mode)' : 'Tungi rejim (Dark mode)'}
          aria-label="Toggle theme"
          style={{
            height: '36px',
            padding: '0 12px',
            borderRadius: '999px',
            background: theme === 'dark' ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9',
            border: theme === 'dark' ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid rgba(15, 23, 42, 0.14)',
            color: theme === 'dark' ? '#FBBF24' : '#0F172A',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          <span className="action-btn-label">{theme === 'dark' ? 'Kunduzgi' : 'Tungi'}</span>
        </button>

        {/* Language selector chip */}
        <div className="language-selector-chip">
          <Globe size={14} color="var(--accent-gold)" />
          <select
            value={currentLanguage}
            onChange={(e) => setLanguage(e.target.value as any)}
            className="language-select-dropdown"
          >
            {languages.map((l) => (
              <option key={l.code} value={l.code} style={{ background: '#0D1630', color: '#fff' }}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        {/* Desktop Quick Actions (hidden on mobile / phone frame) */}
        <div className="header-desktop-actions">
          <button
            onClick={onOpenPlanner}
            className="btn-primary header-action-btn-primary"
            title={t('planMyTrip')}
          >
            <Sparkles size={15} />
            <span className="action-btn-label">{t('planMyTrip')}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
