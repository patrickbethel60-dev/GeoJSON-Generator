<template>
  <div class="min-h-screen bg-slate-50">
    <!-- Header -->
    <header class="border-b border-slate-200 bg-white px-6 py-4">
      <div class="flex items-center gap-3 max-w-screen-xl mx-auto">
        <div class="bg-blue-50 p-2 rounded-md">
          <svg class="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
        </div>
        <div>
          <h1 class="text-xl font-bold tracking-tight text-slate-900">GeoJSON Generator</h1>
          <p class="text-sm text-slate-500">Procedural mock polygon generation for spatial testing</p>
        </div>
      </div>
    </header>

    <div class="max-w-screen-xl mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- LEFT: Form -->
      <div class="lg:col-span-4">
        <div class="bg-white border border-slate-200 rounded-lg shadow-sm p-5 space-y-5">
          <div>
            <h2 class="text-base font-semibold text-slate-800">Parameters</h2>
            <p class="text-xs text-slate-500 mt-0.5">The map updates live as you type coordinates.</p>
          </div>

          <form @submit.prevent="handleSubmit" class="space-y-5">
            <!-- Bounding Box -->
            <div class="space-y-3">
              <p class="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Bounding Box</p>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs text-slate-600 mb-1">Min Lat</label>
                  <input v-model.number="form.minLat" type="number" step="0.000001"
                    class="w-full h-8 px-3 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    :class="errors.minLat ? 'border-red-400' : 'border-slate-300'"
                    data-testid="input-minLat" />
                  <p v-if="errors.minLat" class="text-[10px] text-red-500 mt-1">{{ errors.minLat }}</p>
                </div>
                <div>
                  <label class="block text-xs text-slate-600 mb-1">Max Lat</label>
                  <input v-model.number="form.maxLat" type="number" step="0.000001"
                    class="w-full h-8 px-3 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    :class="errors.maxLat ? 'border-red-400' : 'border-slate-300'"
                    data-testid="input-maxLat" />
                  <p v-if="errors.maxLat" class="text-[10px] text-red-500 mt-1">{{ errors.maxLat }}</p>
                </div>
                <div>
                  <label class="block text-xs text-slate-600 mb-1">Min Lon</label>
                  <input v-model.number="form.minLon" type="number" step="0.000001"
                    class="w-full h-8 px-3 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    :class="errors.minLon ? 'border-red-400' : 'border-slate-300'"
                    data-testid="input-minLon" />
                  <p v-if="errors.minLon" class="text-[10px] text-red-500 mt-1">{{ errors.minLon }}</p>
                </div>
                <div>
                  <label class="block text-xs text-slate-600 mb-1">Max Lon</label>
                  <input v-model.number="form.maxLon" type="number" step="0.000001"
                    class="w-full h-8 px-3 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    :class="errors.maxLon ? 'border-red-400' : 'border-slate-300'"
                    data-testid="input-maxLon" />
                  <p v-if="errors.maxLon" class="text-[10px] text-red-500 mt-1">{{ errors.maxLon }}</p>
                </div>
              </div>
            </div>

            <hr class="border-slate-100" />

            <!-- Quantity -->
            <div class="space-y-3">
              <p class="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Quantity &amp; Complexity</p>
              <div>
                <label class="block text-xs text-slate-600 mb-1">Polygon Count</label>
                <input v-model.number="form.polygonCount" type="number" step="1" min="1" max="500"
                  class="w-full h-8 px-3 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  :class="errors.polygonCount ? 'border-red-400' : 'border-slate-300'"
                  data-testid="input-polygonCount" />
                <p v-if="errors.polygonCount" class="text-[10px] text-red-500 mt-1">{{ errors.polygonCount }}</p>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs text-slate-600 mb-1">Min Vertices</label>
                  <input v-model.number="form.minVertices" type="number" step="1" min="3" max="10"
                    class="w-full h-8 px-3 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    :class="errors.minVertices ? 'border-red-400' : 'border-slate-300'"
                    data-testid="input-minVertices" />
                  <p v-if="errors.minVertices" class="text-[10px] text-red-500 mt-1">{{ errors.minVertices }}</p>
                </div>
                <div>
                  <label class="block text-xs text-slate-600 mb-1">Max Vertices</label>
                  <input v-model.number="form.maxVertices" type="number" step="1" min="3" max="10"
                    class="w-full h-8 px-3 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    :class="errors.maxVertices ? 'border-red-400' : 'border-slate-300'"
                    data-testid="input-maxVertices" />
                  <p v-if="errors.maxVertices" class="text-[10px] text-red-500 mt-1">{{ errors.maxVertices }}</p>
                </div>
              </div>
            </div>

            <hr class="border-slate-100" />

            <!-- Area -->
            <div class="space-y-3">
              <p class="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Area per Polygon (Hectares)</p>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs text-slate-600 mb-1">Min Area</label>
                  <input v-model.number="form.minAreaHectares" type="number" step="0.01" min="0.001"
                    class="w-full h-8 px-3 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    :class="errors.minAreaHectares ? 'border-red-400' : 'border-slate-300'"
                    data-testid="input-minAreaHectares" />
                  <p v-if="errors.minAreaHectares" class="text-[10px] text-red-500 mt-1">{{ errors.minAreaHectares }}</p>
                </div>
                <div>
                  <label class="block text-xs text-slate-600 mb-1">Max Area</label>
                  <input v-model.number="form.maxAreaHectares" type="number" step="0.01" min="0.001"
                    class="w-full h-8 px-3 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    :class="errors.maxAreaHectares ? 'border-red-400' : 'border-slate-300'"
                    data-testid="input-maxAreaHectares" />
                  <p v-if="errors.maxAreaHectares" class="text-[10px] text-red-500 mt-1">{{ errors.maxAreaHectares }}</p>
                </div>
              </div>
            </div>

            <button type="submit"
              class="w-full h-10 rounded-md bg-slate-900 text-white text-sm font-medium hover:bg-slate-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              :disabled="isPending"
              data-testid="button-submit">
              <svg v-if="isPending" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              {{ isPending ? "Generating..." : "Generate GeoJSON" }}
            </button>
          </form>
        </div>
      </div>

      <!-- RIGHT: Map + Results -->
      <div class="lg:col-span-8 space-y-4">
        <!-- Map -->
        <div class="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div class="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <span class="text-sm font-medium text-slate-700">Map Preview</span>
            <span v-if="result" class="text-xs bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full"
              data-testid="text-generated-count">
              {{ result.generatedCount }} polygons generated
            </span>
            <span v-else-if="isPending" class="text-xs text-slate-400 flex items-center gap-1">
              <svg class="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              Generating...
            </span>
          </div>
          <div class="h-[420px]">
            <MapPreview
              :min-lat="form.minLat"
              :max-lat="form.maxLat"
              :min-lon="form.minLon"
              :max-lon="form.maxLon"
              :geojson="result?.geojson ?? null"
            />
          </div>
        </div>

        <!-- API Error -->
        <div v-if="apiError"
          class="border border-red-300 bg-red-50 rounded-lg p-4 flex gap-3 items-start">
          <svg class="w-4 h-4 text-red-500 mt-0.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
          </svg>
          <div>
            <p class="text-sm font-semibold text-red-800">Generation Failed</p>
            <p class="text-sm text-red-700 mt-0.5" data-testid="text-error">{{ apiError }}</p>
          </div>
        </div>

        <!-- Results -->
        <template v-if="result">
          <!-- Partial generation warning -->
          <div v-if="result.generatedCount < result.requestedCount"
            class="border border-amber-300 bg-amber-50 rounded-lg p-4 flex gap-3 items-start">
            <svg class="w-4 h-4 text-amber-500 mt-0.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
            </svg>
            <div>
              <p class="text-sm font-semibold text-amber-800">Partial Generation</p>
              <p class="text-sm text-amber-700 mt-0.5" data-testid="text-warning">
                Only {{ result.generatedCount }} of {{ result.requestedCount }} polygons could be placed.
                Try reducing the count, decreasing area sizes, or using a larger bounding box.
              </p>
            </div>
          </div>

          <!-- Download card -->
          <div class="bg-white border border-slate-200 rounded-lg shadow-sm p-4 space-y-3">
            <div class="flex items-center justify-between text-sm">
              <span class="font-medium text-slate-700">{{ result.generatedCount }}</span>
              <span class="text-slate-400">/ {{ result.requestedCount }} polygons</span>
            </div>
            <button @click="handleDownload"
              class="w-full h-10 rounded-md bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
              data-testid="button-download">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download .geojson
            </button>
          </div>

          <!-- JSON preview -->
          <div class="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
            <div class="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <span class="text-sm font-medium text-slate-700 flex items-center gap-2">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                JSON Preview
              </span>
              <span class="text-xs text-slate-400" data-testid="text-preview-note">
                First {{ previewFeatures.length }} of {{ result.generatedCount }} features
              </span>
            </div>
            <div class="bg-slate-950 max-h-64 overflow-auto rounded-b-lg">
              <pre class="text-xs font-mono text-slate-200 p-4" data-testid="text-preview-json">{{ previewJson }}</pre>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, computed } from "vue";
