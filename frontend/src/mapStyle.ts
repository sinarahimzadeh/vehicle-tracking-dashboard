import type { StyleSpecification } from 'maplibre-gl';

// OSM Shortbread vectors keep labels and building edges sharp at any display scale.
export const mapStyle: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'vector',
      url: import.meta.env.VITE_OSM_TILEJSON || 'https://vector.openstreetmap.org/shortbread_v1/tilejson.json',
    },
  },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#182739' } },
    {
      id: 'land', type: 'fill', source: 'osm', 'source-layer': 'land',
      paint: {
        'fill-color': ['match', ['get', 'kind'],
          ['forest', 'wood'], '#113633',
          ['meadow', 'grass', 'grassland', 'village_green', 'scrub', 'park'], '#183a3b',
          ['farmland', 'farmyard', 'orchard'], '#1c3539',
          ['residential', 'commercial', 'retail'], '#1e2d40',
          ['industrial', 'railway'], '#222e3d',
          '#1b293a'],
      },
    },
    {
      id: 'parks', type: 'fill', source: 'osm', 'source-layer': 'sites',
      filter: ['in', 'kind', 'park', 'garden', 'pitch', 'recreation_ground', 'cemetery'],
      paint: { 'fill-color': '#18403e' },
    },
    {
      id: 'water', type: 'fill', source: 'osm', 'source-layer': 'water_polygons',
      paint: { 'fill-color': '#124c6e' },
    },
    {
      id: 'rivers', type: 'line', source: 'osm', 'source-layer': 'water_lines',
      paint: { 'line-color': '#1a5977', 'line-width': 2 },
    },
    {
      id: 'buildings', type: 'fill', source: 'osm', 'source-layer': 'buildings',
      paint: { 'fill-color': '#2b3c50', 'fill-outline-color': '#25364a' },
    },
    {
      id: 'rail', type: 'line', source: 'osm', 'source-layer': 'streets',
      filter: ['==', 'kind', 'rail'],
      paint: { 'line-color': '#3b4658', 'line-width': 1, 'line-dasharray': [6, 2] },
    },
    {
      id: 'streets', type: 'line', source: 'osm', 'source-layer': 'streets',
      filter: ['in', 'kind', 'residential', 'unclassified', 'living_street', 'service', 'pedestrian'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['match', ['get', 'kind'], ['service', 'pedestrian'], '#35455a', '#4b5e76'],
        'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 11, 0.6, 14, 2.4, 18, 19],
      },
    },
    {
      id: 'main-roads', type: 'line', source: 'osm', 'source-layer': 'streets',
      filter: ['in', 'kind', 'motorway', 'trunk', 'primary', 'secondary', 'tertiary'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['match', ['get', 'kind'], ['motorway', 'trunk', 'primary'], '#647c93', '#566b82'],
        'line-width': ['interpolate', ['exponential', 1.55], ['zoom'], 10, 1, 13, 3.2, 16, 10, 18, 32],
      },
    },
    {
      id: 'road-names', type: 'symbol', source: 'osm', 'source-layer': 'street_labels', minzoom: 12.5,
      filter: ['has', 'name'],
      layout: {
        'symbol-placement': 'line', 'symbol-spacing': 390,
        'text-font': ['Inter Variable'], 'text-field': ['get', 'name'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 12, 10, 16, 13],
        'text-max-angle': 27, 'text-padding': 6,
      },
      paint: { 'text-color': '#a7bacc', 'text-halo-color': '#1b2b3c', 'text-halo-width': 1.5 },
    },
    {
      id: 'districts', type: 'symbol', source: 'osm', 'source-layer': 'place_labels',
      filter: ['any',
        ['in', ['get', 'kind'], ['literal', ['city', 'town', 'village', 'suburb']]],
        ['all', ['>=', ['zoom'], 14], ['in', ['get', 'kind'], ['literal', ['quarter', 'neighbourhood']]]],
        ['==', ['get', 'name'], 'Belval'],
      ],
      layout: {
        'symbol-sort-key': ['match', ['get', 'kind'], ['city', 'town'], 0, 'village', 1, 2],
        'text-field': ['coalesce', ['get', 'name_en'], ['get', 'name']], 'text-font': ['Inter Variable'],
        'text-size': ['match', ['get', 'kind'], ['city', 'town'], 16, 12],
        'text-transform': 'uppercase', 'text-letter-spacing': 0.09, 'text-padding': 16,
        'text-max-width': 14,
      },
      paint: { 'text-color': '#c1d4e5', 'text-halo-color': '#162738', 'text-halo-width': 2 },
    },
  ],
};
