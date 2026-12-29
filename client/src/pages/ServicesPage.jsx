import React from 'react';
import ListingsPage from './ListingsPage';

/**
 * Dedicated Services explore page (/services).
 * Reuses the exact same filters, search, compare drawer, and interactive Leaflet map
 * as ListingsPage, scoped to non-housing student services (mess, laundry, transport, healthcare, daily needs).
 */
const ServicesPage = () => {
  return <ListingsPage mode="services" />;
};

export default ServicesPage;
