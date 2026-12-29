import React, { useMemo, useRef, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';

// MITAOE Alandi Campus Coordinates [lat, lng]
export const MITAOE_LAT_LNG = [18.6756, 73.8912];

// Haversine distance in km between two [lat, lng] coordinates
export const calculateDistanceKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
};

const pinIcon = L.divIcon({
  className: 'custom-picker-marker',
  html: `
    <div style="display:flex;flex-direction:column;align-items:center;">
      <div style="width:28px;height:28px;border-radius:9999px;background:#F26A2A;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;">
        <div style="width:8px;height:8px;border-radius:9999px;background:#fff;"></div>
      </div>
      <div style="width:10px;height:10px;background:#F26A2A;transform:rotate(45deg);margin-top:-6px;border-right:2px solid #fff;border-bottom:2px solid #fff;"></div>
    </div>
  `,
  iconSize: [28, 36],
  iconAnchor: [14, 34],
});

const collegeIcon = L.divIcon({
  className: 'college-picker-marker',
  html: `
    <div style="padding:2px 8px;border-radius:10px;background:#0f172a;color:#fff;font-size:10px;font-weight:800;border:2px solid #fbbf24;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,0.25);">
      MITAOE
    </div>
  `,
  iconSize: [64, 24],
  iconAnchor: [32, 12],
});

const ClickHandler = ({ onSelect }) => {
  useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

const RecenterHelper = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    if (typeof lat === 'number' && typeof lng === 'number') {
      map.panTo([lat, lng], { animate: true });
    }
  }, [lat, lng, map]);
  return null;
};

/**
 * Interactive Leaflet map pin picker for selecting listing coordinates.
 * Props:
 *  - lat, lng: current coordinates (numbers)
 *  - onChange: ({ lat, lng, distanceFromCollege }) => void
 */
const LocationPinPicker = ({ lat, lng, onChange, heightClass = 'h-64' }) => {
  const markerRef = useRef(null);
  const safeLat = typeof lat === 'number' && !Number.isNaN(lat) ? lat : MITAOE_LAT_LNG[0];
  const safeLng = typeof lng === 'number' && !Number.isNaN(lng) ? lng : MITAOE_LAT_LNG[1];

  const handleSelect = (nextLat, nextLng) => {
    const roundedLat = Math.round(nextLat * 100000) / 100000;
    const roundedLng = Math.round(nextLng * 100000) / 100000;
    const distanceFromCollege = calculateDistanceKm(
      roundedLat,
      roundedLng,
      MITAOE_LAT_LNG[0],
      MITAOE_LAT_LNG[1]
    );
    onChange({ lat: roundedLat, lng: roundedLng, distanceFromCollege });
  };

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const pos = marker.getLatLng();
          handleSelect(pos.lat, pos.lng);
        }
      },
    }),
    [onChange]
  );

  return (
    <div className="space-y-2">
      <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700`}>
        <MapContainer
          center={[safeLat, safeLng]}
          zoom={15}
          scrollWheelZoom={false}
          className="w-full h-full z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={MITAOE_LAT_LNG} icon={collegeIcon} interactive={false} />
          <Marker
            draggable
            position={[safeLat, safeLng]}
            icon={pinIcon}
            ref={markerRef}
            eventHandlers={eventHandlers}
          />
          <ClickHandler onSelect={handleSelect} />
          <RecenterHelper lat={safeLat} lng={safeLng} />
        </MapContainer>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-brand-orange" />
          Click anywhere on the map or drag the pin to set the exact property location.
        </span>
        <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
          {safeLat.toFixed(5)}, {safeLng.toFixed(5)}
        </span>
      </div>
    </div>
  );
};

export default LocationPinPicker;
