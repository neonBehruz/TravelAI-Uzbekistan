import React, { useState, useEffect, useCallback } from 'react';
import {
  Sun,
  Cloud,
  CloudSun,
  CloudRain,
  Snowflake,
  Wind,
  Calendar,
  Shirt,
  Sparkles,
  MapPin,
  Droplets,
  Navigation,
  RefreshCw
} from 'lucide-react';
import { useLocation, CITIES, CITY_WEATHER_DATA } from '../context/LocationContext';
import { useLanguage, LanguageCode } from '../context/LanguageContext';
import { fetchLiveWeather, LiveWeatherResult, WeatherIconKind } from '../services/weatherService';

interface WeatherUiStrings {
  gpsBadge: string;
  regionBadge: string;
  refreshBtn: string;
  detectGpsBtn: string;
  titleSuffix: string;
  subtitlePrefix: string;
  subtitleSuffix: string;
  loadingText: string;
  livePrefix: string;
  updatedLabel: string;
  fallbackText: string;
  retryBtn: string;
  humidity: string;
  wind: string;
  windUnit: string;
  uvIndex: string;
  forecastTitle: string;
  noForecast: string;
  bestMonthsTitle: string;
  clothingTitle: string;
  changeLocationTitle: string;
  changeLocationDesc: string;
  tipFreezing: string;
  tipCold: string;
  tipMild: string;
  tipWarm: string;
  defaultRecommendation: string;
  bestMonthsSpringAutumn: string;
  condClear: string;
  condPartlyCloudy: string;
  condCloudy: string;
  condFog: string;
  condRain: string;
  condSnow: string;
  condStorm: string;
}

