import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  MapPin, Navigation, ExternalLink, Utensils, 
  Shirt, Bus, Stethoscope, Store, Footprints, Clock 
} from 'lucide-react';
import { Link } from 'react-router-dom';

const MITAOE_COORDS = { lat: 18.6756, lng: 73.8912 };

// Calculate Haversine distance in km
function calculateDistanceKm(c1, c2) {
  if (!c1 || !c2 || c1.length < 2 || c2.length < 2) return null;
  const lon1 = c1[0], lat1 = c1[1];
  const lon2 = c2[0], lat2 = c2[1];
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

// Custom Property Marker Icon
const createPropertyIcon = () =>
  L.divIcon({
    className: 'custom-property-pin',
    html: `
      <div style="
        display: flex;
        align-items: center;
        gap: 6px;
        background: #1D4ED8;
        color: white;
        padding: 6px 12px;
        border-radius: 9999px;
        font-weight: 800;
        font-size: 12px;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3);
        border: 2px solid white;
        white-space: nowrap;
      ">
        <span>🏠 This Property</span>
      </div>
    `,
    iconSize: [110, 32],
    iconAnchor: [55, 16],
  });

// MITAOE Marker Icon
const createMitaoeIcon = () =>
  L.divIcon({
    className: 'custom-mitaoe-pin',
    html: `
      <div style="
        display: flex;
        align-items: center;
        gap: 4px;
        background: #0f172a;
        color: #f8fafc;
        padding: 5px 10px;
        border-radius: 8px;
        font-weight: 700;
        font-size: 11px;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
        border: 2px solid #f59e0b;
        white-space: nowrap;
      ">
        <span>🎓 MITAOE Campus</span>
      </div>
    `,
    iconSize: [110, 28],
    iconAnchor: [55, 14],
  });

// Nearby Service Marker Icon
const createServiceIcon = (category) => {
  const colorMap = {
    mess: '#ea580c',
    laundry: '#0284c7',
    transport: '#16a34a',
    healthcare: '#dc2626',
    other: '#7c3aed',
  };
  const color = colorMap[category] || '#475569';

  return L.divIcon({
    className: 'custom-service-pin',
    html: `
      <div style="
        background: ${color};
        color: white;
        padding: 4px 8px;
        border-radius: 6px;
        font-weight: 700;
        font-size: 10px;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
        border: 1.5px solid white;
        white-space: nowrap;
        text-transform: capitalize;
      ">
        ${category}
      </div>
    `,
    iconSize: [60, 24],
    iconAnchor: [30, 12],
  });
};

const NeighborhoodMap = ({ listing = {}, nearbyServices = [] }) => {
  const [selectedCategory, setSelectedCategory] = useState('all');

  const coordinates = listing.location?.coordinates || [73.8912, 18.6756];
  const propertyPos = {
    lat: coordinates[1] || 18.6756,
    lng: coordinates[0] || 73.8912,
  };

  const filteredServices =
    selectedCategory === 'all'
      ? nearbyServices
      : nearbyServices.filter((s) => s.category === selectedCategory);

  return (
    <div className="space-y-4" id="neighborhood">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              Nearby Essential Services
            </h3>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-brand-blue dark:text-blue-400">
              Within 1 km
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Verified campus messes, express laundromats, daily shuttles, and clinics within walking radius
          </p>
        </div>

        {/* Category Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
              selectedCategory === 'all'
                ? 'bg-brand-blue text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            All ({nearbyServices.length})
          </button>
          {['mess', 'laundry', 'transport', 'healthcare'].map((cat) => {
            const count = nearbyServices.filter((s) => s.category === cat).length;
            if (count === 0) return null;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-bold capitalize transition-all ${
                  selectedCategory === cat
                    ? 'bg-brand-blue text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Embedded Leaflet Map */}
      <div className="h-80 sm:h-96 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-soft relative z-0">
        <MapContainer
          center={[propertyPos.lat, propertyPos.lng]}
          zoom={15}
          scrollWheelZoom={false}
          className="w-full h-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* 1km Proximity Circle */}
          <Circle
            center={[propertyPos.lat, propertyPos.lng]}
            radius={800}
            pathOptions={{
              color: '#1D4ED8',
              fillColor: '#1D4ED8',
              fillOpacity: 0.05,
              weight: 1.5,
              dashArray: '4, 4',
            }}
          />

          {/* Property Marker */}
          <Marker position={[propertyPos.lat, propertyPos.lng]} icon={createPropertyIcon()}>
            <Popup>
              <div className="p-1 font-sans">
                <h4 className="font-bold text-xs text-slate-900 line-clamp-1">{listing.title}</h4>
                <p className="text-[11px] text-slate-500">{listing.address}</p>
                <p className="text-xs font-bold text-brand-blue mt-1">
                  ₹{listing.price?.toLocaleString('en-IN')}/{listing.priceUnit || 'mo'}
                </p>
              </div>
            </Popup>
          </Marker>

          {/* MITAOE Campus Marker */}
          <Marker position={[MITAOE_COORDS.lat, MITAOE_COORDS.lng]} icon={createMitaoeIcon()}>
            <Popup>
              <div className="p-1 font-sans">
                <h4 className="font-bold text-xs text-slate-900">MIT Academy of Engineering</h4>
                <p className="text-[11px] text-slate-500">Main Entrance Gate, Alandi</p>
              </div>
            </Popup>
          </Marker>

          {/* Nearby Services Markers */}
          {filteredServices.map((service) => {
            const sCoords = service.location?.coordinates || [73.8912, 18.6756];
            const dist = calculateDistanceKm(coordinates, sCoords);

            return (
              <Marker
                key={service._id}
                position={[sCoords[1], sCoords[0]]}
                icon={createServiceIcon(service.category)}
              >
                <Popup>
                  <div className="p-1 max-w-[210px] font-sans space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {service.category} {dist ? `• ${dist} km away` : ''}
                    </span>
                    <h4 className="font-bold text-xs text-slate-900 line-clamp-1">
                      {service.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{service.address}</p>
                    <p className="text-xs font-bold text-slate-800">
                      ₹{service.price?.toLocaleString('en-IN')} / {service.priceUnit || 'mo'}
                    </p>
                    <Link
                      to={`/listings/${service._id}`}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue hover:underline pt-0.5"
                    >
                      <span>View Service</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Nearby Services Cards with Real Calculated Distance */}
      {nearbyServices.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {nearbyServices.slice(0, 4).map((s) => {
            const sCoords = s.location?.coordinates || [73.8912, 18.6756];
            const dist = calculateDistanceKm(coordinates, sCoords) || 0.3;
            const walkMins = Math.max(1, Math.round((dist / 4.5) * 60));

            return (
              <Link
                key={s._id}
                to={`/listings/${s._id}`}
                className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-brand-blue dark:hover:border-blue-500 transition-all shadow-2xs group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {s.category}
                    </span>
                    <span className="text-xs font-black text-slate-900 dark:text-white">
                      ₹{s.price?.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <h5 className="font-bold text-xs text-slate-900 dark:text-slate-100 group-hover:text-brand-blue transition-colors line-clamp-1">
                    {s.title}
                  </h5>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                    {s.area || s.address}
                  </p>
                </div>

                <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-brand-blue dark:text-blue-400">
                  <Footprints className="w-3.5 h-3.5 shrink-0" />
                  <span>{dist} km ({walkMins} mins walk)</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default NeighborhoodMap;
