import React, { useState, useEffect, useCallback } from 'react';
import { ENABLE_AI_GUIDE, ENABLE_DESTINATIONS } from './config/features';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { LocationProvider } from './context/LocationContext';
import { AudioGuideProvider } from './context/AudioGuideContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { MobileNav } from './components/MobileNav';
import { AudioPlayerBar } from './components/AudioPlayerBar';

import { LandingPage } from './pages/LandingPage';
import { AuthPages } from './pages/AuthPages';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { TripPlannerPage } from './pages/TripPlannerPage';
import { TripResultPage } from './pages/TripResultPage';
import { SmartMapPage } from './pages/SmartMapPage';
import { AiGuidePage } from './pages/AiGuidePage';
import { ScanPlacePage } from './pages/ScanPlacePage';
import { TranslatorPage } from './pages/TranslatorPage';
import { NearbyPage } from './pages/NearbyPage';
import { DestinationsPage } from './pages/DestinationsPage';
import { PlaceDetailPage } from './pages/PlaceDetailPage';
import { MyTripsPage } from './pages/MyTripsPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';

import { BazaarCalculatorPage } from './pages/BazaarCalculatorPage';
import { GastronomyPlovPage } from './pages/GastronomyPlovPage';
import { GastronomyDishDetailPage } from './pages/GastronomyDishDetailPage';
import { OfflineStatusPage } from './pages/OfflineStatusPage';
import { TransportTrainPage } from './pages/TransportTrainPage';
import { EmergencySosPage } from './pages/EmergencySosPage';
import { HotelsStaysPage } from './pages/HotelsStaysPage';
import { BudgetTrackerPage } from './pages/BudgetTrackerPage';
import { WeatherSeasonsPage } from './pages/WeatherSeasonsPage';
import { TravelPracticalGuidePage } from './pages/TravelPracticalGuidePage';
import { VirtualTour360Page } from './pages/VirtualTour360Page';
import { ArtisanSouvenirsPage } from './pages/ArtisanSouvenirsPage';

import { MobileSimulatorShell } from './components/MobileSimulatorShell';
import { StartupAnimation } from './components/StartupAnimation';
import { AiTripPlan, AiTripActivity } from './types';

const PUBLIC_TABS = new Set(['landing', 'login', 'register', 'onboarding']);

