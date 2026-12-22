import React, { useState } from 'react';
import { WifiOff, Wifi, RefreshCw, ArrowLeft, Compass } from 'lucide-react';

interface OfflineStatusPageProps {
  isPreview?: boolean;
  onRetry?: () => void;
  onBack?: () => void;
}

export const OfflineStatusPage: React.FC<OfflineStatusPageProps> = ({
  isPreview = false,
  onRetry,
  onBack
}) => {
  const [isChecking, setIsChecking] = useState(false);
  const [simulatedOnline, setSimulatedOnline] = useState(false);

  const handleRetry = () => {
    setIsChecking(true);
    setTimeout(() => {
      setIsChecking(false);
      if (isPreview) {
        setSimulatedOnline(true);
        setTimeout(() => setSimulatedOnline(false), 2200);
      } else if (onRetry) {
        onRetry();
      } else if (navigator.onLine) {
        window.location.reload();
      }
    }, 1100);
  };

  return (
    <div
      style={{
        minHeight: isPreview ? '78vh' : '100vh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '28px 20px',
        position: 'relative',
        overflow: 'hidden',
        background: 'radial-gradient(circle at 50% 25%, #0F1D40 0%, #070D1E 68%)'
      }}
    >
      <style>{`
        @keyframes safarRadarPulse {
          0% { transform: scale(0.75); opacity: 0.7; }
          100% { transform: scale(2.15); opacity: 0; }
        }
        @keyframes safarFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-9px); }
        }
        @keyframes safarDashFlow {
          0% { stroke-dashoffset: 24; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes safarDotBlink {
          0%, 80%, 100% { opacity: 0.25; transform: scale(0.8); }
          40% { opacity: 1; transform: scale(1.2); }
        }
        @keyframes safarGlowDrift {
          0%, 100% { transform: translate(-10%, -10%) scale(1); }
          50% { transform: translate(10%, 8%) scale(1.08); }
        }
      `}</style>

      {/* Ambient animated background orbs */}
      <div
        style={{
          position: 'absolute',
          top: '8%',
          left: '18%',
          width: '280px',
          height: '280px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0, 168, 150, 0.16), transparent 70%)',
          filter: 'blur(30px)',
          animation: 'safarGlowDrift 8s ease-in-out infinite',
          pointerEvents: 'none'
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '10%',
          right: '16%',
          width: '300px',
          height: '300px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(212, 175, 55, 0.12), transparent 70%)',
          filter: 'blur(34px)',
          animation: 'safarGlowDrift 10s ease-in-out infinite reverse',
          pointerEvents: 'none'
        }}
      />

      {/* Main Glass Card */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          maxWidth: '470px',
          width: '100%',
          borderRadius: '26px',
          padding: '40px 30px 34px',
          background: 'linear-gradient(160deg, rgba(16, 27, 57, 0.92), rgba(7, 13, 30, 0.96))',
          border: simulatedOnline
            ? '1px solid rgba(16, 185, 129, 0.55)'
            : '1px solid rgba(0, 168, 150, 0.35)',
          boxShadow: '0 26px 65px rgba(0, 0, 0, 0.6)',
          textAlign: 'center',
          backdropFilter: 'blur(16px)'
        }}
      >
        {/* Radar Animation Centerpiece */}
        <div
          style={{
            position: 'relative',
            width: '132px',
            height: '132px',
            margin: '0 auto 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {/* Pulse Ring 1 */}
          <div
            style={{
              position: 'absolute',
              inset: '14px',
              borderRadius: '50%',
              border: `2px solid ${simulatedOnline ? 'rgba(16, 185, 129, 0.55)' : 'rgba(245, 184, 56, 0.45)'}`,
              animation: 'safarRadarPulse 2.4s ease-out infinite'
            }}
          />
          {/* Pulse Ring 2 */}
          <div
            style={{
              position: 'absolute',
              inset: '14px',
              borderRadius: '50%',
              border: `2px solid ${simulatedOnline ? 'rgba(52, 211, 153, 0.45)' : 'rgba(0, 168, 150, 0.45)'}`,
              animation: 'safarRadarPulse 2.4s ease-out infinite 0.8s'
            }}
          />
          {/* Pulse Ring 3 */}
          <div
            style={{
              position: 'absolute',
              inset: '14px',
              borderRadius: '50%',
              border: `2px solid ${simulatedOnline ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.35)'}`,
              animation: 'safarRadarPulse 2.4s ease-out infinite 1.6s'
            }}
          />

          {/* Floating Center Icon */}
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              width: '78px',
              height: '78px',
              borderRadius: '24px',
              background: simulatedOnline
                ? 'linear-gradient(135deg, #10B981, #00A896)'
                : 'linear-gradient(135deg, rgba(245, 184, 56, 0.22), rgba(239, 68, 68, 0.22))',
              border: simulatedOnline
                ? '2px solid rgba(167, 243, 208, 0.8)'
                : '2px solid rgba(245, 184, 56, 0.55)',
              boxShadow: simulatedOnline
                ? '0 0 30px rgba(16, 185, 129, 0.45)'
                : '0 10px 28px rgba(0, 0, 0, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              animation: 'safarFloat 3.2s ease-in-out infinite'
            }}
          >
            {simulatedOnline ? (
              <Wifi size={36} color="#fff" />
            ) : (
              <WifiOff size={36} color="#FBBF24" />
            )}
          </div>
        </div>

        {/* Status Pill */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '5px 14px',
            borderRadius: '999px',
            background: simulatedOnline ? 'rgba(16, 185, 129, 0.16)' : 'rgba(245, 184, 56, 0.14)',
            border: `1px solid ${simulatedOnline ? 'rgba(16, 185, 129, 0.45)' : 'rgba(245, 184, 56, 0.35)'}`,
            color: simulatedOnline ? '#6EE7B7' : '#FCD34D',
            fontSize: '12px',
            fontWeight: 700,
            marginBottom: '14px'
          }}
        >
          <span>{simulatedOnline ? 'Internet aloqasi tiklandi!' : isChecking ? 'Aloqa tekshirilmoqda...' : 'Internet aloqasi uzilgan'}</span>
          {!simulatedOnline && (
            <span style={{ display: 'inline-flex', gap: '3px', alignItems: 'center' }}>
              {[0, 0.2, 0.4].map((delay, i) => (
                <span
                  key={i}
                  style={{
                    width: '4px',
                    height: '4px',
                    borderRadius: '50%',
                    background: '#FCD34D',
                    animation: `safarDotBlink 1.4s infinite ${delay}s`
                  }}
                />
              ))}
            </span>
          )}
        </div>

        {/* Headline */}
        <h1 style={{ fontSize: '26px', fontWeight: 800, color: '#fff', margin: '0 0 10px' }}>
          {simulatedOnline ? 'Yana onlayndasiz!' : 'Aloqa vaqtincha yo‘q'}
        </h1>

        <p style={{ fontSize: '14px', color: '#94A3B8', lineHeight: 1.65, margin: '0 0 22px' }}>
          {simulatedOnline
            ? 'Barcha jonli xizmatlar — ob-havo, valyuta kurslari va poyezd jadvali qaytadan ishga tushdi.'
            : 'Internet ulanishingizni tekshiring. Aloqa tiklanishi bilan ob-havo, valyuta kurslari va xarita avtomatik yangilanadi.'}
        </p>

        {/* Animated Signal Track */}
        <div style={{ margin: '0 auto 24px', maxWidth: '240px' }}>
          <svg width="100%" height="18" viewBox="0 0 240 18" fill="none">
            <line
              x1="8"
              y1="9"
              x2="232"
              y2="9"
              stroke={simulatedOnline ? '#10B981' : '#00A896'}
              strokeWidth="2"
              strokeDasharray="6 6"
              style={{ animation: 'safarDashFlow 1.2s linear infinite' }}
            />
            <circle cx="8" cy="9" r="5" fill="#FBBF24" />
            <circle cx="232" cy="9" r="5" fill={simulatedOnline ? '#10B981' : '#475569'} />
          </svg>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleRetry}
            disabled={isChecking}
            className="btn-primary"
            style={{ padding: '12px 24px', fontSize: '13.5px', fontWeight: 700, gap: '8px', borderRadius: '12px' }}
          >
            <RefreshCw size={15} className={isChecking ? 'animate-spin' : ''} />
            <span>{isChecking ? 'Tekshirilmoqda...' : 'Qayta urinish'}</span>
          </button>

          {isPreview && onBack && (
            <button
              type="button"
              onClick={onBack}
              className="btn-secondary"
              style={{ padding: '12px 20px', fontSize: '13.5px', gap: '6px', borderRadius: '12px' }}
            >
              <ArrowLeft size={15} />
              <span>Orqaga</span>
            </button>
          )}
        </div>

        {isPreview && (
          <div style={{ marginTop: '18px', fontSize: '11.5px', color: 'var(--text-muted)' }}>
            Bu offline sahifa ko‘rinishining jonli namunasi (`/tourist/offline`). Real internet uzilganda avtomatik chiqadi.
          </div>
        )}
      </div>
    </div>
  );
};
