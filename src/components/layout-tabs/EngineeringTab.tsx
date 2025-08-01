import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PostGISManager } from '../engineering/PostGISManager';
import { ShapefileProcessor } from '../engineering/ShapefileProcessor';
import { EngineeringRenderer } from '../engineering/EngineeringRenderer';
import { DXFExporter } from '../engineering/DXFExporter';

interface EngineeringTabProps {
  projectId: string;
  analysisData?: any;
  projectName?: string;
}

export const EngineeringTab: React.FC<EngineeringTabProps> = ({
  projectId,
  analysisData,
  projectName
}) => {
  const [geometryData, setGeometryData] = React.useState<any>(null);
  const [shapefileFeatures, setShapefileFeatures] = React.useState<any[]>([]);

  const handleGeometryUpdate = (geometry: any) => {
    setGeometryData(geometry);
  };

  const handleShapefileLoad = (features: any[]) => {
    setShapefileFeatures(features);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Engineer-Grade Visualization Tools</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Professional-grade tools for precise subdivision design, CAD export, 
            and geospatial analysis integration.
          </p>
        </CardContent>
      </Card>

      <Tabs defaultValue="rendering" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="rendering">Advanced Rendering</TabsTrigger>
          <TabsTrigger value="geometry">PostGIS Tools</TabsTrigger>
          <TabsTrigger value="shapefile">Shapefile Import</TabsTrigger>
          <TabsTrigger value="export">CAD Export</TabsTrigger>
        </TabsList>

        <TabsContent value="rendering" className="space-y-4">
          <EngineeringRenderer
            layoutData={analysisData}
            siteWidth={analysisData?.siteWidth || 800}
            siteHeight={analysisData?.siteHeight || 600}
            scale={0.8}
          />
        </TabsContent>

        <TabsContent value="geometry" className="space-y-4">
          <PostGISManager
            projectId={projectId}
            onGeometryUpdate={handleGeometryUpdate}
          />
          
          {geometryData && (
            <Card>
              <CardHeader>
                <CardTitle>Calculated Geometry</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="font-medium">Area:</p>
                    <p>{(geometryData.properties.area / 10000).toFixed(2)} hectares</p>
                  </div>
                  <div>
                    <p className="font-medium">Perimeter:</p>
                    <p>{geometryData.properties.perimeter.toFixed(2)} meters</p>
                  </div>
                  <div>
                    <p className="font-medium">Centroid:</p>
                    <p>{geometryData.properties.centroid.map((c: number) => c.toFixed(6)).join(', ')}</p>
                  </div>
                  <div>
                    <p className="font-medium">Bounding Box:</p>
                    <p>{geometryData.properties.bbox.map((b: number) => b.toFixed(2)).join(', ')}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="shapefile" className="space-y-4">
          <ShapefileProcessor onShapefileLoad={handleShapefileLoad} />
          
          {shapefileFeatures.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Shapefile Features Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold">{shapefileFeatures.length}</p>
                      <p className="text-sm text-muted-foreground">Total Features</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold">
                        {new Set(shapefileFeatures.map(f => f.geometry?.type)).size}
                      </p>
                      <p className="text-sm text-muted-foreground">Geometry Types</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold">
                        {shapefileFeatures.reduce((acc, f) => acc + Object.keys(f.properties || {}).length, 0)}
                      </p>
                      <p className="text-sm text-muted-foreground">Total Attributes</p>
                    </div>
                  </div>
                  
                  <div className="max-h-64 overflow-y-auto">
                    <h4 className="font-medium mb-2">Feature Types:</h4>
                    {Array.from(new Set(shapefileFeatures.map(f => f.geometry?.type))).map(type => (
                      <div key={type} className="flex justify-between py-1">
                        <span>{type}</span>
                        <span className="text-muted-foreground">
                          {shapefileFeatures.filter(f => f.geometry?.type === type).length}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="export" className="space-y-4">
          <DXFExporter
            layoutData={analysisData}
            projectName={projectName}
          />
          
          <Card>
            <CardHeader>
              <CardTitle>Export Compatibility</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium mb-2">CAD Software:</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• AutoCAD (DXF format)</li>
                    <li>• MicroStation</li>
                    <li>• SolidWorks</li>
                    <li>• Fusion 360</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium mb-2">GIS Software:</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• QGIS (Shapefile import)</li>
                    <li>• ArcGIS</li>
                    <li>• PostGIS integration</li>
                    <li>• MapInfo</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};