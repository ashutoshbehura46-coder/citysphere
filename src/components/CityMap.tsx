
import { useEffect, useId, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import L from 'leaflet';
import { Layers, MapPin } from 'lucide-react';

import { useSettings } from '../context/SettingsContext';
import { PILOT_CITY } from '../data/seedData.js';
import { getCategoryMeta } from './StatusIndicator';
import type {
  CivicIssue,
  HotspotCluster,
  MobilityAlert,
} from '../types/citysphere';

interface CityMapProps {
  mode?: 'view' | 'picker';
  issues?: CivicIssue[];
  mobilityAlerts?: MobilityAlert[];
  hotspots?: HotspotCluster[];
  selectedIssueId?: string | null;
  focusCenter?: { lat: number; lng: number; zoom?: number } | null;
  onSelectIssue?: (issue: CivicIssue) => void;
  pickedLocation?: { lat: number; lng: number };
  onPickLocation?: (coords: { lat: number; lng: number }) => void;
  heightClass?: string;
}

type CoordinateLike = {
  lat?: unknown;
  lng?: unknown;
} | null | undefined;

// Check that coordinates are real numbers and within valid ranges.
function hasValidCoordinates(
  value: CoordinateLike
): value is { lat: number; lng: number } {
  return (
    value !== null &&
    value !== undefined &&
    typeof value.lat === 'number' &&
    typeof value.lng === 'number' &&
    Number.isFinite(value.lat) &&
    Number.isFinite(value.lng) &&
    value.lat >= -90 &&
    value.lat <= 90 &&
    value.lng >= -180 &&
    value.lng <= 180
  );
}

function toGridPercent(lat: number, lng: number) {
  const { minLat, maxLat, minLng, maxLng } = PILOT_CITY.bounds;

  const x = ((lng - minLng) / (maxLng - minLng)) * 100;
  const y = (1 - (lat - minLat) / (maxLat - minLat)) * 100;

  return {
    x: Math.max(4, Math.min(96, x)),
    y: Math.max(4, Math.min(96, y)),
  };
}

function fromGridPercent(xPct: number, yPct: number) {
  const { minLat, maxLat, minLng, maxLng } = PILOT_CITY.bounds;

  const lng = minLng + (xPct / 100) * (maxLng - minLng);
  const lat = minLat + (1 - yPct / 100) * (maxLat - minLat);

  return {
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
  };
}

export function CityMap({
  mode = 'view',
  issues = [],
  mobilityAlerts = [],
  hotspots = [],
  selectedIssueId = null,
  focusCenter = null,
  onSelectIssue,
  pickedLocation,
  onPickLocation,
  heightClass = 'h-[420px]',
}: CityMapProps) {
  const { defaultMapMode } = useSettings();

  const mapId = useId().replace(/:/g, '');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [useGridFallback, setUseGridFallback] = useState(
    defaultMapMode === 'grid'
  );

  const [tileErrorCount, setTileErrorCount] = useState(0);

  // Remove records with missing or invalid coordinates.
  const validIssues = issues.filter(
    (issue) => issue && hasValidCoordinates(issue)
  );

  const validHotspots = hotspots.filter(
    (hotspot) =>
      hotspot &&
      hotspot.center &&
      hasValidCoordinates(hotspot.center)
  );

  const validMobilityAlerts = mobilityAlerts.filter(
    (alert) => alert && hasValidCoordinates(alert)
  );

  const validPickedLocation = hasValidCoordinates(pickedLocation)
    ? pickedLocation
    : null;

  // Synchronize map mode with Settings.
  useEffect(() => {
    if (defaultMapMode === 'grid' && !useGridFallback) {
      setUseGridFallback(true);
    }

    if (
      defaultMapMode === 'tiles' &&
      useGridFallback &&
      tileErrorCount < 4
    ) {
      setUseGridFallback(false);
    }
  }, [defaultMapMode, useGridFallback, tileErrorCount]);

  // Initialize and clean up the Leaflet map.
  useEffect(() => {
    if (useGridFallback || !mapContainerRef.current) {
      return;
    }

    if (leafletMapRef.current) {
      return;
    }

    const initialCenter: [number, number] = validPickedLocation
      ? [validPickedLocation.lat, validPickedLocation.lng]
      : [PILOT_CITY.center.lat, PILOT_CITY.center.lng];

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: PILOT_CITY.zoom,
      zoomControl: true,
    });

    leafletMapRef.current = map;

    const tileLayer = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }
    );

    let errors = 0;
    let disposed = false;

    const handleTileError = () => {
      if (disposed) return;

      errors += 1;
      setTileErrorCount(errors);

      if (errors >= 4) {
        setUseGridFallback(true);
      }
    };

    tileLayer.on('tileerror', handleTileError);
    tileLayer.addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    layerGroupRef.current = layerGroup;

    const resizeTimer = window.setTimeout(() => {
      if (!disposed && mapContainerRef.current) {
        map.invalidateSize();
      }
    }, 150);

    return () => {
      disposed = true;

      window.clearTimeout(resizeTimer);

      tileLayer.off('tileerror', handleTileError);

      if (layerGroupRef.current === layerGroup) {
        layerGroupRef.current = null;
      }

      if (leafletMapRef.current === map) {
        leafletMapRef.current = null;
      }

      map.remove();
    };
  }, [useGridFallback]);

  // Move map when a valid focus location changes.
  useEffect(() => {
    const map = leafletMapRef.current;

    if (!map || useGridFallback || !hasValidCoordinates(focusCenter)) {
      return;
    }

    map.flyTo(
      [focusCenter.lat, focusCenter.lng],
      focusCenter.zoom ?? 15,
      { duration: 0.6 }
    );
  }, [focusCenter, useGridFallback]);

  // Move the map when the selected location changes.
  useEffect(() => {
    const map = leafletMapRef.current;

    if (
      !map ||
      mode !== 'picker' ||
      !validPickedLocation ||
      useGridFallback
    ) {
      return;
    }

    map.panTo(
      [validPickedLocation.lat, validPickedLocation.lng],
      { animate: true }
    );
  }, [
    validPickedLocation?.lat,
    validPickedLocation?.lng,
    mode,
    useGridFallback,
  ]);

  // Allow the user to choose a location by clicking the street map.
  useEffect(() => {
    const map = leafletMapRef.current;

    if (!map || mode !== 'picker' || !onPickLocation || useGridFallback) {
      return;
    }

    const handleClick = (event: L.LeafletMouseEvent) => {
      onPickLocation({
        lat: Number(event.latlng.lat.toFixed(5)),
        lng: Number(event.latlng.lng.toFixed(5)),
      });
    };

    map.on('click', handleClick);

    return () => {
      map.off('click', handleClick);
    };
  }, [mode, onPickLocation, useGridFallback]);

  // Draw issue, hotspot and mobility markers.
  useEffect(() => {
    const map = leafletMapRef.current;
    const group = layerGroupRef.current;

    if (!map || !group || useGridFallback) {
      return;
    }

    group.clearLayers();

    // Hotspot circles.
    validHotspots.forEach((hotspot) => {
      L.circle(
        [hotspot.center.lat, hotspot.center.lng],
        {
          radius: hotspot.radiusMeters,
          color: '#0D9488',
          weight: 2,
          dashArray: '6, 5',
          fillColor: '#14B8A6',
          fillOpacity: 0.16,
        }
      )
        .bindTooltip(
          `${hotspot.title} (${hotspot.reportCount} reports)`,
          { direction: 'top' }
        )
        .addTo(group);
    });

    // Civic issue markers.
    validIssues.forEach((issue) => {
      const meta = getCategoryMeta(issue.category);
      const isSelected = selectedIssueId === issue.id;

      const color =
        issue.status === 'Resolved' ? '#059669' : meta.color;

      if (isSelected) {
        L.circleMarker([issue.lat, issue.lng], {
          radius: 15,
          color,
          weight: 2,
          fillColor: color,
          fillOpacity: 0.18,
        }).addTo(group);
      }

      const marker = L.circleMarker(
        [issue.lat, issue.lng],
        {
          radius: isSelected ? 10 : 8,
          color: isSelected ? '#0F172A' : '#FFFFFF',
          weight: isSelected ? 3 : 2.2,
          fillColor: color,
          fillOpacity: 0.95,
        }
      );

      marker.bindTooltip(
        `${issue.id} · ${issue.title} (${issue.status})`,
        { direction: 'top' }
      );

      marker.on('click', () => {
        onSelectIssue?.(issue);
      });

      marker.addTo(group);
    });

    // Mobility alert markers.
    validMobilityAlerts.forEach((alert) => {
      const marker = L.circleMarker(
        [alert.lat, alert.lng],
        {
          radius: 9,
          color: '#FFFFFF',
          weight: 2.5,
          fillColor: '#D97706',
          fillOpacity: 0.95,
        }
      );

      marker.bindTooltip(
        `Sample Alert: ${alert.title}`,
        { direction: 'top' }
      );

      marker.addTo(group);
    });

    // Selected location marker.
    if (mode === 'picker' && validPickedLocation) {
      const pin = L.circleMarker(
        [validPickedLocation.lat, validPickedLocation.lng],
        {
          radius: 11,
          color: '#0F172A',
          weight: 3,
          fillColor: '#4F46E5',
          fillOpacity: 0.92,
        }
      );

      pin.bindTooltip(
        `Selected Pin: ${validPickedLocation.lat.toFixed(4)}, ${validPickedLocation.lng.toFixed(4)}`,
        { direction: 'top' }
      );

      pin.addTo(group);
    }
  }, [
    validIssues,
    validHotspots,
    validMobilityAlerts,
    selectedIssueId,
    mode,
    validPickedLocation,
    useGridFallback,
    onSelectIssue,
  ]);

  // Handle clicks on the offline coordinate grid.
  const handleGridClick = (event: MouseEvent<HTMLDivElement>) => {
    if (mode !== 'picker' || !onPickLocation) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();

    if (!rect.width || !rect.height) {
      return;
    }

    const xPct =
      ((event.clientX - rect.left) / rect.width) * 100;

    const yPct =
      ((event.clientY - rect.top) / rect.height) * 100;

    onPickLocation(fromGridPercent(xPct, yPct));
  };

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-xs">

      {/* Map controls */}
      <div className="absolute right-2.5 top-2.5 z-20 flex items-center gap-1.5">

        {tileErrorCount > 0 && useGridFallback && (
          <span className="rounded-md border border-slate-200 bg-white/95 px-2 py-1 text-[11px] font-medium text-slate-600 shadow-xs">
            Offline Coordinate Map
          </span>
        )}

        <button
          type="button"
          onClick={() => {
            setUseGridFallback((previous) => !previous);
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white/95 px-2.5 py-1 text-xs font-medium text-slate-700 shadow-xs hover:bg-indigo-50 hover:text-indigo-800 transition-colors"
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />

          <span>
            {useGridFallback ? 'Street Tiles' : 'Coordinate Grid'}
          </span>
        </button>
      </div>

      {/* Street map */}
      {!useGridFallback ? (
        <div
          ref={mapContainerRef}
          className={`w-full ${heightClass}`}
        />
      ) : (

        /* Offline coordinate grid */
        <div
          onClick={handleGridClick}
          className={`relative w-full select-none bg-gradient-to-br from-slate-50 via-sky-50/40 to-teal-50/40 ${heightClass} ${mode === 'picker' ? 'cursor-crosshair' : ''
            }`}
        >
          <svg
            viewBox="0 0 1000 600"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <pattern
                id={`cityGrid-${mapId}`}
                width="50"
                height="50"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 50 0 L 0 0 0 50"
                  fill="none"
                  stroke="#dbeafe"
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            <rect
              width="1000"
              height="600"
              fill={`url(#cityGrid-${mapId})`}
            />

            <path
              d="M 100 450 Q 400 280 860 220"
              stroke="#cbd5e1"
              strokeWidth="8"
              fill="none"
            />

            <path
              d="M 540 60 L 580 540"
              stroke="#cbd5e1"
              strokeWidth="6"
              fill="none"
            />

            <path
              d="M 220 120 L 760 440"
              stroke="#e2e8f0"
              strokeWidth="4"
              fill="none"
            />
          </svg>

          {/* City landmarks */}
          {PILOT_CITY.landmarks
            .filter((landmark) => hasValidCoordinates(landmark))
            .map((landmark) => {
              const position = toGridPercent(
                landmark.lat,
                landmark.lng
              );

              return (
                <div
                  key={landmark.name}
                  style={{
                    left: `${position.x}%`,
                    top: `${position.y}%`,
                  }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <span className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 border border-slate-200 whitespace-nowrap shadow-2xs">
                    {landmark.name}
                  </span>
                </div>
              );
            })}

          {/* Hotspots */}
          {validHotspots.map((hotspot) => {
            const position = toGridPercent(
              hotspot.center.lat,
              hotspot.center.lng
            );

            return (
              <div
                key={hotspot.id}
                style={{
                  left: `${position.x}%`,
                  top: `${position.y}%`,
                }}
                title={`${hotspot.title} (${hotspot.reportCount} reports)`}
                className="pointer-events-none absolute h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-teal-600 bg-teal-500/15"
              />
            );
          })}

          {/* Civic issue markers */}
          {validIssues.map((issue) => {
            const position = toGridPercent(issue.lat, issue.lng);
            const meta = getCategoryMeta(issue.category);
            const isSelected = selectedIssueId === issue.id;

            return (
              <button
                key={issue.id}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onSelectIssue?.(issue);
                }}
                style={{
                  left: `${position.x}%`,
                  top: `${position.y}%`,
                  backgroundColor:
                    issue.status === 'Resolved'
                      ? '#059669'
                      : meta.color,
                }}
                title={`${issue.id}: ${issue.title}`}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-sm transition-transform hover:scale-125 ${isSelected
                    ? 'h-5 w-5 ring-4 ring-indigo-500/35 z-10'
                    : 'h-3.5 w-3.5'
                  }`}
              />
            );
          })}

          {/* Mobility markers */}
          {validMobilityAlerts.map((alert) => {
            const position = toGridPercent(alert.lat, alert.lng);

            return (
              <div
                key={alert.id}
                style={{
                  left: `${position.x}%`,
                  top: `${position.y}%`,
                }}
                title={alert.title}
                className="absolute -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-sm border-2 border-white bg-amber-600 shadow-xs"
              />
            );
          })}

          {/* Selected location pin */}
          {mode === 'picker' && validPickedLocation && (
            <div
              style={{
                left: `${toGridPercent(
                  validPickedLocation.lat,
                  validPickedLocation.lng
                ).x}%`,
                top: `${toGridPercent(
                  validPickedLocation.lat,
                  validPickedLocation.lng
                ).y}%`,
              }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full z-20 text-indigo-700"
            >
              <MapPin className="h-7 w-7 fill-indigo-600 text-white drop-shadow" />
            </div>
          )}

          {/* Grid label */}
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-md border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] text-slate-600">
            Bhubaneswar Coordinate Map ·{' '}
            {mode === 'picker'
              ? 'Click anywhere to move pin'
              : 'Click any pin to inspect'}
          </div>
        </div>
      )}
    </div>
  );
}
