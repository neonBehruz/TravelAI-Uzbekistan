import React, { useState, useEffect, useRef } from 'react';
import {
  Coins,
  Calculator,
  Volume2,
  RefreshCw
} from 'lucide-react';
import { UzbekFlag } from '../components/UzbekFlag';
import { useLanguage, LanguageCode } from '../context/LanguageContext';
import { api } from '../services/api';
import { speakTextUnified } from '../services/voiceTts';

interface BazaarItem {
  id: string;
  name: string;
  category: string;
  typicalFairPriceUZS: number;
  discountFactor: number;
  tips: string;
}

const BAZAAR_ITEMS: BazaarItem[] = [
  {
    id: 'halva',
    name: "Samarqand Halvasi (Quti)",
    category: "Shirinliklar",
    typicalFairPriceUZS: 35000,
    discountFactor: 0.75,
    tips: "Siyob bozorida har xil ta'mini (pista, yong'oq, qaymoq) bepul tatib ko'rib, 3 quti olsangiz arzonroq olasiz."
  },
  {
    id: 'scarf',
    name: "Ipak Ro'mol / Suzani Shol",
    category: "Hunarmandchilik",
    typicalFairPriceUZS: 120000,
    discountFactor: 0.65,
    tips: "Tabiiy ipakligini bilish uchun tolasini tekshiring. 200,000 so'm so'ralsa, 110,000 dan savdoni boshlang."
  },
  {
    id: 'ceramics',
    name: "Rishton Sopol Lagani (Katta)",
    category: "Kulolchilik",
    typicalFairPriceUZS: 85000,
    discountFactor: 0.70,
    tips: "Qo'lda chizilgan naqshlar orqa tomonida usta muhri bo'ladi. Xavfsiz qadoqlashni so'rang."
  },
  {
    id: 'doppi',
    name: "Milliy Do'ppi (Chust / Samarqand)",
    category: "Kiyim-kechak",
    typicalFairPriceUZS: 50000,
    discountFactor: 0.75,
    tips: "Qo'lda tikilgan gulli do'ppilar biroz qimmatroq, lekin xotira uchun ajoyib sovg'a."
  },
  {
    id: 'spices',
    name: "Osh Zirasi & Za'faron (100g)",
    category: "Ziravorlar",
    typicalFairPriceUZS: 25000,
    discountFactor: 0.80,
    tips: "Tog' zirasi (qora mayda) eng xushbo'y hisoblanadi. Bir siqim ezib hidlab ko'ring."
  },
  {
    id: 'nuts',
    name: "Tuzlangan Pista / Bodom (1kg)",
    category: "Quruq mevalar",
    typicalFairPriceUZS: 90000,
    discountFactor: 0.85,
    tips: "Bozorda 1 kg olganda yaxshilab aralashtirib, yangisini berishini so'rang."
  }
];

interface CurrencyOption {
  code: string;
  name: string;
  symbol: string;
  rateToUzs: number;
  diff?: number;
  date?: string;
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  RUB: '₽',
  GBP: '£',
  JPY: '¥',
  CNY: '¥',
  TRY: '₺',
  KZT: '₸',
  KRW: '₩',
  AED: 'د.إ',
  SAR: '﷼',
  CHF: 'CHF',
  CAD: 'CA$',
  AUD: 'A$',
  INR: '₹',
  MYR: 'RM',
  SGD: 'S$',
  UAH: '₴',
  AZN: '₼',
  GEL: '₾',
  KGS: 'с',
  TJS: 'SM',
  TMT: 'm',
  PLN: 'zł',
  SEK: 'kr',
  NOK: 'kr',
  DKK: 'kr',
  CZK: 'Kč',
  HUF: 'Ft',
  QAR: 'QR',
  KWD: 'KD',
  BHD: 'BD',
  OMR: 'OMR',
  EGP: 'E£',
  ILS: '₪',
  BRL: 'R$',
  MXN: 'MX$',
  ZAR: 'R'
};

const POPULAR_CODES = ['USD', 'EUR', 'RUB', 'GBP', 'TRY', 'CNY', 'KZT', 'AED', 'JPY', 'KRW'];

