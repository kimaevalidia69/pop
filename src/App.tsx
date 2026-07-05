import { useState, useCallback, useEffect } from 'react';
import vkBridge from '@vkontakte/vk-bridge';
import {
  AppRoot,
  SplitLayout,
  SplitCol,
  Epic,
  Tabbar,
  TabbarItem,
  View,
  Panel,
  PanelHeader,
  Snackbar,
  Avatar,
  ScreenSpinner,
  PanelHeaderBack,
} from '@vkontakte/vkui';
import { Icon28NewsfeedOutline, Icon28AddSquareOutline, Icon28UserCircleOutline } from '@vkontakte/icons';
import '@vkontakte/vkui/dist/vkui.css';

import type { Trip, City } from './lib/supabase';
import { fetchTrips, fetchCities, fetchRegions } from './lib/api';
import { resolveIdentity, type Identity } from './lib/identity';
import { CreateTripPanel } from './panels/CreateTripPanel';
import { CreatePassengerTripPanel } from './panels/CreatePassengerTripPanel';
import { ProfilePanel } from './panels/ProfilePanel';
import { RoleSelectionPanel, type UserRole } from './panels/RoleSelectionPanel';
import { RegionSelectionPanel } from './panels/RegionSelectionPanel';
import { RoutesPanel } from './panels/RoutesPanel';
import { RouteTripsPanel } from './panels/RouteTripsPanel';
import { TripDetailsModal } from './modals/TripDetailsModal';
import { EditTripModal } from './modals/EditTripModal';
import { REGIONS } from './lib/regions';

type SnackbarData = { type: 'success' | 'error'; text: string } | null;

const PANELS = {
  role: 'role',
  region: 'region',
  routes: 'routes',
  routeTrips: 'routeTrips',
  create: 'create',
  profile: 'profile',
} as const;

type ActivePanel = typeof PANELS[keyof typeof PANELS];

const ADMIN_VK_ID = '534527055';

function LogoTitle() {
  return (
    <img
      src="./gl_picture.jpg"
      alt="ТыГыДыК"
      style={{ height: 36, width: 36, borderRadius: '50%', objectFit: 'cover', display: 'block' }}
    />
  );
}