const parseLocation = () => {
  if (typeof window === 'undefined') return { tab: '', params: {} as Record<string, string> };

  const params: Record<string, string> = {};
  const searchParams = new URLSearchParams(window.location.search);
  searchParams.forEach((value, key) => {
    params[key] = value;
  });

  // 1. Prefer clean pathname (/tourist/dashboard, /admin/diagnostics, /landing)
  const pathname = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (pathname) {
    if (pathname.startsWith('tourist/')) {
      return { tab: pathname.slice('tourist/'.length) || 'dashboard', params };
    }
    if (pathname === 'tourist') {
      return { tab: 'dashboard', params };
    }
    if (pathname.startsWith('admin/')) {
      const view = pathname.slice('admin/'.length);
      if (view) params.view = view;
      return { tab: 'admin', params };
    }
    if (pathname === 'admin') {
      return { tab: 'admin', params };
    }
    return { tab: pathname, params };
  }

  // 2. Backwards compatibility for hash URLs (#landing, #dashboard, #admin?view=...)
  const hash = (window.location.hash || '').replace(/^#\/?/, '');
  if (!hash) return { tab: '', params };
  const [tabPart, queryPart] = hash.split('?');
  if (queryPart) {
    const hashParams = new URLSearchParams(queryPart);
    hashParams.forEach((value, key) => {
      params[key] = value;
    });
  }
  return { tab: tabPart || '', params };
};

const buildRouteUrl = (tab: string, params?: Record<string, any>) => {
  let path = '/';
  if (PUBLIC_TABS.has(tab)) {
    path = `/${tab}`;
  } else if (tab === 'admin') {
    const view = params?.view;
    path = view && view !== 'analytics' ? `/admin/${view}` : '/admin';
  } else {
    path = `/tourist/${tab}`;
  }

  const queryParts: string[] = [];
  if (params?.id) queryParts.push(`id=${encodeURIComponent(params.id)}`);
  if (params?.city) queryParts.push(`city=${encodeURIComponent(params.city)}`);
  const query = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
  return `${path}${query}`;
};

const MainLayout: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    return !sessionStorage.getItem('safar_intro_shown');
  });

  const [currentTab, setCurrentTab] = useState<string>(() => {
    const initial = parseLocation();
    if (initial.tab) return initial.tab;
    return 'landing';
  });

  const [activePlan, setActivePlan] = useState<AiTripPlan | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>(() => {
    return parseLocation().params.id || 'p1';
  });
  const [selectedDishId, setSelectedDishId] = useState<string>(() => {
    return parseLocation().params.id || 'sirdaryo-fried-fish';
  });
  const [selectedDishCity, setSelectedDishCity] = useState<string | undefined>(() => {
    return parseLocation().params.city;
  });
  const [routeActivities, setRouteActivities] = useState<AiTripActivity[] | undefined>(undefined);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(() => typeof navigator !== 'undefined' ? !navigator.onLine : false);

  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true);
    };
    const handleOnline = () => {
      setIsOffline(false);
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const handleNavigate = useCallback((tab: string, params?: any, replace = false) => {
    let targetTab = tab;
    if (targetTab === 'admin' && user?.role !== 'Admin') {
      targetTab = 'dashboard';
    }
    if (params?.id) {
      setSelectedPlaceId(params.id);
      if (targetTab === 'gastronomy/details') {
        setSelectedDishId(params.id);
      }
    }
    if (params?.city && targetTab === 'gastronomy/details') {
      setSelectedDishCity(params.city);
    }
    setCurrentTab(targetTab);

    const newUrl = buildRouteUrl(targetTab, params);
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== newUrl || window.location.hash) {
      if (replace) {
        window.history.replaceState({ tab: targetTab, params }, '', newUrl);
      } else {
        window.history.pushState({ tab: targetTab, params }, '', newUrl);
      }
      // Notify listeners (e.g. AdminPage view sync)
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [user?.role]);

  useEffect(() => {
    const onLocationChange = () => {
      const { tab, params } = parseLocation();
      if (tab) {
        if (params.id) {
          setSelectedPlaceId(params.id);
          if (tab === 'gastronomy/details') {
            setSelectedDishId(params.id);
          }
        }
        if (params.city && tab === 'gastronomy/details') {
          setSelectedDishCity(params.city);
        }
        setCurrentTab(tab);
      } else {
        setCurrentTab('landing');
      }
    };

    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('hashchange', onLocationChange);

    // Normalize initial root or legacy hash URL to clean path
    const initial = parseLocation();
    const initialTab = initial.tab || 'landing';
    const cleanInitialUrl = buildRouteUrl(initialTab, initial.params);
    const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (currentFull !== cleanInitialUrl) {
      window.history.replaceState({ tab: initialTab, params: initial.params }, '', cleanInitialUrl);
    }

    return () => {
      window.removeEventListener('popstate', onLocationChange);
      window.removeEventListener('hashchange', onLocationChange);
    };
  }, []);

  const handleIntroComplete = () => {
    sessionStorage.setItem('safar_intro_shown', 'true');
    setShowIntro(false);
  };

  const handlePlanGenerated = (plan: AiTripPlan) => {
    setActivePlan(plan);
    handleNavigate('trip-result');
  };

  const handleOpenMapWithRoute = (activities: AiTripActivity[]) => {
    setRouteActivities(activities);
    handleNavigate('map');
  };

  if (isOffline) {
    return (
      <OfflineStatusPage
        onRetry={() => {
          if (navigator.onLine) {
            setIsOffline(false);
          }
        }}
      />
    );
  }

  if (currentTab === 'landing') {
    return (
      <>
        {showIntro && <StartupAnimation onComplete={handleIntroComplete} />}
        <LandingPage
          onStartPlanning={() => handleNavigate(isAuthenticated ? 'dashboard' : 'login')}
          onExploreMap={() => handleNavigate(isAuthenticated ? 'map' : 'login')}
          onOpenLogin={() => handleNavigate('login')}
          onOpenRegister={() => handleNavigate('register')}
        />
      </>
    );
  }

  if (currentTab === 'login') {
    return (
      <AuthPages
        mode="login"
        onSwitchMode={(m) => handleNavigate(m)}
        onSuccess={() => handleNavigate('dashboard')}
        onBack={() => handleNavigate('landing')}
      />
    );
  }

  if (currentTab === 'register') {
    return (
      <AuthPages
        mode="register"
        onSwitchMode={(m) => handleNavigate(m)}
        onSuccess={() => handleNavigate('onboarding')}
        onBack={() => handleNavigate('landing')}
      />
    );
  }

  if (currentTab === 'forgot-password') {
    return (
      <AuthPages
        mode="forgot-password"
        onSwitchMode={(m) => handleNavigate(m)}
        onSuccess={() => handleNavigate('dashboard')}
        onBack={() => handleNavigate('landing')}
      />
    );
  }

  if (!isAuthenticated) {
    return (
      <AuthPages
        mode="login"
        onSwitchMode={(m) => handleNavigate(m)}
        onSuccess={() => handleNavigate('dashboard')}
        onBack={() => handleNavigate('landing')}
      />
    );
  }

  return (
    <div className="app-container">
      {/* Desktop Left Sidebar & Mobile Drawer */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={(tab) => handleNavigate(tab)}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="app-main">
        {/* Sticky Header */}
        <Header
          onOpenPlanner={() => handleNavigate('plan-trip')}
          onOpenTranslator={() => handleNavigate('translator')}
          onOpenAdmin={() => handleNavigate('admin')}
          onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
        />

        {/* Viewport Content */}
        <main className="app-content">
          {currentTab === 'dashboard' && <DashboardPage onNavigate={handleNavigate} />}

          {currentTab === 'onboarding' && (
            <OnboardingPage onComplete={() => setCurrentTab('dashboard')} />
          )}

          {currentTab === 'plan-trip' && (
            <TripPlannerPage onPlanGenerated={handlePlanGenerated} />
          )}

          {currentTab === 'trip-result' && activePlan && (
            <TripResultPage
              plan={activePlan}
              onOpenMapWithRoute={handleOpenMapWithRoute}
              onSaveTrip={() => {}}
              onNavigatePlace={(placeId) => handleNavigate('place-detail', { id: placeId })}
            />
          )}

          {currentTab === 'map' && (
            <SmartMapPage
              onNavigatePlace={(placeId) => handleNavigate('place-detail', { id: placeId })}
              initialRoutePlaces={routeActivities}
            />
          )}

          {currentTab === 'ai-guide' && (
            ENABLE_AI_GUIDE
              ? <AiGuidePage onNavigate={handleNavigate} />
              : <DashboardPage onNavigate={handleNavigate} />
          )}

          {currentTab === 'scan-place' && (
            <ScanPlacePage onNavigatePlace={(placeId) => handleNavigate('place-detail', { id: placeId })} />
          )}

          {currentTab === 'translator' && <TranslatorPage />}

          {currentTab === 'bazaar-calculator' && <BazaarCalculatorPage />}

          {currentTab === 'gastronomy' && (
            <GastronomyPlovPage
              onOpenMap={() => handleNavigate('map')}
              onOpenDishDetails={(dishId, city) => handleNavigate('gastronomy/details', { id: dishId, city })}
            />
          )}

          {currentTab === 'gastronomy/details' && (
            <GastronomyDishDetailPage
              dishId={selectedDishId}
              city={selectedDishCity}
              onBack={() => handleNavigate('gastronomy')}
              onOpenMap={() => handleNavigate('map')}
            />
          )}

          {currentTab === 'offline' && (
            <OfflineStatusPage
              isPreview
              onBack={() => handleNavigate('dashboard')}
            />
          )}

          {currentTab === 'hotels' && <HotelsStaysPage />}

          {currentTab === 'transport' && <TransportTrainPage />}

          {currentTab === 'sos' && <EmergencySosPage />}

          {currentTab === 'nearby' && (
            <NearbyPage
              onNavigatePlace={(placeId) => handleNavigate('place-detail', { id: placeId })}
              onOpenMap={() => handleNavigate('map')}
            />
          )}

          {currentTab === 'destinations' && (
            ENABLE_DESTINATIONS
              ? <DestinationsPage onSelectCity={() => handleNavigate('dashboard')} />
              : <DashboardPage onNavigate={handleNavigate} />
          )}

          {currentTab === 'place-detail' && (
            <PlaceDetailPage
              placeId={selectedPlaceId}
              onBack={() => handleNavigate('dashboard')}
              onOpenMapToPlace={() => handleNavigate('map')}
            />
          )}

          {currentTab === 'my-trips' && (
            <MyTripsPage
              onPlanNew={() => handleNavigate('plan-trip')}
              onViewPlan={(p) => {
                setActivePlan(p);
                setCurrentTab('trip-result');
              }}
            />
          )}

          {currentTab === 'budget-tracker' && <BudgetTrackerPage />}
          {currentTab === 'weather-seasons' && <WeatherSeasonsPage />}
          {currentTab === 'practical-guide' && <TravelPracticalGuidePage />}
          {currentTab === 'virtual-tour' && <VirtualTour360Page />}
          {currentTab === 'artisan-crafts' && <ArtisanSouvenirsPage />}

          {currentTab === 'profile' && <ProfilePage />}

          {currentTab === 'admin' && <AdminPage />}
        </main>
      </div>

      {/* Floating Audio Guide Soundwave Player */}
      <AudioPlayerBar />

      {/* Mobile Bottom Navigation */}
      <MobileNav currentTab={currentTab} onSelectTab={(tab) => handleNavigate(tab)} />
    </div>
  );
};

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <LocationProvider>
          <AudioGuideProvider>
            <MobileSimulatorShell>
              <MainLayout />
            </MobileSimulatorShell>
          </AudioGuideProvider>
        </LocationProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
