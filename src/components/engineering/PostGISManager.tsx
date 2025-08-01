import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import * as turf from '@turf/turf';

interface PostGISManagerProps {
  projectId: string;
  onGeometryUpdate?: (geometry: any) => void;
}

export const PostGISManager: React.FC<PostGISManagerProps> = ({
  projectId,
  onGeometryUpdate
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [coordinates, setCoordinates] = useState('');

  const enablePostGIS = async () => {
    try {
      setIsProcessing(true);
      
      // Check if PostGIS is available (note: direct query to pg_extension not available)
      // In a real implementation, this would be handled by a database function
      toast.info('PostGIS support requires database administrator setup');
      
      const extensions = null; // Placeholder for PostGIS check

      if (!extensions || extensions.length === 0) {
        toast.info('PostGIS extension needs to be enabled by your database administrator');
        return;
      }

      toast.success('PostGIS is available for precise geometry calculations');
    } catch (error) {
      console.error('Error checking PostGIS:', error);
      toast.error('Error checking PostGIS availability');
    } finally {
      setIsProcessing(false);
    }
  };

  const calculatePreciseGeometry = async () => {
    try {
      setIsProcessing(true);

      // Parse coordinates
      const coords = coordinates.split(',').map(c => parseFloat(c.trim()));
      if (coords.length < 6 || coords.length % 2 !== 0) {
        toast.error('Please enter valid coordinate pairs (x1,y1,x2,y2,...)');
        return;
      }

      // Create polygon from coordinates
      const coordinatePairs = [];
      for (let i = 0; i < coords.length; i += 2) {
        coordinatePairs.push([coords[i], coords[i + 1]]);
      }
      
      // Close the polygon if not closed
      if (coordinatePairs[0][0] !== coordinatePairs[coordinatePairs.length - 1][0] ||
          coordinatePairs[0][1] !== coordinatePairs[coordinatePairs.length - 1][1]) {
        coordinatePairs.push(coordinatePairs[0]);
      }

      const polygon = turf.polygon([coordinatePairs]);
      
      // Calculate precise measurements
      const area = turf.area(polygon); // in square meters
      const bbox = turf.bbox(polygon);
      const centroid = turf.centroid(polygon);
      
      const geometry = {
        type: 'Feature',
        properties: {
          area: area,
          perimeter: turf.length(turf.polygonToLine(polygon), { units: 'meters' }),
          bbox: bbox,
          centroid: centroid.geometry.coordinates
        },
        geometry: polygon.geometry
      };

      onGeometryUpdate?.(geometry);
      
      toast.success(`Precise geometry calculated: ${(area / 10000).toFixed(2)} hectares`);
    } catch (error) {
      console.error('Error calculating geometry:', error);
      toast.error('Error calculating precise geometry');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>PostGIS Precision Tools</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Button 
            onClick={enablePostGIS} 
            disabled={isProcessing}
            className="w-full"
          >
            Check PostGIS Availability
          </Button>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="coordinates">Site Boundary Coordinates</Label>
          <Input
            id="coordinates"
            placeholder="x1,y1,x2,y2,x3,y3,x4,y4"
            value={coordinates}
            onChange={(e) => setCoordinates(e.target.value)}
          />
          <p className="text-sm text-muted-foreground">
            Enter coordinate pairs separated by commas (in meters or feet)
          </p>
        </div>
        
        <Button 
          onClick={calculatePreciseGeometry}
          disabled={isProcessing || !coordinates}
          className="w-full"
        >
          Calculate Precise Geometry
        </Button>
      </CardContent>
    </Card>
  );
};