const INITIAL_CURRENCIES: CurrencyOption[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$', rateToUzs: 12071 },
  { code: 'EUR', name: 'Euro', symbol: '€', rateToUzs: 12923 },
  { code: 'RUB', name: 'Russian Ruble', symbol: '₽', rateToUzs: 145 },
  { code: 'TRY', name: 'Turkish Lira', symbol: '₺', rateToUzs: 235 },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', rateToUzs: 1800 },
  { code: 'GBP', name: 'British Pound', symbol: '£', rateToUzs: 15438 },
  { code: 'KZT', name: 'Kazakh Tenge', symbol: '₸', rateToUzs: 26 }
];

const BAZAAR_STRINGS: Partial<Record<LanguageCode, {
  badge: string;
  liveRate: string;
  title: string;
  subtitle: string;
  converterTitle: string;
  foreignCurrency: string;
  uzsCurrency: string;
  bargainingTitle: string;
  selectProduct: string;
  askingPriceLabel: string;
  fairPriceLabel: string;
  suggestedOffer: string;
  dealPrice: string;
  youSave: string;
  bargainingPhrases: string;
}>> = {
  uz: {
    badge: "Markaziy Bank Kurslari",
    liveRate: "Bugungi Jonli Valyuta",
    title: "💱 Valyuta & Bozor Savdolashuvchi AI",
    subtitle: "Siyob va Chorsu bozorlarida ortiqcha to'lamaslik uchun real narxni hisoblang va o'zbek tilida savdolashing!",
    converterTitle: "Tezkor Valyuta Konvertori",
    foreignCurrency: "Chet el valyutasi",
    uzsCurrency: "O'zbekiston So'mi (UZS)",
    bargainingTitle: "Bozor Savdolashuvchi AI Kalkulyator",
    selectProduct: "Bozor mahsulotini tanlang:",
    askingPriceLabel: "Sotuvchi so'ragan narx (UZS):",
    fairPriceLabel: "Odatdagi adolatli narx:",
    suggestedOffer: "Tavsiya etilgan boshlang'ich taklif",
    dealPrice: "Haqiqiy adolatli kelishuv",
    youSave: "Tejaladigan mablag'",
    bargainingPhrases: "Bozorda Ishlatiladigan O'zbekcha Iboralar (Ovozli)"
  },
  en: {
    badge: "Central Bank Rates",
    liveRate: "Live Currency Exchange",
    title: "💱 Currency & Bazaar Bargaining AI",
    subtitle: "Calculate fair prices at Chorsu and Siab bazaars, avoid tourist markups, and bargain in Uzbek!",
    converterTitle: "Live Currency Converter",
    foreignCurrency: "Foreign Currency",
    uzsCurrency: "Uzbekistan Som (UZS)",
    bargainingTitle: "Bazaar Smart Bargaining AI Calculator",
    selectProduct: "Select souvenir or bazaar item:",
    askingPriceLabel: "Seller's Asking Price (UZS):",
    fairPriceLabel: "Typical Fair Market Price:",
    suggestedOffer: "Suggested Starting Counter-Offer",
    dealPrice: "Target Fair Deal Price",
    youSave: "Estimated Savings",
    bargainingPhrases: "Essential Uzbek Bazaar Phrases (Audio)"
  },
  ru: {
    badge: "Курсы ЦБ Узбекистана",
    liveRate: "Текущий курс валют",
    title: "💱 Валюта и ИИ-Торг на Базаре",
    subtitle: "Узнайте справедливые цены на Сиабском и Чорсу базарах и торгуйтесь на узбекском как местный!",
    converterTitle: "Быстрый Конвертер Валют",
    foreignCurrency: "Иностранная валюта",
    uzsCurrency: "Узбекский сум (UZS)",
    bargainingTitle: "ИИ-Калькулятор для Торга на Базаре",
    selectProduct: "Выберите товар или сувенир:",
    askingPriceLabel: "Цена, названная продавцом (UZS):",
    fairPriceLabel: "Справедливая рыночная цена:",
    suggestedOffer: "Рекомендуемое начальное предложение",
    dealPrice: "Ожидаемая цена сделки",
    youSave: "Ваша экономия",
    bargainingPhrases: "Полезные фразы для торга на базаре (Аудио)"
  },
  tr: {
    badge: "Merkez Bankası Kurları",
    liveRate: "Canlı Döviz Kuru",
    title: "💱 Döviz & Pazar Pazarlık Yapay Zekası",
    subtitle: "Çorsu ve Siyob pazarlarında adil fiyatı hesaplayın ve Özbekçe pazarlık yapın!",
    converterTitle: "Canlı Döviz Çevirici",
    foreignCurrency: "Yabancı Para Birimi",
    uzsCurrency: "Özbekistan Somu (UZS)",
    bargainingTitle: "Pazar Pazarlık AI Hesaplayıcı",
    selectProduct: "Ürün veya hatıra seçin:",
    askingPriceLabel: "Satıcının İstediği Fiyat (UZS):",
    fairPriceLabel: "Normal Piyasa Fiyatı:",
    suggestedOffer: "Önerilen Başlangıç Teklifi",
    dealPrice: "Hedef Anlaşma Fiyatı",
    youSave: "Tasarrufunuz",
    bargainingPhrases: "Pazarda Kullanılan Özbekçe Cümleler (Sesli)"
  },
  de: {
    badge: "Zentralbankkurse",
    liveRate: "Live-Wechselkurse",
    title: "💱 Währung & Basar-Verhandlungs-KI",
    subtitle: "Berechnen Sie faire Preise auf Basaren in Samarkand und Taschkent und verhandeln Sie auf Usbekisch!",
    converterTitle: "Live-Währungsrechner",
    foreignCurrency: "Fremdwährung",
    uzsCurrency: "Usbekischer Som (UZS)",
    bargainingTitle: "Basar-Verhandlungsrechner",
    selectProduct: "Produkt oder Souvenir wählen:",
    askingPriceLabel: "Geforderter Preis (UZS):",
    fairPriceLabel: "Typischer Marktpreis:",
    suggestedOffer: "Empfohlenes Gegenangebot",
    dealPrice: "Faires Zielangebot",
    youSave: "Ihre Ersparnis",
    bargainingPhrases: "Nützliche usbekische Basar-Phrasen (Audio)"
  },
  fr: {
    badge: "Taux Banque Centrale",
    liveRate: "Taux de change en direct",
    title: "💱 Devises & Négociation au Bazar par IA",
    subtitle: "Calculez le juste prix sur les bazars de Samarcande et Tachkent et négociez en ouzbek !",
    converterTitle: "Convertisseur de Devises",
    foreignCurrency: "Devise Étrangère",
    uzsCurrency: "Sum Ouzbek (UZS)",
    bargainingTitle: "Calculateur de Négociation IA",
    selectProduct: "Sélectionnez un article :",
    askingPriceLabel: "Prix demandé par le vendeur (UZS) :",
    fairPriceLabel: "Prix équitable habituel :",
    suggestedOffer: "Contre-offre initiale conseillée",
    dealPrice: "Prix d'accord équitable visé",
    youSave: "Votre économie estimée",
    bargainingPhrases: "Phrases utiles au bazar en ouzbek (Audio)"
  },
  es: {
    badge: "Tasas Banco Central",
    liveRate: "Tipo de cambio en vivo",
    title: "💱 Moneda y Regateo en el Bazar con IA",
    subtitle: "¡Calcula precios justos en los bazares de Uzbekistán y regatea en uzbeko!",
    converterTitle: "Conversor de Moneda en Vivo",
    foreignCurrency: "Moneda Extranjera",
    uzsCurrency: "Som Uzbeko (UZS)",
    bargainingTitle: "Calculadora de Regateo con IA",
    selectProduct: "Selecciona un artículo o souvenir:",
    askingPriceLabel: "Precio pedido por el vendedor (UZS):",
    fairPriceLabel: "Precio justo de mercado:",
    suggestedOffer: "Contraoferta inicial sugerida",
    dealPrice: "Precio justo objetivo",
    youSave: "Ahorro estimado",
    bargainingPhrases: "Frases útiles para regatear en uzbeko (Audio)"
  },
  zh: {
    badge: "央行实时汇率",
    liveRate: "实时货币汇率",
    title: "💱 汇率换算与巴扎智能砍价 AI",
    subtitle: "在帖木儿故里的巴扎里了解真实公道价格，用乌兹别克语地道砍价！",
    converterTitle: "实时汇率换算器",
    foreignCurrency: "外币金额",
    uzsCurrency: "乌兹别克斯坦苏姆 (UZS)",
    bargainingTitle: "巴扎智能砍价计算器",
    selectProduct: "选择特色纪念品或商品：",
    askingPriceLabel: "商家开价 (UZS)：",
    fairPriceLabel: "正常市场公道价：",
    suggestedOffer: "建议起始还价",
    dealPrice: "合理成交目标价",
    youSave: "预计节省金额",
    bargainingPhrases: "巴扎实用乌兹别克语砍价短语（带发音）"
  },
  ja: {
    badge: "中央銀行為替レート",
    liveRate: "リアルタイム為替",
    title: "💱 通貨換算＆バザール価格交渉AI",
    subtitle: "バザールで適正価格を把握し、ウズベク語でスムーズに価格交渉を楽しみましょう！",
    converterTitle: "リアルタイム通貨コンバーター",
    foreignCurrency: "外国通貨",
    uzsCurrency: "ウズベキスタン・スム (UZS)",
    bargainingTitle: "バザール交渉AIカリキュレーター",
    selectProduct: "お土産または商品を選択：",
    askingPriceLabel: "売り手の提示価格 (UZS)：",
    fairPriceLabel: "適正な市場価格：",
    suggestedOffer: "おすすめの最初の提示額",
    dealPrice: "適正な目標合意価格",
    youSave: "節約可能額",
    bargainingPhrases: "バザールで役立つウズベク語フレーズ（音声付）"
  },
  ko: {
    badge: "중앙은행 실시간 환율",
    liveRate: "실시간 환율 정보",
    title: "💱 환율 계산기 & 바자르 AI 흥정 도우미",
    subtitle: "우즈베키스탄 전통 시장에서 합리적인 가격을 확인하고 우즈베크어로 흥정해보세요!",
    converterTitle: "실시간 환율 변환기",
    foreignCurrency: "외화 금액",
    uzsCurrency: "우즈베키스탄 숨 (UZS)",
    bargainingTitle: "바자르 AI 흥정 계산기",
    selectProduct: "기념품 또는 품목 선택:",
    askingPriceLabel: "상인이 부른 가격 (UZS):",
    fairPriceLabel: "통상적인 적정 시장 가격:",
    suggestedOffer: "추천 시작 제안가",
    dealPrice: "목표 적정 합의가",
    youSave: "예상 절약 금액",
    bargainingPhrases: "바자르 필수 우즈베크어 표현 (오디오)"
  }
};

