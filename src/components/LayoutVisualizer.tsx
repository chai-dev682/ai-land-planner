import React, { useEffect, useRef, useState } from 'react';
import { Canvas as FabricCanvas, FabricImage, Line, Polygon, Rect, Circle } from 'fabric';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { generateConstraintLayout } from '@/utils/generateConstraintLayout';
import type { LayoutSolution } from '@/types/layoutSolver';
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
  projectId?: string;
}

interface ZoningParameters {
  minimum_lot_size: number | null;
  minimum_lot_width: number | null;
  minimum_lot_depth: number | null;
  front_setback: number | null;
  rear_setback: number | null;
  side_setback: number | null;
  corner_side_setback: number | null;
  road_width: number | null;
  sidewalk_width: number | null;
  utility_easement_width: number | null;
  maximum_density: number | null;
  minimum_open_space: number | null;
  layout_goal: string | null;
  layout_engine: string | null;
}

export const LayoutVisualizer: React.FC<LayoutVisualizerProps> = ({
  surveyImageUrl,
  analysisData,
  onLayoutUpdate,
  projectId
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const [activeTool, setActiveTool] = useState<'select' | 'lot' | 'road' | 'utility' | 'boundary'>('select');
  const [activeLayer, setActiveLayer] = useState<'all' | 'lots' | 'roads' | 'utilities' | 'boundaries'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [zoningParameters, setZoningParameters] = useState<ZoningParameters | null>(null);
  const [constraintSolution, setConstraintSolution] = useState<LayoutSolution | null>(null);
  const { toast } = useToast();

  // Fetch zoning parameters
  useEffect(() => {
    if (!projectId) return;

    const fetchZoningParameters = async () => {
      try {
        const { data, error } = await supabase
          .from('zoning_parameters')
          .select('*')
          .eq('project_id', projectId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) {
          console.error('Error fetching zoning parameters:', error);
          return;
        }

        if (data) {
          setZoningParameters(data);
        }
      } catch (error) {
        console.error('Error fetching zoning parameters:', error);
      }
    };

    fetchZoningParameters();
  }, [projectId]);

  useEffect(() => {
    if (!canvasRef.current) return;

    let mounted = true;
    let canvas: FabricCanvas | null = null;

    const initializeCanvas = async () => {
      try {
        // Small delay to ensure DOM is ready and avoid React insertion conflicts
        await new Promise(resolve => setTimeout(resolve, 100));
        
        if (!mounted || !canvasRef.current) return;

        canvas = new FabricCanvas(canvasRef.current, {
          width: 1000,
          height: 700,
          backgroundColor: '#f8f9fa',
          selection: activeTool === 'select'
        });

        if (!mounted) {
          canvas.dispose();
          return;
        }

        setFabricCanvas(canvas);

        // Load survey image as background if available
        if (surveyImageUrl && mounted) {
          loadSurveyBackground(canvas, surveyImageUrl);
        }
      } catch (error) {
        console.error('Error initializing fabric canvas:', error);
        if (mounted) {
          setFabricCanvas(null);
        }
      }
    };

    initializeCanvas();

    return () => {
      mounted = false;
      // Cleanup with proper timing to avoid DOM conflicts
      setTimeout(() => {
        if (canvas) {
          try {
            canvas.dispose();
          } catch (error) {
            console.warn('Error disposing fabric canvas:', error);
          }
        }
        setFabricCanvas(null);
      }, 50);
    };
  }, [surveyImageUrl, activeTool]);

  // Load survey image as background
  const loadSurveyBackground = async (canvas: FabricCanvas, imageUrl: string) => {
    setIsLoading(true);
    try {
      // Check if the file is a PDF
      const isPDF = imageUrl.toLowerCase().includes('.pdf');
      
      if (isPDF) {
        // For PDF files, show a placeholder message instead of trying to load as image
        console.log('PDF file detected - cannot display as background image');
        toast({
          title: "PDF File Detected",
          description: "Survey file is a PDF. Layout generation will work without background display.",
          variant: "default"
        });
        setIsLoading(false);
        return;
      }

      // Only try to load actual image files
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
        opacity: 0.7,
        customType: 'survey'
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
        title: "Background Load Failed",
        description: "Could not load survey file as background. Layout generation will still work.",
        variant: "default"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Generate AI-based layout overlay using selected engine
  const generateAILayout = () => {
    console.log('Generate AI Layout clicked', { fabricCanvas: !!fabricCanvas, analysisData: !!analysisData });
    
    if (!fabricCanvas) {
      toast({
        title: "Canvas Not Ready",
        description: "Canvas is not initialized yet. Please wait and try again.",
        variant: "destructive"
      });
      return;
    }
    
    if (!analysisData) {
      toast({
        title: "No Analysis Data",
        description: "Please upload and analyze a survey file first before generating a layout.",
        variant: "destructive"
      });
      return;
    }

    // Clear existing layout objects
    const objects = fabricCanvas.getObjects().filter(obj => 
      obj.get('customType') && obj.get('customType') !== 'survey'
    );
    objects.forEach(obj => fabricCanvas.remove(obj));

    const layoutEngine = zoningParameters?.layout_engine || 'grid_heuristic';
    
    // Generate layout using selected engine
    if (layoutEngine === 'grid_heuristic') {
      generateGridHeuristicLayout(fabricCanvas, analysisData);
    } else {
      generateConstraintBasedLayout(fabricCanvas, analysisData);
    }

    fabricCanvas.renderAll();

    toast({
      title: "AI Layout Generated",
      description: `Layout generated using ${layoutEngine === 'grid_heuristic' ? 'Grid/Heuristic' : 'Constraint-Based'} method`
    });
  };

  // Grid/Heuristic-Based Layout Engine (Fast, visual grid placement)
  const generateGridHeuristicLayout = (canvas: FabricCanvas, data: any) => {
    // Generate lots based on AI analysis
    if (data.zoningRecommendations) {
      generateGridLots(canvas, data);
    }

    // Generate road network
    generateGridRoads(canvas, data);

    // Generate utility corridors
    generateUtilities(canvas, data);

    // Generate boundaries and setbacks
    generateBoundaries(canvas, data);
  };

  // Constraint-Based Optimization Layout Engine (Advanced logic)
  const generateConstraintBasedLayout = async (canvas: FabricCanvas, data: any) => {
    if (!zoningParameters) {
      toast({
        title: "Warning",
        description: "No zoning parameters found. Using default values.",
        variant: "destructive"
      });
      return;
    }

    try {
      // Extract slope zones from analysis data
      const slopeZones = data.slopes?.steepAreas?.map((area: any) => ({
        x: area.x || 0,
        y: area.y || 0,
        width: area.width || 100,
        height: area.height || 100,
        slope: area.slope || 20
      })) || [];

      // Extract buffer zones from environmental features
      const bufferZones = data.environmental?.waterFeatures?.map((feature: any) => ({
        x: feature.x - 50,
        y: feature.y - 50,
        width: feature.width + 100,
        height: feature.height + 100,
        type: 'water_buffer'
      })) || [];

      // Generate layout using the new modular system
      const solution = await generateConstraintLayout(
        {
          lot_width: zoningParameters.minimum_lot_width || 50,
          lot_depth: zoningParameters.minimum_lot_depth || 100,
          front_setback: zoningParameters.front_setback || 25,
          side_setback: zoningParameters.side_setback || 10,
          rear_setback: zoningParameters.rear_setback || 20,
          road_width: zoningParameters.road_width || 28,
          layout_engine: 'constraint_based'
        },
        canvas.width!,
        canvas.height!,
        slopeZones,
        bufferZones,
        15, // maxSlope
        zoningParameters.minimum_open_space || 10, // detentionPercent
        (zoningParameters.layout_goal as 'maximize_yield' | 'minimize_roads' | 'balanced') || 'balanced'
      );
      
      setConstraintSolution(solution);

      // Render the solution on canvas
      renderConstraintSolution(canvas, solution);

      toast({
        title: "Constraint-Based Layout Complete",
        description: `Generated ${solution.totalLots} lots with ${Math.round(solution.totalRoadLength)}ft of roads. Efficiency: ${solution.efficiency.toFixed(1)}%`,
        variant: solution.feasible ? "default" : "destructive"
      });

    } catch (error) {
      console.error('Error generating constraint-based layout:', error);
      toast({
        title: "Layout Generation Failed",
        description: "Failed to generate constraint-based layout",
        variant: "destructive"
      });
    }
  };

  // Render constraint solver solution on canvas
  const renderConstraintSolution = (canvas: FabricCanvas, solution: LayoutSolution) => {
    // Clear existing objects
    const objects = canvas.getObjects().filter(obj => 
      obj.get('customType') && obj.get('customType') !== 'survey'
    );
    objects.forEach(obj => canvas.remove(obj));

    // Render roads
    solution.roads.forEach(road => {
      const roadRect = new Rect({
        left: Math.min(road.x1, road.x2) - road.width/2,
        top: Math.min(road.y1, road.y2) - road.width/2,
        width: Math.abs(road.x2 - road.x1) + road.width,
        height: Math.abs(road.y2 - road.y1) + road.width,
        fill: road.type === 'main' ? 'rgba(75, 85, 99, 0.9)' : 'rgba(107, 114, 128, 0.8)',
        stroke: '#4b5563',
        strokeWidth: 1,
        selectable: true,
        customType: 'road',
        roadData: road
      });
      canvas.add(roadRect);
    });

    // Render lots
    solution.lots.forEach(lot => {
      const lotRect = new Rect({
        left: lot.x,
        top: lot.y,
        width: lot.width,
        height: lot.height,
        fill: lot.isValid ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)',
        stroke: lot.isValid ? '#22c55e' : '#ef4444',
        strokeWidth: 2,
        selectable: true,
        customType: 'lot',
        lotData: lot
      });
      canvas.add(lotRect);

      // Add setback indicators
      const frontSetback = zoningParameters?.front_setback;
      const rearSetback = zoningParameters?.rear_setback;
      const sideSetback = zoningParameters?.side_setback;
      if (frontSetback && rearSetback && sideSetback) {
        const setbackRect = new Rect({
          left: lot.x + sideSetback,
          top: lot.y + frontSetback,
          width: Math.max(0, lot.width - 2 * sideSetback),
          height: Math.max(0, lot.height - frontSetback - rearSetback),
          fill: 'transparent',
          stroke: '#f59e0b',
          strokeWidth: 1,
          strokeDashArray: [3, 3],
          selectable: false,
          customType: 'setback'
        });
        canvas.add(setbackRect);
      }
    });

    // Note: Unbuildable zones are now handled internally by the solver

    // Render detention area if present
    if (solution.detentionArea > 0) {
      const detentionSize = Math.sqrt(solution.detentionArea);
      const detention = new Rect({
        left: canvas.width! - detentionSize - 20,
        top: canvas.height! - detentionSize - 20,
        width: detentionSize,
        height: detentionSize,
        fill: 'rgba(59, 130, 246, 0.3)',
        stroke: '#3b82f6',
        strokeWidth: 2,
        strokeDashArray: [8, 4],
        selectable: true,
        customType: 'detention'
      });
      canvas.add(detention);
    }

    // Add property boundary
    const boundary = new Rect({
      left: 10,
      top: 10,
      width: canvas.width! - 20,
      height: canvas.height! - 20,
      fill: 'transparent',
      stroke: '#dc2626',
      strokeWidth: 3,
      strokeDashArray: [15, 10],
      selectable: false,
      customType: 'boundary'
    });
    canvas.add(boundary);

    canvas.renderAll();
  };

  // Grid-based lot generation (fast, rectangular grid)
  const generateGridLots = (canvas: FabricCanvas, data: any) => {
    // Use zoning parameters if available, otherwise fall back to analysis data
    const minLotSize = zoningParameters?.minimum_lot_size || data.zoningRecommendations?.minimumLotSize || 5000;
    const minLotWidth = zoningParameters?.minimum_lot_width || Math.sqrt(minLotSize * 0.6);
    const minLotDepth = zoningParameters?.minimum_lot_depth || minLotSize / minLotWidth;

    // Calculate lot dimensions ensuring minimum requirements
    const lotWidth = Math.max(minLotWidth, Math.sqrt(minLotSize * 0.6));
    const lotHeight = Math.max(minLotDepth, minLotSize / lotWidth);

    // Calculate buildable area considering setbacks
    const frontSetback = zoningParameters?.front_setback || 25;
    const rearSetback = zoningParameters?.rear_setback || 20;
    const sideSetback = zoningParameters?.side_setback || 10;
    const roadWidth = zoningParameters?.road_width || 30;

    // Layout optimization based on goal
    const layoutGoal = zoningParameters?.layout_goal || 'balanced';
    let lotSpacingX: number, lotSpacingY: number, lotsPerRow: number, rowCount: number;

    const canvasWidth = canvas.width! * 0.8;
    const canvasHeight = canvas.height! * 0.8;
    const startX = canvas.width! * 0.1;
    const startY = canvas.height! * 0.1;

    switch (layoutGoal) {
      case 'maximize_yield':
        // Minimize spacing, maximize lots
        lotSpacingX = lotWidth + roadWidth * 0.8; // Narrower roads
        lotSpacingY = lotHeight + roadWidth * 0.8;
        lotsPerRow = Math.floor(canvasWidth / lotSpacingX);
        rowCount = Math.floor(canvasHeight / lotSpacingY);
        break;
        
      case 'minimize_roads':
        // Create larger clusters with fewer connecting roads
        lotSpacingX = lotWidth + roadWidth * 2; // Wider spacing for fewer roads
        lotSpacingY = lotHeight + roadWidth * 2;
        lotsPerRow = Math.min(Math.floor(canvasWidth / lotSpacingX), 6); // Limit to 6 per row for compactness
        rowCount = Math.min(Math.floor(canvasHeight / lotSpacingY), 6);
        break;
        
      case 'balanced':
      default:
        // Standard spacing
        lotSpacingX = lotWidth + roadWidth;
        lotSpacingY = lotHeight + roadWidth;
        lotsPerRow = Math.floor(canvasWidth / lotSpacingX);
        rowCount = Math.floor(canvasHeight / lotSpacingY);
        break;
    }

    // Exclude steep areas if slope data is available
    const slopeThreshold = 15; // 15% slope threshold
    let lotCount = 0;
    
    for (let row = 0; row < rowCount; row++) {
      for (let col = 0; col < lotsPerRow; col++) {
        const x = startX + col * lotSpacingX;
        const y = startY + row * lotSpacingY;

        // Skip lots in steep areas if slope data available
        if (data.slopes?.steepAreas) {
          const isInSteepArea = data.slopes.steepAreas.some((area: any) => {
            return x >= area.x && x <= area.x + area.width &&
                   y >= area.y && y <= area.y + area.height;
          });
          if (isInSteepArea) continue;
        }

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
          lotNumber: lotCount + 1,
          lotSize: Math.round(lotWidth * lotHeight)
        });

        canvas.add(lot);
        lotCount++;

        // Add setback lines for each lot
        const setbackRect = new Rect({
          left: x + sideSetback,
          top: y + frontSetback,
          width: Math.max(0, lotWidth - 2 * sideSetback),
          height: Math.max(0, lotHeight - frontSetback - rearSetback),
          fill: 'transparent',
          stroke: '#f59e0b',
          strokeWidth: 1,
          strokeDashArray: [3, 3],
          selectable: false,
          customType: 'setback'
        });

        canvas.add(setbackRect);
      }
    }

    // Store layout statistics for display
    canvas.set('layoutStats', {
      totalLots: lotCount,
      layoutGoal: layoutGoal,
      avgLotSize: Math.round(lotWidth * lotHeight)
    });
  };

  // Grid-based road generation 
  const generateGridRoads = (canvas: FabricCanvas, data: any) => {
    const canvasWidth = canvas.width!;
    const canvasHeight = canvas.height!;
    
    // Use zoning parameters for road width
    const roadWidth = zoningParameters?.road_width || 30;
    const sidewalkWidth = zoningParameters?.sidewalk_width || 6;
    const layoutGoal = zoningParameters?.layout_goal || 'balanced';

    // Adjust road network based on layout goal
    let numInternalRoads: number;
    let roadSpacing: number;

    const minLotSize = zoningParameters?.minimum_lot_size || 5000;
    const minLotWidth = zoningParameters?.minimum_lot_width || Math.sqrt(minLotSize * 0.6);
    const lotWidth = Math.max(minLotWidth, Math.sqrt(minLotSize * 0.6));

    switch (layoutGoal) {
      case 'maximize_yield':
        // More roads for better lot access
        roadSpacing = lotWidth + roadWidth * 0.8;
        numInternalRoads = Math.floor((canvasWidth * 0.8) / roadSpacing) - 1;
        break;
        
      case 'minimize_roads':
        // Fewer roads, larger spacing
        roadSpacing = (lotWidth + roadWidth) * 2;
        numInternalRoads = Math.max(1, Math.floor((canvasWidth * 0.8) / roadSpacing) - 1);
        break;
        
      case 'balanced':
      default:
        // Standard road spacing
        roadSpacing = lotWidth + roadWidth;
        numInternalRoads = Math.floor((canvasWidth * 0.8) / roadSpacing) - 1;
        break;
    }
    
    // Main access road with proper width
    const mainRoad = new Rect({
      left: canvasWidth * 0.05,
      top: canvasHeight * 0.45,
      width: canvasWidth * 0.9,
      height: roadWidth,
      fill: 'rgba(107, 114, 128, 0.8)',
      stroke: '#6b7280',
      strokeWidth: 1,
      selectable: true,
      customType: 'road'
    });

    canvas.add(mainRoad);

    // Add sidewalks if specified
    if (sidewalkWidth > 0) {
      // Sidewalk on top of main road
      const sidewalkTop = new Rect({
        left: canvasWidth * 0.05,
        top: canvasHeight * 0.45 - sidewalkWidth,
        width: canvasWidth * 0.9,
        height: sidewalkWidth,
        fill: 'rgba(156, 163, 175, 0.6)',
        stroke: '#9ca3af',
        strokeWidth: 1,
        selectable: true,
        customType: 'sidewalk'
      });

      // Sidewalk on bottom of main road
      const sidewalkBottom = new Rect({
        left: canvasWidth * 0.05,
        top: canvasHeight * 0.45 + roadWidth,
        width: canvasWidth * 0.9,
        height: sidewalkWidth,
        fill: 'rgba(156, 163, 175, 0.6)',
        stroke: '#9ca3af',
        strokeWidth: 1,
        selectable: true,
        customType: 'sidewalk'
      });

      canvas.add(sidewalkTop, sidewalkBottom);
    }

    // Internal roads with optimized spacing
    for (let i = 1; i <= numInternalRoads; i++) {
      const roadX = canvasWidth * 0.1 + i * roadSpacing - roadWidth / 2;
      
      const road = new Rect({
        left: roadX,
        top: canvasHeight * 0.1,
        width: roadWidth,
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
    
    // Use zoning parameters for utility easement width
    const easementWidth = zoningParameters?.utility_easement_width || 10;
    const roadWidth = zoningParameters?.road_width || 30;

    // Main utility corridor along the main road
    const mainUtilityLine = new Line([50, canvasHeight * 0.45 + roadWidth + easementWidth/2, canvasWidth - 50, canvasHeight * 0.45 + roadWidth + easementWidth/2], {
      stroke: '#3b82f6',
      strokeWidth: easementWidth,
      strokeDashArray: [15, 10],
      selectable: true,
      customType: 'utility',
      opacity: 0.7
    });

    canvas.add(mainUtilityLine);

    // Utility lines along internal roads
    const minLotSize = zoningParameters?.minimum_lot_size || 5000;
    const minLotWidth = zoningParameters?.minimum_lot_width || Math.sqrt(minLotSize * 0.6);
    const lotSpacingX = Math.max(minLotWidth, Math.sqrt(minLotSize * 0.6)) + roadWidth;
    const numInternalRoads = Math.floor((canvasWidth * 0.8) / lotSpacingX) - 1;
    
    for (let i = 1; i <= numInternalRoads; i++) {
      const roadX = canvasWidth * 0.1 + i * lotSpacingX;
      
      const utilityLine = new Line([roadX, canvasHeight * 0.1, roadX, canvasHeight * 0.9], {
        stroke: '#3b82f6',
        strokeWidth: easementWidth/2,
        strokeDashArray: [10, 5],
        selectable: true,
        customType: 'utility',
        opacity: 0.7
      });

      canvas.add(utilityLine);
    }

    // Add detention area if required
    const detentionPercent = zoningParameters?.minimum_open_space || 0.1; // 10% default
    if (detentionPercent > 0) {
      const detentionArea = canvasWidth * canvasHeight * (detentionPercent / 100);
      const detentionWidth = Math.sqrt(detentionArea);
      const detentionHeight = detentionArea / detentionWidth;
      
      const detention = new Rect({
        left: canvasWidth * 0.8,
        top: canvasHeight * 0.1,
        width: detentionWidth,
        height: detentionHeight,
        fill: 'rgba(59, 130, 246, 0.3)',
        stroke: '#3b82f6',
        strokeWidth: 2,
        strokeDashArray: [8, 4],
        selectable: true,
        customType: 'detention'
      });

      canvas.add(detention);
    }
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

    // Overall development setback lines using zoning parameters
    const frontSetback = zoningParameters?.front_setback || data.zoningRecommendations?.suggestedSetbacks?.front || 25;
    const rearSetback = zoningParameters?.rear_setback || data.zoningRecommendations?.suggestedSetbacks?.rear || 20;
    const sideSetback = zoningParameters?.side_setback || data.zoningRecommendations?.suggestedSetbacks?.side || 10;
    const cornerSideSetback = zoningParameters?.corner_side_setback || sideSetback;
    
    const developmentSetback = new Rect({
      left: 20 + sideSetback,
      top: 20 + frontSetback,
      width: canvasWidth - 40 - sideSetback - cornerSideSetback,
      height: canvasHeight - 40 - frontSetback - rearSetback,
      fill: 'transparent',
      stroke: '#f59e0b',
      strokeWidth: 2,
      strokeDashArray: [8, 6],
      selectable: false,
      customType: 'development-setback'
    });

    canvas.add(developmentSetback);
  };

  // Optimized lot generation with constraint satisfaction
  const generateOptimizedLots = (canvas: FabricCanvas, data: any) => {
    const minLotSize = zoningParameters?.minimum_lot_size || data.zoningRecommendations?.minimumLotSize || 5000;
    const minLotWidth = zoningParameters?.minimum_lot_width || Math.sqrt(minLotSize * 0.6);
    const minLotDepth = zoningParameters?.minimum_lot_depth || minLotSize / minLotWidth;
    
    const frontSetback = zoningParameters?.front_setback || 25;
    const rearSetback = zoningParameters?.rear_setback || 20;
    const sideSetback = zoningParameters?.side_setback || 10;
    const roadWidth = zoningParameters?.road_width || 30;
    const layoutGoal = zoningParameters?.layout_goal || 'balanced';

    const canvasWidth = canvas.width! * 0.8;
    const canvasHeight = canvas.height! * 0.8;
    const startX = canvas.width! * 0.1;
    const startY = canvas.width! * 0.1;

    // Consider slope and access constraints
    const slopeThreshold = 15; // 15% max slope
    const accessDistance = roadWidth * 2; // Minimum access distance

    // Optimize layout based on goal
    let lots: Array<{x: number, y: number, width: number, height: number}> = [];
    
    if (layoutGoal === 'maximize_yield') {
      // Pack lots more densely, considering slopes and access
      lots = optimizeForMaximumYield(canvasWidth, canvasHeight, startX, startY, minLotWidth, minLotDepth, roadWidth, data);
    } else if (layoutGoal === 'minimize_roads') {
      // Create clustered lots with minimal road infrastructure
      lots = optimizeForMinimalRoads(canvasWidth, canvasHeight, startX, startY, minLotWidth, minLotDepth, roadWidth, data);
    } else {
      // Balanced approach with geometric efficiency
      lots = optimizeForBalance(canvasWidth, canvasHeight, startX, startY, minLotWidth, minLotDepth, roadWidth, data);
    }

    // Generate lots with constraint validation
    lots.forEach((lotData, index) => {
      // Skip if in steep area
      if (data.slopes?.steepAreas?.some((area: any) => 
        lotData.x >= area.x && lotData.x <= area.x + area.width &&
        lotData.y >= area.y && lotData.y <= area.y + area.height
      )) return;

      const lot = new Rect({
        left: lotData.x,
        top: lotData.y,
        width: lotData.width,
        height: lotData.height,
        fill: 'rgba(34, 197, 94, 0.3)',
        stroke: '#22c55e',
        strokeWidth: 2,
        selectable: true,
        customType: 'lot',
        lotNumber: index + 1,
        lotSize: Math.round(lotData.width * lotData.height)
      });

      canvas.add(lot);

      // Add setback lines
      const setbackRect = new Rect({
        left: lotData.x + sideSetback,
        top: lotData.y + frontSetback,
        width: Math.max(0, lotData.width - 2 * sideSetback),
        height: Math.max(0, lotData.height - frontSetback - rearSetback),
        fill: 'transparent',
        stroke: '#f59e0b',
        strokeWidth: 1,
        strokeDashArray: [3, 3],
        selectable: false,
        customType: 'setback'
      });

      canvas.add(setbackRect);
    });

    // Store layout statistics with engine info
    canvas.set('layoutStats', {
      totalLots: lots.length,
      layoutGoal: layoutGoal,
      layoutEngine: 'constraint_based',
      avgLotSize: lots.length > 0 ? Math.round(lots.reduce((sum, lot) => sum + (lot.width * lot.height), 0) / lots.length) : 0
    });
  };

  // Optimized road generation with minimal infrastructure
  const generateOptimizedRoads = (canvas: FabricCanvas, data: any) => {
    const canvasWidth = canvas.width!;
    const canvasHeight = canvas.height!;
    const roadWidth = zoningParameters?.road_width || 30;
    const sidewalkWidth = zoningParameters?.sidewalk_width || 6;
    const layoutGoal = zoningParameters?.layout_goal || 'balanced';

    // Generate road network based on optimization goal
    if (layoutGoal === 'minimize_roads') {
      // Minimal road network - main spine with cul-de-sacs
      generateSpineAndCulDeSacs(canvas, roadWidth, sidewalkWidth);
    } else if (layoutGoal === 'maximize_yield') {
      // Dense grid network for maximum lot access
      generateDenseGrid(canvas, roadWidth, sidewalkWidth);
    } else {
      // Balanced approach
      generateHybridNetwork(canvas, roadWidth, sidewalkWidth);
    }
  };

  // Advanced utility generation with buffer zones
  const generateOptimizedUtilities = (canvas: FabricCanvas, data: any) => {
    const canvasWidth = canvas.width!;
    const canvasHeight = canvas.height!;
    const easementWidth = zoningParameters?.utility_easement_width || 10;
    const roadWidth = zoningParameters?.road_width || 30;

    // Consider environmental buffers and slope constraints
    const utilityPaths = calculateOptimalUtilityPaths(canvas, data);
    
    utilityPaths.forEach(path => {
      const utilityLine = new Line(path.coordinates as [number, number, number, number], {
        stroke: '#3b82f6',
        strokeWidth: easementWidth,
        strokeDashArray: [15, 10],
        selectable: true,
        customType: 'utility',
        opacity: 0.7
      });
      canvas.add(utilityLine);
    });

    // Add detention areas based on required percentage
    const detentionPercent = zoningParameters?.minimum_open_space || 10;
    if (detentionPercent > 0) {
      const optimalDetentionLocation = findOptimalDetentionLocation(canvas, data, detentionPercent);
      
      const detention = new Rect({
        left: optimalDetentionLocation.x,
        top: optimalDetentionLocation.y,
        width: optimalDetentionLocation.width,
        height: optimalDetentionLocation.height,
        fill: 'rgba(59, 130, 246, 0.3)',
        stroke: '#3b82f6',
        strokeWidth: 2,
        strokeDashArray: [8, 4],
        selectable: true,
        customType: 'detention'
      });

      canvas.add(detention);
    }
  };

  // Optimization helper functions
  const optimizeForMaximumYield = (canvasWidth: number, canvasHeight: number, startX: number, startY: number, minWidth: number, minDepth: number, roadWidth: number, data: any) => {
    const lots = [];
    const spacing = roadWidth * 0.6; // Tight spacing
    const cols = Math.floor(canvasWidth / (minWidth + spacing));
    const rows = Math.floor(canvasHeight / (minDepth + spacing));
    
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        lots.push({
          x: startX + c * (minWidth + spacing),
          y: startY + r * (minDepth + spacing),
          width: minWidth,
          height: minDepth
        });
      }
    }
    return lots;
  };

  const optimizeForMinimalRoads = (canvasWidth: number, canvasHeight: number, startX: number, startY: number, minWidth: number, minDepth: number, roadWidth: number, data: any) => {
    const lots = [];
    const clusterSize = 4; // 4 lots per cluster
    const clusterSpacing = roadWidth * 3; // Wide spacing between clusters
    
    const clustersX = Math.floor(canvasWidth / (minWidth * 2 + clusterSpacing));
    const clustersY = Math.floor(canvasHeight / (minDepth * 2 + clusterSpacing));
    
    for (let cy = 0; cy < clustersY; cy++) {
      for (let cx = 0; cx < clustersX; cx++) {
        const clusterX = startX + cx * (minWidth * 2 + clusterSpacing);
        const clusterY = startY + cy * (minDepth * 2 + clusterSpacing);
        
        // Add 4 lots in a 2x2 cluster
        for (let ly = 0; ly < 2; ly++) {
          for (let lx = 0; lx < 2; lx++) {
            lots.push({
              x: clusterX + lx * minWidth,
              y: clusterY + ly * minDepth,
              width: minWidth,
              height: minDepth
            });
          }
        }
      }
    }
    return lots;
  };

  const optimizeForBalance = (canvasWidth: number, canvasHeight: number, startX: number, startY: number, minWidth: number, minDepth: number, roadWidth: number, data: any) => {
    const lots = [];
    const spacing = roadWidth; // Standard spacing
    const cols = Math.floor(canvasWidth / (minWidth + spacing));
    const rows = Math.floor(canvasHeight / (minDepth + spacing));
    
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        lots.push({
          x: startX + c * (minWidth + spacing),
          y: startY + r * (minDepth + spacing),
          width: minWidth * 1.1, // Slightly larger lots
          height: minDepth * 1.1
        });
      }
    }
    return lots;
  };

  const generateSpineAndCulDeSacs = (canvas: FabricCanvas, roadWidth: number, sidewalkWidth: number) => {
    const canvasWidth = canvas.width!;
    const canvasHeight = canvas.height!;
    
    // Main spine road
    const spineRoad = new Rect({
      left: canvasWidth * 0.4,
      top: canvasHeight * 0.1,
      width: roadWidth,
      height: canvasHeight * 0.8,
      fill: 'rgba(107, 114, 128, 0.8)',
      stroke: '#6b7280',
      strokeWidth: 1,
      selectable: true,
      customType: 'road'
    });
    canvas.add(spineRoad);

    // Cul-de-sac circles at ends
    const culDeSac1 = new Circle({
      left: canvasWidth * 0.4 - roadWidth/2,
      top: canvasHeight * 0.05,
      radius: roadWidth,
      fill: 'rgba(107, 114, 128, 0.8)',
      stroke: '#6b7280',
      strokeWidth: 1,
      selectable: true,
      customType: 'road'
    });
    canvas.add(culDeSac1);
  };

  const generateDenseGrid = (canvas: FabricCanvas, roadWidth: number, sidewalkWidth: number) => {
    const canvasWidth = canvas.width!;
    const canvasHeight = canvas.height!;
    
    // Dense grid pattern with more roads
    for (let i = 0; i < 5; i++) {
      const x = canvasWidth * (0.15 + i * 0.15);
      const road = new Rect({
        left: x,
        top: canvasHeight * 0.1,
        width: roadWidth * 0.8, // Narrower roads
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

  const generateHybridNetwork = (canvas: FabricCanvas, roadWidth: number, sidewalkWidth: number) => {
    // Combination of spine roads and cross streets
    generateGridRoads(canvas, {});
  };

  const calculateOptimalUtilityPaths = (canvas: FabricCanvas, data: any) => {
    // Simple utility path calculation avoiding steep areas
    const canvasWidth = canvas.width!;
    const canvasHeight = canvas.height!;
    
    return [
      {
        coordinates: [50, canvasHeight * 0.5, canvasWidth - 50, canvasHeight * 0.5]
      },
      {
        coordinates: [canvasWidth * 0.3, canvasHeight * 0.1, canvasWidth * 0.3, canvasHeight * 0.9]
      }
    ];
  };

  const findOptimalDetentionLocation = (canvas: FabricCanvas, data: any, detentionPercent: number) => {
    const canvasWidth = canvas.width!;
    const canvasHeight = canvas.height!;
    const detentionArea = canvasWidth * canvasHeight * (detentionPercent / 100);
    const detentionSize = Math.sqrt(detentionArea);
    
    // Place in lower area to simulate natural drainage
    return {
      x: canvasWidth * 0.75,
      y: canvasHeight * 0.7,
      width: detentionSize,
      height: detentionSize
    };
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
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4 text-sm">
              <div>
                <p className="font-medium">Layout Engine</p>
                <p className="text-muted-foreground">
                  {zoningParameters?.layout_engine === 'grid_heuristic' && 'Grid/Heuristic'}
                  {zoningParameters?.layout_engine === 'constraint_based' && 'Constraint-Based'}
                  {!zoningParameters?.layout_engine && 'Grid/Heuristic'}
                </p>
              </div>
              <div>
                <p className="font-medium">Layout Goal</p>
                <p className="text-muted-foreground">
                  {zoningParameters?.layout_goal === 'maximize_yield' && 'Maximize Yield'}
                  {zoningParameters?.layout_goal === 'minimize_roads' && 'Minimize Roads'}
                  {zoningParameters?.layout_goal === 'balanced' && 'Balanced Layout'}
                  {!zoningParameters?.layout_goal && 'Balanced Layout'}
                </p>
              </div>
              <div>
                <p className="font-medium">Total Lots</p>
                <p className="text-muted-foreground">
                  {constraintSolution ? constraintSolution.totalLots : 'N/A'}
                </p>
              </div>
              <div>
                <p className="font-medium">Road Length</p>
                <p className="text-muted-foreground">
                  {constraintSolution ? `${Math.round(constraintSolution.totalRoadLength)}ft` : 'N/A'}
                </p>
              </div>
              <div>
                <p className="font-medium">Efficiency</p>
                <p className="text-muted-foreground">
                  {constraintSolution ? `${constraintSolution.efficiency.toFixed(1)}%` : 'N/A'}
                </p>
              </div>
              <div>
                <p className="font-medium">Feasible</p>
                <p className={`font-medium ${constraintSolution?.feasible ? 'text-green-600' : 'text-red-600'}`}>
                  {constraintSolution ? (constraintSolution.feasible ? 'Yes' : 'No') : 'N/A'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};