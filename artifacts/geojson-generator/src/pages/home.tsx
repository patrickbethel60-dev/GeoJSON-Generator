import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useGenerateGeoJSON } from "@workspace/api-client-react";
import type { GenerateGeoJSONResponse } from "@workspace/api-client-react";
import { Download, AlertCircle, FileJson, Loader2, Map } from "lucide-react";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import MapPreview from "@/components/MapPreview";

const formSchema = z
  .object({
    minLat: z.coerce.number().min(-90).max(90),
    maxLat: z.coerce.number().min(-90).max(90),
    minLon: z.coerce.number().min(-180).max(180),
    maxLon: z.coerce.number().min(-180).max(180),
    polygonCount: z.coerce.number().int().min(1).max(500),
    minVertices: z.coerce.number().int().min(3).max(10),
    maxVertices: z.coerce.number().int().min(3).max(10),
    minAreaHectares: z.coerce.number().min(0.001),
    maxAreaHectares: z.coerce.number().min(0.001),
  })
  .refine((data) => data.minLat < data.maxLat, {
    message: "Must be less than Max Lat",
    path: ["minLat"],
  })
  .refine((data) => data.minLon < data.maxLon, {
    message: "Must be less than Max Lon",
    path: ["minLon"],
  })
  .refine((data) => data.minVertices <= data.maxVertices, {
    message: "Must be <= Max Vertices",
    path: ["minVertices"],
  })
  .refine((data) => data.minAreaHectares <= data.maxAreaHectares, {
    message: "Must be <= Max Area",
    path: ["minAreaHectares"],
  });

type FormValues = z.infer<typeof formSchema>;

interface GeoJSONFeatureCollection {
  type: string;
  features: Array<{
    type: string;
    geometry: { type: string; coordinates: number[][][] };
    properties: Record<string, unknown>;
  }>;
}

