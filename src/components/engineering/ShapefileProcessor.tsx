import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
// @ts-ignore
import * as shapefile from 'shapefile';

interface ShapefileProcessorProps {
  onShapefileLoad?: (features: any[]) => void;
}

export const ShapefileProcessor: React.FC<ShapefileProcessorProps> = ({
  onShapefileLoad
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [loadedFeatures, setLoadedFeatures] = useState<any[]>([]);

  const processShapefile = async (files: File[]) => {
    try {
      setIsProcessing(true);
      setUploadProgress(0);

      // Find required shapefile components
      const shpFile = files.find(f => f.name.toLowerCase().endsWith('.shp'));
      const dbfFile = files.find(f => f.name.toLowerCase().endsWith('.dbf'));
      const shxFile = files.find(f => f.name.toLowerCase().endsWith('.shx'));

      if (!shpFile) {
        toast.error('No .shp file found. Please upload a complete shapefile.');
        return;
      }

      setUploadProgress(25);

      // Convert files to ArrayBuffer
      const shpBuffer = await shpFile.arrayBuffer();
      const dbfBuffer = dbfFile ? await dbfFile.arrayBuffer() : undefined;

      setUploadProgress(50);

      // Parse shapefile
      const features: any[] = [];
      const source = await shapefile.open(shpBuffer, dbfBuffer);
      
      let result = await source.read();
      while (!result.done) {
        if (result.value) {
          features.push(result.value);
        }
        result = await source.read();
        setUploadProgress(50 + (features.length * 40 / 100)); // Estimate progress
      }

      setUploadProgress(100);
      setLoadedFeatures(features);
      onShapefileLoad?.(features);
      
      toast.success(`Loaded ${features.length} features from shapefile`);
    } catch (error) {
      console.error('Error processing shapefile:', error);
      toast.error('Error processing shapefile. Please check the file format.');
    } finally {
      setIsProcessing(false);
      setUploadProgress(0);
    }
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    processShapefile(acceptedFiles);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/octet-stream': ['.shp', '.dbf', '.shx', '.prj'],
      'application/x-shapefile': ['.shp']
    },
    multiple: true
  });

  const exportToShapefile = () => {
    // For now, show a placeholder message
    toast.info('Shapefile export functionality will be available soon');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Shapefile Integration</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            isDragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'
          }`}
        >
          <input {...getInputProps()} />
          {isDragActive ? (
            <p>Drop shapefile components here...</p>
          ) : (
            <div>
              <p>Drag & drop shapefile components (.shp, .dbf, .shx, .prj)</p>
              <p className="text-sm text-muted-foreground mt-2">
                Or click to select files
              </p>
            </div>
          )}
        </div>

        {isProcessing && (
          <div className="space-y-2">
            <p className="text-sm">Processing shapefile...</p>
            <Progress value={uploadProgress} />
          </div>
        )}

        {loadedFeatures.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">
              Loaded Features: {loadedFeatures.length}
            </p>
            <div className="max-h-32 overflow-y-auto bg-muted p-2 rounded text-xs">
              {loadedFeatures.slice(0, 5).map((feature, index) => (
                <div key={index} className="mb-1">
                  Type: {feature.geometry?.type} | Properties: {Object.keys(feature.properties || {}).join(', ')}
                </div>
              ))}
              {loadedFeatures.length > 5 && (
                <div>... and {loadedFeatures.length - 5} more</div>
              )}
            </div>
          </div>
        )}

        <Button onClick={exportToShapefile} className="w-full" variant="outline">
          Export to Shapefile (Coming Soon)
        </Button>
      </CardContent>
    </Card>
  );
};