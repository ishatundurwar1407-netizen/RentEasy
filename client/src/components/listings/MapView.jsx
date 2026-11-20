import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Link } from 'react-router-dom';
import { Star, MapPin, ShieldCheck, ArrowRight, RotateCw, Search } from 'lucide-react';

// MITAOE Alandi Campus Coordinates
const MITAOE_COORDS = [18.6756, 73.8912];

// Custom HTML DivIcon for RentEasy Price Pin Markers
const createPriceIcon = (price, category, isHovered = false) => {
  const formattedPrice = price >= 1000 ? `₹${(price / 1000).toFixed(1)}k` : `₹${price}`;
  const bgColor = isHovered ? 'bg-brand-orange text-white scale-110 shadow-lg' : 'bg-brand-blue text-white shadow-md';

  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div class="flex flex-col items-center cursor-pointer transition-transform duration-200 ${isHovered ? 'z-50' : 'z-10'}">
        <div class="px-2.5 py-1 rounded-full text-xs font-black shadow-soft ${bgColor} border-2 border-white flex items-center gap-1">
          <span>${formattedPrice}</span>
        </div>
        <div class="w-2 h-2 ${isHovered ? 'bg-brand-orange' : 'bg-brand-blue'} rotate-45 -mt-1 shadow-xs border-r border-b border-white"></div>
      </div>
    `,
    iconSize: [60, 32],
    iconAnchor: [30, 28],
    popupAnchor: [0, -28],
  });
};

// MITAOE College Campus Pin
const collegeIcon = L.divIcon({
  className: 'college-leaflet-marker',
  html: `
    <div class="flex flex-col items-center">
      <div class="px-3 py-1 rounded-xl text-xs font-black bg-slate-900 text-white border-2 border-amber-400 shadow-lg flex items-center gap-1.5 animate-bounce">
        <span>🎓 MITAOE Campus</span>
      </div>
      <div class="w-2.5 h-2.5 bg-slate-900 rotate-45 -mt-1.5 border-r border-b border-amber-400"></div>
    </div>
  `,
  iconSize: [120, 34],
  iconAnchor: [60, 30],
});

// Map Controller & Move Event Listener helper
const MapController = ({ listings, hoveredListingId, onMapMove }) => {
  const map = useMap();

  useMapEvents({
    dragend: () => {
      const center = map.getCenter();
      onMapMove && onMapMove(center);
    },
    zoomend: () => {
      const center = map.getCenter();
      onMapMove && onMapMove(center);
    },
  });

  useEffect(() => {
    if (hoveredListingId) {
      const match = listings.find((l) => l._id === hoveredListingId);
      if (match?.location?.coordinates) {
        const [lng, lat] = match.location.coordinates;
        map.panTo([lat, lng], { animate: true, duration: 0.5 });
      }
    }
  }, [hoveredListingId, listings, map]);

  return null;
};

export const MapView = ({ 
  listings = [], 
  hoveredListingId, 
  onListingHover, 
  onSearchArea,
  className = '' 
}) => {
  const [mapMoved, setMapMoved] = useState(false);
  const [newCenter, setNewCenter] = useState(null);

  // Center on first listing or MITAOE
  const defaultCenter = listings.length > 0 && listings[0]?.location?.coordinates
    ? [listings[0].location.coordinates[1], listings[0].location.coordinates[0]]
    : MITAOE_COORDS;

  const handleMapMove = (center) => {
    setMapMoved(true);
    setNewCenter(center);
  };

  const handleSearchAreaClick = () => {
    setMapMoved(false);
    if (onSearchArea && newCenter) {
      onSearchArea(newCenter.lat, newCenter.lng);
    }
  };

  return (
    <div className={`relative w-full h-full rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm ${className}`}>
      
      {/* Floating "Search this area" Button */}
      {mapMoved && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 animate-in fade-in zoom-in duration-200">
          <button
            type="button"
            onClick={handleSearchAreaClick}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-slate-900 text-brand-blue dark:text-blue-400 font-bold text-xs shadow-soft-lg border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/60 transition-all active:scale-95"
          >
            <Search className="w-3.5 h-3.5 text-brand-orange" />
            <span>Search this area</span>
          </button>
        </div>
      )}

      <MapContainer
        center={defaultCenter}
        zoom={15}
        scrollWheelZoom={true}
        className="w-full h-full z-0 min-h-[450px]"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController
          listings={listings}
          hoveredListingId={hoveredListingId}
          onMapMove={handleMapMove}
        />

        {/* MITAOE Campus Focal Point */}
        <Marker position={MITAOE_COORDS} icon={collegeIcon}>
          <Popup>
            <div className="p-2 text-center space-y-1">
              <h4 className="font-bold text-xs text-slate-900">MIT Academy of Engineering</h4>
              <p className="text-[11px] text-slate-500">Alandi, Pune 412105</p>
            </div>
          </Popup>
        </Marker>

        {/* Listing Pins */}
        {listings.map((listing) => {
          if (!listing.location?.coordinates || listing.location.coordinates.length < 2) return null;
          const [lng, lat] = listing.location.coordinates;
          const isHovered = hoveredListingId === listing._id;

          const images = listing.images && listing.images.length > 0
            ? listing.images
            : ['https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=400&q=80'];

          return (
            <Marker
              key={listing._id}
              position={[lat, lng]}
              icon={createPriceIcon(listing.price, listing.category, isHovered)}
              eventHandlers={{
                mouseover: () => onListingHover && onListingHover(listing._id),
                mouseout: () => onListingHover && onListingHover(null),
              }}
            >
              <Popup className="custom-leaflet-popup">
                <div className="w-56 overflow-hidden rounded-xl text-slate-900 p-1">
                  <div className="relative h-28 rounded-lg overflow-hidden mb-2">
                    <img
                      src={images[0]}
                      alt={listing.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-1.5 left-1.5 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md uppercase">
                      {listing.category}
                    </div>
                  </div>

                  <h4 className="font-bold text-xs line-clamp-1 mb-1">
                    {listing.title}
                  </h4>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-2">
                    <div className="flex items-center gap-0.5 text-amber-500 font-bold">
                      <Star className="w-3 h-3 fill-amber-400" />
                      <span>{listing.avgRating || 4.8}</span>
                    </div>
                    <span>{listing.distanceFromCollege ? `${listing.distanceFromCollege} km away` : 'Near MITAOE'}</span>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                    <span className="font-black text-xs text-slate-900">
                      ₹{listing.price?.toLocaleString('en-IN')}<span className="text-[10px] font-normal text-slate-500">/mo</span>
                    </span>
                    <Link
                      to={`/listings/${listing._id}`}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue hover:underline"
                    >
                      <span>View</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default MapView;