export default function Home() {
  const [result, setResult] = useState<GenerateGeoJSONResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      minLat: 43.72,
      maxLat: 43.755,
      minLon: 7.39,
      maxLon: 7.445,
      polygonCount: 20,
      minVertices: 3,
      maxVertices: 7,
      minAreaHectares: 0.5,
      maxAreaHectares: 3,
    },
  });

  // Watch bbox fields for live map updates
  const [minLat, maxLat, minLon, maxLon] = useWatch({
    control: form.control,
    name: ["minLat", "maxLat", "minLon", "maxLon"],
  });

  const generateGeoJSON = useGenerateGeoJSON();

  const onSubmit = (data: FormValues) => {
    setApiError(null);
    setResult(null);
    generateGeoJSON.mutate(
      { data },
      {
        onSuccess: (res) => setResult(res),
        onError: (err: unknown) => {
          const message =
            err &&
            typeof err === "object" &&
            "error" in err &&
            err.error &&
            typeof err.error === "object" &&
            "error" in err.error
              ? String((err.error as Record<string, unknown>).error)
              : "An unknown error occurred during generation.";
          setApiError(message);
        },
      }
    );
  };

  const handleDownload = () => {
    if (!result?.geojson) return;
    const blob = new Blob([JSON.stringify(result.geojson, null, 2)], {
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
  };

  const geojsonForMap =
    result?.geojson && typeof result.geojson === "object"
      ? (result.geojson as unknown as GeoJSONFeatureCollection)
      : null;

  let previewFeatures: unknown[] = [];
  if (geojsonForMap && Array.isArray(geojsonForMap.features)) {
    previewFeatures = geojsonForMap.features.slice(0, 3);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="flex items-center gap-3 max-w-screen-xl mx-auto">
          <div className="bg-blue-50 p-2 rounded-md">
            <Map className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              GeoJSON Generator
            </h1>
            <p className="text-sm text-slate-500">
              Procedural mock polygon generation for spatial testing
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-screen-xl mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT — Parameters Form */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="bg-white border-slate-200 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-slate-800">Parameters</CardTitle>
              <CardDescription className="text-xs">
                The map updates live as you type coordinates.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  {/* Bounding Box */}
                  <div className="space-y-3">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                      Bounding Box
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={form.control}
                        name="minLat"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs text-slate-600">Min Lat</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.000001"
                                className="text-sm h-8"
                                data-testid="input-minLat"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage className="text-[10px]" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="maxLat"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs text-slate-600">Max Lat</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.000001"
                                className="text-sm h-8"
                                data-testid="input-maxLat"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage className="text-[10px]" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="minLon"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs text-slate-600">Min Lon</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.000001"
                                className="text-sm h-8"
                                data-testid="input-minLon"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage className="text-[10px]" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="maxLon"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs text-slate-600">Max Lon</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.000001"
                                className="text-sm h-8"
                                data-testid="input-maxLon"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage className="text-[10px]" />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <Separator />

                  {/* Quantity */}
                  <div className="space-y-3">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                      Quantity &amp; Complexity
                    </p>
                    <FormField
                      control={form.control}
                      name="polygonCount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-slate-600">Polygon Count</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="1"
                              className="text-sm h-8"
                              data-testid="input-polygonCount"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage className="text-[10px]" />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={form.control}
                        name="minVertices"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs text-slate-600">Min Vertices</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="1"
                                className="text-sm h-8"
                                data-testid="input-minVertices"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage className="text-[10px]" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="maxVertices"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs text-slate-600">Max Vertices</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="1"
                                className="text-sm h-8"
                                data-testid="input-maxVertices"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage className="text-[10px]" />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <Separator />

                  {/* Area */}
                  <div className="space-y-3">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                      Area per Polygon (Hectares)
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={form.control}
                        name="minAreaHectares"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs text-slate-600">Min Area</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                className="text-sm h-8"
                                data-testid="input-minAreaHectares"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage className="text-[10px]" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="maxAreaHectares"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs text-slate-600">Max Area</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                className="text-sm h-8"
                                data-testid="input-maxAreaHectares"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage className="text-[10px]" />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={generateGeoJSON.isPending}
                    data-testid="button-submit"
                  >
                    {generateGeoJSON.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      "Generate GeoJSON"
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT — Map + Results */}
        <div className="lg:col-span-8 space-y-4">
          {/* Map — always visible */}
          <Card className="bg-white border-slate-200 shadow-sm overflow-hidden">
            <CardHeader className="py-3 px-4 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-slate-700">
                  Map Preview
                </CardTitle>
                {result && (
                  <span className="text-xs bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full" data-testid="text-generated-count">
                    {result.generatedCount} polygons generated
                  </span>
                )}
                {generateGeoJSON.isPending && (
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Loader2 className="h-3 w-3 animate-spin" /> Generating...
                  </span>
                )}
              </div>
            </CardHeader>
            <div className="h-[420px]">
              <MapPreview
                minLat={Number(minLat)}
                maxLat={Number(maxLat)}
                minLon={Number(minLon)}
                maxLon={Number(maxLon)}
                geojson={geojsonForMap}
              />
            </div>
          </Card>

          {/* Errors */}
          {apiError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Generation Failed</AlertTitle>
              <AlertDescription data-testid="text-error">{apiError}</AlertDescription>
            </Alert>
          )}

          {/* Results */}
          {result && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
              {result.generatedCount < result.requestedCount && (
                <Alert className="border-amber-300 bg-amber-50 text-amber-800">
                  <AlertCircle className="h-4 w-4 !text-amber-500" />
                  <AlertTitle>Partial Generation</AlertTitle>
                  <AlertDescription data-testid="text-warning">
                    Only {result.generatedCount} of {result.requestedCount} polygons could be placed.
                    Try reducing the count, decreasing area sizes, or using a larger bounding box.
                  </AlertDescription>
                </Alert>
              )}

              <Card className="bg-white border-slate-200 shadow-sm">
                <CardContent className="pt-4 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <div>
                      <span className="font-medium text-slate-700">
                        {result.generatedCount}
                      </span>
                      <span className="text-slate-400"> / {result.requestedCount} polygons</span>
                    </div>
                  </div>
                  <Button
                    size="default"
                    className="w-full"
                    onClick={handleDownload}
                    data-testid="button-download"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download .geojson
                  </Button>
                </CardContent>
              </Card>

              <Card className="bg-white border-slate-200 shadow-sm">
                <CardHeader className="py-3 px-4 border-b border-slate-100">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-slate-700 flex items-center gap-2">
                      <FileJson className="w-4 h-4" />
                      JSON Preview
                    </CardTitle>
                    <span
                      className="text-xs text-slate-400"
                      data-testid="text-preview-note"
                    >
                      First {previewFeatures.length} of {result.generatedCount} features
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="bg-slate-950 rounded-b-lg overflow-x-auto max-h-64">
                    <pre
                      className="text-xs font-mono text-slate-200 p-4"
                      data-testid="text-preview-json"
                    >
                      {JSON.stringify(
                        { type: "FeatureCollection", features: previewFeatures },
                        null,
                        2
                      )}
                    </pre>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
