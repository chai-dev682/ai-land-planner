import React, { useEffect, useRef, useState } from 'react';
import { Canvas as FabricCanvas, FabricImage, Line, Polygon, Rect, Circle } from 'fabric';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  Square, 
  Circle as CircleIcon, 
  Minus, 
  Move, 
  RotateCcw, 
  Download, 
  Upload,
  Layers,
  Home,
  Car,
  Zap,
  Droplets
} from 'lucide-react';

interface LayoutVisualizerProps {
  surveyImageUrl?: string;
  analysisData?: any;
  onLayoutUpdate?: (layoutData: any) => void;
}

export const LayoutVisualizer: React.FC<LayoutVisualizerProps> = ({
  surveyImageUrl,
  analysisData,
  onLayoutUpdate
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const [activeTool, setActiveTool] = useState<'select' | 'lot' | 'road' | 'utility' | 'boundary'>('select');
  const [activeLayer, setActiveLayer] = useState<'all' | 'lots' | 'roads' | 'utilities' | 'boundaries'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Initialize Fabric.js canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new FabricCanvas(canvasRef.current, {
      width: 1000,
      height: 700,
      backgroundColor: '#f8f9fa',
      selection: activeTool === 'select'
    });

    setFabricCanvas(canvas);

    // Load survey image as background if available
    if (surveyImageUrl) {
      loadSurveyBackground(canvas, surveyImageUrl);
    }

    return () => {
      canvas.dispose();
    };
  }, [surveyImageUrl]);

  // Load survey image as background
  const loadSurveyBackground = async (canvas: FabricCanvas, imageUrl: string) => {
    setIsLoading(true);
    try {
      const img = await FabricImage.fromURL(imageUrl);
      
      // Scale image to fit canvas while maintaining aspect ratio
      const canvasAspect = canvas.width! / canvas.height!;
      const imageAspect = img.width! / img.height!;
      
      let scale: number;
      if (imageAspect > canvasAspect) {
        scale = canvas.width! / img.width!;
      } else {
        scale = canvas.height! / img.height!;
      }

      img.scale(scale * 0.9); // 90% of canvas size for padding
      img.set({
        left: (canvas.width! - img.getScaledWidth()) / 2,
        top: (canvas.height! - img.getScaledHeight()) / 2,
        selectable: false,
        evented: false,
        opacity: 0.7
      });

      canvas.add(img);
      canvas.sendObjectToBack(img);
      canvas.renderAll();

      toast({
        title: "Survey Loaded",
        description: "Survey image loaded as background"
      });
    } catch (error) {
      console.error('Error loading survey image:', error);
      toast({
        title: "Error",
        description: "Failed to load survey image",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Generate AI-based layout overlay
  const generateAILayout = () => {
    if (!fabricCanvas || !analysisData) return;

    // Clear existing layout objects
    const objects = fabricCanvas.getObjects().filter(obj => 
      obj.get('customType') && obj.get('customType') !== 'survey'
    );
    objects.forEach(obj => fabricCanvas.remove(obj));

    // Generate lots based on AI analysis
    if (analysisData.zoningRecommendations) {
      generateLots(fabricCanvas, analysisData);
    }

    // Generate road network
    generateRoads(fabricCanvas, analysisData);

    // Generate utility corridors
    generateUtilities(fabricCanvas, analysisData);

    // Generate boundaries and setbacks
    generateBoundaries(fabricCanvas, analysisData);

    fabricCanvas.renderAll();

    toast({
      title: "AI Layout Generated",
      description: "Layout generated based on AI analysis"
    });
  };

  const generateLots = (canvas: FabricCanvas, data: any) => {
    const recommendations = data.zoningRecommendations;
    const minLotSize = recommendations.minimumLotSize || 5000;
    const lotWidth = Math.sqrt(minLotSize * 0.6); // Assuming 60% width ratio
    const lotHeight = minLotSize / lotWidth;

    // Generate grid of lots
    const canvasWidth = canvas.width! * 0.8;
    const canvasHeight = canvas.height! * 0.8;
    const startX = canvas.width! * 0.1;
    const startY = canvas.height! * 0.1;

    const lotsPerRow = Math.floor(canvasWidth / (lotWidth + 20));
    const rowCount = Math.floor(canvasHeight / (lotHeight + 30));

    for (let row = 0; row < rowCount; row++) {
      for (let col = 0; col < lotsPerRow; col++) {
        const x = startX + col * (lotWidth + 20);
        const y = startY + row * (lotHeight + 30);

        const lot = new Rect({
          left: x,
          top: y,
          width: lotWidth,
          height: lotHeight,
          fill: 'rgba(34, 197, 94, 0.3)',
          stroke: '#22c55e',
          strokeWidth: 2,
          selectable: true,
          customType: 'lot',
          lotNumber: row * lotsPerRow + col + 1
        });

        canvas.add(lot);
      }
    }
  };

  const generateRoads = (canvas: FabricCanvas, data: any) => {
    const canvasWidth = canvas.width!;
    const canvasHeight = canvas.height!;

    // Main access road
    const mainRoad = new Rect({
      left: canvasWidth * 0.05,
      top: canvasHeight * 0.45,
      width: canvasWidth * 0.9,
      height: 30,
      fill: 'rgba(107, 114, 128, 0.8)',
      stroke: '#6b7280',
      strokeWidth: 1,
      selectable: true,
      customType: 'road'
    });

    canvas.add(mainRoad);

    // Internal roads
    for (let i = 1; i < 4; i++) {
      const road = new Rect({
        left: canvasWidth * (0.2 + i * 0.2),
        top: canvasHeight * 0.1,
        width: 20,
        height: canvasHeight * 0.8,
        fill: 'rgba(107, 114, 128, 0.6)',
        stroke: '#6b7280',
        strokeWidth: 1,
        selectable: true,
        customType: 'road'
      });

      canvas.add(road);
    }
  };

  const generateUtilities = (canvas: FabricCanvas, data: any) => {
    const canvasWidth = canvas.width!;
    const canvasHeight = canvas.height!;

    // Utility corridors along roads
    const utilityLine = new Line([50, canvasHeight * 0.9, canvasWidth - 50, canvasHeight * 0.9], {
      stroke: '#3b82f6',
      strokeWidth: 3,
      strokeDashArray: [10, 5],
      selectable: true,
      customType: 'utility'
    });

    canvas.add(utilityLine);
  };

  const generateBoundaries = (canvas: FabricCanvas, data: any) => {
    const canvasWidth = canvas.width!;
    const canvasHeight = canvas.height!;

    // Property boundary
    const boundary = new Rect({
      left: 20,
      top: 20,
      width: canvasWidth - 40,
      height: canvasHeight - 40,
      fill: 'transparent',
      stroke: '#dc2626',
      strokeWidth: 3,
      strokeDashArray: [15, 10],
      selectable: false,
      customType: 'boundary'
    });

    canvas.add(boundary);

    // Setback lines
    if (data.zoningRecommendations?.suggestedSetbacks) {
      const setbacks = data.zoningRecommendations.suggestedSetbacks;
      
      const setbackBoundary = new Rect({
        left: 20 + (setbacks.side || 10),
        top: 20 + (setbacks.front || 25),
        width: canvasWidth - 40 - 2 * (setbacks.side || 10),
        height: canvasHeight - 40 - (setbacks.front || 25) - (setbacks.rear || 20),
        fill: 'transparent',
        stroke: '#f59e0b',
        strokeWidth: 2,
        strokeDashArray: [5, 5],
        selectable: false,
        customType: 'setback'
      });

      canvas.add(setbackBoundary);
    }
  };

  // Tool handlers
  const handleToolClick = (tool: typeof activeTool) => {
    setActiveTool(tool);
    
    if (!fabricCanvas) return;

    fabricCanvas.isDrawingMode = false;
    fabricCanvas.selection = tool === 'select';
    
    // Set cursor based on tool
    const cursor = tool === 'select' ? 'default' : 'crosshair';
    fabricCanvas.defaultCursor = cursor;
    fabricCanvas.hoverCursor = cursor;
  };

  // Add shape based on active tool
  const addShape = (pointer: { x: number; y: number }) => {
    if (!fabricCanvas || activeTool === 'select') return;

    let shape;
    
    switch (activeTool) {
      case 'lot':
        shape = new Rect({
          left: pointer.x - 50,
          top: pointer.y - 40,
          width: 100,
          height: 80,
          fill: 'rgba(34, 197, 94, 0.3)',
          stroke: '#22c55e',
          strokeWidth: 2,
          customType: 'lot'
        });
        break;
      case 'road':
        shape = new Rect({
          left: pointer.x - 60,
          top: pointer.y - 10,
          width: 120,
          height: 20,
          fill: 'rgba(107, 114, 128, 0.8)',
          stroke: '#6b7280',
          strokeWidth: 1,
          customType: 'road'
        });
        break;
      case 'utility':
        shape = new Line([pointer.x - 50, pointer.y, pointer.x + 50, pointer.y], {
          stroke: '#3b82f6',
          strokeWidth: 3,
          strokeDashArray: [10, 5],
          customType: 'utility'
        });
        break;
      case 'boundary':
        shape = new Rect({
          left: pointer.x - 75,
          top: pointer.y - 75,
          width: 150,
          height: 150,
          fill: 'transparent',
          stroke: '#dc2626',
          strokeWidth: 3,
          strokeDashArray: [15, 10],
          customType: 'boundary'
        });
        break;
    }

    if (shape) {
      fabricCanvas.add(shape);
      fabricCanvas.renderAll();
    }
  };

  // Canvas click handler
  useEffect(() => {
    if (!fabricCanvas) return;

    const handleCanvasClick = (e: any) => {
      if (activeTool !== 'select' && e.pointer) {
        addShape(e.pointer);
      }
    };

    fabricCanvas.on('mouse:down', handleCanvasClick);

    return () => {
      fabricCanvas.off('mouse:down', handleCanvasClick);
    };
  }, [fabricCanvas, activeTool]);

  // Layer visibility toggle
  const toggleLayer = (layer: typeof activeLayer) => {
    if (!fabricCanvas) return;

    setActiveLayer(layer);
    
    fabricCanvas.getObjects().forEach(obj => {
      const customType = obj.get('customType');
      if (customType && customType !== 'survey') {
        if (layer === 'all') {
          obj.set('visible', true);
        } else {
          obj.set('visible', customType === layer.slice(0, -1)); // Remove 's' from layer name
        }
      }
    });

    fabricCanvas.renderAll();
  };

  // Export layout
  const exportLayout = () => {
    if (!fabricCanvas) return;

    const layoutData = {
      objects: fabricCanvas.getObjects().map(obj => ({
        type: obj.get('customType'),
        position: { x: obj.left, y: obj.top },
        dimensions: { width: obj.width, height: obj.height },
        properties: obj.toObject()
      })),
      metadata: {
        canvasSize: { width: fabricCanvas.width, height: fabricCanvas.height },
        exportDate: new Date().toISOString()
      }
    };

    onLayoutUpdate?.(layoutData);

    // Also export as image
    const dataURL = fabricCanvas.toDataURL({
      format: 'png',
      quality: 1,
      multiplier: 2
    });

    const link = document.createElement('a');
    link.download = 'subdivision-layout.png';
    link.href = dataURL;
    link.click();

    toast({
      title: "Layout Exported",
      description: "Layout exported successfully"
    });
  };

  // Clear canvas
  const clearCanvas = () => {
    if (!fabricCanvas) return;

    const objects = fabricCanvas.getObjects().filter(obj => 
      obj.get('customType') && obj.get('customType') !== 'survey'
    );
    objects.forEach(obj => fabricCanvas.remove(obj));
    fabricCanvas.renderAll();

    toast({
      title: "Layout Cleared",
      description: "All layout elements removed"
    });
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5" />
            Layout Tools
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {/* Drawing Tools */}
            <div className="flex gap-2">
              <Button
                variant={activeTool === 'select' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleToolClick('select')}
              >
                <Move className="h-4 w-4 mr-2" />
                Select
              </Button>
              <Button
                variant={activeTool === 'lot' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleToolClick('lot')}
              >
                <Home className="h-4 w-4 mr-2" />
                Lot
              </Button>
              <Button
                variant={activeTool === 'road' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleToolClick('road')}
              >
                <Car className="h-4 w-4 mr-2" />
                Road
              </Button>
              <Button
                variant={activeTool === 'utility' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleToolClick('utility')}
              >
                <Zap className="h-4 w-4 mr-2" />
                Utility
              </Button>
              <Button
                variant={activeTool === 'boundary' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleToolClick('boundary')}
              >
                <Square className="h-4 w-4 mr-2" />
                Boundary
              </Button>
            </div>

            {/* AI Generation */}
            {analysisData && (
              <Button
                onClick={generateAILayout}
                variant="secondary"
                size="sm"
                className="ml-4"
              >
                Generate AI Layout
              </Button>
            )}

            {/* Actions */}
            <div className="flex gap-2 ml-auto">
              <Button
                onClick={clearCanvas}
                variant="outline"
                size="sm"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Clear
              </Button>
              <Button
                onClick={exportLayout}
                variant="outline"
                size="sm"
              >
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>

          {/* Layer Controls */}
          <div className="flex gap-2 mt-4 pt-4 border-t">
            <span className="text-sm font-medium mr-2">Layers:</span>
            {(['all', 'lots', 'roads', 'utilities', 'boundaries'] as const).map((layer) => (
              <Badge
                key={layer}
                variant={activeLayer === layer ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => toggleLayer(layer)}
              >
                {layer.charAt(0).toUpperCase() + layer.slice(1)}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Canvas */}
      <Card>
        <CardContent className="p-0">
          <div className="relative bg-gray-50 rounded-lg overflow-hidden">
            {isLoading && (
              <div className="absolute inset-0 bg-black/20 flex items-center justify-center z-10">
                <div className="bg-white rounded-lg p-4 shadow-lg">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                  <p className="text-sm">Loading survey...</p>
                </div>
              </div>
            )}
            <canvas 
              ref={canvasRef} 
              className="border border-gray-200"
            />
          </div>
        </CardContent>
      </Card>

      {/* Analysis Summary */}
      {analysisData && (
        <Card>
          <CardHeader>
            <CardTitle>AI Analysis Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="font-medium">Buildable Area</p>
                <p className="text-muted-foreground">{analysisData.buildableArea?.totalAcres || 'N/A'} acres</p>
              </div>
              <div>
                <p className="font-medium">Recommended Density</p>
                <p className="text-muted-foreground">{analysisData.zoningRecommendations?.maxDensity || 'N/A'} units/acre</p>
              </div>
              <div>
                <p className="font-medium">Min Lot Size</p>
                <p className="text-muted-foreground">{analysisData.zoningRecommendations?.minimumLotSize || 'N/A'} sq ft</p>
              </div>
              <div>
                <p className="font-medium">Average Slope</p>
                <p className="text-muted-foreground">{analysisData.slopes?.averageSlope || 'N/A'}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};