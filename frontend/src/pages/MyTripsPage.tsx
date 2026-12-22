import React, { useState } from 'react';
import {
  Bookmark,
  Sparkles,
  MapPin,
  Trash2,
  ArrowRight,
  Route,
  Calendar,
  Wallet
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { AiTripPlan } from '../types';

interface MyTripsPageProps {
  onPlanNew: () => void;
  onViewPlan: (plan: AiTripPlan) => void;
}

interface SavedTripCard {
  id: string;
  title: string;
  destination: string;
  days: number;
  budgetUzs: number;
  distance: string;
  date: string;
  activitiesCount: number;
  img: string;
  tag: string;
}

export const MyTripsPage: React.FC<MyTripsPageProps> = ({ onPlanNew }) => {
  const { t, currentLanguage } = useLanguage();
  const isUzbek = currentLanguage === 'uz';
  const isRussian = currentLanguage === 'ru';

  const [savedTrips, setSavedTrips] = useState<SavedTripCard[]>([
    {
      id: 'trip-1',
      title: isUzbek
        ? 'Samarqand Temuriylar Renessansi 2 Kunlik Sayohati'
        : isRussian
          ? '2-Дневный Тур по Шедеврам Тимуридов в Самарканде'
          : '2-Day Samarkand Timurid Renaissance Highlights',
      destination: 'Samarkand',
      days: 2,
      budgetUzs: 1000000,
      distance: '11.8 km',
      date: isUzbek ? '2026-yil 22-avgustda saqlangan' : isRussian ? 'Сохранено 22 авг, 2026' : 'Saved on Aug 22, 2026',
      activitiesCount: 7,
      img: '/images/news/registan-3d-show.jpg',
      tag: isUzbek ? 'Tarix & Me’morchilik' : isRussian ? 'История и архитектура' : 'Heritage & Architecture'
    },
    {
      id: 'trip-2',
      title: isUzbek
        ? '1 Kunlik Ipak Yo‘li Milliy Taomlar & Bozorlar Gastro-Turi'
        : isRussian
          ? '1-Дневный Гастрономический Тур по Базарам Шёлкового Пути'
          : '1-Day Express Silk Road Gastronomy & Bazaars',
      destination: 'Samarkand',
      days: 1,
      budgetUzs: 600000,
      distance: '6.4 km',
      date: isUzbek ? '2026-yil 19-avgustda saqlangan' : isRussian ? 'Сохранено 19 авг, 2026' : 'Saved on Aug 19, 2026',
      activitiesCount: 4,
      img: '/images/news/samarkand-osh.jpg',
      tag: isUzbek ? 'Milliy Osh & Bozor' : isRussian ? 'Кухня и базары' : 'Cuisine & Bazaars'
    }
  ]);

  const totalDays = savedTrips.reduce((sum, trip) => sum + trip.days, 0);
  const totalBudgetUzs = savedTrips.reduce((sum, trip) => sum + trip.budgetUzs, 0);

  const handleDelete = (id: string) => {
    setSavedTrips((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', maxWidth: '1040px', margin: '0 auto', paddingBottom: '48px' }}>
      {/* Hero Header Card */}
      <div
        className="glass-panel"
        style={{
          padding: '28px',
          borderRadius: '22px',
          background: 'linear-gradient(135deg, rgba(0, 168, 150, 0.16), rgba(7, 13, 30, 0.96))',
          border: '1px solid var(--border-active)',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div className="badge-turquoise" style={{ marginBottom: '10px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Bookmark size={12} /> {t('savedItineraries')}
            </div>
            <h1 style={{ fontSize: '30px', color: '#fff', fontWeight: 800, margin: 0 }}>{t('myTravelItineraries')}</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '6px', marginBottom: 0 }}>
              {t('itinerariesSubtitle')}
            </p>
          </div>

          <button onClick={onPlanNew} className="btn-primary" style={{ padding: '12px 20px', fontSize: '13.5px', gap: '8px' }}>
            <Sparkles size={16} /> {t('planNewJourney')}
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
          <div style={{ padding: '14px 16px', borderRadius: '14px', background: 'rgba(7, 13, 30, 0.55)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <Bookmark size={13} color="var(--accent-turquoise)" />
              {isUzbek ? 'Saqlangan sayohatlar' : isRussian ? 'Сохранённых туров' : 'Saved Trips'}
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#fff' }}>{savedTrips.length}</div>
          </div>

          <div style={{ padding: '14px 16px', borderRadius: '14px', background: 'rgba(7, 13, 30, 0.55)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <Calendar size={13} color="var(--accent-gold)" />
              {isUzbek ? 'Jami kunlar' : isRussian ? 'Всего дней' : 'Total Days'}
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#fff' }}>
              {totalDays} {isUzbek ? 'kun' : isRussian ? 'дн.' : 'days'}
            </div>
          </div>

          <div style={{ padding: '14px 16px', borderRadius: '14px', background: 'rgba(7, 13, 30, 0.55)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <Wallet size={13} color="#34d399" />
              {isUzbek ? 'Jami byudjet' : isRussian ? 'Общий бюджет' : 'Total Budget'}
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--accent-gold)' }}>
              {totalBudgetUzs.toLocaleString('uz-UZ')} <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>UZS</span>
            </div>
          </div>
        </div>
      </div>

      {/* Trips Grid */}
      {savedTrips.length === 0 ? (
        <div className="glass-panel" style={{ padding: '60px 24px', textAlign: 'center', borderRadius: '22px' }}>
          <Bookmark size={48} color="var(--text-muted)" style={{ margin: '0 auto 16px', opacity: 0.6 }} />
          <h2 style={{ fontSize: '20px', color: '#fff', marginBottom: '8px' }}>{t('noSavedTrips')}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '400px', margin: '0 auto 24px' }}>
            {t('noSavedTripsDesc')}
          </p>
          <button onClick={onPlanNew} className="btn-primary">
            <Sparkles size={16} /> {t('planTrip')}
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
          {savedTrips.map((trip) => (
            <div
              key={trip.id}
              className="glass-panel"
              style={{
                borderRadius: '22px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                border: '1px solid var(--border-subtle)',
                transition: 'transform 0.2s ease, border-color 0.2s ease'
              }}
            >
              {/* Image with Gradient Overlay */}
              <div style={{ position: 'relative', height: '215px', overflow: 'hidden' }}>
                <img
                  src={trip.img}
                  alt={trip.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(to top, rgba(7, 13, 30, 0.92) 0%, rgba(7, 13, 30, 0.2) 55%, rgba(7, 13, 30, 0.1) 100%)'
                }} />

                {/* Top badges */}
                <div style={{
                  position: 'absolute',
                  top: '14px',
                  left: '14px',
                  right: '14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span style={{
                    background: 'rgba(7, 13, 30, 0.8)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#fff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    <MapPin size={11} color="var(--accent-gold)" /> {trip.destination}
                  </span>

                  <span style={{
                    background: 'rgba(7, 13, 30, 0.85)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(0, 168, 150, 0.45)',
                    padding: '4px 11px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: 'var(--accent-turquoise)'
                  }}>
                    {trip.days} {t('daysItinerary')}
                  </span>
                </div>

                {/* Bottom tag over image */}
                <div style={{
                  position: 'absolute',
                  bottom: '12px',
                  left: '16px',
                  right: '16px'
                }}>
                  <span style={{
                    display: 'inline-block',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    color: 'var(--accent-gold)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    marginBottom: '4px'
                  }}>
                    {trip.tag}
                  </span>
                  <h3 style={{ fontSize: '19px', color: '#fff', fontWeight: 800, margin: 0, lineHeight: 1.25 }}>
                    {trip.title}
                  </h3>
                </div>
              </div>

              {/* Card Body */}
              <div style={{ padding: '20px 22px', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={12} /> {trip.date}
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '10px',
                  padding: '12px',
                  borderRadius: '14px',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.06)'
                }}>
                  <div>
                    <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginBottom: '2px' }}>{t('budget')}</div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-gold)' }}>
                      {trip.budgetUzs.toLocaleString('uz-UZ')}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                      ≈ ${Math.round(trip.budgetUzs / 12071)} USD
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginBottom: '2px' }}>{t('activities')}</div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#fff' }}>
                      {trip.activitiesCount} {t('stops')}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                      {trip.days} {isUzbek ? 'kunlik reja' : 'day plan'}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginBottom: '2px' }}>
                      {isUzbek ? 'Masofa' : isRussian ? 'Дистанция' : 'Distance'}
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--accent-turquoise)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                      <Route size={12} /> {trip.distance}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                      {isUzbek ? 'marshrut' : 'route'}
                    </div>
                  </div>
                </div>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: 'auto',
                  paddingTop: '14px',
                  borderTop: '1px solid var(--border-subtle)'
                }}>
                  <button
                    onClick={() => handleDelete(trip.id)}
                    style={{
                      background: 'rgba(239, 68, 68, 0.1)',
                      border: '1px solid rgba(239, 68, 68, 0.28)',
                      color: '#fca5a5',
                      padding: '8px 12px',
                      borderRadius: '10px',
                      fontSize: '12px',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: 'pointer'
                    }}
                    title="Delete Trip"
                  >
                    <Trash2 size={14} /> {isUzbek ? "O‘chirish" : isRussian ? 'Удалить' : 'Delete'}
                  </button>

                  <button
                    onClick={onPlanNew}
                    className="btn-primary"
                    style={{ padding: '9px 18px', fontSize: '13px', gap: '6px' }}
                  >
                    <span>{t('openJourney')}</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
