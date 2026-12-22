import React, { useState, useEffect } from 'react';
import {
  Wallet,
  Plus,
  Trash2,
  PieChart,
  CreditCard,
  Receipt,
  Utensils,
  Car,
  Ticket,
  ShoppingBag,
  Hotel,
  Coffee,
  CheckCircle,
  Wifi,
  Sparkles,
  ArrowUpRight,
  RefreshCw,
  Building,
  Lock,
  PlusCircle,
  AlertTriangle,
  ShieldCheck,
  Unlock
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export interface BankCard {
  id: string;
  /** Masked display only (PCI-DSS safe). Full PAN is never stored. */
  cardNumber: string; // e.g. "•••• •••• •••• 4242"
  last4?: string;
  cardHolder: string;
  expiry: string; // "08/29"
  cardType: 'visa' | 'mastercard';
  balanceUzs: number;
  colorTheme: 'emerald' | 'cyan' | 'gold' | 'purple' | 'dark';
  bankName: string;
  issuingCountry?: string;
  isFrozen?: boolean;
  securityToken?: string;
}

/** Real Luhn checksum validation for international card numbers. */
function isValidLuhn(digits: string): boolean {
  if (!/^\d{16}$/.test(digits)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/** Strictly accepts international Visa & Mastercard BIN ranges only. */
function detectForeignCardType(digits: string): 'visa' | 'mastercard' | null {
  if (/^4/.test(digits)) return 'visa';
  if (/^5[1-5]/.test(digits)) return 'mastercard';
  if (/^2(22[1-9]|2[3-9]\d|[3-6]\d{2}|7[01]\d|720)/.test(digits)) return 'mastercard';
  return null;
}

function isExpiryValid(expiry: string): boolean {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry.trim());
  if (!match) return false;
  const month = parseInt(match[1], 10);
  const year = 2000 + parseInt(match[2], 10);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const expEnd = new Date(year, month, 0, 23, 59, 59);
  return expEnd >= now;
}

function maskCardNumber(raw: string): { masked: string; last4: string } {
  const digits = raw.replace(/\D/g, '');
  const last4 = digits.slice(-4).padStart(4, '•');
  return { masked: `•••• •••• •••• ${last4}`, last4 };
}

function generateSecurityToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint8Array(6);
    crypto.getRandomValues(buf);
    return Array.from(buf).map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  return Math.random().toString(16).slice(2, 14).toUpperCase();
}

export interface ExpenseItem {
  id: string;
  title: string;
  category: 'food' | 'transport' | 'tickets' | 'shopping' | 'stay' | 'other';
  amountUzs: number;
  date: string;
  paymentMethod: 'cash' | 'card';
  cardId?: string;
  cardName?: string;
  notes?: string;
}

const CATEGORY_CONFIG = {
  food: { name: "Taom & Palov", icon: Utensils, color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.15)' },
  transport: { name: "Taksi & Transport", icon: Car, color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.15)' },
  tickets: { name: "Obidalar & Chiptalar", icon: Ticket, color: '#10B981', bg: 'rgba(16, 185, 129, 0.15)' },
  shopping: { name: "Bozor & Suvenirlar", icon: ShoppingBag, color: '#EC4899', bg: 'rgba(236, 72, 153, 0.15)' },
  stay: { name: "Mehmonxona / Turar joy", icon: Hotel, color: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.15)' },
  other: { name: "Boshqa xarajatlar", icon: Coffee, color: '#6B7280', bg: 'rgba(107, 114, 128, 0.15)' }
};

const DEFAULT_CARDS: BankCard[] = [
  {
    id: 'c1',
    cardNumber: '•••• •••• •••• 4242',
    last4: '4242',
    cardHolder: 'ALEXANDER MILLER',
    expiry: '09/29',
    cardType: 'visa',
    balanceUzs: 2400000,
    colorTheme: 'cyan',
    bankName: 'Deutsche Bank (DE)',
    issuingCountry: 'Germany',
    isFrozen: false,
    securityToken: 'TK8F3A91C2E4'
  },
  {
    id: 'c2',
    cardNumber: '•••• •••• •••• 5518',
    last4: '5518',
    cardHolder: 'ALEXANDER MILLER',
    expiry: '11/28',
    cardType: 'mastercard',
    balanceUzs: 1100000,
    colorTheme: 'dark',
    bankName: 'Revolut International',
    issuingCountry: 'United Kingdom',
    isFrozen: false,
    securityToken: 'TK4D7B20E9A1'
  }
];

const DEFAULT_EXPENSES: ExpenseItem[] = [
  {
    id: '1',
    title: 'Samarqand Oshi (Markaziy Osh Markazi)',
    category: 'food',
    amountUzs: 120000,
    date: '2026-08-26',
    paymentMethod: 'cash',
    notes: 'To‘y oshi, shakarob va ko‘k choy'
  },
  {
    id: '2',
    title: 'Registon maydoni kirish chiptasi',
    category: 'tickets',
    amountUzs: 100000,
    date: '2026-08-26',
    paymentMethod: 'card',
    cardId: 'c1',
    cardName: 'VISA (••4242)',
    notes: 'Sayyohlik chiptasi'
  },
  {
    id: '3',
    title: 'Yandex Go (Vokzal -> Mehmonxona)',
    category: 'transport',
    amountUzs: 25000,
    date: '2026-08-26',
    paymentMethod: 'card',
    cardId: 'c2',
    cardName: 'MASTERCARD (••5518)'
  },
  {
    id: '4',
    title: 'Siyob bozori quruq mevalari va holva',
    category: 'shopping',
    amountUzs: 180000,
    date: '2026-08-26',
    paymentMethod: 'cash',
    notes: 'Bodom va navvot'
  }
];

const CARD_THEMES = {
  emerald: {
    bg: 'linear-gradient(135deg, #064e3b 0%, #047857 50%, #065f46 100%)',
    border: 'rgba(52, 211, 153, 0.4)',
    accent: '#34d399',
    name: 'Zumrad (Emerald)'
  },
  cyan: {
    bg: 'linear-gradient(135deg, #083344 0%, #0e7490 50%, #155e75 100%)',
    border: 'rgba(34, 211, 238, 0.4)',
    accent: '#22d3ee',
    name: 'Feruza (Turquoise)'
  },
  gold: {
    bg: 'linear-gradient(135deg, #451a03 0%, #b45309 50%, #78350f 100%)',
    border: 'rgba(251, 191, 36, 0.4)',
    accent: '#fbbf24',
    name: 'Oltin (Gold)'
  },
  purple: {
    bg: 'linear-gradient(135deg, #3b0764 0%, #7e22ce 50%, #581c87 100%)',
    border: 'rgba(192, 132, 252, 0.4)',
    accent: '#c084fc',
    name: 'Binafsha (Royal Purple)'
  },
  dark: {
    bg: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #090d16 100%)',
    border: 'rgba(148, 163, 184, 0.3)',
    accent: '#94a3b8',
    name: 'Obsidian Black'
  }
};

const BANK_NAMES = [
  'Deutsche Bank (DE)',
  'Revolut International',
  'Wise Multi-Currency',
  'HSBC Global',
  'Chase Bank (US)',
  'Barclays (UK)',
  'Citibank Global',
  'N26 Bank (EU)',
  'Bank of America (US)',
  'BNP Paribas (FR)',
  'Boshqa xorijiy bank'
];

export const BudgetTrackerPage: React.FC = () => {
  const { t } = useLanguage();

  const [cards, setCards] = useState<BankCard[]>(() => {
    try {
      const saved = localStorage.getItem('safar_bank_cards');
      if (!saved) return DEFAULT_CARDS;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return DEFAULT_CARDS;
      // Migrate & scrub legacy cards: keep ONLY Visa/Mastercard and mask any full PAN
      const sanitized: BankCard[] = parsed
        .filter((c: any) => c && (c.cardType === 'visa' || c.cardType === 'mastercard'))
        .map((c: any) => {
          const { masked, last4 } = maskCardNumber(String(c.last4 || c.cardNumber || ''));
          return {
            ...c,
            cardNumber: masked,
            last4,
            securityToken: c.securityToken || generateSecurityToken(),
            isFrozen: Boolean(c.isFrozen)
          } as BankCard;
        });
      return sanitized.length > 0 ? sanitized : DEFAULT_CARDS;
    } catch {
      return DEFAULT_CARDS;
    }
  });

  const [expenses, setExpenses] = useState<ExpenseItem[]>(() => {
    const saved = localStorage.getItem('safar_expenses');
    return saved ? JSON.parse(saved) : DEFAULT_EXPENSES;
  });

  const [totalBudgetUzs, setTotalBudgetUzs] = useState<number>(() => {
    const saved = localStorage.getItem('safar_total_budget');
    return saved ? parseInt(saved, 10) : 3500000;
  });

  // Modal states
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [showAddCardModal, setShowAddCardModal] = useState(false);
  const [topUpCard, setTopUpCard] = useState<BankCard | null>(null);
  const [topUpAmount, setTopUpAmount] = useState('');
  const [cardToDelete, setCardToDelete] = useState<BankCard | null>(null);

  // Expense form states
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCategory, setNewCategory] = useState<ExpenseItem['category']>('food');
  const [newMethod, setNewMethod] = useState<'cash' | 'card'>('card');
  const [selectedCardId, setSelectedCardId] = useState<string>(() => (cards[0]?.id || ''));
  const [newNotes, setNewNotes] = useState('');

  // Card form states (Visa & Mastercard only — never persists full PAN or CVV)
  const [cardNumInput, setCardNumInput] = useState('');
  const [cardHolderInput, setCardHolderInput] = useState('');
  const [cardExpInput, setCardExpInput] = useState('');
  const [cardBalanceInput, setCardBalanceInput] = useState('');
  const [cardTypeInput, setCardTypeInput] = useState<BankCard['cardType']>('visa');
  const [cardThemeInput, setCardThemeInput] = useState<BankCard['colorTheme']>('cyan');
  const [cardBankInput, setCardBankInput] = useState(BANK_NAMES[0]);
  const [cardCountryInput, setCardCountryInput] = useState('');
  const [cardError, setCardError] = useState<string | null>(null);
  const [expenseError, setExpenseError] = useState<string | null>(null);

  // Sync masked cards only (scrub any accidental full PAN before saving)
  useEffect(() => {
    const safeCards = cards.map((c) => {
      const { masked, last4 } = maskCardNumber(c.last4 || c.cardNumber);
      return {
        ...c,
        cardNumber: masked,
        last4
      };
    });
    localStorage.setItem('safar_bank_cards', JSON.stringify(safeCards));
  }, [cards]);

  useEffect(() => {
    localStorage.setItem('safar_expenses', JSON.stringify(expenses));
    localStorage.setItem('safar_total_budget', totalBudgetUzs.toString());
  }, [expenses, totalBudgetUzs]);

  const totalSpent = expenses.reduce((acc, curr) => acc + curr.amountUzs, 0);
  const remainingBudget = totalBudgetUzs - totalSpent;
  const spentPercent = totalBudgetUzs > 0 ? Math.min(100, Math.round((totalSpent / totalBudgetUzs) * 100)) : 0;
  const totalCardsBalance = cards.reduce((acc, curr) => acc + curr.balanceUzs, 0);

  const exchangeRateUsd = 12700;
  const exchangeRateEur = 13800;

  // Auto detect Visa / Mastercard only (strictly rejects Uzcard/Humo/local cards)
  const handleCardNumberChange = (val: string) => {
    const raw = val.replace(/\D/g, '').slice(0, 16);
    const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ');
    setCardNumInput(formatted);
    setCardError(null);

    if (raw.length >= 2) {
      if (raw.startsWith('8600') || raw.startsWith('9860') || raw.startsWith('5614')) {
        setCardError("Faqat xorijiy Visa (4...) va Mastercard (51–55 / 2221–2720) kartalari qabul qilinadi. Mahalliy Uzcard/Humo kartalari qo'llab-quvvatlanmaydi.");
        return;
      }
      const detected = detectForeignCardType(raw);
      if (detected) {
        setCardTypeInput(detected);
      } else if (raw.length >= 4) {
        setCardError("Faqat Visa (4...) yoki Mastercard (51–55 / 2221–2720) raqamini kiriting.");
      }
    }
  };

  const handleExpiryChange = (val: string) => {
    const raw = val.replace(/\D/g, '').slice(0, 4);
    setCardError(null);
    if (raw.length >= 3) {
      setCardExpInput(`${raw.slice(0, 2)}/${raw.slice(2)}`);
    } else {
      setCardExpInput(raw);
    }
  };

  // Add new foreign Visa / Mastercard with strict validation & masked storage
  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    setCardError(null);

    const digits = cardNumInput.replace(/\D/g, '');
    const detected = detectForeignCardType(digits);

    if (digits.length !== 16) {
      setCardError("Karta raqami to'liq 16 xonali bo'lishi kerak.");
      return;
    }

    if (!detected) {
      setCardError("Faqat xorijiy Visa (4...) yoki Mastercard (51–55 / 2221–2720) kartalari qabul qilinadi.");
      return;
    }

    if (!isValidLuhn(digits)) {
      setCardError("Karta raqami Luhn xavfsizlik tekshiruvidan o'tmadi. Raqamni qayta tekshiring.");
      return;
    }

    const cleanExp = cardExpInput.trim();
    if (!isExpiryValid(cleanExp)) {
      setCardError("Amal qilish muddati noto'g'ri yoki muddati o'tgan (OO/YY).");
      return;
    }

    const cleanHolder = cardHolderInput.trim().toUpperCase();
    if (cleanHolder.length < 3) {
      setCardError("Karta egasining to'liq ism-familiyasini kiriting (lotin harflarida).");
      return;
    }

    const { masked, last4 } = maskCardNumber(digits);

    const newCard: BankCard = {
      id: `card_${Date.now()}`,
      cardNumber: masked, // NEVER store full PAN
      last4,
      cardHolder: cleanHolder,
      expiry: cleanExp,
      cardType: detected,
      balanceUzs: 0,
      colorTheme: cardThemeInput,
      bankName: cardBankInput,
      issuingCountry: cardCountryInput.trim() || 'International',
      isFrozen: false,
      securityToken: generateSecurityToken()
    };

    const updated = [...cards, newCard];
    setCards(updated);
    if (!selectedCardId) setSelectedCardId(newCard.id);

    // Immediately wipe raw card number from React state memory
    setCardNumInput('');
    setCardHolderInput('');
    setCardExpInput('');
    setCardBalanceInput('');
    setCardCountryInput('');
    setCardError(null);
    setShowAddCardModal(false);
  };

  // Toggle card freeze (security lock)
  const handleToggleFreezeCard = (cardId: string) => {
    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, isFrozen: !c.isFrozen } : c))
    );
  };

  // Delete card handler
  const handleDeleteCard = (cardId: string) => {
    const target = cards.find((c) => c.id === cardId);
    if (target) {
      setCardToDelete(target);
    }
  };

  const handleConfirmDeleteCard = () => {
    if (!cardToDelete) return;
    const updated = cards.filter((c) => c.id !== cardToDelete.id);
    setCards(updated);
    if (selectedCardId === cardToDelete.id) {
      setSelectedCardId(updated[0]?.id || '');
    }
    setCardToDelete(null);
  };

  // Top up card balance
  const handleTopUpCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topUpCard) return;
    const addedAmount = parseInt(topUpAmount.replace(/\s+/g, ''), 10);
    if (isNaN(addedAmount) || addedAmount <= 0) return;

    const updatedCards = cards.map((c) => {
      if (c.id === topUpCard.id) {
        return { ...c, balanceUzs: c.balanceUzs + addedAmount };
      }
      return c;
    });

    setCards(updatedCards);
    setTotalBudgetUzs((prev) => prev + addedAmount);
    setTopUpCard(null);
    setTopUpAmount('');
  };

  // Add expense handler with real-time card balance deduction
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseInt(newAmount.replace(/\s+/g, ''), 10);
    if (!newTitle.trim() || isNaN(parsedAmount) || parsedAmount <= 0) return;

    let targetCard: BankCard | undefined;
    let cardLabel: string | undefined;

    if (newMethod === 'card' && selectedCardId) {
      targetCard = cards.find((c) => c.id === selectedCardId);
      if (targetCard?.isFrozen) {
        setExpenseError("Tanlangan karta vaqtincha muzlatilgan. Avval xavfsizlik qulfini oching.");
        return;
      }
      setExpenseError(null);
      if (targetCard) {
        const last4 = targetCard.last4 || targetCard.cardNumber.slice(-4);
        const typeName = targetCard.cardType.toUpperCase();
        cardLabel = `${typeName} (••${last4})`;

        // Deduct from card balance
        setCards(cards.map((c) => {
          if (c.id === targetCard!.id) {
            return { ...c, balanceUzs: Math.max(0, c.balanceUzs - parsedAmount) };
          }
          return c;
        }));
      }
    }

    const item: ExpenseItem = {
      id: Date.now().toString(),
      title: newTitle.trim(),
      category: newCategory,
      amountUzs: parsedAmount,
      date: new Date().toISOString().split('T')[0],
      paymentMethod: newMethod,
      cardId: targetCard?.id,
      cardName: cardLabel,
      notes: newNotes.trim()
    };

    setExpenses([item, ...expenses]);
    setNewTitle('');
    setNewAmount('');
    setNewNotes('');
    setShowAddExpenseModal(false);
  };

  // Delete expense with refund option to card
  const handleDeleteExpense = (id: string) => {
    const target = expenses.find((e) => e.id === id);
    if (target && target.paymentMethod === 'card' && target.cardId) {
      // Refund back to card
      setCards(cards.map((c) => {
        if (c.id === target.cardId) {
          return { ...c, balanceUzs: c.balanceUzs + target.amountUzs };
        }
        return c;
      }));
    }
    setExpenses(expenses.filter((e) => e.id !== id));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', maxWidth: '1100px', margin: '0 auto', paddingBottom: '40px' }}>
      
      {/* Header Panel */}
      <div className="glass-panel" style={{
        padding: '28px',
        borderRadius: 'var(--radius-xl)',
        background: 'linear-gradient(135deg, rgba(245, 184, 56, 0.12), rgba(7, 13, 30, 0.95))',
        border: '1px solid var(--border-gold)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(245, 184, 56, 0.2)',
              color: '#FFD700',
              padding: '4px 12px',
              borderRadius: 'var(--radius-full)',
              fontSize: '12px',
              fontWeight: 800,
              marginBottom: '8px'
            }}>
              <Wallet size={14} /> Sayyohlik Xarajatlari & Bank Kartalari Hamyoni
            </div>
            <h1 style={{ fontSize: '28px', color: '#fff', marginBottom: '4px', fontWeight: 800 }}>
              💳 Smart Sayohat Byudjeti & Hamyoni
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
              Bank kartalaringizni ulang, real vaqtda xarajatlarni toifalarga ajrating va mablag'ingizni to'liq nazorat qiling.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setShowAddCardModal(true)}
              className="btn-secondary"
              style={{
                padding: '12px 18px',
                gap: '8px',
                borderColor: 'var(--accent-turquoise)',
                color: 'var(--accent-turquoise)',
                background: 'rgba(0, 168, 150, 0.12)'
              }}
            >
              <CreditCard size={18} />
              <span>+ Karta Qo'shish</span>
            </button>

            <button
              onClick={() => setShowAddExpenseModal(true)}
              className="btn-primary"
              style={{ padding: '12px 20px', gap: '8px' }}
            >
              <Plus size={18} />
              <span>Xarajat Qo'shish</span>
            </button>
          </div>
        </div>

        {/* Budget Overview Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginTop: '24px'
        }}>
          {/* Card 1: Total Planned Budget */}
          <div style={{ padding: '18px', borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Rejalashtirilgan Jami Byudjet</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#fff' }}>
              {totalBudgetUzs.toLocaleString()} <span style={{ fontSize: '14px', color: 'var(--text-gold)' }}>UZS</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
              ≈ ${(totalBudgetUzs / exchangeRateUsd).toFixed(1)} / €{(totalBudgetUzs / exchangeRateEur).toFixed(1)}
            </div>
          </div>

          {/* Card 2: Total Spent */}
          <div style={{ padding: '18px', borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Jami Sarflangan</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#EF4444' }}>
              {totalSpent.toLocaleString()} <span style={{ fontSize: '14px', color: '#FCA5A5' }}>UZS</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
              ≈ ${(totalSpent / exchangeRateUsd).toFixed(1)} ({spentPercent}%)
            </div>
          </div>

          {/* Card 3: Remaining Budget */}
          <div style={{ padding: '18px', borderRadius: '16px', background: 'rgba(0, 168, 150, 0.08)', border: '1px solid var(--border-active)' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-turquoise)', marginBottom: '4px' }}>Qolgan Mablag'</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: remainingBudget >= 0 ? 'var(--accent-turquoise)' : '#EF4444' }}>
              {remainingBudget.toLocaleString()} <span style={{ fontSize: '14px' }}>UZS</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              ≈ ${(remainingBudget / exchangeRateUsd).toFixed(1)}
            </div>
          </div>

          {/* Card 4: Total Cards Balance */}
          <div style={{ padding: '18px', borderRadius: '16px', background: 'rgba(245, 184, 56, 0.08)', border: '1px solid var(--border-gold)' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-gold)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <CreditCard size={12} /> Kartalardagi Jami Mablag'
            </div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#FFD700' }}>
              {totalCardsBalance.toLocaleString()} <span style={{ fontSize: '14px' }}>UZS</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {cards.length} ta faol karta
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div style={{ marginTop: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px', color: 'var(--text-secondary)' }}>
            <span>Byudjet sarflanish ko'rsatkichi</span>
            <span style={{ fontWeight: 700, color: spentPercent > 90 ? '#EF4444' : 'var(--text-turquoise)' }}>{spentPercent}% sarflandi</span>
          </div>
          <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.08)', borderRadius: '10px', overflow: 'hidden' }}>
            <div style={{
              width: `${spentPercent}%`,
              height: '100%',
              background: spentPercent > 90 ? 'linear-gradient(90deg, #F59E0B, #EF4444)' : 'linear-gradient(90deg, var(--accent-turquoise), var(--accent-gold))',
              borderRadius: '10px',
              transition: 'width 0.5s ease'
            }} />
          </div>
        </div>
      </div>

      {/* BANK CARDS SECTION */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <CreditCard size={20} color="var(--accent-turquoise)" /> Biriktirilgan Xorijiy Bank Kartalari
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '3px 10px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: 700,
                background: 'rgba(16, 185, 129, 0.14)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                color: '#34d399'
              }}>
                <ShieldCheck size={12} /> PCI-DSS Himoyalangan
              </span>
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Faqat xalqaro Visa va Mastercard kartalari • To‘liq karta raqami va CVV hech qachon saqlanmaydi (faqat oxirgi 4 raqam)
            </p>
          </div>

          <button
            onClick={() => {
              setCardError(null);
              setShowAddCardModal(true);
            }}
            className="btn-secondary"
            style={{ fontSize: '13px', padding: '8px 16px', gap: '6px' }}
          >
            <Plus size={15} /> Yangi Visa / Mastercard
          </button>
        </div>

        {cards.length === 0 ? (
          <div className="glass-panel" style={{ padding: '36px', textAlign: 'center', borderRadius: 'var(--radius-xl)' }}>
            <CreditCard size={48} color="var(--accent-gold)" style={{ opacity: 0.5, marginBottom: '12px' }} />
            <h4 style={{ color: '#fff', fontSize: '16px', marginBottom: '6px' }}>Hozircha bank kartalari qo'shilmagan</h4>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '16px' }}>
              Xarajatlarni kartangiz balansidan avtomatik yechilishini ta'minlash uchun karta qo'shing.
            </p>
            <button onClick={() => setShowAddCardModal(true)} className="btn-primary" style={{ margin: '0 auto', gap: '8px' }}>
              <Plus size={16} /> Birinchi kartani qo'shish
            </button>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
            gap: '20px'
          }}>
            {cards.map((card) => {
              const theme = CARD_THEMES[card.colorTheme] || CARD_THEMES.cyan;
              const last4 = card.last4 || card.cardNumber.slice(-4);
              const formattedNumber = `•••• •••• •••• ${last4}`;

              return (
                <div
                  key={card.id}
                  style={{
                    borderRadius: '20px',
                    padding: '22px',
                    background: theme.bg,
                    border: card.isFrozen ? '1.5px solid rgba(251, 191, 36, 0.7)' : `1px solid ${theme.border}`,
                    boxShadow: '0 12px 30px rgba(0,0,0,0.4)',
                    color: '#fff',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    minHeight: '190px',
                    position: 'relative',
                    overflow: 'hidden',
                    opacity: card.isFrozen ? 0.78 : 1
                  }}
                >
                  {card.isFrozen && (
                    <div style={{
                      position: 'absolute',
                      top: '10px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      background: 'rgba(245, 158, 11, 0.92)',
                      color: '#070D1E',
                      fontSize: '10px',
                      fontWeight: 900,
                      padding: '2px 10px',
                      borderRadius: '999px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      zIndex: 2
                    }}>
                      <Lock size={10} /> MUZLATILGAN
                    </div>
                  )}
                  {/* Subtle decorative circles */}
                  <div style={{
                    position: 'absolute',
                    top: '-30px',
                    right: '-30px',
                    width: '120px',
                    height: '120px',
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.06)',
                    pointerEvents: 'none'
                  }} />

                  {/* Top row: Bank & Wireless */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Building size={16} style={{ opacity: 0.8 }} />
                      <span style={{ fontSize: '13px', fontWeight: 800, letterSpacing: '0.5px' }}>{card.bankName}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Wifi size={18} style={{ transform: 'rotate(90deg)', opacity: 0.8 }} />
                      <span style={{
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: 'rgba(0,0,0,0.3)',
                        fontSize: '11px',
                        fontWeight: 900,
                        letterSpacing: '1px',
                        textTransform: 'uppercase',
                        border: '1px solid rgba(255,255,255,0.1)'
                      }}>
                        {card.cardType}
                      </span>
                    </div>
                  </div>

                  {/* Middle row: EMV Chip & Balance */}
                  <div style={{ margin: '14px 0 10px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                    <div>
                      {/* EMV Chip Graphic */}
                      <div style={{
                        width: '36px',
                        height: '28px',
                        borderRadius: '6px',
                        background: 'linear-gradient(135deg, #ffd700, #b8860b)',
                        border: '1px solid rgba(0,0,0,0.2)',
                        marginBottom: '8px',
                        boxShadow: 'inset 0 0 4px rgba(0,0,0,0.3)'
                      }} />
                      <div style={{ fontSize: '15px', letterSpacing: '2px', fontWeight: 700, fontFamily: 'monospace' }}>
                        {formattedNumber}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '11px', opacity: 0.8 }}>Balans</div>
                      <div style={{ fontSize: '18px', fontWeight: 900, color: '#fff' }}>
                        {card.balanceUzs.toLocaleString()} <span style={{ fontSize: '11px', color: theme.accent }}>UZS</span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom row: Cardholder & Expiry & Actions */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                    <div>
                      <div style={{ fontSize: '9px', opacity: 0.7, textTransform: 'uppercase' }}>Egasining ismi</div>
                      <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.5px' }}>{card.cardHolder}</div>
                    </div>

                    <div>
                      <div style={{ fontSize: '9px', opacity: 0.7, textTransform: 'uppercase' }}>Muddati</div>
                      <div style={{ fontSize: '12px', fontWeight: 700 }}>{card.expiry}</div>
                    </div>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        onClick={() => handleToggleFreezeCard(card.id)}
                        style={{
                          background: card.isFrozen ? 'rgba(245, 158, 11, 0.28)' : 'rgba(255,255,255,0.12)',
                          border: card.isFrozen ? '1px solid rgba(251, 191, 36, 0.6)' : '1px solid rgba(255,255,255,0.18)',
                          color: card.isFrozen ? '#fde68a' : '#fff',
                          padding: '5px 7px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center'
                        }}
                        title={card.isFrozen ? "Kartani faollashtirish" : "Kartani vaqtincha muzlatish"}
                      >
                        {card.isFrozen ? <Unlock size={13} /> : <Lock size={13} />}
                      </button>

                      <button
                        onClick={() => {
                          setTopUpCard(card);
                          setTopUpAmount('');
                        }}
                        style={{
                          background: 'rgba(255,255,255,0.15)',
                          border: 'none',
                          color: '#fff',
                          padding: '5px 9px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '11px',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          transition: 'all 0.2s'
                        }}
                        title="Balansni to'ldirish"
                      >
                        <PlusCircle size={13} /> To'ldirish
                      </button>

                      <button
                        onClick={() => handleDeleteCard(card.id)}
                        style={{
                          background: 'rgba(239, 68, 68, 0.2)',
                          border: '1px solid rgba(239, 68, 68, 0.4)',
                          color: '#fca5a5',
                          padding: '5px 7px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '11px'
                        }}
                        title="Kartani o'chirish"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Expenses List & Category Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
        
        {/* Left: Expenses History */}
        <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-xl)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <h3 style={{ fontSize: '18px', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
              <Receipt size={18} color="var(--accent-turquoise)" /> Xarajatlar Tarixi
            </h3>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{expenses.length} ta yozuv</span>
          </div>

          {expenses.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
              Hozircha hech qanday xarajat kiritilmagan.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {expenses.map((exp) => {
                const conf = CATEGORY_CONFIG[exp.category] || CATEGORY_CONFIG.other;
                const IconComponent = conf.icon;
                return (
                  <div key={exp.id} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '14px',
                    borderRadius: '14px',
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid var(--border-subtle)',
                    gap: '12px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '12px',
                        background: conf.bg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: conf.color,
                        flexShrink: 0
                      }}>
                        <IconComponent size={20} />
                      </div>
                      <div>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>{exp.title}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', gap: '6px', alignItems: 'center', marginTop: '3px', flexWrap: 'wrap' }}>
                          <span style={{ color: conf.color, fontWeight: 600 }}>{conf.name}</span>
                          <span>•</span>
                          <span style={{
                            padding: '1px 6px',
                            borderRadius: '4px',
                            background: exp.paymentMethod === 'card' ? 'rgba(0, 168, 150, 0.15)' : 'rgba(245, 184, 56, 0.15)',
                            color: exp.paymentMethod === 'card' ? 'var(--accent-turquoise)' : 'var(--text-gold)',
                            fontSize: '11px',
                            fontWeight: 700
                          }}>
                            {exp.paymentMethod === 'card' ? `💳 ${exp.cardName || 'Karta'}` : '💵 Naqd'}
                          </span>
                          <span>•</span>
                          <span>{exp.date}</span>
                        </div>
                        {exp.notes && (
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px', fontStyle: 'italic' }}>
                            "{exp.notes}"
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '15px', fontWeight: 800, color: '#fff' }}>
                          -{exp.amountUzs.toLocaleString()} UZS
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          ≈ ${(exp.amountUzs / exchangeRateUsd).toFixed(1)}
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteExpense(exp.id)}
                        style={{ background: 'transparent', border: 'none', color: '#EF4444', cursor: 'pointer', opacity: 0.7, padding: '4px' }}
                        title="O'chirish (Mablag' kartaga qaytariladi)"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Category Distribution */}
        <div className="glass-panel" style={{ padding: '24px', borderRadius: 'var(--radius-xl)' }}>
          <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
            <PieChart size={18} color="var(--accent-gold)" /> Kategoriya Bo'yicha Taqsimot
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {Object.entries(CATEGORY_CONFIG).map(([catKey, conf]) => {
              const catTotal = expenses.filter((e) => e.category === catKey).reduce((acc, curr) => acc + curr.amountUzs, 0);
              const catPercent = totalSpent > 0 ? Math.round((catTotal / totalSpent) * 100) : 0;
              const IconComponent = conf.icon;

              return (
                <div key={catKey} style={{ padding: '12px', borderRadius: '12px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600, color: '#fff' }}>
                      <IconComponent size={16} color={conf.color} />
                      <span>{conf.name}</span>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: conf.color }}>
                      {catTotal.toLocaleString()} UZS ({catPercent}%)
                    </div>
                  </div>
                  <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.06)', borderRadius: '10px', overflow: 'hidden' }}>
                    <div style={{ width: `${catPercent}%`, height: '100%', background: conf.color, borderRadius: '10px' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* MODAL 1: ADD BANK CARD */}
      {showAddCardModal && (() => {
        const previewTheme = CARD_THEMES[cardThemeInput] || CARD_THEMES.cyan;
        const rawDigits = cardNumInput.replace(/\D/g, '');
        const previewNumber = rawDigits.length > 0
          ? cardNumInput.padEnd(19, '•').slice(0, 19)
          : '•••• •••• •••• ••••';
        const inputStyle: React.CSSProperties = {
          width: '100%',
          height: '44px',
          padding: '0 14px',
          borderRadius: '12px',
          background: '#0A132B',
          border: '1px solid rgba(148, 163, 184, 0.25)',
          color: '#fff',
          fontSize: '14px',
          outline: 'none',
          boxSizing: 'border-box'
        };
        const labelStyle: React.CSSProperties = {
          fontSize: '12px',
          fontWeight: 600,
          color: '#CBD5E1',
          display: 'block',
          marginBottom: '6px'
        };

        return (
          <div
            onClick={() => setShowAddCardModal(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(2, 6, 23, 0.82)',
              backdropFilter: 'blur(12px)',
              zIndex: 1000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px'
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: '480px',
                width: '100%',
                padding: '24px',
                borderRadius: '24px',
                background: 'linear-gradient(160deg, #101B39 0%, #070D1E 100%)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
                maxHeight: '92vh',
                overflowY: 'auto'
              }}
            >
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '20px', color: '#fff', fontWeight: 800, margin: 0 }}>
                    Yangi karta qo‘shish
                  </h3>
                  <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
                    Faqat xorijiy Visa va Mastercard
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddCardModal(false)}
                  aria-label="Yopish"
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    color: '#CBD5E1',
                    fontSize: '18px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  ×
                </button>
              </div>

              {/* Live Card Preview */}
              <div style={{
                borderRadius: '18px',
                padding: '18px 20px',
                background: previewTheme.bg,
                border: `1px solid ${previewTheme.border}`,
                boxShadow: '0 10px 26px rgba(0,0,0,0.45)',
                marginBottom: '18px',
                color: '#fff',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <div style={{
                  position: 'absolute',
                  top: '-30px',
                  right: '-25px',
                  width: '110px',
                  height: '110px',
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.08)'
                }} />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, opacity: 0.92 }}>
                    {cardBankInput}
                  </span>
                  <span style={{
                    fontSize: '12px',
                    fontWeight: 900,
                    letterSpacing: '1.2px',
                    padding: '3px 9px',
                    borderRadius: '6px',
                    background: 'rgba(0,0,0,0.28)'
                  }}>
                    {cardTypeInput === 'mastercard' ? 'MASTERCARD' : 'VISA'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', position: 'relative' }}>
                  <div style={{
                    width: '34px',
                    height: '24px',
                    borderRadius: '5px',
                    background: 'linear-gradient(135deg, #fde047, #ca8a04)',
                    flexShrink: 0
                  }} />
                  <div style={{ fontSize: '17px', fontFamily: 'monospace', fontWeight: 700, letterSpacing: '1.8px' }}>
                    {previewNumber}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', position: 'relative' }}>
                  <div>
                    <div style={{ fontSize: '9px', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Karta egasi
                    </div>
                    <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                      {cardHolderInput || 'ISM FAMILIYA'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '9px', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Muddati
                    </div>
                    <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                      {cardExpInput || 'OO/YY'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Error Alert */}
              {cardError && (
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                  padding: '10px 12px',
                  borderRadius: '12px',
                  background: 'rgba(239, 68, 68, 0.14)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  color: '#fecaca',
                  fontSize: '12.5px',
                  marginBottom: '14px'
                }}>
                  <AlertTriangle size={15} color="#f87171" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>{cardError}</span>
                </div>
              )}

              <form onSubmit={handleAddCard} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {/* Card Number */}
                <div>
                  <label style={labelStyle}>Karta raqami</label>
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    placeholder="4532 0000 0000 0000"
                    value={cardNumInput}
                    onChange={(e) => handleCardNumberChange(e.target.value)}
                    style={{ ...inputStyle, fontSize: '16px', fontFamily: 'monospace', letterSpacing: '1.5px' }}
                  />
                </div>

                {/* Holder & Expiry */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={labelStyle}>Karta egasining ismi</label>
                    <input
                      type="text"
                      required
                      placeholder="ALEXANDER MILLER"
                      value={cardHolderInput}
                      onChange={(e) => setCardHolderInput(e.target.value.toUpperCase())}
                      style={{ ...inputStyle, textTransform: 'uppercase' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Muddati</label>
                    <input
                      type="text"
                      required
                      placeholder="08/29"
                      value={cardExpInput}
                      onChange={(e) => handleExpiryChange(e.target.value)}
                      style={{ ...inputStyle, textAlign: 'center', fontFamily: 'monospace' }}
                    />
                  </div>
                </div>

                {/* Bank & Country */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={labelStyle}>Bank</label>
                    <select
                      value={cardBankInput}
                      onChange={(e) => setCardBankInput(e.target.value)}
                      style={{ ...inputStyle, cursor: 'pointer' }}
                    >
                      {BANK_NAMES.map((b) => (
                        <option key={b} value={b} style={{ background: '#0D1630', color: '#fff' }}>{b}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Davlat (ixtiyoriy)</label>
                    <input
                      type="text"
                      placeholder="Germany, USA, UK"
                      value={cardCountryInput}
                      onChange={(e) => setCardCountryInput(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                </div>

                {/* Color Theme Selector */}
                <div>
                  <label style={labelStyle}>Karta rangi</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px' }}>
                    {Object.entries(CARD_THEMES).map(([themeKey, tConf]) => {
                      const active = cardThemeInput === themeKey;
                      return (
                        <button
                          key={themeKey}
                          type="button"
                          onClick={() => setCardThemeInput(themeKey as any)}
                          title={tConf.name}
                          style={{
                            height: '36px',
                            borderRadius: '10px',
                            background: tConf.bg,
                            border: active ? '2px solid #FFD700' : `1px solid ${tConf.border}`,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: active ? '0 0 12px rgba(255, 215, 0, 0.45)' : 'none'
                          }}
                        >
                          {active && <CheckCircle size={15} color="#FFD700" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Simple 1-line Security Note */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  background: 'rgba(16, 185, 129, 0.08)',
                  border: '1px solid rgba(16, 185, 129, 0.28)',
                  color: '#a7f3d0',
                  fontSize: '11.5px'
                }}>
                  <ShieldCheck size={15} color="#34d399" style={{ flexShrink: 0 }} />
                  <span>To‘liq karta raqami va CVV saqlanmaydi — faqat oxirgi 4 raqam.</span>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '12px', marginTop: '4px' }}>
                  <button
                    type="button"
                    onClick={() => setShowAddCardModal(false)}
                    className="btn-secondary"
                    style={{ flex: 1, height: '44px', justifyContent: 'center', borderRadius: '12px' }}
                  >
                    Bekor qilish
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ flex: 1.3, height: '44px', justifyContent: 'center', borderRadius: '12px', fontWeight: 800 }}
                  >
                    Kartani saqlash
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* MODAL 2: TOP UP CARD BALANCE */}
      {topUpCard && (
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
            maxWidth: '440px',
            width: '100%',
            padding: '28px',
            borderRadius: 'var(--radius-xl)',
            background: 'linear-gradient(135deg, rgba(13, 22, 48, 0.98), rgba(7, 13, 30, 0.99))',
            border: '1px solid var(--border-gold)'
          }}>
            <h3 style={{ fontSize: '18px', color: '#fff', fontWeight: 800, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <PlusCircle size={18} color="var(--accent-turquoise)" /> Karta Balansini To'ldirish
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              {topUpCard.bankName} • {topUpCard.cardType.toUpperCase()} (••{topUpCard.cardNumber.slice(-4)})
            </p>

            <form onSubmit={handleTopUpCard} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                  Qo'shiladigan Miqdor (UZS)
                </label>
                <input
                  type="number"
                  required
                  placeholder="Masalan: 500000"
                  value={topUpAmount}
                  onChange={(e) => setTopUpAmount(e.target.value)}
                  className="search-input-field"
                  style={{ width: '100%', fontSize: '16px', fontWeight: 700 }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {[100000, 300000, 500000].map((quick) => (
                  <button
                    key={quick}
                    type="button"
                    onClick={() => setTopUpAmount(quick.toString())}
                    style={{
                      padding: '8px',
                      borderRadius: '8px',
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid var(--border-subtle)',
                      color: '#fff',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    +{(quick / 1000).toLocaleString()} ming
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setTopUpCard(null)}
                  className="btn-secondary"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  Balansni To'ldirish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ADD EXPENSE */}
      {showAddExpenseModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(10px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-panel" style={{
            maxWidth: '500px',
            width: '100%',
            padding: '28px',
            borderRadius: 'var(--radius-xl)',
            background: 'linear-gradient(135deg, rgba(13, 22, 48, 0.98), rgba(7, 13, 30, 0.99))',
            border: '1px solid var(--border-gold)',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <h3 style={{ fontSize: '20px', color: '#fff', fontWeight: 800, marginBottom: '16px' }}>
              Yangi Xarajat Qo'shish
            </h3>

            {expenseError && (
              <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                padding: '10px 12px',
                borderRadius: '10px',
                background: 'rgba(239, 68, 68, 0.14)',
                border: '1px solid rgba(239, 68, 68, 0.45)',
                color: '#fecaca',
                fontSize: '12px',
                marginBottom: '12px'
              }}>
                <AlertTriangle size={15} color="#f87171" style={{ flexShrink: 0, marginTop: '1px' }} />
                <span>{expenseError}</span>
              </div>
            )}

            <form onSubmit={handleAddExpense} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Nomi / Xarid tavsifi</label>
                <input
                  type="text"
                  required
                  placeholder="Masalan: Registon maydoni chiptasi"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="search-input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Miqdori (So'mda / UZS)</label>
                <input
                  type="number"
                  required
                  placeholder="Masalan: 75000"
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  className="search-input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Kategoriya</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="city-select-dropdown"
                    style={{ width: '100%' }}
                  >
                    {Object.entries(CATEGORY_CONFIG).map(([key, conf]) => (
                      <option key={key} value={key} style={{ background: '#0D1630' }}>
                        {conf.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>To'lov turi</label>
                  <select
                    value={newMethod}
                    onChange={(e) => setNewMethod(e.target.value as any)}
                    className="city-select-dropdown"
                    style={{ width: '100%' }}
                  >
                    <option value="card" style={{ background: '#0D1630' }}>💳 Bank kartasi</option>
                    <option value="cash" style={{ background: '#0D1630' }}>💵 Naqd pul</option>
                  </select>
                </div>
              </div>

              {/* Select Card if payment method is Card */}
              {newMethod === 'card' && (
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                    Qaysi kartadan yechilsin?
                  </label>
                  {cards.length === 0 ? (
                    <div style={{ fontSize: '12px', color: '#EF4444', padding: '8px', background: 'rgba(239,68,68,0.1)', borderRadius: '8px' }}>
                      Avval bank kartasini qo'shing yoki Naqd pul to'lovini tanlang.
                    </div>
                  ) : (
                    <select
                      value={selectedCardId}
                      onChange={(e) => setSelectedCardId(e.target.value)}
                      className="city-select-dropdown"
                      style={{ width: '100%' }}
                    >
                      {cards.map((c) => (
                        <option key={c.id} value={c.id} style={{ background: '#0D1630' }}>
                          {c.bankName} - {c.cardType.toUpperCase()} (••{c.cardNumber.slice(-4)}) — Balans: {c.balanceUzs.toLocaleString()} UZS
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Izoh / Eslatma (ixtiyoriy)</label>
                <input
                  type="text"
                  placeholder="Masalan: Chorsu bozoridan esdalik suveniri"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="search-input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(false)}
                  className="btn-secondary"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  Saqlash
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: CUSTOM DELETE CONFIRMATION MODAL */}
      {cardToDelete && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(12px)',
          zIndex: 1100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-panel" style={{
            maxWidth: '460px',
            width: '100%',
            padding: '28px',
            borderRadius: '24px',
            background: 'linear-gradient(135deg, rgba(25, 12, 30, 0.98), rgba(10, 15, 35, 0.99))',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            boxShadow: '0 20px 60px rgba(239, 68, 68, 0.25)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px'
          }}>
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: '50%',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              color: '#EF4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 20px rgba(239, 68, 68, 0.3)'
            }}>
              <Trash2 size={28} />
            </div>

            <div>
              <h3 style={{ fontSize: '20px', color: '#fff', fontWeight: 800, marginBottom: '6px' }}>
                Bank Kartasini O'chirish
              </h3>
              <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
                Haqiqatan ham ushbu kartani hamyoningizdan o'chirmoqchimisiz?
              </p>
            </div>

            {/* Target Card Preview Box */}
            <div style={{
              width: '100%',
              padding: '14px 18px',
              borderRadius: '14px',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              textAlign: 'left'
            }}>
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#fff' }}>
                  {cardToDelete.bankName} • {cardToDelete.cardType.toUpperCase()}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'monospace', marginTop: '2px' }}>
                  {cardToDelete.cardNumber.slice(0, 4)} •••• •••• {cardToDelete.cardNumber.slice(-4)}
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Balans:</div>
                <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--accent-turquoise)' }}>
                  {cardToDelete.balanceUzs.toLocaleString()} UZS
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', width: '100%', marginTop: '6px' }}>
              <button
                type="button"
                onClick={() => setCardToDelete(null)}
                className="btn-secondary"
                style={{ flex: 1, justifyContent: 'center', padding: '12px', fontSize: '13px' }}
              >
                Bekor Qilish
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCard}
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  padding: '12px',
                  fontSize: '13px',
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #DC2626, #991B1B)',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 16px rgba(220, 38, 38, 0.4)'
                }}
              >
                <Trash2 size={16} />
                <span>O'chirish</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
