#!/usr/bin/env node
/**
 * GeoJSON Polygon Generator
 * Run with: node generate.js
 * Requires Node.js 14+, no external dependencies.
 */

const readline = require("readline");
const fs = require("fs");
const path = require("path");

// ─── Utilities ────────────────────────────────────────────────────────────────

function roundTo6(n) {
  return Math.round(n * 1_000_000) / 1_000_000;
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function randomIntBetween(min, max) {
  return Math.floor(randomBetween(min, max + 1));
}

// ─── Geometry ─────────────────────────────────────────────────────────────────

/**
 * Convert hectares to approximate degrees² area at a given latitude.
 */
function hectaresToDegreesSq(hectares, latDeg) {
  const metersPerDegreeLat = 111320;
  const metersPerDegreeLon = 111320 * Math.cos((latDeg * Math.PI) / 180);
  const sqMetersPerDegreeSq = metersPerDegreeLat * metersPerDegreeLon;
  return (hectares * 10000) / sqMetersPerDegreeSq;
}

/**
 * Compute polygon area in hectares using the shoelace formula.
 */
function polygonAreaHectares(ring) {
  if (ring.length === 0) return 0;
  const centerLat = ring.reduce((s, p) => s + p.lat, 0) / ring.length;
  const mLat = 111320;
  const mLon = 111320 * Math.cos((centerLat * Math.PI) / 180);
  let area = 0;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += ring[i].lon * mLon * ring[j].lat * mLat;
    area -= ring[j].lon * mLon * ring[i].lat * mLat;
  }
  return Math.abs(area) / 2 / 10000;
}

/**
 * Returns true if the ring winds counter-clockwise (GeoJSON exterior winding).
 */
function isCounterClockwise(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length;
    sum += (ring[j].lon - ring[i].lon) * (ring[j].lat + ring[i].lat);
  }
  return sum < 0;
}

function ensureCCW(ring) {
  return isCounterClockwise(ring) ? ring : [...ring].reverse();
}

function direction(pi, pj, pk) {
  return (
    (pk.lon - pi.lon) * (pj.lat - pi.lat) -
    (pj.lon - pi.lon) * (pk.lat - pi.lat)
  );
}

function onSegment(pi, pj, pk) {
  return (
    Math.min(pi.lon, pj.lon) <= pk.lon &&
    pk.lon <= Math.max(pi.lon, pj.lon) &&
    Math.min(pi.lat, pj.lat) <= pk.lat &&
    pk.lat <= Math.max(pi.lat, pj.lat)
  );
}

function segmentsIntersect(p1, p2, p3, p4) {
  const d1 = direction(p3, p4, p1);
  const d2 = direction(p3, p4, p2);
  const d3 = direction(p1, p2, p3);
  const d4 = direction(p1, p2, p4);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
      ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  if (d1 === 0 && onSegment(p3, p4, p1)) return true;
  if (d2 === 0 && onSegment(p3, p4, p2)) return true;
  if (d3 === 0 && onSegment(p1, p2, p3)) return true;
  if (d4 === 0 && onSegment(p1, p2, p4)) return true;
  return false;
}

function isSelfIntersecting(ring) {
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segmentsIntersect(ring[i], ring[(i + 1) % n], ring[j], ring[(j + 1) % n])) return true;
    }
  }
  return false;
}

function getRingBBox(ring) {
  return {
    minLon: Math.min(...ring.map((p) => p.lon)),
    maxLon: Math.max(...ring.map((p) => p.lon)),
    minLat: Math.min(...ring.map((p) => p.lat)),
    maxLat: Math.max(...ring.map((p) => p.lat)),
  };
}

function bboxOverlaps(a, b) {
  return !(a.maxLon <= b.minLon || b.maxLon <= a.minLon || a.maxLat <= b.minLat || b.maxLat <= a.minLat);
}

