import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface PolygonFeature {
  type: string;
  geometry: {
    type: string;
    coordinates: number[][][];
  };
  properties: Record<string, unknown>;
}

interface MapPreviewProps {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
  geojson?: { type: string; features: PolygonFeature[] } | null;
}

export default function MapPreview({ minLat, maxLat, minLon, maxLon, geojson }: MapPreviewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const bboxLayerRef = useRef<L.Layer | null>(null);
  const polygonLayerRef = useRef<L.GeoJSON | null>(null);

  const isValidBBox =
    isFinite(minLat) && isFinite(maxLat) && isFinite(minLon) && isFinite(maxLon) &&
    minLat < maxLat && minLon < maxLon &&
    minLat >= -90 && maxLat <= 90 && minLon >= -180 && maxLon <= 180;

  // Initialize map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [0, 0],
      zoom: 2,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update bounding box rectangle whenever coords change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Remove old bbox layer
    if (bboxLayerRef.current) {
      map.removeLayer(bboxLayerRef.current);
      bboxLayerRef.current = null;
    }

    if (!isValidBBox) return;

    const bounds = L.latLngBounds([minLat, minLon], [maxLat, maxLon]);

    const rect = L.rectangle(bounds, {
      color: "#3b82f6",
      weight: 2,
      fillColor: "#3b82f6",
      fillOpacity: 0.08,
      dashArray: "6 4",
    }).addTo(map);

    bboxLayerRef.current = rect;
    map.fitBounds(bounds, { padding: [40, 40] });
  }, [minLat, maxLat, minLon, maxLon, isValidBBox]);

  // Update polygon layer whenever geojson changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Remove old polygon layer
    if (polygonLayerRef.current) {
      map.removeLayer(polygonLayerRef.current);
      polygonLayerRef.current = null;
    }

    if (!geojson || !geojson.features || geojson.features.length === 0) return;

    const layer = L.geoJSON(geojson as GeoJSON.GeoJsonObject, {
      style: () => ({
        color: "#16a34a",
        weight: 1.5,
        fillColor: "#22c55e",
        fillOpacity: 0.35,
      }),
      onEachFeature: (feature, layer) => {
        if (feature.properties) {
          layer.bindPopup(
            `<strong>Polygon #${feature.properties.id}</strong><br/>` +
            `Area: ${Number(feature.properties.area_hectares).toFixed(4)} ha<br/>` +
            `Vertices: ${feature.properties.vertex_count}`
          );
        }
      },
    }).addTo(map);

    polygonLayerRef.current = layer;

    // Fit to polygon bounds if valid
    const bounds = layer.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [geojson]);

  return (
    <div className="relative w-full h-full rounded-md overflow-hidden border border-border">
      <div ref={mapContainerRef} className="w-full h-full" />
      {!isValidBBox && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/60 pointer-events-none">
          <p className="text-sm text-muted-foreground text-center px-4">
            Enter valid bounding box coordinates to preview the map
          </p>
        </div>
      )}
    </div>
  );
}
