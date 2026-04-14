import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useGenerateGeoJSON } from "@workspace/api-client-react";
import type { GenerateGeoJSONResponse } from "@workspace/api-client-react";
import { Map, Download, AlertCircle, FileJson, Loader2 } from "lucide-react";

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

const formSchema = z.object({
  minLat: z.coerce.number().min(-90).max(90),
  maxLat: z.coerce.number().min(-90).max(90),
  minLon: z.coerce.number().min(-180).max(180),
  maxLon: z.coerce.number().min(-180).max(180),
  polygonCount: z.coerce.number().int().min(1).max(500),
  minVertices: z.coerce.number().int().min(3).max(10),
  maxVertices: z.coerce.number().int().min(3).max(10),
  minAreaHectares: z.coerce.number().min(0),
  maxAreaHectares: z.coerce.number().min(0),
}).refine(data => data.minLat < data.maxLat, {
  message: "minLat must be less than maxLat",
  path: ["minLat"],
}).refine(data => data.minLon < data.maxLon, {
  message: "minLon must be less than maxLon",
  path: ["minLon"],
}).refine(data => data.minVertices <= data.maxVertices, {
  message: "minVertices must be <= maxVertices",
  path: ["minVertices"],
}).refine(data => data.minAreaHectares <= data.maxAreaHectares, {
  message: "minAreaHectares must be <= maxAreaHectares",
  path: ["minAreaHectares"],
});

type FormValues = z.infer<typeof formSchema>;

export default function Home() {
  const [result, setResult] = useState<GenerateGeoJSONResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      minLat: 37.7,
      maxLat: 37.8,
      minLon: -122.5,
      maxLon: -122.4,
      polygonCount: 50,
      minVertices: 3,
      maxVertices: 6,
      minAreaHectares: 1,
      maxAreaHectares: 10,
    },
  });

  const generateGeoJSON = useGenerateGeoJSON();

  const onSubmit = (data: FormValues) => {
    setApiError(null);
    setResult(null);
    
    generateGeoJSON.mutate({ data }, {
      onSuccess: (res) => {
        setResult(res);
      },
      onError: (err) => {
        setApiError(err.error?.error || "An unknown error occurred during generation.");
      }
    });
  };

  const handleDownload = () => {
    if (!result?.geojson) return;
    
    const blob = new Blob([JSON.stringify(result.geojson, null, 2)], { type: "application/geo+json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mock-polygons-${Date.now()}.geojson`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Safe preview extraction
  let previewFeatures = [];
  try {
    if (result?.geojson && typeof result.geojson === 'object' && 'features' in result.geojson && Array.isArray(result.geojson.features)) {
      previewFeatures = result.geojson.features.slice(0, 3);
    }
  } catch (e) {
    // Ignore
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <div className="flex items-center gap-3 mb-8">
        <div className="bg-primary/10 p-2 rounded-md">
          <Map className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">GeoJSON Generator</h1>
          <p className="text-muted-foreground">Procedural mock polygon generation for spatial testing.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN - FORM */}
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Parameters</CardTitle>
              <CardDescription>Configure constraints for the generated polygons.</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium text-foreground bg-muted/50 p-2 rounded-sm uppercase tracking-wider">Bounding Box</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="minLat"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Min Lat</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.000001" {...field} data-testid="input-minLat" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="maxLat"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Max Lat</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.000001" {...field} data-testid="input-maxLat" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="minLon"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Min Lon</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.000001" {...field} data-testid="input-minLon" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="maxLon"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Max Lon</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.000001" {...field} data-testid="input-maxLon" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <h3 className="text-sm font-medium text-foreground bg-muted/50 p-2 rounded-sm uppercase tracking-wider">Quantity & Complexity</h3>
                    <FormField
                      control={form.control}
                      name="polygonCount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Polygon Count</FormLabel>
                          <FormControl>
                            <Input type="number" step="1" {...field} data-testid="input-polygonCount" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="minVertices"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Min Vertices</FormLabel>
                            <FormControl>
                              <Input type="number" step="1" {...field} data-testid="input-minVertices" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="maxVertices"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Max Vertices</FormLabel>
                            <FormControl>
                              <Input type="number" step="1" {...field} data-testid="input-maxVertices" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <h3 className="text-sm font-medium text-foreground bg-muted/50 p-2 rounded-sm uppercase tracking-wider">Area Constraints (Hectares)</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="minAreaHectares"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Min Area</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.1" {...field} data-testid="input-minAreaHectares" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="maxAreaHectares"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Max Area</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.1" {...field} data-testid="input-maxAreaHectares" />
                            </FormControl>
                            <FormMessage />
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

        {/* RIGHT COLUMN - RESULTS */}
        <div className="lg:col-span-8 space-y-6">
          {apiError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Generation Failed</AlertTitle>
              <AlertDescription data-testid="text-error">{apiError}</AlertDescription>
            </Alert>
          )}

          {!result && !apiError && !generateGeoJSON.isPending && (
            <Card className="h-[400px] flex flex-col items-center justify-center text-muted-foreground border-dashed bg-muted/30">
              <FileJson className="w-12 h-12 mb-4 opacity-20" />
              <p>Configure parameters and click Generate to see results here.</p>
            </Card>
          )}

          {generateGeoJSON.isPending && (
            <Card className="h-[400px] flex flex-col items-center justify-center border-dashed">
              <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground">Running spatial algorithms...</p>
            </Card>
          )}

          {result && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">Generation Complete</CardTitle>
                  <CardDescription>
                    Successfully generated GeoJSON FeatureCollection.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-muted rounded-lg p-4">
                      <div className="text-sm text-muted-foreground mb-1">Generated</div>
                      <div className="text-3xl font-mono font-bold text-foreground" data-testid="text-generated-count">
                        {result.generatedCount}
                      </div>
                    </div>
                    <div className="bg-muted rounded-lg p-4">
                      <div className="text-sm text-muted-foreground mb-1">Requested</div>
                      <div className="text-3xl font-mono font-bold text-foreground" data-testid="text-requested-count">
                        {result.requestedCount}
                      </div>
                    </div>
                  </div>

                  {result.generatedCount < result.requestedCount && (
                    <Alert variant="default" className="border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-200">
                      <AlertCircle className="h-4 w-4 !text-amber-500" />
                      <AlertTitle>Partial Generation</AlertTitle>
                      <AlertDescription data-testid="text-warning">
                        Could only place {result.generatedCount} out of {result.requestedCount} requested polygons. The bounding box may be too small for the requested area constraints without overlapping.
                      </AlertDescription>
                    </Alert>
                  )}
                  
                  <Button 
                    size="lg" 
                    className="w-full text-base py-6"
                    onClick={handleDownload}
                    data-testid="button-download"
                  >
                    <Download className="mr-2 h-5 w-5" />
                    Download .geojson
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <FileJson className="w-4 h-4" />
                      Preview
                    </CardTitle>
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-md" data-testid="text-preview-note">
                      Showing {previewFeatures.length} of {result.generatedCount} features
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="bg-slate-950 text-slate-50 p-4 rounded-md overflow-x-auto">
                    <pre className="text-xs font-mono" data-testid="text-preview-json">
                      {JSON.stringify({
                        type: "FeatureCollection",
                        features: previewFeatures
                      }, null, 2)}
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
