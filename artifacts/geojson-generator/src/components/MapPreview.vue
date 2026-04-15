<template>
  <div class="relative w-full h-full">
    <div ref="mapEl" class="w-full h-full" />
    <div v-if="!isValidBBox"
      class="absolute inset-0 flex items-center justify-center bg-slate-100/70 pointer-events-none">
      <p class="text-sm text-slate-500 text-center px-6">
        Enter valid bounding box coordinates to see the map
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, computed } from "vue";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface PolygonFeature {
  type: string;
  geometry: { type: string; coordinates: number[][][] };
  properties: Record<string, unknown>;
}

interface FeatureCollection {
  type: string;
  features: PolygonFeature[];
}

const props = defineProps<{
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
  geojson: unknown | null;
}>();

const mapEl = ref<HTMLDivElement | null>(null);
let map: L.Map | null = null;
let bboxLayer: L.Layer | null = null;
let polygonLayer: L.GeoJSON | null = null;

const isValidBBox = computed(() =>
  isFinite(props.minLat) && isFinite(props.maxLat) &&
  isFinite(props.minLon) && isFinite(props.maxLon) &&
  props.minLat < props.maxLat && props.minLon < props.maxLon &&
  props.minLat >= -90 && props.maxLat <= 90 &&
  props.minLon >= -180 && props.maxLon <= 180
);

onMounted(() => {
  if (!mapEl.value) return;

  map = L.map(mapEl.value, { center: [43.73, 7.42], zoom: 13 });

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  }).addTo(map);

  updateBBox();
});

onBeforeUnmount(() => {
  map?.remove();
  map = null;
});

function updateBBox() {
  if (!map) return;
  if (bboxLayer) { map.removeLayer(bboxLayer); bboxLayer = null; }
  if (!isValidBBox.value) return;

  const bounds = L.latLngBounds([props.minLat, props.minLon], [props.maxLat, props.maxLon]);
  bboxLayer = L.rectangle(bounds, {
    color: "#3b82f6",
    weight: 2,
    fillColor: "#3b82f6",
    fillOpacity: 0.08,
    dashArray: "6 4",
  }).addTo(map);

  if (!polygonLayer) {
    map.fitBounds(bounds, { padding: [40, 40] });
  }
}

function updatePolygons() {
  if (!map) return;
  if (polygonLayer) { map.removeLayer(polygonLayer); polygonLayer = null; }
  const geo = props.geojson;
  if (!geo || typeof geo !== "object") return;
  const fc = geo as FeatureCollection;
  if (!Array.isArray(fc.features) || fc.features.length === 0) return;

  polygonLayer = L.geoJSON(geo as GeoJSON.GeoJsonObject, {
    style: () => ({
      color: "#16a34a",
      weight: 1.5,
      fillColor: "#22c55e",
      fillOpacity: 0.35,
    }),
    onEachFeature(feature, layer) {
      if (feature.properties) {
        layer.bindPopup(
          `<strong>Polygon #${feature.properties["id"]}</strong><br/>` +
          `Area: ${Number(feature.properties["area_hectares"]).toFixed(4)} ha<br/>` +
          `Vertices: ${feature.properties["vertex_count"]}`
        );
      }
    },
  }).addTo(map);

  const bounds = polygonLayer.getBounds();
  if (bounds.isValid()) map.fitBounds(bounds, { padding: [40, 40] });
}

watch(
  () => [props.minLat, props.maxLat, props.minLon, props.maxLon],
  () => updateBBox(),
  { immediate: false }
);

watch(() => props.geojson, () => updatePolygons(), { immediate: false });
</script>
