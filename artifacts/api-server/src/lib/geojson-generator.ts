interface Point {
  lon: number;
  lat: number;
}

interface BBox {
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
}

interface GeneratorParams {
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

interface GeoJSONPolygon {
  type: "Feature";
  geometry: {
    type: "Polygon";
    coordinates: [number, number][][];
  };
  properties: Record<string, unknown>;
}

interface GeoJSONFeatureCollection {
  type: "FeatureCollection";
  features: GeoJSONPolygon[];
}

function roundTo6(n: number): number {
  return Math.round(n * 1_000_000) / 1_000_000;
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function randomIntBetween(min: number, max: number): number {
  return Math.floor(randomBetween(min, max + 1));
}

/**
 * Convert hectares to approximate degrees² area.
 * 1 hectare = 10000 m²
 * 1 degree lat ≈ 111320 m
 * 1 degree lon ≈ 111320 * cos(lat) m
 * So 1 degree² ≈ 111320² * cos(lat) m² ≈ 111320² * cos(lat) / 10000 ha
 */
function hectaresToDegreesSq(hectares: number, latDeg: number): number {
  const metersPerDegreeLat = 111320;
  const metersPerDegreeLon = 111320 * Math.cos((latDeg * Math.PI) / 180);
  const sqMetersPerDegreeSq = metersPerDegreeLat * metersPerDegreeLon;
  const sqMetersPerHectare = 10000;
  return (hectares * sqMetersPerHectare) / sqMetersPerDegreeSq;
}

/**
 * Compute polygon area in degrees² using the shoelace formula.
 */
function polygonAreaDegSq(ring: Point[]): number {
  let area = 0;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += ring[i].lon * ring[j].lat;
    area -= ring[j].lon * ring[i].lat;
  }
  return Math.abs(area) / 2;
}

/**
 * Compute polygon area in hectares
 */
function polygonAreaHectares(ring: Point[]): number {
  if (ring.length === 0) return 0;
  const centerLat = ring.reduce((s, p) => s + p.lat, 0) / ring.length;
  const metersPerDegreeLat = 111320;
  const metersPerDegreeLon = 111320 * Math.cos((centerLat * Math.PI) / 180);
  let area = 0;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area +=
      ring[i].lon * metersPerDegreeLon * ring[j].lat * metersPerDegreeLat;
    area -=
      ring[j].lon * metersPerDegreeLon * ring[i].lat * metersPerDegreeLat;
  }
  return Math.abs(area) / 2 / 10000;
}

/**
 * Check if polygon ring has counter-clockwise (CCW) winding.
 * GeoJSON spec requires exterior ring to be CCW (right-hand rule).
 */
function isCounterClockwise(ring: Point[]): boolean {
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length;
    sum += (ring[j].lon - ring[i].lon) * (ring[j].lat + ring[i].lat);
  }
  return sum < 0;
}

/**
 * Ensure ring is CCW (GeoJSON exterior ring winding order)
 */
function ensureCCW(ring: Point[]): Point[] {
  if (!isCounterClockwise(ring)) {
    return [...ring].reverse();
  }
  return ring;
}

/**
 * Check if two line segments (p1->p2 and p3->p4) intersect (excluding shared endpoints)
 */
function segmentsIntersect(
  p1: Point,
  p2: Point,
  p3: Point,
  p4: Point
): boolean {
  const d1 = direction(p3, p4, p1);
  const d2 = direction(p3, p4, p2);
  const d3 = direction(p1, p2, p3);
  const d4 = direction(p1, p2, p4);

  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
      ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
    return true;
  }

  if (d1 === 0 && onSegment(p3, p4, p1)) return true;
  if (d2 === 0 && onSegment(p3, p4, p2)) return true;
  if (d3 === 0 && onSegment(p1, p2, p3)) return true;
  if (d4 === 0 && onSegment(p1, p2, p4)) return true;

  return false;
}

function direction(pi: Point, pj: Point, pk: Point): number {
  return (
    (pk.lon - pi.lon) * (pj.lat - pi.lat) -
    (pj.lon - pi.lon) * (pk.lat - pi.lat)
  );
}

function onSegment(pi: Point, pj: Point, pk: Point): boolean {
  return (
    Math.min(pi.lon, pj.lon) <= pk.lon &&
    pk.lon <= Math.max(pi.lon, pj.lon) &&
    Math.min(pi.lat, pj.lat) <= pk.lat &&
    pk.lat <= Math.max(pi.lat, pj.lat)
  );
}

/**
 * Check if a polygon ring self-intersects.
 * Tests all pairs of non-adjacent edges.
 */