export const BazaarCalculatorPage: React.FC = () => {
  const { currentLanguage } = useLanguage();
  const tBazaar = BAZAAR_STRINGS[currentLanguage] || BAZAAR_STRINGS.uz!;

  // Currency state (all 74 CBU currencies + live 1-second sync clock)
  const [currencies, setCurrencies] = useState<CurrencyOption[]>(INITIAL_CURRENCIES);
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyOption>(INITIAL_CURRENCIES[0]);
  const [currencySearch, setCurrencySearch] = useState('');
  const [foreignAmount, setForeignAmount] = useState<string>('100');
  const [uzsAmount, setUzsAmount] = useState<string>((100 * INITIAL_CURRENCIES[0].rateToUzs).toLocaleString('uz-UZ'));
  const [liveUsdInfo, setLiveUsdInfo] = useState<{
    officialRate: number;
    bestBuyRate: number;
    bestSellRate: number;
    lastCheckedUtc: string;
    isLive: boolean;
  }>({
    officialRate: 12071,
    bestBuyRate: 12023,
    bestSellRate: 12119,
    lastCheckedUtc: new Date().toISOString(),
    isLive: false
  });
  const [liveClock, setLiveClock] = useState<string>(() => new Date().toLocaleTimeString('uz-UZ', { hour12: false }));

  const [currencyError, setCurrencyError] = useState<string | null>(null);
  const [currencyLoading, setCurrencyLoading] = useState<boolean>(true);
  const [isCbuLive, setIsCbuLive] = useState<boolean>(false);

  const selectedCodeRef = useRef(selectedCurrency.code);
  const foreignAmountRef = useRef(foreignAmount);
  const langRef = useRef(currentLanguage);
  useEffect(() => { selectedCodeRef.current = selectedCurrency.code; }, [selectedCurrency.code]);
  useEffect(() => { foreignAmountRef.current = foreignAmount; }, [foreignAmount]);
  useEffect(() => { langRef.current = currentLanguage; }, [currentLanguage]);

  const applyCurrencyList = (list: CurrencyOption[]) => {
    // Sort popular currencies first, then alphabetically
    const sorted = [...list].sort((a, b) => {
      const ia = POPULAR_CODES.indexOf(a.code);
      const ib = POPULAR_CODES.indexOf(b.code);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.code.localeCompare(b.code);
    });
    setCurrencies(sorted);

    const active = sorted.find((c) => c.code === selectedCodeRef.current) || sorted[0];
    if (active) {
      setSelectedCurrency(active);
      const num = parseFloat(foreignAmountRef.current);
      if (!isNaN(num)) {
        setUzsAmount(Math.round(num * active.rateToUzs).toLocaleString('uz-UZ'));
      }
    }
  };

  const syncAllRates = async (silent = false) => {
    if (!silent) {
      setCurrencyLoading(true);
      setCurrencyError(null);
    }

    const [cbuDirect, usdRes] = await Promise.all([
      fetch('https://cbu.uz/uz/arkhiv-kursov-valyut/json/', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      api.getLiveUsdRate().catch(() => null)
    ]);

    if (usdRes && usdRes.officialRate > 0) {
      setLiveUsdInfo({
        officialRate: usdRes.officialRate,
        bestBuyRate: usdRes.bestBuyRate,
        bestSellRate: usdRes.bestSellRate,
        lastCheckedUtc: usdRes.lastCheckedUtc,
        isLive: usdRes.isLive
      });
    }

    if (Array.isArray(cbuDirect) && cbuDirect.length > 0) {
      const lang = langRef.current;
      const mapped: CurrencyOption[] = cbuDirect
        .map((item: any) => {
          const code = String(item.Ccy || '').toUpperCase();
          const rawRate = parseFloat(String(item.Rate || '0').replace(',', '.'));
          const nominal = parseFloat(String(item.Nominal || '1').replace(',', '.')) || 1;
          const unitRate = rawRate / nominal;
          const diff = parseFloat(String(item.Diff || '0').replace(',', '.')) || 0;
          const name =
            lang === 'ru'
              ? item.CcyNm_RU || item.CcyNm_UZ || code
              : lang === 'uz'
                ? item.CcyNm_UZ || item.CcyNm_EN || code
                : item.CcyNm_EN || item.CcyNm_UZ || code;
          return {
            code,
            name,
            symbol: CURRENCY_SYMBOLS[code] || code,
            rateToUzs: unitRate,
            diff,
            date: item.Date
          };
        })
        .filter((c) => c.code && c.rateToUzs > 0);

      if (mapped.length > 0) {
        applyCurrencyList(mapped);
        setIsCbuLive(true);
        setCurrencyError(null);
        if (!silent) setCurrencyLoading(false);
        return;
      }
    }

    // Fallback to backend API if direct CBU feed is unreachable
    const allRes = await api.getLiveCurrencyRates().catch(() => null);
    if (allRes && Array.isArray(allRes.rates) && allRes.rates.length > 0) {
      const mapped: CurrencyOption[] = allRes.rates.map((r: any) => ({
        code: r.code,
        name: r.name || r.code,
        symbol: CURRENCY_SYMBOLS[r.code] || r.code,
        rateToUzs: r.rate,
        diff: r.diff,
        date: r.date
      }));
      applyCurrencyList(mapped);
      setIsCbuLive(Boolean(allRes.isLive));
      if (!allRes.isLive && allRes.errorMessage) {
        setCurrencyError(allRes.errorMessage);
      }
    } else if (!usdRes || !usdRes.isLive) {
      setCurrencyError("Markaziy bank kurslari vaqtincha mavjud emas.");
    }
    if (!silent) setCurrencyLoading(false);
  };

  useEffect(() => {
    let inFlight = false;
    let isMounted = true;

    const runSync = async (silent: boolean) => {
      if (inFlight || !isMounted) return;
      inFlight = true;
      try {
        await syncAllRates(silent);
      } finally {
        inFlight = false;
        if (isMounted) {
          setLiveClock(new Date().toLocaleTimeString('uz-UZ', { hour12: false }));
        }
      }
    };

    void runSync(false);

    // Automatically refresh live currency rates every 1 second without clicking (guarded against overlapping requests)
    const secondTimer = window.setInterval(() => {
      if (!isMounted) return;
      setLiveClock(new Date().toLocaleTimeString('uz-UZ', { hour12: false }));
      void runSync(true);
    }, 1000);

    return () => {
      isMounted = false;
      window.clearInterval(secondTimer);
    };
  }, []);

  const filteredCurrencies = currencies.filter((c) => {
    const q = currencySearch.trim().toLowerCase();
    if (!q) return true;
    return c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q);
  });

  const handleSelectCurrencyOption = (c: CurrencyOption) => {
    setSelectedCurrency(c);
    const num = parseFloat(foreignAmount);
    if (!isNaN(num)) {
      setUzsAmount(Math.round(num * c.rateToUzs).toLocaleString('uz-UZ'));
    }
  };

  const handleForeignChange = (val: string) => {
    setForeignAmount(val);
    const num = parseFloat(val);
    if (!isNaN(num)) {
      setUzsAmount(Math.round(num * selectedCurrency.rateToUzs).toLocaleString('uz-UZ'));
    } else {
      setUzsAmount('0');
    }
  };

  const handleUzsChange = (val: string) => {
    const clean = val.replace(/\s+/g, '').replace(/,/g, '');
    setUzsAmount(val);
    const num = parseFloat(clean);
    if (!isNaN(num)) {
      setForeignAmount((num / selectedCurrency.rateToUzs).toFixed(2));
    } else {
      setForeignAmount('0');
    }
  };

  const speakPhrase = (text: string) => {
    void speakTextUnified(text, 'uz');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '1000px', margin: '0 auto' }}>
      {/* Header Banner */}
      <div className="glass-panel" style={{
        padding: '28px',
        borderRadius: 'var(--radius-xl)',
        background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.15), rgba(7, 13, 30, 0.9))',
        border: '1px solid var(--border-gold)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
          <div className="badge-gold">
            <Coins size={14} /> {tBazaar.badge}
          </div>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{tBazaar.liveRate}</span>
        </div>
        <h1 style={{ fontSize: '26px', color: '#fff', marginBottom: '6px' }}>
          {tBazaar.title}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.5 }}>
          {tBazaar.subtitle}
        </p>
      </div>

      {/* 1. Live Currency Converter */}
      <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '18px', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <Calculator size={18} color="var(--accent-gold)" /> {tBazaar.converterTitle}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', fontSize: '12px' }}>
            <button
              onClick={() => void syncAllRates(false)}
              disabled={currencyLoading}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                padding: '4px 10px', borderRadius: '9999px',
                background: currencyError ? 'rgba(239, 68, 68, 0.15)' : isCbuLive ? 'rgba(0, 168, 150, 0.15)' : 'rgba(212, 175, 55, 0.15)',
                border: `1px solid ${currencyError ? 'rgba(239, 68, 68, 0.4)' : isCbuLive ? 'rgba(0, 168, 150, 0.4)' : 'rgba(212, 175, 55, 0.4)'}`,
                color: currencyError ? '#FCA5A5' : isCbuLive ? 'var(--text-turquoise)' : 'var(--accent-gold)',
                fontWeight: 700,
                cursor: 'pointer'
              }}
              title="Kurslarni hozir yangilash"
            >
              <RefreshCw size={12} />
              {currencyLoading
                ? 'Yuklanmoqda...'
                : currencyError
                  ? 'Xatolik • Qayta urinish'
                  : `cbu.uz • Jonli (${currencies.length} valyuta) • ${liveClock}`}
            </button>
            <span style={{ color: 'var(--text-secondary)' }}>
              Sotib olish: <strong style={{ color: '#fff' }}>{liveUsdInfo.bestBuyRate.toLocaleString('uz-UZ')}</strong> | Sotish: <strong style={{ color: '#fff' }}>{liveUsdInfo.bestSellRate.toLocaleString('uz-UZ')}</strong>
            </span>
          </div>
        </div>

        {/* Quick-select popular currencies */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
          {currencies
            .filter((c) => POPULAR_CODES.includes(c.code))
            .map((c) => {
              const isActive = c.code === selectedCurrency.code;
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => handleSelectCurrencyOption(c)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '8px',
                    background: isActive ? 'rgba(212, 175, 55, 0.22)' : 'rgba(255,255,255,0.03)',
                    border: isActive ? '1px solid var(--accent-gold)' : '1px solid var(--border-subtle)',
                    color: isActive ? '#fff' : 'var(--text-secondary)',
                    fontSize: '11.5px',
                    fontWeight: isActive ? 800 : 600,
                    cursor: 'pointer'
                  }}
                >
                  {c.code} ({c.symbol}) • {Math.round(c.rateToUzs).toLocaleString('uz-UZ')}
                </button>
              );
            })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', alignItems: 'center' }}>
          {/* Foreign Input */}
          <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>{tBazaar.foreignCurrency}</label>
              <select
                value={selectedCurrency.code}
                onChange={(e) => {
                  const c = currencies.find((x) => x.code === e.target.value) || currencies[0];
                  handleSelectCurrencyOption(c);
                }}
                style={{ background: '#0D1630', border: '1px solid var(--border-subtle)', color: 'var(--accent-gold)', borderRadius: '6px', padding: '4px 8px', fontSize: '12px', fontWeight: 700, maxWidth: '240px' }}
              >
                {filteredCurrencies.map((c) => (
                  <option key={c.code} value={c.code} style={{ background: '#0D1630', color: '#fff' }}>
                    {c.code} — {c.name} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              placeholder="Valyuta qidirish (masalan: AED, JPY, CHF)..."
              value={currencySearch}
              onChange={(e) => setCurrencySearch(e.target.value)}
              style={{
                width: '100%',
                marginBottom: '10px',
                padding: '6px 10px',
                borderRadius: '8px',
                background: 'rgba(7, 13, 30, 0.65)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#fff',
                fontSize: '11.5px',
                outline: 'none'
              }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '20px', fontWeight: 800, color: 'var(--accent-gold)' }}>{selectedCurrency.symbol}</span>
              <input
                type="number"
                value={foreignAmount}
                onChange={(e) => handleForeignChange(e.target.value)}
                style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '24px', fontWeight: 800, width: '100%', outline: 'none' }}
              />
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px' }}>
              <span>1 {selectedCurrency.code} = {selectedCurrency.rateToUzs.toLocaleString('uz-UZ', { maximumFractionDigits: 2 })} UZS</span>
              {selectedCurrency.diff !== undefined && selectedCurrency.diff !== 0 && (
                <span style={{ color: selectedCurrency.diff > 0 ? '#34d399' : '#f87171', fontWeight: 700 }}>
                  {selectedCurrency.diff > 0 ? '▲' : '▼'} {Math.abs(selectedCurrency.diff).toFixed(2)}
                </span>
              )}
            </div>
          </div>

          {/* UZS Output */}
          <div style={{ background: 'rgba(0, 168, 150, 0.08)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-active)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
              <UzbekFlag size={16} />
              <label style={{ fontSize: '12px', color: 'var(--text-turquoise)', fontWeight: 700 }}>{tBazaar.uzsCurrency}</label>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="text"
                value={uzsAmount}
                onChange={(e) => handleUzsChange(e.target.value)}
                style={{ background: 'transparent', border: 'none', color: 'var(--accent-turquoise)', fontSize: '24px', fontWeight: 800, width: '100%', outline: 'none' }}
              />
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-secondary)' }}>UZS</span>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
              O'zbekiston milliy valyutasi
            </div>
          </div>
        </div>
      </div>


    </div>
  );
};
