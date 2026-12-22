import React, { useMemo } from 'react';
import {
  ArrowLeft,
  Clock,
  MapPin,
  Phone,
  Star,
  Utensils,
  CheckCircle2,
  BookOpen,
  Navigation
} from 'lucide-react';
import { ALL_NATIONAL_DISHES, getDynamicDishData } from './GastronomyPlovPage';
import { useLocation, CITIES } from '../context/LocationContext';

interface GastronomyDishDetailPageProps {
  dishId: string;
  city?: string;
  onBack: () => void;
  onOpenMap: () => void;
}

export const GastronomyDishDetailPage: React.FC<GastronomyDishDetailPageProps> = ({
  dishId,
  city,
  onBack,
  onOpenMap
}) => {
  const { location } = useLocation();
  const activeCity = city || location.city || 'Samarkand';

  const dish = useMemo(
    () => ALL_NATIONAL_DISHES.find((d) => d.id === dishId) || ALL_NATIONAL_DISHES[0],
    [dishId]
  );

  const dynamic = useMemo(
    () => getDynamicDishData(dish, activeCity),
    [dish, activeCity]
  );

  const isNative = dish.originCity.toLowerCase() === activeCity.toLowerCase();
  const cityLocalName = CITIES[activeCity]?.localName || activeCity;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '1040px', margin: '0 auto', paddingBottom: '48px' }}>
      {/* Top navigation bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <button
          onClick={onBack}
          className="btn-secondary"
          style={{ padding: '10px 16px', fontSize: '13px', gap: '8px' }}
        >
          <ArrowLeft size={16} /> Milliy taomlar ro‘yxatiga qaytish
        </button>

        <button
          onClick={onOpenMap}
          className="btn-primary"
          style={{ padding: '10px 16px', fontSize: '13px', gap: '8px' }}
        >
          <Navigation size={15} /> Xaritada ko‘rish
        </button>
      </div>

      {/* Hero Card */}
      <div
        className="glass-panel"
        style={{
          borderRadius: '22px',
          overflow: 'hidden',
          border: '1px solid var(--border-active)',
          background: 'linear-gradient(135deg, rgba(7, 13, 30, 0.98), rgba(13, 22, 48, 0.95))'
        }}
      >
        <div style={{ position: 'relative', height: '300px', width: '100%' }}>
          <img
            src={dish.imageUrl}
            alt={dish.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to top, rgba(7, 13, 30, 0.95) 0%, rgba(7, 13, 30, 0.35) 55%, rgba(7, 13, 30, 0.1) 100%)'
          }} />

          <div style={{
            position: 'absolute',
            bottom: '22px',
            left: '26px',
            right: '26px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '16px'
          }}>
            <div style={{ maxWidth: '640px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                <span className="badge-turquoise" style={{ fontSize: '11px', padding: '3px 10px' }}>
                  <Utensils size={12} /> {dish.category}
                </span>
                {isNative && (
                  <span style={{ background: '#10B981', color: '#070D1E', padding: '3px 9px', borderRadius: '6px', fontSize: '11px', fontWeight: 900 }}>
                    ★ {activeCity}ning Haqiqiy Mahalliy Taomi
                  </span>
                )}
                {dish.isHalal && (
                  <span style={{ background: 'rgba(16, 185, 129, 0.18)', border: '1px solid rgba(16, 185, 129, 0.5)', color: '#6ee7b7', padding: '3px 9px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <CheckCircle2 size={12} /> Halol
                  </span>
                )}
              </div>

              <h1 style={{ fontSize: '30px', fontWeight: 800, color: '#fff', margin: 0, lineHeight: 1.2 }}>
                {dish.name}
              </h1>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '6px' }}>
                Asl hududi: <strong style={{ color: '#fff' }}>{dish.originRegion}</strong> • Porsiya: <strong style={{ color: '#fff' }}>{dish.unit}</strong>
              </div>
            </div>

            <div style={{
              background: 'rgba(7, 13, 30, 0.88)',
              backdropFilter: 'blur(12px)',
              padding: '16px 22px',
              borderRadius: '16px',
              border: '1px solid var(--border-active)',
              textAlign: 'right'
            }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                {cityLocalName} bo‘yicha o‘rtacha narx
              </div>
              <div style={{ fontSize: '22px', fontWeight: 900, color: 'var(--accent-turquoise)', margin: '4px 0' }}>
                {dynamic.priceRange}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--accent-gold)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Star size={13} fill="var(--accent-gold)" /> {dynamic.rating} reyting ({activeCity})
              </div>
            </div>
          </div>
        </div>

        {/* Content body */}
        <div style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Full Description */}
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#fff', marginBottom: '8px' }}>
              Taom haqida batafsil
            </h2>
            <p style={{ fontSize: '14.5px', color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>
              {dish.description}
            </p>
          </div>

          {/* Ingredients & Time / History */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            <div style={{ padding: '18px', borderRadius: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)' }}>
              <h3 style={{ fontSize: '14px', color: 'var(--text-gold)', fontWeight: 800, marginBottom: '12px' }}>
                🥗 Nimadan tayyorlanadi (Asosiy masalliqlar)
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {dish.ingredients.map((ing, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: '12.5px',
                      padding: '5px 11px',
                      borderRadius: '8px',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      color: '#fff'
                    }}
                  >
                    • {ing}
                  </span>
                ))}
              </div>
            </div>

            <div style={{ padding: '18px', borderRadius: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <h3 style={{ fontSize: '14px', color: 'var(--accent-turquoise)', fontWeight: 800, marginBottom: '6px' }}>
                  ⏰ Tavsiya etilgan vaqt
                </h3>
                <div style={{ fontSize: '13.5px', color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={15} color="var(--accent-turquoise)" />
                  <span>{dish.bestTime}</span>
                </div>
              </div>

              <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '10px' }}>
                <h3 style={{ fontSize: '13px', color: '#fff', fontWeight: 700, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <BookOpen size={14} color="var(--accent-gold)" /> Tarixiy ma’lumot
                </h3>
                <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>
                  {dish.historyFact}
                </p>
              </div>
            </div>
          </div>

          {/* Local Restaurants / Spots with Address & Phone */}
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#fff', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MapPin size={17} color="var(--accent-gold)" /> {cityLocalName}dagi eng mashhur joylar va choyxonalar
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
              {dynamic.spots.map((spot, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '16px',
                    borderRadius: '14px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 800, color: '#fff' }}>{spot.name}</span>
                    <span style={{ fontSize: '11.5px', color: 'var(--accent-gold)', fontWeight: 800, flexShrink: 0 }}>
                      ★ {spot.rating}
                    </span>
                  </div>

                  <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'flex-start', gap: '7px' }}>
                    <MapPin size={14} color="var(--accent-gold)" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{spot.address}</span>
                  </div>

                  <div style={{ fontSize: '12.5px', display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <Phone size={14} color="var(--accent-turquoise)" style={{ flexShrink: 0 }} />
                    {spot.phone ? (
                      <a
                        href={`tel:${spot.phone.replace(/\s+/g, '')}`}
                        style={{ color: 'var(--accent-turquoise)', fontWeight: 700, textDecoration: 'none' }}
                      >
                        {spot.phone}
                      </a>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        Telefon raqami kiritilmagan
                      </span>
                    )}
                  </div>

                  {spot.highlight && (
                    <div style={{ fontSize: '11.5px', color: 'var(--accent-turquoise)', fontStyle: 'italic' }}>
                      “{spot.highlight}”
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