function App() {
  const [activePanel, setActivePanel] = useState<ActivePanel>(PANELS.role);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<{ from: string; to: string } | null>(null);

  const [trips, setTrips] = useState<Trip[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [regions, setRegions] = useState<string[]>([...REGIONS]);
  const [loading, setLoading] = useState(true);

  const [snackbar, setSnackbar] = useState<SnackbarData>(null);
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [showTripModal, setShowTripModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [identity, setIdentity] = useState<Identity | null>(null);

  const showSnackbar = useCallback((type: 'success' | 'error', text: string) => {
    setSnackbar({ type, text });
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tripsData, citiesData, regionsData] = await Promise.all([
        fetchTrips(),
        fetchCities(),
        fetchRegions().catch(() => [...REGIONS]),
      ]);
      setTrips(tripsData);
      setCities(citiesData);
      if (regionsData.length > 0) setRegions(regionsData);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ошибка загрузки данных';
      showSnackbar('error', message);
    } finally {
      setLoading(false);
    }
  }, [showSnackbar]);

  useEffect(() => {
    // Инициализация VK Bridge с таймаутом
    const initTimeout = setTimeout(() => setLoading(false), 5000);

    vkBridge.send('VKWebAppInit').catch(() => {}).then(() => {
      clearTimeout(initTimeout);
    });

    loadAll().catch(() => setLoading(false));
    resolveIdentity().then(setIdentity).catch(() => {});
  }, [loadAll]);

  const handleRoleSelect = useCallback((role: UserRole) => {
    setUserRole(role);
    setActivePanel(PANELS.region);
  }, []);

  const handleRegionSelect = useCallback((region: string) => {
    setSelectedRegion(region);
    setActivePanel(PANELS.routes);
  }, []);

  const handleRegionAdded = useCallback((name: string) => {
    setRegions((prev) => {
      if (prev.includes(name)) return prev;
      return [...prev, name];
    });
  }, []);

  const handleRegionDeleted = useCallback((name: string) => {
    setRegions((prev) => prev.filter((r) => r !== name));
    if (selectedRegion === name) setSelectedRegion(null);
  }, [selectedRegion]);

  const handleRegionRenamed = useCallback((oldName: string, newName: string) => {
    setRegions((prev) => prev.map((r) => (r === oldName ? newName : r)));
    if (selectedRegion === oldName) setSelectedRegion(newName);
  }, [selectedRegion]);

  const handleRouteSelect = useCallback((fromCity: string, toCity: string) => {
    setSelectedRoute({ from: fromCity, to: toCity });
    setActivePanel(PANELS.routeTrips);
  }, []);

  const handleBack = useCallback(() => {
    switch (activePanel) {
      case PANELS.region:
        setActivePanel(PANELS.role);
        break;
      case PANELS.routes:
        setActivePanel(PANELS.region);
        setSelectedRegion(null);
        break;
      case PANELS.routeTrips:
        setSelectedRoute(null);
        setActivePanel(PANELS.routes);
        break;
      case PANELS.create:
        if (selectedRoute) {
          setActivePanel(PANELS.routeTrips);
        } else if (selectedRegion) {
          setActivePanel(PANELS.routes);
        } else {
          setActivePanel(PANELS.region);
        }
        break;
      case PANELS.profile:
        setActivePanel(PANELS.region);
        break;
      default:
        setActivePanel(PANELS.region);
    }
  }, [activePanel, selectedRoute, selectedRegion]);

  const handleOpenCreateTrip = useCallback(() => {
    setActivePanel(PANELS.create);
  }, []);

  const handleTripCreated = useCallback((trip: Trip) => {
    setTrips((prev) => [trip, ...prev]);
    if (selectedRoute) {
      setActivePanel(PANELS.routeTrips);
    } else if (selectedRegion) {
      setActivePanel(PANELS.routes);
    } else {
      setActivePanel(PANELS.region);
    }
  }, [selectedRoute, selectedRegion]);

  const showSuccessSnackbar = useCallback((text: string) => {
    setSnackbar({ type: 'success', text });
    setTimeout(() => setSnackbar(null), 3000);
  }, []);

  const handleTripDeleted = useCallback((id: string) => {
    setTrips((prev) => prev.filter((t) => t.id !== id));
    setShowTripModal(false);
    setActiveTrip(null);
  }, []);

  const handleTripEdited = useCallback((updated: Trip) => {
    setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    setShowEditModal(false);
    setShowTripModal(false);
    setActiveTrip(null);
    showSuccessSnackbar('Изменения сохранены');
  }, [showSuccessSnackbar]);

  const handleEditTrip = useCallback(() => {
    setShowTripModal(false);
    setShowEditModal(true);
  }, []);

  const handleCityAdded = useCallback((city: City) => {
    setCities((prev) => {
      if (prev.some((c) => c.name === city.name)) return prev;
      return [...prev, city];
    });
  }, []);

  const openTripDetails = useCallback((trip: Trip) => {
    setActiveTrip(trip);
    setShowTripModal(true);
  }, []);

  const isTripOwner = useCallback((trip: Trip | null): boolean => {
    if (!trip) return false;
    if (!identity) return false;
    if (identity.vkId === ADMIN_VK_ID) return true;
    if (trip.author_vk_id && identity.key) {
      return trip.author_vk_id === identity.key;
    }
    if (identity.vkId) {
      const match = /vk\.com\/id(\d+)/i.exec(trip.contact);
      return match ? match[1] === identity.vkId : false;
    }
    return false;
  }, [identity]);

  const getPanelTitle = (panel: ActivePanel): string => {
    switch (panel) {
      case PANELS.region:
        return 'Выберите регион';
      case PANELS.routes:
        return selectedRegion || 'Направления';
      case PANELS.routeTrips:
        return selectedRoute ? `${selectedRoute.from} → ${selectedRoute.to}` : 'Поездки';
      case PANELS.create:
        return userRole === 'driver' ? 'Новая поездка' : 'Новая заявка';
      case PANELS.profile:
        return 'Профиль';
      default:
        return '';
    }
  };

  const modal = showEditModal ? (
    <EditTripModal
      trip={activeTrip}
      isOpen={showEditModal}
      onClose={() => {
        setShowEditModal(false);
        setShowTripModal(true);
      }}
      onSaved={handleTripEdited}
      onError={(msg) => showSnackbar('error', msg)}
    />
  ) : (
    <TripDetailsModal
      trip={activeTrip}
      isOpen={showTripModal}
      isOwner={isTripOwner(activeTrip)}
      onClose={() => {
        setShowTripModal(false);
        setActiveTrip(null);
      }}
      onDeleted={handleTripDeleted}
      onEdit={handleEditTrip}
    />
  );

  const isAdmin = identity?.vkId === ADMIN_VK_ID;
  const isSearchTab = activePanel === PANELS.region || activePanel === PANELS.routes || activePanel === PANELS.routeTrips;

  return (
    <AppRoot>
      <div className="app-container">
        <SplitLayout
          popout={loading && activePanel === PANELS.role ? <ScreenSpinner state="loading" /> : null}
          modal={modal}
        >
          <SplitCol>
            {activePanel === PANELS.role ? (
              <View id="role-view" activePanel={PANELS.role}>
                <Panel id={PANELS.role}>
                  <PanelHeader>
                    <LogoTitle />
                  </PanelHeader>
                  <RoleSelectionPanel onSelect={handleRoleSelect} />
                </Panel>
              </View>
            ) : (
              <Epic
                activeStory="main"
                tabbar={
                  <Tabbar>
                    <TabbarItem
                      selected={isSearchTab}
                      onClick={() => {
                        setSelectedRoute(null);
                        setSelectedRegion(null);
                        setActivePanel(PANELS.region);
                      }}
                      label="Поиск"
                    >
                      <Icon28NewsfeedOutline />
                    </TabbarItem>
                    <TabbarItem
                      selected={activePanel === PANELS.create}
                      onClick={handleOpenCreateTrip}
                      label={userRole === 'driver' ? 'Предложить' : 'Заявка'}
                    >
                      <Icon28AddSquareOutline />
                    </TabbarItem>
                    <TabbarItem
                      selected={activePanel === PANELS.profile}
                      onClick={() => setActivePanel(PANELS.profile)}
                      label="Профиль"
                    >
                      <Icon28UserCircleOutline />
                    </TabbarItem>
                  </Tabbar>
                }
              >
                <View id="main" activePanel={activePanel}>
                  <Panel id={PANELS.region}>
                    <PanelHeader before={<PanelHeaderBack onClick={handleBack} />}>
                      <LogoTitle />
                    </PanelHeader>
                    <div className="panel-content">
                      <RegionSelectionPanel
                        regions={regions}
                        onSelect={handleRegionSelect}
                        onRegionAdded={handleRegionAdded}
                        onRegionDeleted={handleRegionDeleted}
                        onRegionRenamed={handleRegionRenamed}
                        isAdmin={isAdmin}
                      />
                    </div>
                  </Panel>

                  <Panel id={PANELS.routes}>
                    <PanelHeader before={<PanelHeaderBack onClick={handleBack} />}>
                      {getPanelTitle(PANELS.routes)}
                    </PanelHeader>
                    <div className="panel-content">
                      {selectedRegion && (
                        <RoutesPanel
                          region={selectedRegion}
                          onSelectRoute={handleRouteSelect}
                          onCreateTrip={handleOpenCreateTrip}
                        />
                      )}
                    </div>
                  </Panel>

                  <Panel id={PANELS.routeTrips}>
                    <PanelHeader before={<PanelHeaderBack onClick={handleBack} />}>
                      {getPanelTitle(PANELS.routeTrips)}
                    </PanelHeader>
                    <div className="panel-content">
                      {selectedRoute && (
                        <RouteTripsPanel
                          fromCity={selectedRoute.from}
                          toCity={selectedRoute.to}
                          userRole={userRole ?? 'driver'}
                          onTripClick={openTripDetails}
                          onCreateTrip={handleOpenCreateTrip}
                          onBack={handleBack}
                        />
                      )}
                    </div>
                  </Panel>

                  <Panel id={PANELS.create}>
                    <PanelHeader before={<PanelHeaderBack onClick={handleBack} />}>
                      {getPanelTitle(PANELS.create)}
                    </PanelHeader>
                    <div className="panel-content">
                      {userRole === 'driver' ? (
                        <CreateTripPanel
                          cities={cities}
                          regions={regions}
                          initialFromCity={selectedRoute?.from}
                          initialToCity={selectedRoute?.to}
                          initialRegion={selectedRegion || undefined}
                          onCreated={handleTripCreated}
                          onCityAdded={handleCityAdded}
                          onError={(msg) => showSnackbar('error', msg)}
                          onSuccess={showSuccessSnackbar}
                        />
                      ) : (
                        <CreatePassengerTripPanel
                          cities={cities}
                          regions={regions}
                          initialFromCity={selectedRoute?.from}
                          initialToCity={selectedRoute?.to}
                          initialRegion={selectedRegion || undefined}
                          onCreated={handleTripCreated}
                          onCityAdded={handleCityAdded}
                          onError={(msg) => showSnackbar('error', msg)}
                          onSuccess={showSuccessSnackbar}
                        />
                      )}
                    </div>
                  </Panel>

                  <Panel id={PANELS.profile}>
                    <PanelHeader before={<PanelHeaderBack onClick={handleBack} />}>
                      {getPanelTitle(PANELS.profile)}
                    </PanelHeader>
                    <div className="panel-content">
                      <ProfilePanel
                        trips={trips}
                        onRefresh={loadAll}
                        onTripClick={openTripDetails}
                        identity={identity}
                      />
                    </div>
                  </Panel>
                </View>
              </Epic>
            )}
          </SplitCol>

          {snackbar && (
            <Snackbar
              onClose={() => setSnackbar(null)}
              onClosed={() => setSnackbar(null)}
              before={
                <Avatar
                  style={{
                    background:
                      snackbar.type === 'error'
                        ? 'var(--vkui--color_background_negative)'
                        : 'var(--vkui--color_background_positive)',
                  }}
                />
              }
            >
              {snackbar.text}
            </Snackbar>
          )}
        </SplitLayout>
      </div>
    </AppRoot>
  );
}

export default App;