const WEATHER_UI: Partial<Record<LanguageCode, WeatherUiStrings>> = {
  uz: {
    gpsBadge: 'GPS Joylashuvingiz Bo‘yicha',
    regionBadge: 'Joriy Hududingiz Bo‘yicha',
    refreshBtn: 'Ob-havoni yangilash',
    detectGpsBtn: 'GPS joylashuvni aniqlash',
    titleSuffix: 'Jonli Ob-Havo & Sayohat Mavsumi',
    subtitlePrefix: 'Faqat siz hozir turgan hudud',
    subtitleSuffix: 'bo‘yicha jonli harorat, 7 kunlik prognoz va kiyinish tavsiyalari ko‘rsatilmoqda.',
    loadingText: 'Jonli ob-havo yuklanmoqda...',
    livePrefix: 'Open-Meteo Jonli',
    updatedLabel: 'Yangilandi',
    fallbackText: 'Taxminiy ob-havo (jonli xizmat vaqtincha mavjud emas)',
    retryBtn: 'Qayta urinish',
    humidity: 'Namlik',
    wind: 'Shamol',
    windUnit: 'km/soat',
    uvIndex: 'UV Indeksi',
    forecastTitle: '7 Kunlik Prognoz',
    noForecast: '7 kunlik prognoz hozircha mavjud emas.',
    bestMonthsTitle: 'Eng Yaxshi Sayohat Oylari',
    clothingTitle: 'Kiyinish & Tayyorgarlik Tavsiyasi',
    changeLocationTitle: 'Joylashuvni o‘zgartirish',
    changeLocationDesc: 'Boshqa viloyat ob-havosini ko‘rish uchun yuqori paneldagi hudud tanlovini o‘zgartiring — sahifa darhol o‘sha joy ob-havosiga yangilanadi.',
    tipFreezing: 'Havo sovuq (0°C va undan past): qalin qishki kurtka, sharf, qo‘lqop, bosh kiyim va issiq poyabzal kiyish tavsiya etiladi.',
    tipCold: 'Havo salqin/sovuq: issiq kurtka, sviter va yopiq poyabzal kiyish tavsiya etiladi.',
    tipMild: 'Kunduzi yengil kurtka yoki nimcha, kechqurun uchun iliqroq kiyim oling.',
    tipWarm: 'Yengil paxtali kiyimlar, quyoshdan saqlovchi ko‘zoynak va bosh kiyim kiyish tavsiya etiladi.',
    defaultRecommendation: 'Sayohat qilish uchun bahor va kuz oylari eng qulay va yoqimli.',
    bestMonthsSpringAutumn: 'Aprel – Iyun, Sentabr – Noyabr',
    condClear: 'Ochiq osmon',
    condPartlyCloudy: 'Biroz bulutli',
    condCloudy: 'Bulutli',
    condFog: 'Tuman',
    condRain: 'Yomg‘irli',
    condSnow: 'Qorli',
    condStorm: 'Momaqaldiroq'
  },
  en: {
    gpsBadge: 'Based on Your GPS Location',
    regionBadge: 'Based on Selected Region',
    refreshBtn: 'Refresh Weather',
    detectGpsBtn: 'Detect GPS Location',
    titleSuffix: 'Live Weather & Travel Season',
    subtitlePrefix: 'Showing live temperature, 7-day forecast, and clothing advice for your current location',
    subtitleSuffix: 'only.',
    loadingText: 'Loading live weather...',
    livePrefix: 'Open-Meteo Live',
    updatedLabel: 'Updated',
    fallbackText: 'Approximate weather (live service temporarily unavailable)',
    retryBtn: 'Retry',
    humidity: 'Humidity',
    wind: 'Wind',
    windUnit: 'km/h',
    uvIndex: 'UV Index',
    forecastTitle: '7-Day Forecast',
    noForecast: '7-day forecast is currently unavailable.',
    bestMonthsTitle: 'Best Months to Visit',
    clothingTitle: 'Clothing & Packing Advice',
    changeLocationTitle: 'Change Location',
    changeLocationDesc: 'To check weather for another region, switch the city selector in the top bar — this page updates immediately.',
    tipFreezing: 'Freezing weather (0°C or below): wear a heavy winter coat, scarf, gloves, hat, and warm boots.',
    tipCold: 'Cool/cold weather: a warm jacket, sweater, and closed shoes are recommended.',
    tipMild: 'Bring a light jacket for the daytime and a warmer layer for the evening.',
    tipWarm: 'Light cotton clothing, sunglasses, and a sun hat are recommended.',
    defaultRecommendation: 'Spring and autumn offer the most comfortable weather for sightseeing.',
    bestMonthsSpringAutumn: 'April – June, September – November',
    condClear: 'Clear sky',
    condPartlyCloudy: 'Partly cloudy',
    condCloudy: 'Cloudy',
    condFog: 'Foggy',
    condRain: 'Rainy',
    condSnow: 'Snowy',
    condStorm: 'Thunderstorm'
  },
  ru: {
    gpsBadge: 'По вашему GPS',
    regionBadge: 'По выбранному региону',
    refreshBtn: 'Обновить погоду',
    detectGpsBtn: 'Определить GPS',
    titleSuffix: 'Погода онлайн и сезон поездок',
    subtitlePrefix: 'Показываются температура, прогноз на 7 дней и советы по одежде только для вашего региона',
    subtitleSuffix: '.',
    loadingText: 'Загрузка погоды...',
    livePrefix: 'Open-Meteo Онлайн',
    updatedLabel: 'Обновлено',
    fallbackText: 'Приблизительная погода (сервис временно недоступен)',
    retryBtn: 'Повторить',
    humidity: 'Влажность',
    wind: 'Ветер',
    windUnit: 'км/ч',
    uvIndex: 'УФ-индекс',
    forecastTitle: 'Прогноз на 7 дней',
    noForecast: 'Прогноз на 7 дней временно недоступен.',
    bestMonthsTitle: 'Лучшие месяцы для поездки',
    clothingTitle: 'Советы по одежде',
    changeLocationTitle: 'Сменить регион',
    changeLocationDesc: 'Чтобы посмотреть погоду в другом регионе, выберите его в верхней панели — страница обновится автоматически.',
    tipFreezing: 'Мороз (0°C и ниже): наденьте тёплую зимнюю куртку, шарф, перчатки, шапку и тёплую обувь.',
    tipCold: 'Прохладно: рекомендуется тёплая куртка, свитер и закрытая обувь.',
    tipMild: 'Днём подойдёт лёгкая куртка, а вечером — более тёплая одежда.',
    tipWarm: 'Рекомендуется лёгкая хлопковая одежда, солнечные очки и головной убор.',
    defaultRecommendation: 'Весна и осень — самое комфортное время для путешествий.',
    bestMonthsSpringAutumn: 'Апрель – Июнь, Сентябрь – Ноябрь',
    condClear: 'Ясно',
    condPartlyCloudy: 'Малооблачно',
    condCloudy: 'Облачно',
    condFog: 'Туман',
    condRain: 'Дождь',
    condSnow: 'Снег',
    condStorm: 'Гроза'
  },
  hi: {
    gpsBadge: 'आपके GPS स्थान के अनुसार',
    regionBadge: 'चयनित क्षेत्र के अनुसार',
    refreshBtn: 'मौसम अपडेट करें',
    detectGpsBtn: 'GPS स्थान खोजें',
    titleSuffix: 'लाइव मौसम और यात्रा मौसम',
    subtitlePrefix: 'केवल आपके वर्तमान क्षेत्र',
    subtitleSuffix: 'के लिए लाइव तापमान, 7-दिन का पूर्वानुमान और कपड़ों की सलाह दिखाई जा रही है।',
    loadingText: 'लाइव मौसम लोड हो रहा है...',
    livePrefix: 'Open-Meteo लाइव',
    updatedLabel: 'अपडेट हुआ',
    fallbackText: 'अनुमानित मौसम (लाइव सेवा अस्थायी रूप से अनुपलब्ध)',
    retryBtn: 'पुनः प्रयास करें',
    humidity: 'नमी',
    wind: 'हवा',
    windUnit: 'किमी/घंटा',
    uvIndex: 'UV इंडेक्स',
    forecastTitle: '7-दिन का पूर्वानुमान',
    noForecast: '7-दिन का पूर्वानुमान उपलब्ध नहीं है।',
    bestMonthsTitle: 'यात्रा के लिए सबसे अच्छे महीने',
    clothingTitle: 'कपड़ों और तैयारी की सलाह',
    changeLocationTitle: 'स्थान बदलें',
    changeLocationDesc: 'किसी अन्य क्षेत्र का मौसम देखने के लिए शीर्ष बार में क्षेत्र बदलें — पृष्ठ तुरंत अपडेट हो जाएगा।',
    tipFreezing: 'कड़ाके की ठंड (0°C या नीचे): भारी शीतकालीन कोट, स्कार्फ, दस्ताने, टोपी और गर्म जूते पहनें।',
    tipCold: 'ठंडा मौसम: गर्म जैकेट, स्वेटर और बंद जूते पहनने की सलाह दी जाती है।',
    tipMild: 'दिन के लिए हल्की जैकेट और शाम के लिए गर्म कपड़े साथ रखें।',
    tipWarm: 'हल्के सूती कपड़े, धूप का चश्मा और टोपी पहनने की सलाह दी जाती है।',
    defaultRecommendation: 'वसंत और शरद ऋतु यात्रा के लिए सबसे आरामदायक मौसम देते हैं।',
    bestMonthsSpringAutumn: 'अप्रैल – जून, सितंबर – नवंबर',
    condClear: 'साफ़ आसमान',
    condPartlyCloudy: 'आंशिक बादल',
    condCloudy: 'बादल छाए हुए',
    condFog: 'कोहरा',
    condRain: 'बारिश',
    condSnow: 'बर्फबारी',
    condStorm: 'आंधी-तूफ़ान'
  },
  tr: {
    gpsBadge: 'GPS Konumunuza Göre',
    regionBadge: 'Seçili Bölgeye Göre',
    refreshBtn: 'Hava Durumunu Yenile',
    detectGpsBtn: 'GPS Konumunu Bul',
    titleSuffix: 'Canlı Hava Durumu ve Seyahat Mevsimi',
    subtitlePrefix: 'Yalnızca bulunduğunuz bölge',
    subtitleSuffix: 'için canlı sıcaklık, 7 günlük tahmin ve giyim tavsiyeleri gösteriliyor.',
    loadingText: 'Canlı hava durumu yükleniyor...',
    livePrefix: 'Open-Meteo Canlı',
    updatedLabel: 'Güncellendi',
    fallbackText: 'Tahmini hava durumu (canlı servis geçici olarak kullanılamıyor)',
    retryBtn: 'Tekrar dene',
    humidity: 'Nem',
    wind: 'Rüzgar',
    windUnit: 'km/sa',
    uvIndex: 'UV İndeksi',
    forecastTitle: '7 Günlük Tahmin',
    noForecast: '7 günlük tahmin şu anda mevcut değil.',
    bestMonthsTitle: 'Ziyaret İçin En İyi Aylar',
    clothingTitle: 'Giyim ve Hazırlık Tavsiyesi',
    changeLocationTitle: 'Konumu Değiştir',
    changeLocationDesc: 'Başka bir bölgenin hava durumunu görmek için üst paneldeki şehir seçimini değiştirin.',
    tipFreezing: 'Dondurucu hava (0°C ve altı): kalın kışlık mont, atkı, eldiven, bere ve sıcak bot giyin.',
    tipCold: 'Soğuk hava: sıcak ceket, kazak ve kapalı ayakkabı önerilir.',
    tipMild: 'Gündüz için hafif ceket, akşam için daha sıcak bir katman alın.',
    tipWarm: 'Hafif pamuklu giysiler, güneş gözlüğü ve şapka önerilir.',
    defaultRecommendation: 'İlkbahar ve sonbahar gezi için en konforlu mevsimlerdir.',
    bestMonthsSpringAutumn: 'Nisan – Haziran, Eylül – Kasım',
    condClear: 'Açık hava',
    condPartlyCloudy: 'Parçalı bulutlu',
    condCloudy: 'Bulutlu',
    condFog: 'Sisli',
    condRain: 'Yağmurlu',
    condSnow: 'Karlı',
    condStorm: 'Fırtınalı'
  },
  zh: {
    gpsBadge: '基于您的 GPS 位置',
    regionBadge: '基于所选地区',
    refreshBtn: '刷新天气',
    detectGpsBtn: '检测 GPS 位置',
    titleSuffix: '实时天气与旅游季节',
    subtitlePrefix: '仅显示您当前所在地区',
    subtitleSuffix: '的实时温度、7天预报和穿衣建议。',
    loadingText: '正在加载实时天气...',
    livePrefix: 'Open-Meteo 实时',
    updatedLabel: '更新时间',
    fallbackText: '估算天气（实时服务暂时不可用）',
    retryBtn: '重试',
    humidity: '湿度',
    wind: '风速',
    windUnit: '公里/小时',
    uvIndex: '紫外线指数',
    forecastTitle: '7天预报',
    noForecast: '暂无7天预报。',
    bestMonthsTitle: '最佳旅游月份',
    clothingTitle: '穿衣与出行建议',
    changeLocationTitle: '更改位置',
    changeLocationDesc: '如需查看其他地区天气，请在顶部栏切换城市，页面将立即更新。',
    tipFreezing: '严寒天气（0°C 或以下）：建议穿厚冬装、围巾、手套、帽子和保暖靴。',
    tipCold: '凉爽/寒冷：建议穿保暖外套、毛衣和包脚鞋。',
    tipMild: '白天可穿轻便外套，晚上请备更保暖衣物。',
    tipWarm: '建议穿轻薄棉质衣物、太阳镜和遮阳帽。',
    defaultRecommendation: '春季和秋季是观光旅行最舒适的季节。',
    bestMonthsSpringAutumn: '4月 – 6月，9月 – 11月',
    condClear: '晴朗',
    condPartlyCloudy: '多云',
    condCloudy: '阴天',
    condFog: '有雾',
    condRain: '有雨',
    condSnow: '下雪',
    condStorm: '雷暴'
  }
};

