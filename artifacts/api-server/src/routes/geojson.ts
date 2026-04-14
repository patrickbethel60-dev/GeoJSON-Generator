import { Router, type IRouter } from "express";
import { GenerateGeoJSONBody } from "@workspace/api-zod";
import { generateGeoJSON } from "../lib/geojson-generator";

const router: IRouter = Router();

router.post("/geojson/generate", async (req, res): Promise<void> => {
  const parsed = GenerateGeoJSONBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const {
    minLat,
    maxLat,
    minLon,
    maxLon,
    polygonCount,
    minVertices,
    maxVertices,
    minAreaHectares,
    maxAreaHectares,
  } = parsed.data;

  // Additional cross-field validation
  if (minLat >= maxLat) {
    res.status(400).json({ error: "minLat must be less than maxLat" });
    return;
  }

  if (minLon >= maxLon) {
    res.status(400).json({ error: "minLon must be less than maxLon" });
    return;
  }

  if (minVertices > maxVertices) {
    res
      .status(400)
      .json({ error: "minVertices must be <= maxVertices" });
    return;
  }

  if (minAreaHectares > maxAreaHectares) {
    res
      .status(400)
      .json({ error: "minAreaHectares must be <= maxAreaHectares" });
    return;
  }

  if (maxAreaHectares <= 0) {
    res.status(400).json({ error: "maxAreaHectares must be greater than 0" });
    return;
  }

  req.log.info({ polygonCount, minLat, maxLat, minLon, maxLon }, "Generating GeoJSON");

  const result = generateGeoJSON({
    minLat,
    maxLat,
    minLon,
    maxLon,
    polygonCount,
    minVertices,
    maxVertices,
    minAreaHectares,
    maxAreaHectares,
  });

  req.log.info(
    { generatedCount: result.generatedCount, requestedCount: result.requestedCount },
    "GeoJSON generation complete"
  );

  res.json(result);
});

export default router;
