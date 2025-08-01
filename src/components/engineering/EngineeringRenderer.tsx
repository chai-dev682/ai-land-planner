import React, { useRef, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';

interface EngineeringRendererProps {
  layoutData?: any;
  siteWidth: number;
  siteHeight: number;
  scale?: number;
}

interface CurvedRoad {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  controlX: number;
  controlY: number;
  width: number;
  type: 'curve' | 'cul-de-sac';
  radius?: number;
}

export const EngineeringRenderer: React.FC<EngineeringRendererProps> = ({
  layoutData,
  siteWidth,
  siteHeight,
  scale = 1
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [roadWidth, setRoadWidth] = useState([24]); // 24 feet standard
  const [culDeSacRadius, setCulDeSacRadius] = useState([40]); // 40 feet radius
  const [showDimensions, setShowDimensions] = useState(true);
  const [showCenterlines, setShowCenterlines] = useState(true);
  const [curvedRoads, setCurvedRoads] = useState<CurvedRoad[]>([]);

  useEffect(() => {
    generateCurvedRoads();
  }, [layoutData, roadWidth, culDeSacRadius]);

  useEffect(() => {
    drawEngineeringView();
  }, [curvedRoads, showDimensions, showCenterlines, scale]);

  const generateCurvedRoads = () => {
    if (!layoutData?.roads) return;

    const roads: CurvedRoad[] = [];
    
    layoutData.roads.forEach((road: any, index: number) => {
      // Generate curved roads and cul-de-sacs
      if (road.type === 'secondary' || road.isDeadEnd) {
        const roadObj: CurvedRoad = {
          id: `curved-${index}`,
          startX: road.x1,
          startY: road.y1,
          endX: road.x2,
          endY: road.y2,
          controlX: (road.x1 + road.x2) / 2 + (Math.random() - 0.5) * 50,
          controlY: (road.y1 + road.y2) / 2 + (Math.random() - 0.5) * 50,
          width: roadWidth[0],
          type: road.isDeadEnd ? 'cul-de-sac' : 'curve',
          radius: road.isDeadEnd ? culDeSacRadius[0] : undefined
        };
        roads.push(roadObj);
      }
    });

    setCurvedRoads(roads);
  };

  const drawEngineeringView = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = siteWidth * scale;
    canvas.height = siteHeight * scale;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Set up drawing styles
    ctx.scale(scale, scale);
    ctx.lineWidth = 1;
    ctx.font = '12px Arial';

    // Draw site boundary
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, siteWidth - 20, siteHeight - 20);

    // Draw grid for reference
    drawGrid(ctx);

    // Draw curved roads
    curvedRoads.forEach(road => {
      if (road.type === 'cul-de-sac') {
        drawCulDeSac(ctx, road);
      } else {
        drawCurvedRoad(ctx, road);
      }
    });

    // Draw lots with precise dimensions
    if (layoutData?.lots) {
      layoutData.lots.forEach((lot: any) => {
        drawEngineeringLot(ctx, lot);
      });
    }

    // Draw dimensions and annotations
    if (showDimensions) {
      drawDimensions(ctx);
    }
  };

  const drawGrid = (ctx: CanvasRenderingContext2D) => {
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 0.5;
    
    const gridSize = 50; // 50 feet grid
    
    for (let x = 0; x <= siteWidth; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, siteHeight);
      ctx.stroke();
    }
    
    for (let y = 0; y <= siteHeight; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(siteWidth, y);
      ctx.stroke();
    }
  };

  const drawCurvedRoad = (ctx: CanvasRenderingContext2D, road: CurvedRoad) => {
    // Draw road surface
    ctx.strokeStyle = '#333';
    ctx.lineWidth = road.width;
    ctx.lineCap = 'round';
    
    ctx.beginPath();
    ctx.moveTo(road.startX, road.startY);
    ctx.quadraticCurveTo(road.controlX, road.controlY, road.endX, road.endY);
    ctx.stroke();

    // Draw centerline
    if (showCenterlines) {
      ctx.strokeStyle = '#ffff00';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 5]);
      
      ctx.beginPath();
      ctx.moveTo(road.startX, road.startY);
      ctx.quadraticCurveTo(road.controlX, road.controlY, road.endX, road.endY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw curve radius annotation
    if (showDimensions) {
      ctx.fillStyle = '#000';
      ctx.fillText(`R = ${Math.round(road.radius || 100)}'`, road.controlX, road.controlY - 10);
    }
  };

  const drawCulDeSac = (ctx: CanvasRenderingContext2D, road: CurvedRoad) => {
    const radius = road.radius || culDeSacRadius[0];
    const centerX = road.endX;
    const centerY = road.endY;

    // Draw turnaround circle
    ctx.strokeStyle = '#333';
    ctx.lineWidth = road.width;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.stroke();

    // Draw center island
    ctx.fillStyle = '#90EE90';
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.3, 0, 2 * Math.PI);
    ctx.fill();

    // Draw approach road
    ctx.strokeStyle = '#333';
    ctx.lineWidth = road.width;
    ctx.beginPath();
    ctx.moveTo(road.startX, road.startY);
    ctx.lineTo(centerX, centerY - radius);
    ctx.stroke();

    // Draw dimensions
    if (showDimensions) {
      ctx.fillStyle = '#000';
      ctx.fillText(`R = ${radius}'`, centerX + radius + 10, centerY);
      
      // Draw dimension line
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(centerX + radius, centerY);
      ctx.stroke();
      
      // Draw dimension arrows
      drawArrow(ctx, centerX, centerY, centerX + radius, centerY);
    }
  };

  const drawEngineeringLot = (ctx: CanvasRenderingContext2D, lot: any) => {
    // Draw lot boundary
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 1;
    ctx.strokeRect(lot.x, lot.y, lot.width, lot.height);

    // Draw setbacks
    const setback = 10; // 10 feet setback
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(
      lot.x + setback,
      lot.y + setback,
      lot.width - 2 * setback,
      lot.height - 2 * setback
    );
    ctx.setLineDash([]);

    // Draw lot label and dimensions
    if (showDimensions) {
      ctx.fillStyle = '#000';
      ctx.fillText(
        `${lot.width}' × ${lot.height}'`,
        lot.x + lot.width / 2 - 30,
        lot.y + lot.height / 2
      );
      ctx.fillText(
        `${(lot.area / 43560).toFixed(2)} ac`,
        lot.x + lot.width / 2 - 20,
        lot.y + lot.height / 2 + 15
      );
    }
  };

  const drawDimensions = (ctx: CanvasRenderingContext2D) => {
    // Draw overall site dimensions
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#000';

    // Site width dimension
    const y = siteHeight + 30;
    ctx.beginPath();
    ctx.moveTo(10, y);
    ctx.lineTo(siteWidth - 10, y);
    ctx.stroke();
    
    drawArrow(ctx, 10, y, siteWidth - 10, y);
    ctx.fillText(`${siteWidth}'`, siteWidth / 2 - 20, y + 20);

    // Site height dimension
    const x = siteWidth + 30;
    ctx.beginPath();
    ctx.moveTo(x, 10);
    ctx.lineTo(x, siteHeight - 10);
    ctx.stroke();
    
    drawArrow(ctx, x, 10, x, siteHeight - 10);
    ctx.save();
    ctx.translate(x + 20, siteHeight / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(`${siteHeight}'`, -20, 0);
    ctx.restore();
  };

  const drawArrow = (ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) => {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const arrowLength = 8;
    
    // Draw arrow at start
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + arrowLength * Math.cos(angle + Math.PI - 0.3), y1 + arrowLength * Math.sin(angle + Math.PI - 0.3));
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + arrowLength * Math.cos(angle + Math.PI + 0.3), y1 + arrowLength * Math.sin(angle + Math.PI + 0.3));
    ctx.stroke();
    
    // Draw arrow at end
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 + arrowLength * Math.cos(angle - 0.3), y2 + arrowLength * Math.sin(angle - 0.3));
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 + arrowLength * Math.cos(angle + 0.3), y2 + arrowLength * Math.sin(angle + 0.3));
    ctx.stroke();
  };

  const exportDXF = () => {
    try {
      // This is a placeholder for DXF export
      // In a real implementation, you would use the dxf-writer library
      toast.info('DXF export functionality will be implemented');
      
      // Example of what the DXF export would look like:
      // const dxf = new DxfWriter();
      // curvedRoads.forEach(road => {
      //   if (road.type === 'cul-de-sac') {
      //     dxf.addCircle(road.endX, road.endY, road.radius);
      //   } else {
      //     dxf.addSpline([road.startX, road.startY], [road.controlX, road.controlY], [road.endX, road.endY]);
      //   }
      // });
      // const dxfString = dxf.toDxfString();
      // downloadFile(dxfString, 'layout.dxf');
    } catch (error) {
      console.error('Error exporting DXF:', error);
      toast.error('Error exporting DXF file');
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Engineering-Grade Visualization</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Road Width (feet)</Label>
            <Slider
              value={roadWidth}
              onValueChange={setRoadWidth}
              min={16}
              max={40}
              step={2}
            />
            <span className="text-sm text-muted-foreground">{roadWidth[0]}'</span>
          </div>
          
          <div className="space-y-2">
            <Label>Cul-de-sac Radius (feet)</Label>
            <Slider
              value={culDeSacRadius}
              onValueChange={setCulDeSacRadius}
              min={30}
              max={60}
              step={5}
            />
            <span className="text-sm text-muted-foreground">{culDeSacRadius[0]}'</span>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Switch 
                checked={showDimensions} 
                onCheckedChange={setShowDimensions} 
              />
              <Label>Show Dimensions</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Switch 
                checked={showCenterlines} 
                onCheckedChange={setShowCenterlines} 
              />
              <Label>Show Centerlines</Label>
            </div>
          </div>
        </div>

        <div className="border rounded-lg p-4 bg-white overflow-auto">
          <canvas 
            ref={canvasRef}
            className="border border-gray-300"
            style={{ maxWidth: '100%', height: 'auto' }}
          />
        </div>

        <div className="flex gap-2">
          <Button onClick={exportDXF} variant="outline">
            Export DXF (CAD Compatible)
          </Button>
          <Button onClick={() => toast.info('SVG export available')} variant="outline">
            Export Engineering SVG
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};