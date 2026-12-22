import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Users,
  Activity,
  Sparkles,
  MapPin,
  DollarSign,
  TrendingUp,
  Globe,
  Server,
  CheckCircle2,
  RefreshCw,
  Crown,
  ShieldAlert,
  Search,
  Filter,
  UserCheck,
  UserX,
  Trash2
} from 'lucide-react';
import { AdminStats, UserProfile } from '../types';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const AdminPage: React.FC = () => {
  const { user } = useAuth();
  const getInitialTab = (): 'analytics' | 'diagnostics' | 'users' | 'places' | 'logs' | 'settings' => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname;
      const h = window.location.hash;
      if (p.endsWith('/diagnostics') || h.includes('view=diagnostics')) return 'diagnostics';
      if (p.endsWith('/users') || h.includes('view=users')) return 'users';
      if (p.endsWith('/places') || h.includes('view=places')) return 'places';
      if (p.endsWith('/logs') || h.includes('view=logs')) return 'logs';
      if (p.endsWith('/settings') || h.includes('view=settings')) return 'settings';
    }
    return 'analytics';
  };
  const [activeAdminTab, setActiveAdminTab] = useState<'analytics' | 'diagnostics' | 'users' | 'places' | 'logs' | 'settings'>(getInitialTab);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [placesList, setPlacesList] = useState<any[]>([]);
  const [placeCityFilter, setPlaceCityFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'Admin' | 'User'>('all');
  const [loading, setLoading] = useState(true);
  const [cacheActionMsg, setCacheActionMsg] = useState<string | null>(null);

  useEffect(() => {
    const syncRoute = () => {
      setActiveAdminTab(getInitialTab());
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // Full site page & service diagnostics state
  const [pageDiagnostics, setPageDiagnostics] = useState<Array<{
    page: string;
    route: string;
    service: string;
    status: 'ok' | 'degraded' | 'broken';
    latencyMs: number;
    detail: string;
    checkedAt: string;
  }>>([]);
  const [diagRunning, setDiagRunning] = useState(false);
  const [aiProbeResult, setAiProbeResult] = useState<{
    chatOk: boolean | null;
    translateOk: boolean | null;
    detail: string;
  }>({ chatOk: null, translateOk: null, detail: 'AI testi hali ishga tushirilmagan' });

  // 1-second live ping & health telemetry state
  const [autoPingEnabled, setAutoPingEnabled] = useState(true);
  const [pingTick, setPingTick] = useState(0);
  const [pingServices, setPingServices] = useState<Array<{
    name: string;
    endpoint: string;
    online: boolean;
    statusText: string;
    latencyMs: number;
    detail?: string;
    checkedAt: string;
  }>>([]);

  const apiBase =
    (import.meta.env.VITE_API_BASE_URL as string) ||
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://localhost:5050/api'
      : '/api');

  const measureEndpoint = async (name: string, url: string) => {
    const start = performance.now();
    try {
      const res = await fetch(url, { cache: 'no-store' });
      const ms = Math.max(1, Math.round(performance.now() - start));
      let detail = `HTTP ${res.status}`;
      if (res.ok && url.endsWith('/health')) {
        const j = await res.json().catch(() => null);
        if (j?.database) detail = `DB: ${j.database}`;
      }
      return {
        name,
        endpoint: url,
        online: res.ok,
        statusText: res.ok ? `Online (${res.status} OK)` : `Error (${res.status})`,
        latencyMs: ms,
        detail,
        checkedAt: new Date().toLocaleTimeString()
      };
    } catch {
      const ms = Math.max(1, Math.round(performance.now() - start));
      return {
        name,
        endpoint: url,
        online: false,
        statusText: 'Offline / Unreachable',
        latencyMs: ms,
        detail: 'Aloqa yo‘q',
        checkedAt: new Date().toLocaleTimeString()
      };
    }
  };

  const runLivePings = async () => {
    const results = await Promise.all([
      measureEndpoint('ASP.NET Core Web API (/health)', `${apiBase}/health`),
      measureEndpoint('Currency Live Service', `${apiBase}/currency/usd`),
      measureEndpoint('Places Catalog API', `${apiBase}/places`),
      measureEndpoint('Frontend Vite Server', `${window.location.origin}/`)
    ]);
    setPingServices(results);
    setPingTick((t) => t + 1);
  };

  const loadStats = async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const [data, usersData, placesData] = await Promise.all([
        api.getAdminStats(),
        api.getAdminUsers(),
        api.getPlaces()
      ]);
      setStats(data);
      setUsers(usersData);
      setPlacesList(placesData);
    } catch (err) {
      console.error('Failed to load admin telemetry:', err);
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  const runFullSiteDiagnostics = async () => {
    setDiagRunning(true);
    const probe = async (url: string, checkBody?: (d: any) => { ok: boolean; degraded?: boolean; detail: string }) => {
      const start = performance.now();
      try {
        const res = await fetch(url, { cache: 'no-store' });
        const ms = Math.max(1, Math.round(performance.now() - start));
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          return {
            status: 'broken' as const,
            latencyMs: ms,
            detail: data?.errorMessage || data?.error || data?.message || `HTTP ${res.status} xatosi`
          };
        }
        if (checkBody) {
          const parsed = checkBody(data);
          return {
            status: parsed.ok ? (parsed.degraded ? 'degraded' as const : 'ok' as const) : 'broken' as const,
            latencyMs: ms,
            detail: parsed.detail
          };
        }
        return { status: 'ok' as const, latencyMs: ms, detail: `HTTP ${res.status} OK` };
      } catch (err: any) {
        const ms = Math.max(1, Math.round(performance.now() - start));
        return { status: 'broken' as const, latencyMs: ms, detail: err?.message || 'Ulanib bo‘lmadi' };
      }
    };

    const [health, weather, currency, news, trains, places, destinations, voice] = await Promise.all([
      probe(`${apiBase}/health`, (d) => ({ ok: d?.status === 'Healthy', detail: `DB: ${d?.database || 'OK'}` })),
      probe(`${apiBase}/weather?lat=39.6547&lng=66.9758`, (d) => ({ ok: typeof d?.current?.temperature_2m === 'number', detail: d?.current ? `${d.current.temperature_2m}°C (Open-Meteo)` : 'Ob-havo ma’lumoti yo‘q' })),
      probe(`${apiBase}/currency/rates`, (d) => ({ ok: Boolean(d?.isLive && d?.rates?.length > 0), degraded: !d?.isLive && d?.rates?.length > 0, detail: d?.isLive ? `${d.rates.length} ta CBU valyuta jonli` : (d?.errorMessage || 'Valyuta API ishlamayapti') })),
      probe(`${apiBase}/news`, (d) => ({ ok: Boolean(d?.items?.length > 0), degraded: Boolean(d?.isStale), detail: d?.isStale ? `Eski kesh (${d.errorMessage})` : `${d?.items?.length || 0} ta jonli yangilik` })),
      probe(`${apiBase}/transport/trains/live?from=Toshkent&to=Sirdaryo`, (d) => ({ ok: Boolean(d?.elektropoyezdLive), degraded: !d?.elektropoyezdLive && (d?.trains?.length || 0) > 0, detail: d?.elektropoyezdLive ? `Elektropoyezd API jonli (${d.totalAvailableTrains} reys)` : (d?.errorMessage || 'Elektropoyezd API javob bermadi') })),
      probe(`${apiBase}/places`, (d) => ({ ok: Array.isArray(d) && d.length > 0, detail: `${Array.isArray(d) ? d.length : 0} ta obida` })),
      probe(`${apiBase}/destinations`, (d) => ({ ok: Array.isArray(d) && d.length > 0, detail: `${Array.isArray(d) ? d.length : 0} ta shahar` })),
      probe(`${apiBase}/voice/config`, (d) => ({ ok: Boolean(d?.configured), degraded: !d?.configured, detail: d?.configured ? 'ElevenLabs sozlangan' : 'ElevenLabs kaliti yo‘q (brauzer fallback)' }))
    ]);

    const now = new Date().toLocaleTimeString();
    setPageDiagnostics([
      { page: 'Dashboard (Bosh sahifa)', route: '#dashboard', service: 'News + Currency + Weather', status: news.status === 'broken' || currency.status === 'broken' ? 'degraded' : 'ok', latencyMs: Math.max(news.latencyMs, currency.latencyMs), detail: `${news.detail} • ${currency.detail}`, checkedAt: now },
      { page: 'Ob-havo & Mavsum', route: '#weather-seasons', service: 'Open-Meteo API', ...weather, checkedAt: now },
      { page: 'Valyuta & Bozor AI', route: '#bazaar-calculator', service: 'CBU.uz Currency API', ...currency, checkedAt: now },
      { page: 'Poyezd Chiptalari', route: '#transport', service: 'Elektropoyezd.uz API', ...trains, checkedAt: now },
      { page: 'Aqlli Xarita & Manzillar', route: '#map / #destinations', service: 'Places & Destinations DB', status: places.status === 'ok' && destinations.status === 'ok' ? 'ok' : 'broken', latencyMs: Math.max(places.latencyMs, destinations.latencyMs), detail: `${destinations.detail}, ${places.detail}`, checkedAt: now },
      { page: 'Ovozli Tarjimon', route: '#translator', service: 'Gemini / MyMemory', status: aiProbeResult.translateOk === false ? 'broken' : 'ok', latencyMs: health.latencyMs, detail: aiProbeResult.translateOk === null ? 'AI test tugmasi orqali tekshiring' : aiProbeResult.detail, checkedAt: now },
      { page: 'AI Sayohat Gidi', route: '#ai-guide', service: 'Gemini AI + Voice TTS', status: aiProbeResult.chatOk === false ? 'broken' : voice.status, latencyMs: voice.latencyMs, detail: `${voice.detail}`, checkedAt: now },
      { page: 'Backend Health & DB', route: '/api/health', service: 'ASP.NET Core 10', ...health, checkedAt: now }
    ]);
    setDiagRunning(false);
  };

  const runAiEndpointsProbe = async () => {
    setDiagRunning(true);
    let chatOk = false;
    let translateOk = false;
    let msg = '';
    try {
      const chatRes = await fetch(`${apiBase}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Salom', language: 'uz', persona: 'guide', provider: 'gemini' })
      });
      chatOk = chatRes.ok;
    } catch { chatOk = false; }

    try {
      const trRes = await fetch(`${apiBase}/ai/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Hello', sourceLanguage: 'auto', targetLanguage: 'uz' })
      });
      const trData = await trRes.json().catch(() => null);
      translateOk = trRes.ok && Boolean(trData?.translatedText) && trData.translatedText.toLowerCase() !== 'hello';
    } catch { translateOk = false; }

    msg = `AI Chat: ${chatOk ? 'OK' : 'XATO'} • Tarjimon: ${translateOk ? 'OK' : 'XATO'}`;
    setAiProbeResult({ chatOk, translateOk, detail: msg });
    await runFullSiteDiagnostics();
  };

  useEffect(() => {
    void loadStats(true);
    void runLivePings();
    void runFullSiteDiagnostics();
    const statsTimer = window.setInterval(() => {
      void loadStats(false);
    }, 5000);
    return () => window.clearInterval(statsTimer);
  }, []);

  useEffect(() => {
    if (!autoPingEnabled) return;
    const pingTimer = window.setInterval(() => {
      void runLivePings();
    }, 1000);
    return () => window.clearInterval(pingTimer);
  }, [autoPingEnabled]);

  if (user?.role !== 'Admin') {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center', maxWidth: '600px', margin: '0 auto' }}>
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '20px',
          background: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid rgba(239, 68, 68, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 20px'
        }}>
          <ShieldAlert size={32} color="#EF4444" />
        </div>
        <h2 style={{ color: '#fff', fontSize: '24px', marginBottom: '10px' }}>Ruxsat Cheklangan (Access Denied)</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.6 }}>
          Ushbu boshqaruv paneliga kirish faqat tizim Administratorlari uchun ajratilgan.
        </p>
      </div>
    );
  }

  if (!stats || loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: '#fff' }}>Loading Admin Analytics…</div>;
  }

  const filteredUsers = users.filter((u) => {
    const matchesSearch = u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                          u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
                          u.country.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div className="badge-admin-crown" style={{ marginBottom: '8px' }}>
            <Crown size={13} color="#FFD700" /> Executive Platform Control
          </div>
          <h1 style={{ fontSize: '32px', color: '#fff' }}>SAFAR AI Admin Portal</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Boshqaruv markazi: Foydalanuvchilar rollari, tizim telemetriyasi va sayyohlar tahlili.
          </p>
        </div>

        {/* Live Status Pill (replaces duplicate header tabs) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 14px',
            borderRadius: '12px',
            background: pageDiagnostics.some((p) => p.status !== 'ok') ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)',
            border: pageDiagnostics.some((p) => p.status !== 'ok') ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid rgba(16, 185, 129, 0.35)',
            color: pageDiagnostics.some((p) => p.status !== 'ok') ? '#FCA5A5' : '#10B981',
            fontSize: '12.5px',
            fontWeight: 700
          }}>
            <span>{autoPingEnabled ? `🟢 1s Ping (#${pingTick})` : '⏸️ Ping Pauza'}</span>
            <span>•</span>
            <span>{pageDiagnostics.filter((p) => p.status !== 'ok').length} ta muammo</span>
          </div>
          <button
            onClick={() => { void runLivePings(); void runFullSiteDiagnostics(); void loadStats(false); }}
            className="btn-secondary"
            style={{ padding: '8px 14px', fontSize: '12.5px', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={14} /> Yangilash
          </button>
        </div>
      </div>

      {activeAdminTab === 'places' ? (
        <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-xl)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
            <div>
              <h2 style={{ fontSize: '20px', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                <MapPin size={20} color="var(--accent-turquoise)" /> Manzillar & Tarixiy Obidalar ({placesList.length})
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Ma’lumotlar bazasidagi barcha shahar va obidalar ro‘yxati.
              </p>
            </div>
            <select
              value={placeCityFilter}
              onChange={(e) => setPlaceCityFilter(e.target.value)}
              style={{ background: '#0D1630', color: '#fff', border: '1px solid var(--border-subtle)', borderRadius: '8px', padding: '8px 12px', fontSize: '13px' }}
            >
              <option value="all">Barcha shaharlar</option>
              {Array.from(new Set(placesList.map((p) => p.destinationName))).map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px' }}>
            {placesList
              .filter((p) => placeCityFilter === 'all' || p.destinationName === placeCityFilter)
              .map((place) => (
                <div key={place.id} style={{ padding: '14px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent-turquoise)' }}>{place.destinationName}</span>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#FFD700' }}>★ {place.rating} ({place.reviewCount})</span>
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: '#fff' }}>{place.name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Chipta: {place.ticketPriceUzs > 0 ? `${place.ticketPriceUzs.toLocaleString()} UZS` : 'Bepul'}
                  </div>
                </div>
              ))}
          </div>
        </div>
      ) : activeAdminTab === 'logs' ? (
        <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-xl)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ fontSize: '20px', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                <Globe size={20} color="var(--accent-gold)" /> Tashqi API Manbalari & Kesh Boshqaruvi
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                CBU.uz, Open-Meteo, Kun.uz RSS, Elektropoyezd.uz va Gemini AI ulanishlarini boshqarish.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                onClick={async () => {
                  setCacheActionMsg('Valyuta kesh yangilanmoqda...');
                  const res = await api.refreshCurrencyRates().catch(() => null);
                  setCacheActionMsg(res?.isLive ? `✅ CBU.uz yangilandi (${res.rates?.length} valyuta)` : '❌ CBU.uz yangilanishida xatolik');
                  void runFullSiteDiagnostics();
                }}
                className="btn-secondary"
                style={{ padding: '8px 14px', fontSize: '12.5px' }}
              >
                💱 Valyutani Yangilash
              </button>
              <button
                onClick={async () => {
                  setCacheActionMsg('Yangiliklar kesh yangilanmoqda...');
                  const res = await api.getLiveNews(true);
                  setCacheActionMsg(res?.isLive ? `✅ Yangiliklar yangilandi (${res.items?.length} ta)` : '❌ Yangiliklar yangilanishida xatolik');
                  void runFullSiteDiagnostics();
                }}
                className="btn-secondary"
                style={{ padding: '8px 14px', fontSize: '12.5px' }}
              >
                📰 Yangiliklarni Yangilash
              </button>
            </div>
          </div>
          {cacheActionMsg && (
            <div style={{ padding: '10px 14px', borderRadius: '10px', background: 'rgba(0,168,150,0.12)', border: '1px solid rgba(0,168,150,0.3)', color: '#fff', fontSize: '13px' }}>
              {cacheActionMsg}
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
            {pageDiagnostics.map((d) => (
              <div key={d.page} style={{ padding: '14px', borderRadius: '10px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)' }}>
                <div style={{ fontSize: '12px', fontWeight: 800, color: d.status === 'ok' ? '#10B981' : '#EF4444' }}>
                  {d.service} ({d.latencyMs} ms)
                </div>
                <div style={{ fontSize: '13px', color: '#fff', fontWeight: 700, marginTop: '4px' }}>{d.page}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>{d.detail}</div>
              </div>
            ))}
          </div>
        </div>
      ) : activeAdminTab === 'settings' ? (
        <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-xl)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h2 style={{ fontSize: '20px', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <ShieldCheck size={20} color="var(--accent-gold)" /> Tizim Sozlamalari & Telemetriya
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
            <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>1 Soniyalik Avto-Ping</div>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '6px 0 12px' }}>
                Backend va frontend pingini har 1 soniyada avtomatik tekshirib turish.
              </p>
              <button onClick={() => setAutoPingEnabled((v) => !v)} className="btn-primary" style={{ padding: '8px 14px', fontSize: '12.5px' }}>
                {autoPingEnabled ? '🟢 Faol (O‘chirish)' : '⏸️ O‘chiq (Yoqish)'}
              </button>
            </div>
            <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>API Server Manzili</div>
              <p style={{ fontSize: '12px', color: 'var(--accent-turquoise)', marginTop: '6px', wordBreak: 'break-all' }}>{apiBase}</p>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '6px' }}>SignalR Hub: /hubs/safar</div>
            </div>
          </div>
        </div>
      ) : activeAdminTab === 'diagnostics' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Summary Banner */}
          {(() => {
            const brokenCount = pageDiagnostics.filter((p) => p.status === 'broken').length;
            const degradedCount = pageDiagnostics.filter((p) => p.status === 'degraded').length;
            const hasIssues = brokenCount > 0 || degradedCount > 0;
            return (
              <div className="glass-panel" style={{
                padding: '22px 24px',
                borderRadius: 'var(--radius-xl)',
                background: hasIssues ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                border: hasIssues ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid rgba(16, 185, 129, 0.35)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '14px'
              }}>
                <div>
                  <div style={{ fontSize: '18px', fontWeight: 800, color: '#fff' }}>
                    {hasIssues
                      ? `⚠️ ${brokenCount} ta ishlamayotgan, ${degradedCount} ta qisman muammoli sahifa aniqlandi`
                      : '✅ Barcha sahifalar va API xizmatlari sog‘lom ishlamoqda'}
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Har bir sahifa va uning backend API manbasi real vaqtda tekshiriladi. {aiProbeResult.detail}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => void runFullSiteDiagnostics()}
                    disabled={diagRunning}
                    className="btn-secondary"
                    style={{ padding: '8px 14px', fontSize: '12.5px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <RefreshCw size={14} /> {diagRunning ? 'Tekshirilmoqda...' : 'Sahifalarni Tekshirish'}
                  </button>
                  <button
                    onClick={() => void runAiEndpointsProbe()}
                    disabled={diagRunning}
                    className="btn-primary"
                    style={{ padding: '8px 14px', fontSize: '12.5px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Sparkles size={14} /> AI & Tarjimonni Test Qilish
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Pages Status List (Broken/Degraded first) */}
          <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-xl)' }}>
            <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert size={18} color="#EF4444" /> Sayt Sahifalari & Buzilgan Joylar Holati
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
              {[...pageDiagnostics]
                .sort((a, b) => {
                  const rank = { broken: 0, degraded: 1, ok: 2 };
                  return rank[a.status] - rank[b.status];
                })
                .map((item) => {
                  const color = item.status === 'ok' ? '#10B981' : item.status === 'degraded' ? '#F59E0B' : '#EF4444';
                  const label = item.status === 'ok' ? 'Ishlayapti' : item.status === 'degraded' ? 'Qisman muammo' : 'Ishlamayapti!';
                  return (
                    <div key={item.page} style={{
                      padding: '16px',
                      borderRadius: '12px',
                      background: item.status === 'ok' ? 'rgba(16, 185, 129, 0.05)' : item.status === 'degraded' ? 'rgba(245, 158, 11, 0.08)' : 'rgba(239, 68, 68, 0.12)',
                      border: `1px solid ${color}45`
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 800, color, textTransform: 'uppercase' }}>● {label}</span>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>{item.latencyMs} ms</span>
                      </div>
                      <div style={{ fontSize: '15px', fontWeight: 800, color: '#fff' }}>{item.page}</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>{item.route} • {item.service}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px' }}>{item.detail}</div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Live 1-Second Ping Monitor */}
          <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-xl)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                <Server size={18} color="var(--accent-azure)" /> 1 Soniyalik Jonli Ping Monitori
              </h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '11px', color: autoPingEnabled ? '#10B981' : 'var(--text-muted)', fontWeight: 700 }}>
                  {autoPingEnabled ? `🟢 1s Auto-Ping Faol (#${pingTick})` : '⏸️ Pauza'}
                </span>
                <button onClick={() => setAutoPingEnabled((v) => !v)} className="btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                  {autoPingEnabled ? 'Pauza' : '1s Yoqish'}
                </button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
              {pingServices.map((svc) => (
                <div key={svc.name} style={{
                  padding: '14px',
                  borderRadius: '10px',
                  background: svc.online ? 'rgba(16, 185, 129, 0.06)' : 'rgba(239, 68, 68, 0.08)',
                  border: svc.online ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid rgba(239, 68, 68, 0.35)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', color: svc.online ? '#10B981' : '#EF4444', fontSize: '12px', fontWeight: 700 }}>
                    <span>{svc.statusText}</span>
                    <span style={{ fontVariantNumeric: 'tabular-nums' }}>{svc.latencyMs} ms</span>
                  </div>
                  <div style={{ fontWeight: 700, color: '#fff', fontSize: '13px', marginTop: '6px' }}>{svc.name}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{svc.detail} • {svc.checkedAt}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : activeAdminTab === 'users' ? (
        /* Users Management View */
        <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-xl)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
            <div>
              <h2 style={{ fontSize: '20px', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Users size={20} color="var(--accent-gold)" /> Ro'yxatdan O'tgan Foydalanuvchilar
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Admin va oddiy sayyoh (User) hisoblarini ko'rish va boshqarish.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              {/* Search */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '8px',
                padding: '6px 12px'
              }}>
                <Search size={14} color="var(--text-muted)" />
                <input
                  type="text"
                  placeholder="Qidiruv (Ism, Email, Davlat)..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '13px', outline: 'none', width: '180px' }}
                />
              </div>

              {/* Role filter */}
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as any)}
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  color: '#fff',
                  fontSize: '13px',
                  outline: 'none'
                }}
              >
                <option value="all" style={{ background: '#0D1630' }}>Barcha Rollar</option>
                <option value="Admin" style={{ background: '#0D1630' }}>👑 Faqat Admin</option>
                <option value="User" style={{ background: '#0D1630' }}>🎒 Faqat User (Sayyoh)</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="admin-table-container">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Foydalanuvchi</th>
                  <th>Email</th>
                  <th>Davlat / Til</th>
                  <th>Rol (Darajasi)</th>
                  <th>Sayohatlar</th>
                  <th>Saqlanganlar</th>
                  <th>Holati</th>
                  <th style={{ textAlign: 'right' }}>Amallar</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                      Foydalanuvchilar topilmadi.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const isRowAdmin = u.role === 'Admin';
                    const isCurrentUser = user?.id === u.id;
                    return (
                      <tr key={u.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              background: isRowAdmin
                                ? 'linear-gradient(135deg, var(--accent-gold), #991B1B)'
                                : 'linear-gradient(135deg, var(--accent-turquoise), #0A1128)',
                              border: isRowAdmin ? '1px solid var(--accent-gold)' : '1px solid var(--accent-turquoise)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 800,
                              fontSize: '12px',
                              color: '#fff'
                            }}>
                              {isRowAdmin ? <Crown size={14} color="#FFD700" /> : u.name.charAt(0)}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: '#fff' }}>{u.name}</div>
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>ID: {u.id.substring(0, 8)}…</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                        <td>{u.country} ({u.preferredLanguage.toUpperCase()})</td>
                        <td>
                          {isRowAdmin ? (
                            <span className="role-pill-admin">
                              <Crown size={11} /> ADMIN
                            </span>
                          ) : (
                            <span className="role-pill-user">
                              <UserCheck size={11} /> SAYYOH (USER)
                            </span>
                          )}
                        </td>
                        <td>{u.tripsCount} ta reja</td>
                        <td>{u.savedPlacesCount} ta joy</td>
                        <td>
                          <span style={{ fontSize: '12px', color: '#10B981', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10B981' }} /> Faol
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
                            <button
                              onClick={async () => {
                                const newRole = isRowAdmin ? 'User' : 'Admin';
                                const success = await api.updateAdminUserRole(u.id, newRole);
                                if (success) {
                                  setUsers((prev) => prev.map((item) => item.id === u.id ? { ...item, role: newRole } : item));
                                }
                              }}
                              disabled={isCurrentUser}
                              className="btn-secondary"
                              style={{
                                padding: '5px 10px',
                                fontSize: '11px',
                                opacity: isCurrentUser ? 0.4 : 1,
                                cursor: isCurrentUser ? 'not-allowed' : 'pointer'
                              }}
                              title={isCurrentUser ? "O'z rolingizni o'zgartira olmaysiz" : "Rolni o'zgartirish"}
                            >
                              {isRowAdmin ? 'Sayyohga aylantirish' : 'Admin qilish'}
                            </button>
                            <button
                              onClick={async () => {
                                if (window.confirm(`"${u.name}" (${u.email}) foydalanuvchisini ro'yxatdan butunlay o'chirishni tasdiqlaysizmi?`)) {
                                  try {
                                    await api.deleteAdminUser(u.id);
                                    setUsers((prev) => prev.filter((item) => item.id !== u.id));
                                  } catch (err: any) {
                                    alert(err.message || "Xatolik yuz berdi");
                                  }
                                }
                              }}
                              disabled={isCurrentUser}
                              style={{
                                background: 'rgba(239, 68, 68, 0.15)',
                                border: '1px solid rgba(239, 68, 68, 0.4)',
                                color: '#EF4444',
                                padding: '5px 8px',
                                borderRadius: '6px',
                                cursor: isCurrentUser ? 'not-allowed' : 'pointer',
                                opacity: isCurrentUser ? 0.3 : 1
                              }}
                              title={isCurrentUser ? "O'zingizni o'chira olmaysiz" : "Foydalanuvchini o'chirish (Role-based deletion)"}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Analytics View */
        <>
          {/* Top Metric Cards (6 KPIs) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '16px'
      }}>
        <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
            <span style={{ fontSize: '12px', fontWeight: 700 }}>TOTAL USERS</span>
            <Users size={18} color="var(--accent-turquoise)" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#fff', marginTop: '8px' }}>
            {stats.totalUsers.toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-turquoise)', marginTop: '4px' }}>Real DB foydalanuvchilar</div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
            <span style={{ fontSize: '12px', fontWeight: 700 }}>ACTIVE TOURISTS</span>
            <Activity size={18} color="var(--accent-gold)" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#fff', marginTop: '8px' }}>
            {stats.activeTourists.toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-gold)', marginTop: '4px' }}>
            {stats.activeTourists === 0 ? 'Hali sayyohlar kirmagan' : 'Jonli SignalR ulanishlar'}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
            <span style={{ fontSize: '12px', fontWeight: 700 }}>TRIPS GENERATED</span>
            <Sparkles size={18} color="var(--accent-azure)" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#fff', marginTop: '8px' }}>
            {stats.totalTripsGenerated.toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--accent-azure)', marginTop: '4px' }}>Saqlangan rejalar</div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
            <span style={{ fontSize: '12px', fontWeight: 700 }}>AI API CALLS</span>
            <Sparkles size={18} color="var(--text-gold)" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#fff', marginTop: '8px' }}>
            {stats.totalAiRequests.toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Chat & Tarjima tarixi</div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
            <span style={{ fontSize: '12px', fontWeight: 700 }}>DESTINATIONS</span>
            <MapPin size={18} color="var(--accent-turquoise)" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#fff', marginTop: '8px' }}>
            {stats.totalDestinations} Cities
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{stats.totalPlaces} Landmarks</div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
            <span style={{ fontSize: '12px', fontWeight: 700 }}>COMMISSION REVENUE</span>
            <DollarSign size={18} color="var(--accent-gold)" />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-gold)', marginTop: '8px' }}>
            {stats.totalRevenueUzs.toLocaleString()} UZS
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Real to‘lovlar</div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>
        {/* Tourist Geography Breakdown */}
        <div className="glass-panel" style={{ padding: '28px', borderRadius: 'var(--radius-lg)' }}>
          <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Globe size={18} color="var(--accent-turquoise)" /> Tourists by Country of Origin
          </h3>

          {stats.touristCountries.length === 0 ? (
            <div style={{ padding: '24px', borderRadius: '12px', background: 'rgba(255,255,255,0.02)', border: '1px dashed var(--border-subtle)', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
              Hali haqiqiy sayyohlar ro‘yxatdan o‘tmagan (0 ta sayyoh).
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {stats.touristCountries.map((c) => (
                <div key={c.country}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                    <span style={{ color: '#fff', fontWeight: 600 }}>{c.country}</span>
                    <span style={{ color: 'var(--text-gold)', fontWeight: 700 }}>{c.percentage}% ({c.count})</span>
                  </div>
                  <div style={{ height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                    <div style={{ width: `${c.percentage}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent-turquoise), var(--accent-azure))' }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Most Visited Landmarks Ranking */}
        <div className="glass-panel" style={{ padding: '28px', borderRadius: 'var(--radius-lg)' }}>
          <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={18} color="var(--accent-gold)" /> Top Visited Landmarks (Samarkand)
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {stats.topVisitedPlaces.map((place, idx) => (
              <div
                key={place.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-subtle)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '6px',
                    background: idx === 0 ? 'var(--accent-gold)' : 'rgba(255,255,255,0.1)',
                    color: idx === 0 ? '#070D1E' : '#fff',
                    fontWeight: 800,
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {idx + 1}
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, color: '#fff', fontSize: '14px' }}>{place.name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{place.city} • ★ {place.rating}</div>
                  </div>
                </div>

                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-turquoise)' }}>
                  {place.visitCount.toLocaleString()} visits
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 1-Second Live Ping & Subsystem Health Monitor */}
      <div className="glass-panel" style={{ padding: '28px', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '18px', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <Server size={18} color="var(--accent-azure)" /> Live Site Ping & Health Monitor (1s)
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11px', color: autoPingEnabled ? '#10B981' : 'var(--text-muted)', fontWeight: 700 }}>
              {autoPingEnabled ? `🟢 1s Auto-Ping Faol (#${pingTick})` : '⏸️ To‘xtatilgan'}
            </span>
            <button
              onClick={() => setAutoPingEnabled((v) => !v)}
              className="btn-secondary"
              style={{ padding: '6px 12px', fontSize: '12px' }}
            >
              {autoPingEnabled ? 'Pauza' : '1s Yoqish'}
            </button>
            <button
              onClick={() => { void runLivePings(); void loadStats(false); }}
              className="btn-secondary"
              style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}
            >
              <RefreshCw size={12} /> Qayta ping
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
          {pingServices.map((svc) => (
            <div key={svc.name} style={{
              padding: '14px',
              borderRadius: '10px',
              background: svc.online ? 'rgba(16, 185, 129, 0.06)' : 'rgba(239, 68, 68, 0.08)',
              border: svc.online ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid rgba(239, 68, 68, 0.35)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', color: svc.online ? '#10B981' : '#EF4444', fontSize: '12px', fontWeight: 700 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <CheckCircle2 size={14} /> {svc.statusText}
                </span>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>{svc.latencyMs} ms</span>
              </div>
              <div style={{ fontWeight: 700, color: '#fff', fontSize: '13px', marginTop: '6px' }}>{svc.name}</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                {svc.detail} • {svc.checkedAt}
              </div>
            </div>
          ))}
        </div>
      </div>
      </>
      )}
    </div>
  );
};