function isSelfIntersecting(ring: Point[]): boolean {
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      // Skip adjacent edges (including wrap-around)
      if (i === 0 && j === n - 1) continue;
      if (
        segmentsIntersect(ring[i], ring[(i + 1) % n], ring[j], ring[(j + 1) % n])
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Get bounding box of a polygon ring
 */
function getRingBBox(ring: Point[]): BBox {
  return {
    minLon: Math.min(...ring.map((p) => p.lon)),
    maxLon: Math.max(...ring.map((p) => p.lon)),
    minLat: Math.min(...ring.map((p) => p.lat)),
    maxLat: Math.max(...ring.map((p) => p.lat)),
  };
}

/**
 * Check if two bounding boxes overlap (quick rejection test)
 */
function bboxOverlaps(a: BBox, b: BBox): boolean {
  return !(
    a.maxLon <= b.minLon ||
    b.maxLon <= a.minLon ||
    a.maxLat <= b.minLat ||
    b.maxLat <= a.minLat
  );
}

/**
 * Cross product of vectors (b-a) and (c-a)
 */
function cross(a: Point, b: Point, c: Point): number {
  return (b.lon - a.lon) * (c.lat - a.lat) - (b.lat - a.lat) * (c.lon - a.lon);
}

/**
 * Check if point is inside polygon ring using ray casting.
 */
function pointInPolygon(point: Point, ring: Point[]): boolean {
  let inside = false;
  const n = ring.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = ring[i].lon,
      yi = ring[i].lat;
    const xj = ring[j].lon,
      yj = ring[j].lat;
    const intersect =
      yi > point.lat !== yj > point.lat &&
      point.lon < ((xj - xi) * (point.lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Check if any edge of polygon B intersects with any edge of polygon A.
 */
function polygonEdgesIntersect(ringA: Point[], ringB: Point[]): boolean {
  const nA = ringA.length;
  const nB = ringB.length;
  for (let i = 0; i < nA; i++) {
    for (let j = 0; j < nB; j++) {
      if (
        segmentsIntersect(
          ringA[i],
          ringA[(i + 1) % nA],
          ringB[j],
          ringB[(j + 1) % nB]
        )
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Check if polygon B is entirely inside polygon A (containment check)
 */
function polygonContainedIn(inner: Point[], outer: Point[]): boolean {
  return inner.every((p) => pointInPolygon(p, outer));
}

/**
 * Check if two polygon rings overlap (intersect, one contains the other, etc.)
 */
function polygonsOverlap(ringA: Point[], ringB: Point[]): boolean {
  if (!bboxOverlaps(getRingBBox(ringA), getRingBBox(ringB))) return false;

  // Check edge intersections
  if (polygonEdgesIntersect(ringA, ringB)) return true;

  // Check containment (one polygon fully inside the other)
  if (polygonContainedIn(ringA, ringB)) return true;
  if (polygonContainedIn(ringB, ringA)) return true;

  return false;
}

/**
 * Generate a convex polygon ring around a center point.
 * Uses random angles in [0, 2π) sorted ascending to ensure convexity.
 */
function generateConvexPolygon(
  centerLon: number,
  centerLat: number,
  radiusLon: number,
  radiusLat: number,
  numVertices: number
): Point[] {
  // Generate random angles and sort them
  const angles: number[] = [];
  for (let i = 0; i < numVertices; i++) {
    angles.push(Math.random() * 2 * Math.PI);
  }
  angles.sort((a, b) => a - b);

  // Create points using the sorted angles with slight radius variation for realism
  const ring: Point[] = angles.map((angle) => {
    const r = randomBetween(0.7, 1.0);
    return {
      lon: roundTo6(centerLon + r * radiusLon * Math.cos(angle)),
      lat: roundTo6(centerLat + r * radiusLat * Math.sin(angle)),
    };
  });

  return ring;
}

/**
 * Scale a polygon ring from its centroid by a scale factor.
 */
function scalePolygon(ring: Point[], scale: number): Point[] {
  const centerLon = ring.reduce((s, p) => s + p.lon, 0) / ring.length;
  const centerLat = ring.reduce((s, p) => s + p.lat, 0) / ring.length;
  return ring.map((p) => ({
    lon: roundTo6(centerLon + (p.lon - centerLon) * scale),
    lat: roundTo6(centerLat + (p.lat - centerLat) * scale),
  }));
}

/**
 * Clamp polygon ring to the bounding box
 */
function clampRingToBBox(ring: Point[], bbox: BBox): Point[] {
  return ring.map((p) => ({
    lon: roundTo6(Math.max(bbox.minLon, Math.min(bbox.maxLon, p.lon))),
    lat: roundTo6(Math.max(bbox.minLat, Math.min(bbox.maxLat, p.lat))),
  }));
}

/**
 * Try to generate a single valid polygon given the constraints and existing polygons.
 */
function tryGeneratePolygon(
  params: GeneratorParams,
  existingPolygons: Point[][]
): Point[] | null {
  const MAX_ATTEMPTS = 50;

  const bbox: BBox = {
    minLon: params.minLon,
    maxLon: params.maxLon,
    minLat: params.minLat,
    maxLat: params.maxLat,
  };

  const bboxWidthLon = bbox.maxLon - bbox.minLon;
  const bboxHeightLat = bbox.maxLat - bbox.minLat;
  const centerLat = (bbox.minLat + bbox.maxLat) / 2;

  // Compute target area in degrees²
  const targetAreaDeg = hectaresToDegreesSq(
    randomBetween(params.minAreaHectares, params.maxAreaHectares),
    centerLat
  );

  // Estimate radius from target area: area ≈ π * r²
  const targetRadius = Math.sqrt(targetAreaDeg / Math.PI);

  // We'll use slightly different aspect ratios for lon vs lat to avoid confusing
  // with lat/lon degree distortion. We already account for that in hectaresToDegreesSq.
  const radiusLon = targetRadius;
  const radiusLat = targetRadius;

  // Keep the polygon fully inside the bbox by constraining center
  const marginLon = radiusLon * 1.2;
  const marginLat = radiusLat * 1.2;

  if (
    2 * marginLon >= bboxWidthLon ||
    2 * marginLat >= bboxHeightLat
  ) {
    // Polygon too big for bounding box, try with min area
    return null;
  }

  const numVertices = randomIntBetween(params.minVertices, params.maxVertices);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const centerLon = randomBetween(
      bbox.minLon + marginLon,
      bbox.maxLon - marginLon
    );
    const centerLat = randomBetween(
      bbox.minLat + marginLat,
      bbox.maxLat - marginLat
    );

    let ring = generateConvexPolygon(
      centerLon,
      centerLat,
      radiusLon,
      radiusLat,
      numVertices
    );

    // Clamp to bbox
    ring = clampRingToBBox(ring, bbox);

    // Check area after clamping - scale to meet area requirements
    let area = polygonAreaHectares(ring);
    if (area <= 0) continue;

    if (area < params.minAreaHectares) {
      const scaleFactor = Math.sqrt(params.minAreaHectares / area) * 0.95;
      ring = scalePolygon(ring, scaleFactor);
      ring = clampRingToBBox(ring, bbox);
      area = polygonAreaHectares(ring);
    } else if (area > params.maxAreaHectares) {
      const scaleFactor = Math.sqrt(params.maxAreaHectares / area) * 0.95;
      ring = scalePolygon(ring, scaleFactor);
      ring = clampRingToBBox(ring, bbox);
      area = polygonAreaHectares(ring);
    }

    if (area < params.minAreaHectares || area > params.maxAreaHectares) continue;

    // Check self-intersection
    if (isSelfIntersecting(ring)) continue;

    // Ensure CCW winding order (GeoJSON exterior ring)
    ring = ensureCCW(ring);

    // Check against all existing polygons
    const overlapsExisting = existingPolygons.some((existing) =>
      polygonsOverlap(ring, existing)
    );

    if (!overlapsExisting) {
      return ring;
    }
  }

  return null;
}

/**
 * Main generator function.
 */
export function generateGeoJSON(params: GeneratorParams): {
  geojson: GeoJSONFeatureCollection;
  generatedCount: number;
  requestedCount: number;
} {
  const features: GeoJSONPolygon[] = [];
  const placedRings: Point[][] = [];

  const MAX_GLOBAL_ATTEMPTS = params.polygonCount * 10;
  let globalAttempts = 0;

  while (
    features.length < params.polygonCount &&
    globalAttempts < MAX_GLOBAL_ATTEMPTS
  ) {
    globalAttempts++;

    const ring = tryGeneratePolygon(params, placedRings);
    if (ring === null) continue;

    // Close the ring (first == last)
    const closedRing: [number, number][] = [
      ...ring.map((p) => [p.lon, p.lat] as [number, number]),
      [ring[0].lon, ring[0].lat],
    ];

    features.push({
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [closedRing],
      },
      properties: {
        id: features.length + 1,
        area_hectares: roundTo6(polygonAreaHectares(ring)),
        vertex_count: ring.length,
      },
    });

    placedRings.push(ring);
  }

  return {
    geojson: {
      type: "FeatureCollection",
      features,
    },
    generatedCount: features.length,
    requestedCount: params.polygonCount,
  };
}