import MapPreview from "@/components/MapPreview.vue";

interface GenerateResponse {
  geojson: unknown;
  generatedCount: number;
  requestedCount: number;
}

interface FormState {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
  polygonCount: number;
  minVertices: number;
  maxVertices: number;
  minAreaHectares: number;
  maxAreaHectares: number;
}

interface FormErrors {
  minLat?: string;
  maxLat?: string;
  minLon?: string;
  maxLon?: string;
  polygonCount?: string;
  minVertices?: string;
  maxVertices?: string;
  minAreaHectares?: string;
  maxAreaHectares?: string;
}

const form = reactive<FormState>({
  minLat: 43.72,
  maxLat: 43.755,
  minLon: 7.39,
  maxLon: 7.445,
  polygonCount: 20,
  minVertices: 3,
  maxVertices: 7,
  minAreaHectares: 0.5,
  maxAreaHectares: 3,
});

const errors = reactive<FormErrors>({});
const isPending = ref(false);
const result = ref<GenerateResponse | null>(null);
const apiError = ref<string | null>(null);

function validate(): boolean {
  const e: FormErrors = {};
  if (isNaN(form.minLat) || form.minLat < -90 || form.minLat > 90) e.minLat = "Must be between -90 and 90";
  if (isNaN(form.maxLat) || form.maxLat < -90 || form.maxLat > 90) e.maxLat = "Must be between -90 and 90";
  if (!e.minLat && !e.maxLat && form.minLat >= form.maxLat) e.minLat = "Must be less than Max Lat";

  if (isNaN(form.minLon) || form.minLon < -180 || form.minLon > 180) e.minLon = "Must be between -180 and 180";
  if (isNaN(form.maxLon) || form.maxLon < -180 || form.maxLon > 180) e.maxLon = "Must be between -180 and 180";
  if (!e.minLon && !e.maxLon && form.minLon >= form.maxLon) e.minLon = "Must be less than Max Lon";

  if (!Number.isInteger(form.polygonCount) || form.polygonCount < 1 || form.polygonCount > 500)
    e.polygonCount = "Must be a whole number between 1 and 500";
  if (!Number.isInteger(form.minVertices) || form.minVertices < 3 || form.minVertices > 10)
    e.minVertices = "Must be between 3 and 10";
  if (!Number.isInteger(form.maxVertices) || form.maxVertices < 3 || form.maxVertices > 10)
    e.maxVertices = "Must be between 3 and 10";
  if (!e.minVertices && !e.maxVertices && form.minVertices > form.maxVertices)
    e.minVertices = "Must be <= Max Vertices";

  if (isNaN(form.minAreaHectares) || form.minAreaHectares < 0.001) e.minAreaHectares = "Must be > 0";
  if (isNaN(form.maxAreaHectares) || form.maxAreaHectares < 0.001) e.maxAreaHectares = "Must be > 0";
  if (!e.minAreaHectares && !e.maxAreaHectares && form.minAreaHectares > form.maxAreaHectares)
    e.minAreaHectares = "Must be <= Max Area";

  Object.assign(errors, { minLat: undefined, maxLat: undefined, minLon: undefined, maxLon: undefined,
    polygonCount: undefined, minVertices: undefined, maxVertices: undefined,
    minAreaHectares: undefined, maxAreaHectares: undefined, ...e });

  return Object.keys(e).length === 0;
}

