import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
// @ts-expect-error Leaflet's stylesheet has no module declaration in this project.
import 'leaflet/dist/leaflet.css';
import { 
  RefreshCw, 
  BatteryCharging, 
  Fuel, 
  Lock, 
  Unlock, 
  MapPin, 
  Gauge, 
  Building2, 
  Layers,
  Compass
} from 'lucide-react';
import { apiRequest } from '../lib/api';

interface BranchMarkerData {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  phone: string;
  capacity: number;
  latitude: number;
  longitude: number;
  totalVehicles: number;
  availableVehicles: number;
}

export const CarTrackingMap: React.FC<{ adminToken: string }> = ({ adminToken }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const carMarkerRef = useRef<L.Marker | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);
  const waypointLayerRef = useRef<L.LayerGroup | null>(null);
  const branchLayerRef = useRef<L.LayerGroup | null>(null);

  const [loading, setLoading] = useState<boolean>(false);
  const [showBranches, setShowBranches] = useState<boolean>(true);
  const [branches, setBranches] = useState<BranchMarkerData[]>([]);

  // Chronological Route: START at Les Berges du Lac II -> END at Borj Louzir
  const CHRONOLOGICAL_TUNIS_TRAJECTORY: [number, number][] = [
    [36.8375, 10.2450], // Origin (Lac II Depot)
    [36.8420, 10.2580], // Ain Zaghouan
    [36.8470, 10.2520], // Near Carthage
    [36.8520, 10.2460], // El Aouina
    [36.8580, 10.2410], // Airport bypass
    [36.8640, 10.2350], // La Soukra
    [36.8660, 10.2260], // Ennasr cross
    [36.8685, 10.2150], // Chotrana
    [36.8670, 10.2070], // Ariana East
    [36.8655, 10.1980], // Current: Borj Louzir (Ariana)
  ];

  // Active Vehicle State
  const [vehicleState, setVehicleState] = useState({
    id: 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a01',
    brand: 'MG',
    model: 'ZS',
    ref: 'MZ008',
    speed: 16,
    latitude: 36.8655,
    longitude: 10.1980,
    address: 'Borj Louzir',
    subAddress: 'V672+P56 Ariana',
    image: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80',
    battery: 92,
    fuel: 85,
    doorsLocked: true,
  });

  // 1. Initialize Map Instance
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [36.8520, 10.2280],
      zoom: 12,
      zoomControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    // Initial Dotted Green Trajectory
    const polyline = L.polyline(CHRONOLOGICAL_TUNIS_TRAJECTORY, {
      color: '#10B981',
      weight: 4,
      dashArray: '6, 12',
      lineCap: 'round',
    }).addTo(map);
    polylineRef.current = polyline;

    const waypointGroup = L.layerGroup().addTo(map);
    waypointLayerRef.current = waypointGroup;

    const branchGroup = L.layerGroup().addTo(map);
    branchLayerRef.current = branchGroup;

    // Green Waypoint Dots along the route
    const dotIcon = L.divIcon({
      className: '',
      html: `<div style="width: 12px; height: 12px; border-radius: 50%; background-color: #14b8a6; border: 2px solid #ffffff; box-shadow: 0 2px 4px rgba(0,0,0,0.25);"></div>`,
      iconSize: [12, 12],
      iconAnchor: [6, 6],
    });

    CHRONOLOGICAL_TUNIS_TRAJECTORY.forEach((coords) => {
      L.marker(coords, { icon: dotIcon }).addTo(waypointGroup);
    });

    // Custom Car Pin Icon
    const carIcon = L.divIcon({
      className: '',
      html: `
        <div style="position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer;">
          <div style="width: 36px; height: 36px; border-radius: 12px; background-color: #0f172a; border: 2px solid #ffffff; box-shadow: 0 8px 16px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: white;">
            <svg style="width: 20px; height: 20px; fill: white;" viewBox="0 0 24 24">
              <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.22.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.85 7h10.29l1.04 3H5.81l1.04-3zM19 17H5v-4.66l.12-.34h13.77l.11.34V17z"/>
            </svg>
          </div>
          <div style="position: absolute; bottom: -4px; width: 8px; height: 8px; background-color: #0f172a; transform: rotate(45deg);"></div>
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 36],
      popupAnchor: [0, -36],
    });

    const popupHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; width: 220px; padding: 4px;">
        <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 8px;">
          <img src="https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80" style="width: 65px; height: 42px; object-fit: contain;" />
          <div>
            <div style="font-size: 13px; font-weight: 900; color: #0f172a; line-height: 1.1;">MG ZS</div>
            <div style="font-size: 11px; font-weight: 700; color: #94a3b8; font-family: monospace;">MZ008</div>
            <div style="font-size: 11px; font-weight: 700; color: #334155; margin-top: 2px;">
              ⏱ 16 km
            </div>
          </div>
        </div>
        <div style="padding-top: 8px; border-top: 1px solid #f1f5f9; display: flex; align-items: flex-start; gap: 6px;">
          <span style="color: #ef4444; font-size: 14px; line-height: 1;">📍</span>
          <div>
            <div style="font-size: 12px; font-weight: 900; color: #0f172a; line-height: 1.2;">Borj Louzir</div>
            <div style="font-size: 10px; font-weight: 600; color: #94a3b8; font-family: monospace;">V672+P56 Ariana</div>
          </div>
        </div>
      </div>
    `;

    const carMarker = L.marker([36.8655, 10.1980], { icon: carIcon }).addTo(map);
    carMarker.bindPopup(popupHtml, { autoPan: false, closeButton: false }).openPopup();
    carMarkerRef.current = carMarker;

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    mapInstanceRef.current = map;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(timer);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // 2. Fetch Active Agency Branches and Render on Map
  const fetchBranchLocations = useCallback(async () => {
    try {
      const data = await apiRequest<{ branches: BranchMarkerData[] }>(
        '/admin/fleet/branches',
        {},
        adminToken
      );

      setBranches(data.branches);

      if (branchLayerRef.current) {
        branchLayerRef.current.clearLayers();

        data.branches.forEach((branch) => {
          // Purple-indigo pin marker for agency hubs
          const hubIcon = L.divIcon({
            className: '',
            html: `
              <div style="position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer;">
                <div style="width: 36px; height: 36px; border-radius: 50%; background-color: #7e22ce; border: 3px solid #ffffff; box-shadow: 0 4px 14px rgba(126, 34, 206, 0.4); display: flex; align-items: center; justify-content: center; color: white;">
                  <svg style="width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.2;" viewBox="0 0 24 24">
                    <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/>
                    <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>
                    <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>
                    <path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>
                  </svg>
                </div>
                <div style="position: absolute; bottom: -5px; width: 8px; height: 8px; background-color: #7e22ce; transform: rotate(45deg);"></div>
              </div>
            `,
            iconSize: [36, 36],
            iconAnchor: [18, 36],
            popupAnchor: [0, -36],
          });

          const branchPopupHtml = `
            <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; width: 240px; padding: 4px;">
              <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
                <span style="font-size: 11px; font-weight: 800; background-color: #f3e8ff; color: #6b21a8; padding: 2px 6px; border-radius: 4px; font-family: monospace;">
                  ${branch.code}
                </span>
                <span style="font-size: 10px; font-weight: bold; color: #0d9488;">● ACTIVE HUB</span>
              </div>
              <div style="font-size: 13px; font-weight: 900; color: #0f172a; margin-bottom: 2px; line-height: 1.2;">
                ${branch.name}
              </div>
              <div style="font-size: 11px; color: #64748b; margin-bottom: 8px;">
                📍 ${branch.address}, ${branch.city}
              </div>
              <div style="padding-top: 8px; border-top: 1px solid #f1f5f9; display: grid; grid-template-columns: 1fr 1fr; gap: 4px; font-size: 10px;">
                <div style="background: #f8fafc; padding: 4px 6px; border-radius: 6px;">
                  <span style="color: #64748b; display: block;">Capacity:</span>
                  <strong style="color: #0f172a; font-size: 11px;">${branch.totalVehicles} / ${branch.capacity} Bays</strong>
                </div>
                <div style="background: #f8fafc; padding: 4px 6px; border-radius: 6px;">
                  <span style="color: #64748b; display: block;">Ready to Rent:</span>
                  <strong style="color: #0d9488; font-size: 11px;">${branch.availableVehicles} Cars</strong>
                </div>
              </div>
              <div style="margin-top: 6px; font-size: 10px; color: #475569; font-family: monospace;">
                📞 ${branch.phone}
              </div>
            </div>
          `;

          const branchMarker = L.marker([branch.latitude, branch.longitude], { icon: hubIcon });
          branchMarker.bindPopup(branchPopupHtml, { autoPan: false });
          branchMarker.addTo(branchLayerRef.current!);
        });
      }
    } catch (err: any) {
      console.warn('[CarTrackingMap] Could not load branch markers:', err.message);
    }
  }, [adminToken]);

  useEffect(() => {
    fetchBranchLocations();
  }, [fetchBranchLocations]);

  // Jump camera directly to selected hub
  const handleFocusHub = (branch: BranchMarkerData) => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo([branch.latitude, branch.longitude], 13, { duration: 1.5 });
  };

  // Zoom out to fit ALL hubs across Tunisia (Tunis -> Sousse -> Djerba)
  const handleFitAllHubs = () => {
    if (!mapInstanceRef.current || branches.length === 0) return;
    const bounds = L.latLngBounds(branches.map((b) => [b.latitude, b.longitude]));
    mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
  };

  // Toggle Branch Layer Visibility
  const toggleBranchVisibility = () => {
    if (!mapInstanceRef.current || !branchLayerRef.current) return;
    if (showBranches) {
      mapInstanceRef.current.removeLayer(branchLayerRef.current);
      setShowBranches(false);
    } else {
      mapInstanceRef.current.addLayer(branchLayerRef.current);
      setShowBranches(true);
    }
  };

  // 3. Poll Live Vehicle Telemetry & Trajectory
  const syncLiveData = useCallback(async () => {
    try {
      const liveRes = await apiRequest<{ fleet: any[] }>('/admin/fleet/live-map', {}, adminToken);
      if (liveRes.fleet && liveRes.fleet.length > 0) {
        const liveCar = liveRes.fleet.find((c) => c.latitude >= 30 && c.latitude <= 38) || liveRes.fleet[0];

        const isTunisiaRegion = liveCar.latitude >= 30 && liveCar.latitude <= 38;
        const targetLat = isTunisiaRegion ? liveCar.latitude : 36.8655;
        const targetLon = isTunisiaRegion ? liveCar.longitude : 10.1980;

        setVehicleState((prev) => ({
          ...prev,
          id: liveCar.vehicleId,
          latitude: targetLat,
          longitude: targetLon,
          speed: liveCar.speedKmh ?? prev.speed,
          battery: liveCar.batteryLevel ?? prev.battery,
          fuel: liveCar.fuelLevel ?? prev.fuel,
          doorsLocked: liveCar.doorsLocked,
        }));

        if (carMarkerRef.current && isTunisiaRegion) {
          carMarkerRef.current.setLatLng([targetLat, targetLon]);
        }

        const trajectoryRes = await apiRequest<{ coordinates: [number, number][] }>(
          `/admin/fleet/${liveCar.vehicleId}/trajectory`,
          {},
          adminToken
        );

        if (trajectoryRes.coordinates && trajectoryRes.coordinates.length > 0) {
          const tunisCoords = trajectoryRes.coordinates.filter(
            ([lat]) => lat >= 30 && lat <= 38
          );

          if (tunisCoords.length > 0 && polylineRef.current) {
            polylineRef.current.setLatLngs(tunisCoords);

            if (waypointLayerRef.current) {
              waypointLayerRef.current.clearLayers();
              const dotIcon = L.divIcon({
                className: '',
                html: `<div style="width: 10px; height: 10px; border-radius: 50%; background-color: #14b8a6; border: 2px solid #ffffff; box-shadow: 0 2px 4px rgba(0,0,0,0.25);"></div>`,
                iconSize: [10, 10],
                iconAnchor: [5, 5],
              });

              tunisCoords.forEach((coords) => {
                L.marker(coords, { icon: dotIcon }).addTo(waypointLayerRef.current!);
              });
            }
          }
        }
      }
    } catch (e) {}
  }, [adminToken]);

  useEffect(() => {
    syncLiveData();
    const interval = setInterval(syncLiveData, 2000);
    return () => clearInterval(interval);
  }, [syncLiveData]);

  const toggleDoorLock = async () => {
    if (!vehicleState.id) return;
    const newLockState = !vehicleState.doorsLocked;
    const command = newLockState ? 'LOCK_DOORS' : 'UNLOCK_DOORS';

    try {
      await apiRequest(
        `/admin/fleet/${vehicleState.id}/command`,
        { method: 'POST', body: JSON.stringify({ command }) },
        adminToken
      );
      setVehicleState((prev) => ({ ...prev, doorsLocked: newLockState }));
    } catch (err: any) {
      alert(`Command failed: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-black text-slate-900">Car Tracking</h1>
          <span className="px-3 py-1 bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold rounded-full flex items-center">
            <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse mr-2"></span>
            Live GPS Stream Active
          </span>
        </div>

        {/* Top Controls: Branch Focus Selector & Fit Network */}
        <div className="flex items-center space-x-2">
          {/* Quick Focus Dropdown */}
          <select
            onChange={(e) => {
              const b = branches.find((item) => item.id === e.target.value);
              if (b) handleFocusHub(b);
            }}
            className="border border-slate-200 bg-white px-3 py-2 rounded-xl text-xs font-bold text-slate-700 shadow-sm cursor-pointer hover:bg-slate-50"
            defaultValue=""
          >
            <option value="" disabled>Focus on Hub...</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                📍 {b.name} ({b.city})
              </option>
            ))}
          </select>

          {/* Fit All Hubs Across Tunisia */}
          <button
            onClick={handleFitAllHubs}
            className="px-3 py-2 border border-slate-200 bg-white hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 flex items-center shadow-sm transition"
            title="Zoom out to show entire agency network across Tunisia"
          >
            <Compass className="w-4 h-4 mr-1.5 text-blue-600" /> View All Hubs
          </button>

          {/* Hub Layer Toggle */}
          <button
            onClick={toggleBranchVisibility}
            className={`px-3 py-2 border rounded-xl text-xs font-bold flex items-center transition shadow-sm ${
              showBranches
                ? 'bg-purple-50 border-purple-200 text-purple-800'
                : 'bg-white border-slate-200 text-slate-500'
            }`}
          >
            <Building2 className="w-4 h-4 mr-1.5 text-purple-600" />
            {showBranches ? `Hubs (${branches.length})` : 'Show Hubs'}
          </button>

          <button
            onClick={() => {
              setLoading(true);
              fetchBranchLocations();
              syncLiveData().finally(() => setLoading(false));
            }}
            className="p-2 border border-slate-200 bg-white rounded-xl hover:bg-slate-50 text-slate-600 shadow-sm transition"
            title="Refresh GPS positions"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl p-3 shadow-sm h-[720px] relative overflow-hidden">
        <div ref={mapContainerRef} className="h-full w-full rounded-2xl" />

        {/* Floating Telematics Dashboard Drawer */}
        <div className="absolute bottom-6 left-6 right-6 z-[1000] pointer-events-none">
          <div className="max-w-2xl bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-4 shadow-2xl pointer-events-auto flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <img
                src={vehicleState.image}
                alt={vehicleState.model}
                className="w-16 h-10 object-contain"
              />
              <div>
                <p className="text-xs font-black text-slate-900">
                  {vehicleState.brand} {vehicleState.model} ({vehicleState.ref})
                </p>
                <p className="text-[11px] text-slate-500 flex items-center">
                  <MapPin className="w-3 h-3 mr-1 text-slate-400" /> {vehicleState.address}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-4 text-xs font-bold text-slate-700">
              <div className="flex items-center">
                <Gauge className="w-4 h-4 text-slate-500 mr-1" />
                <span>{vehicleState.speed} km/h</span>
              </div>
              <div className="flex items-center">
                <BatteryCharging className="w-4 h-4 text-emerald-600 mr-1" />
                <span>{vehicleState.battery}%</span>
              </div>
              <div className="flex items-center">
                <Fuel className="w-4 h-4 text-blue-600 mr-1" />
                <span>{vehicleState.fuel}%</span>
              </div>
              <button
                onClick={toggleDoorLock}
                className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center transition shadow-sm ${
                  vehicleState.doorsLocked
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    : 'bg-amber-500 hover:bg-amber-600 text-white'
                }`}
              >
                {vehicleState.doorsLocked ? (
                  <>
                    <Lock className="w-3.5 h-3.5 mr-1 text-slate-500" /> Locked
                  </>
                ) : (
                  <>
                    <Unlock className="w-3.5 h-3.5 mr-1 text-white" /> Unlocked
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};