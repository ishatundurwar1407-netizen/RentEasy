import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Navigation, ExternalLink, Utensils, Shirt, Bus, Stethoscope, Store } from 'lucide-react';
import { Link } from 'react-router-dom';

const MITAOE_COORDS = { lat: 18.6756, lng: 73.8912 };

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

  // Extract lat/lng safely from GeoJSON [lng, lat]
  const coordinates = listing.location?.coordinates || [73.8912, 18.6756];
  const propertyPos = {
    lat: coordinates[1] || 18.6756,
    lng: coordinates[0] || 73.8912,
  };

  const filteredServices = selectedCategory === 'all'
    ? nearbyServices
    : nearbyServices.filter((s) => s.category === selectedCategory);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            Neighborhood & Nearby Services
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {listing.distanceFromCollege ? `${listing.distanceFromCollege} km` : '5 mins'} from MITAOE campus • Everything within walking radius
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

      {/* Embedded Map */}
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
            pathOptions={{ color: '#1D4ED8', fillColor: '#1D4ED8', fillOpacity: 0.06, weight: 1.5, dashArray: '4, 4' }}
          />

          {/* Property Marker */}
          <Marker position={[propertyPos.lat, propertyPos.lng]} icon={createPropertyIcon()}>
            <Popup>
              <div className="p-1 font-sans">
                <h4 className="font-bold text-xs text-slate-900 line-clamp-1">{listing.title}</h4>
                <p className="text-[11px] text-slate-500">{listing.address}</p>
                <p className="text-xs font-bold text-brand-blue mt-1">₹{listing.price?.toLocaleString('en-IN')}/{listing.priceUnit || 'mo'}</p>
              </div>
            </Popup>
          </Marker>

          {/* MITAOE Campus Marker */}
          <Marker position={[MITAOE_COORDS.lat, MITAOE_COORDS.lng]} icon={createMitaoeIcon()}>
            <Popup>
              <div className="p-1 font-sans">
                <h4 className="font-bold text-xs text-slate-900">MIT Academy of Engineering</h4>
                <p className="text-[11px] text-slate-500">Main Entrance & Campus Gate</p>
              </div>
            </Popup>
          </Marker>

          {/* Nearby Services Markers */}
          {filteredServices.map((service) => {
            const sCoords = service.location?.coordinates || [73.8912, 18.6756];
            return (
              <Marker
                key={service._id}
                position={[sCoords[1], sCoords[0]]}
                icon={createServiceIcon(service.category)}
              >
                <Popup>
                  <div className="p-1 max-w-[200px] font-sans">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {service.category}
                    </span>
                    <h4 className="font-bold text-xs text-slate-900 line-clamp-1 mt-0.5">
                      {service.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{service.address}</p>
                    <p className="text-xs font-bold text-slate-800 mt-1">
                      ₹{service.price?.toLocaleString('en-IN')} / {service.priceUnit || 'mo'}
                    </p>
                    <Link
                      to={`/listings/${service._id}`}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue hover:underline mt-1.5"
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

      {/* Nearby Services Quick Pill Highlights */}
      {nearbyServices.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {nearbyServices.slice(0, 4).map((s) => (
            <Link
              key={s._id}
              to={`/listings/${s._id}`}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 hover:border-brand-blue dark:hover:border-blue-500 transition-all group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 shadow-2xs">
                  {s.category}
                </span>
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  ₹{s.price?.toLocaleString('en-IN')}
                </span>
              </div>
              <h5 className="font-bold text-xs text-slate-900 dark:text-slate-100 group-hover:text-brand-blue transition-colors line-clamp-1 mt-2">
                {s.title}
              </h5>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                {s.area || s.address}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default NeighborhoodMap;