async function handleSubmit() {
  if (!validate()) return;
  isPending.value = true;
  apiError.value = null;
  result.value = null;

  try {
    const res = await fetch("/api/geojson/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        minLat: form.minLat,
        maxLat: form.maxLat,
        minLon: form.minLon,
        maxLon: form.maxLon,
        polygonCount: form.polygonCount,
        minVertices: form.minVertices,
        maxVertices: form.maxVertices,
        minAreaHectares: form.minAreaHectares,
        maxAreaHectares: form.maxAreaHectares,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      apiError.value = data.error ?? "Server returned an error.";
    } else {
      result.value = data as GenerateResponse;
    }
  } catch (err) {
    apiError.value = "Could not reach the server. Please try again.";
  } finally {
    isPending.value = false;
  }
}

function handleDownload() {
  if (!result.value?.geojson) return;
  const blob = new Blob([JSON.stringify(result.value.geojson, null, 2)], {
    type: "application/geo+json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mock-polygons-${Date.now()}.geojson`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const previewFeatures = computed(() => {
  const geo = result.value?.geojson;
  if (!geo || typeof geo !== "object") return [];
  const fc = geo as { features?: unknown[] };
  return Array.isArray(fc.features) ? fc.features.slice(0, 3) : [];
});

const previewJson = computed(() =>
  JSON.stringify({ type: "FeatureCollection", features: previewFeatures.value }, null, 2)
);
</script>
