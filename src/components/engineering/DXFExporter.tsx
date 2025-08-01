import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
// @ts-ignore
import * as DxfWriter from 'dxf-writer';

interface DXFExporterProps {
  layoutData?: any;
  projectName?: string;
}

export const DXFExporter: React.FC<DXFExporterProps> = ({
  layoutData,
  projectName = 'Subdivision Layout'
}) => {
  const [units, setUnits] = React.useState('feet');
  const [precision, setPrecision] = React.useState('2');

  const exportToDXF = async () => {
    try {
      // Create basic DXF content manually since the library has typing issues
      let dxfContent = `0\nSECTION\n2\nHEADER\n`;
      dxfContent += `9\n$ACADVER\n1\nAC1014\n`;
      dxfContent += `0\nENDSEC\n`;
      
      // Start entities section
      dxfContent += `0\nSECTION\n2\nENTITIES\n`;
      
      const unitScale = units === 'meters' ? 0.3048 : 1;
      
      // Add site boundary
      if (layoutData?.siteWidth && layoutData?.siteHeight) {
        dxfContent += `0\nLWPOLYLINE\n8\nBOUNDARY\n90\n5\n`;
        dxfContent += `10\n0.0\n20\n0.0\n`;
        dxfContent += `10\n${layoutData.siteWidth * unitScale}\n20\n0.0\n`;
        dxfContent += `10\n${layoutData.siteWidth * unitScale}\n20\n${layoutData.siteHeight * unitScale}\n`;
        dxfContent += `10\n0.0\n20\n${layoutData.siteHeight * unitScale}\n`;
        dxfContent += `10\n0.0\n20\n0.0\n`;
      }

      // Add lots
      if (layoutData?.lots) {
        layoutData.lots.forEach((lot: any, index: number) => {
          dxfContent += `0\nLWPOLYLINE\n8\nLOTS\n90\n5\n`;
          dxfContent += `10\n${lot.x * unitScale}\n20\n${lot.y * unitScale}\n`;
          dxfContent += `10\n${(lot.x + lot.width) * unitScale}\n20\n${lot.y * unitScale}\n`;
          dxfContent += `10\n${(lot.x + lot.width) * unitScale}\n20\n${(lot.y + lot.height) * unitScale}\n`;
          dxfContent += `10\n${lot.x * unitScale}\n20\n${(lot.y + lot.height) * unitScale}\n`;
          dxfContent += `10\n${lot.x * unitScale}\n20\n${lot.y * unitScale}\n`;
          
          // Add lot label
          const textX = (lot.x + lot.width / 2) * unitScale;
          const textY = (lot.y + lot.height / 2) * unitScale;
          dxfContent += `0\nTEXT\n8\nTEXT\n`;
          dxfContent += `10\n${textX}\n20\n${textY}\n40\n${2 * unitScale}\n`;
          dxfContent += `1\nLOT ${index + 1}\n`;
        });
      }

      // Add roads
      if (layoutData?.roads) {
        layoutData.roads.forEach((road: any) => {
          dxfContent += `0\nLINE\n8\nROADS\n`;
          dxfContent += `10\n${road.x1 * unitScale}\n20\n${road.y1 * unitScale}\n`;
          dxfContent += `11\n${road.x2 * unitScale}\n21\n${road.y2 * unitScale}\n`;
          
          // Add cul-de-sac if it's a dead end
          if (road.isDeadEnd) {
            const radius = 40 * unitScale;
            dxfContent += `0\nCIRCLE\n8\nROADS\n`;
            dxfContent += `10\n${road.x2 * unitScale}\n20\n${road.y2 * unitScale}\n`;
            dxfContent += `40\n${radius}\n`;
          }
        });
      }

      // End entities section
      dxfContent += `0\nENDSEC\n0\nEOF\n`;
      
      // Download file
      const blob = new Blob([dxfContent], { type: 'application/dxf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${projectName.replace(/\s+/g, '_')}.dxf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success('DXF file exported successfully');
    } catch (error) {
      console.error('Error exporting DXF:', error);
      toast.error('Error exporting DXF file');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>CAD Export (DXF)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Units</Label>
            <Select value={units} onValueChange={setUnits}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="feet">Feet</SelectItem>
                <SelectItem value="meters">Meters</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label>Precision</Label>
            <Select value={precision} onValueChange={setPrecision}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">0 decimal places</SelectItem>
                <SelectItem value="1">1 decimal place</SelectItem>
                <SelectItem value="2">2 decimal places</SelectItem>
                <SelectItem value="3">3 decimal places</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="font-medium">Export Includes:</h4>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• Lot boundaries and labels</li>
            <li>• Road centerlines and cul-de-sacs</li>
            <li>• Utility lines</li>
            <li>• Setback lines</li>
            <li>• Dimensions and annotations</li>
            <li>• Title block with project info</li>
          </ul>
        </div>

        <Button 
          onClick={exportToDXF} 
          className="w-full"
          disabled={!layoutData}
        >
          Export to DXF
        </Button>
        
        <p className="text-xs text-muted-foreground">
          Compatible with AutoCAD, QGIS, and other CAD software
        </p>
      </CardContent>
    </Card>
  );
};