function pointInPolygon(point, ring) {
  let inside = false;
  const n = ring.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = ring[i].lon, yi = ring[i].lat;
    const xj = ring[j].lon, yj = ring[j].lat;
    const intersect = yi > point.lat !== yj > point.lat &&
      point.lon < ((xj - xi) * (point.lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function polygonEdgesIntersect(ringA, ringB) {
  const nA = ringA.length;
  const nB = ringB.length;
  for (let i = 0; i < nA; i++) {
    for (let j = 0; j < nB; j++) {
      if (segmentsIntersect(ringA[i], ringA[(i + 1) % nA], ringB[j], ringB[(j + 1) % nB])) return true;
    }
  }
  return false;
}

function polygonContainedIn(inner, outer) {
  return inner.every((p) => pointInPolygon(p, outer));
}

function polygonsOverlap(ringA, ringB) {
  if (!bboxOverlaps(getRingBBox(ringA), getRingBBox(ringB))) return false;
  if (polygonEdgesIntersect(ringA, ringB)) return true;
  if (polygonContainedIn(ringA, ringB)) return true;
  if (polygonContainedIn(ringB, ringA)) return true;
  return false;
}

// ─── Polygon Generation ───────────────────────────────────────────────────────

function generateConvexPolygon(centerLon, centerLat, radiusLon, radiusLat, numVertices) {
  const angles = Array.from({ length: numVertices }, () => Math.random() * 2 * Math.PI).sort((a, b) => a - b);
  return angles.map((angle) => {
    const r = randomBetween(0.7, 1.0);
    return {
      lon: roundTo6(centerLon + r * radiusLon * Math.cos(angle)),
      lat: roundTo6(centerLat + r * radiusLat * Math.sin(angle)),
    };
  });
}

function scalePolygon(ring, scale) {
  const cLon = ring.reduce((s, p) => s + p.lon, 0) / ring.length;
  const cLat = ring.reduce((s, p) => s + p.lat, 0) / ring.length;
  return ring.map((p) => ({
    lon: roundTo6(cLon + (p.lon - cLon) * scale),
    lat: roundTo6(cLat + (p.lat - cLat) * scale),
  }));
}

function clampRingToBBox(ring, bbox) {
  return ring.map((p) => ({
    lon: roundTo6(Math.max(bbox.minLon, Math.min(bbox.maxLon, p.lon))),
    lat: roundTo6(Math.max(bbox.minLat, Math.min(bbox.maxLat, p.lat))),
  }));
}

function tryGeneratePolygon(params, existingPolygons) {
  const bbox = { minLon: params.minLon, maxLon: params.maxLon, minLat: params.minLat, maxLat: params.maxLat };
  const centerLat = (bbox.minLat + bbox.maxLat) / 2;
  const targetAreaDeg = hectaresToDegreesSq(randomBetween(params.minAreaHectares, params.maxAreaHectares), centerLat);
  const targetRadius = Math.sqrt(targetAreaDeg / Math.PI);
  const radiusLon = targetRadius;
  const radiusLat = targetRadius;
  const marginLon = radiusLon * 1.2;
  const marginLat = radiusLat * 1.2;
  const bboxWidthLon = bbox.maxLon - bbox.minLon;
  const bboxHeightLat = bbox.maxLat - bbox.minLat;
  if (2 * marginLon >= bboxWidthLon || 2 * marginLat >= bboxHeightLat) return null;
  const numVertices = randomIntBetween(params.minVertices, params.maxVertices);

  for (let attempt = 0; attempt < 50; attempt++) {
    const centerLon = randomBetween(bbox.minLon + marginLon, bbox.maxLon - marginLon);
    const cLat = randomBetween(bbox.minLat + marginLat, bbox.maxLat - marginLat);
    let ring = generateConvexPolygon(centerLon, cLat, radiusLon, radiusLat, numVertices);
    ring = clampRingToBBox(ring, bbox);
    let area = polygonAreaHectares(ring);
    if (area <= 0) continue;
    if (area < params.minAreaHectares) {
      ring = scalePolygon(ring, Math.sqrt(params.minAreaHectares / area) * 0.95);
      ring = clampRingToBBox(ring, bbox);
      area = polygonAreaHectares(ring);
    } else if (area > params.maxAreaHectares) {
      ring = scalePolygon(ring, Math.sqrt(params.maxAreaHectares / area) * 0.95);
      ring = clampRingToBBox(ring, bbox);
      area = polygonAreaHectares(ring);
    }
    if (area < params.minAreaHectares || area > params.maxAreaHectares) continue;
    if (isSelfIntersecting(ring)) continue;
    ring = ensureCCW(ring);
    if (existingPolygons.some((existing) => polygonsOverlap(ring, existing))) continue;
    return ring;
  }
  return null;
}

function generateGeoJSON(params) {
  const features = [];
  const placedRings = [];
  const maxGlobalAttempts = params.polygonCount * 10;
  let globalAttempts = 0;

  process.stdout.write("Generating polygons");
  const dotInterval = setInterval(() => process.stdout.write("."), 300);

  while (features.length < params.polygonCount && globalAttempts < maxGlobalAttempts) {
    globalAttempts++;
    const ring = tryGeneratePolygon(params, placedRings);
    if (!ring) continue;
    const closedRing = [...ring.map((p) => [p.lon, p.lat]), [ring[0].lon, ring[0].lat]];
    features.push({
      type: "Feature",
      geometry: { type: "Polygon", coordinates: [closedRing] },
      properties: {
        id: features.length + 1,
        area_hectares: roundTo6(polygonAreaHectares(ring)),
        vertex_count: ring.length,
      },
    });
    placedRings.push(ring);
  }

  clearInterval(dotInterval);
  process.stdout.write("\n");

  return {
    type: "FeatureCollection",
    features,
  };
}

// ─── CLI Prompts ──────────────────────────────────────────────────────────────

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

function ask(question, defaultValue, validator) {
  return new Promise((resolve) => {
    const hint = defaultValue !== undefined ? ` [default: ${defaultValue}]` : "";
    rl.question(`${question}${hint}: `, (answer) => {
      const val = answer.trim() === "" && defaultValue !== undefined ? String(defaultValue) : answer.trim();
      if (validator) {
        const error = validator(val);
        if (error) {
          console.error(`  Error: ${error}`);
          resolve(ask(question, defaultValue, validator));
          return;
        }
      }
      resolve(val);
    });
  });
}

function validateFloat(min, max, name) {
  return (val) => {
    const n = parseFloat(val);
    if (isNaN(n)) return `${name} must be a number`;
    if (min !== undefined && n < min) return `${name} must be >= ${min}`;
    if (max !== undefined && n > max) return `${name} must be <= ${max}`;
    return null;
  };
}

function validateInt(min, max, name) {
  return (val) => {
    const n = parseInt(val, 10);
    if (isNaN(n) || !Number.isInteger(parseFloat(val))) return `${name} must be a whole number`;
    if (min !== undefined && n < min) return `${name} must be >= ${min}`;
    if (max !== undefined && n > max) return `${name} must be <= ${max}`;
    return null;
  };
}

async function main() {
  console.log("\n=== GeoJSON Polygon Generator ===\n");
  console.log("Press Enter to accept default values.\n");

  // Bounding box
  console.log("--- Bounding Box ---");
  const minLat = parseFloat(await ask("Min latitude (-90 to 90)", 37.7, validateFloat(-90, 90, "Min latitude")));
  const maxLat = parseFloat(await ask("Max latitude (-90 to 90)", 37.8, (val) => {
    const err = validateFloat(minLat + 0.0001, 90, "Max latitude")(val);
    return err || (parseFloat(val) <= minLat ? "Max latitude must be greater than Min latitude" : null);
  }));
  const minLon = parseFloat(await ask("Min longitude (-180 to 180)", -122.5, validateFloat(-180, 180, "Min longitude")));
  const maxLon = parseFloat(await ask("Max longitude (-180 to 180)", -122.4, (val) => {
    const err = validateFloat(-180, 180, "Max longitude")(val);
    return err || (parseFloat(val) <= minLon ? "Max longitude must be greater than Min longitude" : null);
  }));

  // Polygon settings
  console.log("\n--- Polygon Settings ---");
  const polygonCount = parseInt(await ask("Number of polygons (1–500)", 50, validateInt(1, 500, "Polygon count")), 10);
  const minVertices = parseInt(await ask("Min vertices per polygon (3–10)", 3, validateInt(3, 10, "Min vertices")), 10);
  const maxVertices = parseInt(await ask("Max vertices per polygon (3–10)", 6, (val) => {
    const err = validateInt(minVertices, 10, "Max vertices")(val);
    return err || (parseInt(val, 10) < minVertices ? `Max vertices must be >= min vertices (${minVertices})` : null);
  }), 10);

  // Area settings
  console.log("\n--- Area Constraints (hectares) ---");
  const minAreaHectares = parseFloat(await ask("Min polygon area in hectares", 1, validateFloat(0.001, undefined, "Min area")));
  const maxAreaHectares = parseFloat(await ask("Max polygon area in hectares", 10, (val) => {
    const err = validateFloat(minAreaHectares, undefined, "Max area")(val);
    return err || (parseFloat(val) < minAreaHectares ? `Max area must be >= min area (${minAreaHectares})` : null);
  }));

  // Output file
  console.log("\n--- Output ---");
  const defaultFilename = `polygons_${Date.now()}.geojson`;
  const outputFile = await ask("Output filename", defaultFilename);

  rl.close();

  const params = { minLat, maxLat, minLon, maxLon, polygonCount, minVertices, maxVertices, minAreaHectares, maxAreaHectares };

  console.log("\nStarting generation...");
  const geojson = generateGeoJSON(params);
  const generated = geojson.features.length;

  const outputPath = path.resolve(process.cwd(), outputFile);
  fs.writeFileSync(outputPath, JSON.stringify(geojson, null, 2), "utf8");

  console.log(`\nDone!`);
  console.log(`  Polygons generated : ${generated} / ${polygonCount}`);
  if (generated < polygonCount) {
    console.log(`  Note: Could only place ${generated} polygons — bounding box may be too small for all polygons at the requested area sizes.`);
  }
  console.log(`  Output file        : ${outputPath}`);
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