function iconFromKind(kind: WeatherIconKind) {
  if (kind === 'sun') return Sun;
  if (kind === 'partly-cloudy') return CloudSun;
  if (kind === 'rain') return CloudRain;
  if (kind === 'snow') return Snowflake;
  return Cloud;
}

function getLocalizedCondition(kind: WeatherIconKind, code: number | undefined, ui: WeatherUiStrings): string {
  if (code === 45 || code === 48) return ui.condFog;
  if (code !== undefined && code >= 95) return ui.condStorm;
  if (kind === 'sun') return ui.condClear;
  if (kind === 'partly-cloudy') return ui.condPartlyCloudy;
  if (kind === 'rain') return ui.condRain;
  if (kind === 'snow') return ui.condSnow;
  return ui.condCloudy;
}

function getLocalizedWeekday(dateStr: string | undefined, fallbackDay: string, lang: LanguageCode): string {
  if (!dateStr) return fallbackDay;
  const dt = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return fallbackDay;
  if (lang === 'uz') return fallbackDay;
  try {
    return new Intl.DateTimeFormat(lang, { weekday: 'short' }).format(dt);
  } catch {
    return new Intl.DateTimeFormat('en', { weekday: 'short' }).format(dt);
  }
}

export const WeatherSeasonsPage: React.FC = () => {
  const { location, recenterOnRealGps } = useLocation();
  const { currentLanguage } = useLanguage();
  const ui = WEATHER_UI[currentLanguage] || WEATHER_UI.en!;

  const [liveWeather, setLiveWeather] = useState<LiveWeatherResult | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const cityKey = location.city || 'Samarkand';
  const cityMeta = CITIES[cityKey];
  const fallbackInfo = CITY_WEATHER_DATA[cityKey] || CITY_WEATHER_DATA.Samarkand;
  const displayCityName = currentLanguage === 'uz' ? (cityMeta?.localName || cityKey) : cityKey;

  const loadCurrentWeather = useCallback(async () => {
    setWeatherLoading(true);
    setWeatherError(null);
    const data = await fetchLiveWeather(location.latitude, location.longitude);
    if (data) {
      setLiveWeather(data);
    } else {
      setLiveWeather(null);
      setWeatherError(ui.fallbackText);
    }
    setWeatherLoading(false);
  }, [location.latitude, location.longitude, ui.fallbackText]);

  useEffect(() => {
    void loadCurrentWeather();
  }, [loadCurrentWeather]);

  const tempC = liveWeather ? liveWeather.tempC : fallbackInfo.tempC;
  const humidity = liveWeather ? liveWeather.humidity : fallbackInfo.humidity;
  const windKmH = liveWeather ? liveWeather.windKmH : fallbackInfo.windKmH;
  const iconKind: WeatherIconKind = liveWeather ? liveWeather.iconKind : 'partly-cloudy';
  const IconMain = iconFromKind(iconKind);
  const condition = getLocalizedCondition(iconKind, liveWeather?.weatherCode, ui);
  const clothingTip = tempC <= 0 ? ui.tipFreezing : tempC <= 10 ? ui.tipCold : tempC <= 20 ? ui.tipMild : ui.tipWarm;
  const weeklyForecast = liveWeather?.weeklyForecast || [];
  const uvIndex = cityKey === 'Bukhara' || cityKey === 'Khiva' || cityKey === 'Surkhandarya' || cityKey === 'Kashkadarya' ? 8 : cityKey === 'Jizzakh' ? 5 : 7;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', maxWidth: '1100px', margin: '0 auto' }}>
      {/* Header Banner */}
      <div className="glass-panel" style={{
        padding: '28px',
        borderRadius: 'var(--radius-xl)',
        background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.15), rgba(7, 13, 30, 0.95))',
        border: '1px solid rgba(14, 165, 233, 0.4)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(14, 165, 233, 0.2)', color: '#38BDF8', padding: '4px 12px', borderRadius: 'var(--radius-full)', fontSize: '12px', fontWeight: 800 }}>
              <MapPin size={14} /> {location.isGpsActive ? ui.gpsBadge : ui.regionBadge}
            </div>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {displayCityName} ({location.latitude.toFixed(2)}, {location.longitude.toFixed(2)})
            </span>
          </div>

          <button
            onClick={() => {
              recenterOnRealGps();
              void loadCurrentWeather();
            }}
            className="btn-secondary"
            style={{ fontSize: '12px', padding: '7px 14px', gap: '6px' }}
          >
            {location.isGpsActive ? <RefreshCw size={14} /> : <Navigation size={14} />}
            {location.isGpsActive ? ui.refreshBtn : ui.detectGpsBtn}
          </button>
        </div>

        <h1 style={{ fontSize: '28px', color: '#fff', marginBottom: '6px' }}>
          {displayCityName} — {ui.titleSuffix}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '750px' }}>
          {ui.subtitlePrefix} ({location.region}) {ui.subtitleSuffix}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', color: liveWeather ? '#10B981' : '#F59E0B', fontWeight: 700 }}>
            {weatherLoading
              ? ui.loadingText
              : liveWeather
                ? `● ${ui.livePrefix} • ${ui.updatedLabel}: ${new Date(liveWeather.fetchedAt).toLocaleTimeString()}`
                : ui.fallbackText}
          </span>
          {weatherError && (
            <button
              onClick={() => void loadCurrentWeather()}
              style={{
                padding: '4px 12px',
                borderRadius: '9999px',
                background: 'rgba(239, 68, 68, 0.2)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#FCA5A5',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {ui.retryBtn}
            </button>
          )}
        </div>
      </div>

      {/* Main Current Location Weather Details */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
        {/* Left: Current Weather & 7-Day Forecast */}
        <div className="glass-panel" style={{ padding: '28px', borderRadius: 'var(--radius-xl)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
            <div>
              <div style={{ fontSize: '14px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <MapPin size={14} color="var(--accent-turquoise)" /> {displayCityName} ({location.region})
              </div>
              <div style={{ fontSize: '48px', fontWeight: 800, color: '#fff', marginTop: '4px' }}>
                {tempC}°<span style={{ fontSize: '24px', color: 'var(--text-gold)' }}>C</span>
              </div>
              <div style={{ fontSize: '16px', color: '#38BDF8', fontWeight: 600 }}>
                {condition}
              </div>
            </div>

            <div style={{
              width: '72px',
              height: '72px',
              borderRadius: '20px',
              background: 'rgba(245, 184, 56, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#F59E0B'
            }}>
              <IconMain size={40} />
            </div>
          </div>

          {/* Metrics Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '24px' }}>
            <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
              <Droplets size={16} color="#38BDF8" style={{ margin: '0 auto 4px' }} />
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{ui.humidity}</div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>{humidity}%</div>
            </div>

            <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
              <Wind size={16} color="#10B981" style={{ margin: '0 auto 4px' }} />
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{ui.wind}</div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>{windKmH} {ui.windUnit}</div>
            </div>

            <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
              <Sun size={16} color="#F59E0B" style={{ margin: '0 auto 4px' }} />
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{ui.uvIndex}</div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>{uvIndex} / 10</div>
            </div>
          </div>

          {/* 7-Day Forecast */}
          <h4 style={{ fontSize: '15px', color: '#fff', marginBottom: '12px' }}>{ui.forecastTitle}</h4>
          {weeklyForecast.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px' }}>
              {weeklyForecast.map((item, idx) => {
                const DayIcon = iconFromKind(item.iconKind);
                return (
                  <div key={idx} style={{
                    padding: '10px 4px',
                    borderRadius: '10px',
                    background: idx === 0 ? 'rgba(0, 168, 150, 0.15)' : 'rgba(255, 255, 255, 0.02)',
                    border: idx === 0 ? '1px solid var(--border-active)' : '1px solid var(--border-subtle)',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                      {getLocalizedWeekday(item.dateStr, item.day, currentLanguage)}
                    </div>
                    <DayIcon size={18} color={idx === 0 ? 'var(--accent-turquoise)' : '#F59E0B'} style={{ margin: '0 auto 4px' }} />
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>{item.temp}°</div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              {weatherLoading ? ui.loadingText : ui.noForecast}
            </div>
          )}
        </div>

        {/* Right: Season & Clothing Advice */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Best Months */}
          <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-xl)', border: '1px solid var(--border-gold)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <Calendar size={18} color="var(--accent-gold)" />
              <h3 style={{ fontSize: '16px', color: '#fff', fontWeight: 700 }}>{ui.bestMonthsTitle}</h3>
            </div>
            <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-gold)', marginBottom: '8px' }}>
              {ui.bestMonthsSpringAutumn}
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {ui.defaultRecommendation}
            </p>
          </div>

          {/* Clothing Advice */}
          <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-xl)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <Shirt size={18} color="var(--accent-turquoise)" />
              <h3 style={{ fontSize: '16px', color: '#fff', fontWeight: 700 }}>{ui.clothingTitle}</h3>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {clothingTip}
            </p>
          </div>

          {/* Change Location Tip */}
          <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-xl)', background: 'rgba(0, 168, 150, 0.08)', border: '1px solid var(--border-active)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <Sparkles size={16} color="var(--accent-turquoise)" />
              <span style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>{ui.changeLocationTitle}:</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {ui.changeLocationDesc}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
