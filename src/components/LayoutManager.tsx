import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { 
  MapPin, 
  Home, 
  Navigation as Road, 
  FileText, 
  Download, 
  Settings,
  Eye,
  EyeOff,
  BarChart3,
  Map,
  Building
} from 'lucide-react';

interface LayoutManagerProps {
  projectId: string;
  projectData: any;
  analysisData: any;
  surveyImageUrl?: string;
}

interface LayoutOverlays {
  lotNumbers: boolean;
  lotBoundaries: boolean;
  houseFootprints: boolean;
  detentionArea: boolean;
  roads: boolean;
  culDeSacs: boolean;
  setbackBoundaries: boolean;
  utilities: boolean;
  propertyBoundary: boolean;
  surveyOverlay: boolean;
}

interface ZoningParameters {
  layout_engine: string;
  minimum_lot_size: number;
  minimum_lot_width: number;
  minimum_lot_depth: number;
  front_setback: number;
  rear_setback: number;
  side_setback: number;
  road_width: number;
}

export const LayoutManager: React.FC<LayoutManagerProps> = ({
  projectId,
  projectData,
  analysisData,
  surveyImageUrl
}) => {
  const [overlays, setOverlays] = useState<LayoutOverlays>({
    lotNumbers: true,
    lotBoundaries: true,
    houseFootprints: true,
    detentionArea: true,
    roads: true,
    culDeSacs: true,
    setbackBoundaries: false,
    utilities: false,
    propertyBoundary: true,
    surveyOverlay: true
  });
  
  const [zoningParams, setZoningParams] = useState<ZoningParameters | null>(null);
  const [highlightedLot, setHighlightedLot] = useState<number | null>(null);
  const [financialAssumptions, setFinancialAssumptions] = useState({
    avgHomeSalePrice: 450000,
    developmentCostPerLot: 35000
  });
  const [shareableLink, setShareableLink] = useState<string | null>(null);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Fetch zoning parameters
  useEffect(() => {
    const fetchZoningParams = async () => {
      try {
        const { data, error } = await supabase
          .from('zoning_parameters')
          .select('*')
          .eq('project_id', projectId)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (error && error.code !== 'PGRST116') {
          console.error('Error fetching zoning parameters:', error);
          return;
        }

        if (data) {
          setZoningParams(data);
        }
      } catch (error) {
        console.error('Error:', error);
      }
    };

    fetchZoningParams();
  }, [projectId]);

  // Calculate layout summary
  const getLayoutSummary = () => {
    const layoutSolution = analysisData?.layoutSolution;
    const siteData = analysisData?.siteData || analysisData?.buildableArea;
    
    if (layoutSolution) {
      const totalAcreage = siteData?.totalAcres || 
                          (layoutSolution.buildableAreaUsed + layoutSolution.detentionArea + (layoutSolution.totalRoadLength * 30)) / 43560;
      
      return {
        totalAcreage: Math.round(totalAcreage * 100) / 100,
        totalLots: layoutSolution.totalLots || 0,
        roadLength: Math.round(layoutSolution.totalRoadLength || 0),
        averageLotSize: layoutSolution.totalLots > 0 ? 
          Math.round(layoutSolution.buildableAreaUsed / layoutSolution.totalLots) : 0,
        efficiency: Math.round((layoutSolution.efficiency || 0) * 100),
        detentionArea: Math.round(layoutSolution.detentionArea || 0),
        solver: layoutSolution.solverUsed || 'Unknown',
        layoutEngine: zoningParams?.layout_engine || 'unknown'
      };
    }

    // Fallback for no layout solution
    const fallbackAcreage = siteData?.totalAcres || 5;
    return {
      totalAcreage: fallbackAcreage,
      totalLots: 0,
      roadLength: 0,
      averageLotSize: 0,
      efficiency: 0,
      detentionArea: 0,
      solver: 'No Layout Generated',
      layoutEngine: zoningParams?.layout_engine || 'unknown'
    };
  };

  const summary = getLayoutSummary();

  const toggleOverlay = (overlay: keyof LayoutOverlays) => {
    setOverlays(prev => ({ ...prev, [overlay]: !prev[overlay] }));
  };

  const exportLayout = async (format: 'pdf' | 'png' | 'svg') => {
    setLoading(true);
    try {
      const svgElement = document.getElementById('layout-svg');
      if (!svgElement) {
        throw new Error('Layout not found');
      }

      if (format === 'svg') {
        const serializer = new XMLSerializer();
        const svgData = serializer.serializeToString(svgElement);
        const blob = new Blob([svgData], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.download = `layout-${projectId}.svg`;
        link.href = url;
        link.click();

        URL.revokeObjectURL(url);
      } else {
        // For PNG/PDF, we'd need additional libraries like html2canvas or jsPDF
        toast({
          title: "Export Format",
          description: `${format.toUpperCase()} export functionality will be available soon. SVG export is available now.`
        });
        return;
      }

      toast({
        title: "Export Complete",
        description: `Layout exported as ${format.toUpperCase()}`
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Unable to export layout",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Enhanced SVG export with annotations
  const exportAnnotatedSVG = async () => {
    setLoading(true);
    try {
      const svgElement = document.getElementById('layout-svg');
      if (!svgElement) {
        throw new Error('Layout not found');
      }

      // Clone the SVG and add annotations
      const clonedSvg = svgElement.cloneNode(true) as SVGElement;
      
      // Add title and project info
      const titleGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      titleGroup.innerHTML = `
        <rect x="20" y="10" width="860" height="60" fill="white" stroke="#333" stroke-width="2"/>
        <text x="450" y="30" text-anchor="middle" font-size="16" font-weight="bold" fill="#333">
          ${projectData?.name || 'Subdivision Layout'}
        </text>
        <text x="450" y="50" text-anchor="middle" font-size="12" fill="#666">
          ${summary.totalLots} Lots | ${summary.totalAcreage} Acres | Generated: ${new Date().toLocaleDateString()}
        </text>
      `;
      clonedSvg.insertBefore(titleGroup, clonedSvg.firstChild);

      const serializer = new XMLSerializer();
      const svgData = serializer.serializeToString(clonedSvg);
      const blob = new Blob([svgData], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.download = `annotated-layout-${projectId}.svg`;
      link.href = url;
      link.click();

      URL.revokeObjectURL(url);
      
      toast({
        title: "Annotated Export Complete",
        description: "Layout exported with project annotations"
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Unable to export annotated layout",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Generate shareable public link
  const generateShareableLink = async () => {
    setIsGeneratingLink(true);
    try {
      // Create layout data package for sharing
      const shareData = {
        projectName: projectData?.name || 'Subdivision Layout',
        layoutSolution: analysisData?.layoutSolution,
        summary: summary,
        overlays: overlays,
        createdAt: new Date().toISOString(),
        projectId: projectId
      };

      // In a real implementation, this would upload to Supabase Storage
      // For now, we'll create a mock shareable link
      const shareId = `share-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const mockShareableUrl = `${window.location.origin}/shared-layout/${shareId}`;
      
      // TODO: Implement actual Supabase storage upload
      // const { data, error } = await supabase.storage
      //   .from('shared-layouts')
      //   .upload(`${shareId}.json`, JSON.stringify(shareData));

      setShareableLink(mockShareableUrl);
      
      toast({
        title: "Shareable Link Generated",
        description: "Link copied to clipboard (demo version)"
      });

      // Copy to clipboard
      await navigator.clipboard.writeText(mockShareableUrl);
      
    } catch (error) {
      toast({
        title: "Failed to Generate Link",
        description: "Unable to create shareable link",
        variant: "destructive"
      });
    } finally {
      setIsGeneratingLink(false);
    }
  };

  // Generate lot data for the table
  const getLotData = () => {
    const lots = analysisData?.layoutSolution?.lots || [];
    return lots.map((lot: any, index: number) => ({
      lotNumber: lot.lotNumber || index + 1,
      area: Math.round(lot.area),
      width: Math.round(lot.width),
      depth: Math.round(lot.height),
      frontage: lot.accessRoadId ? "Yes" : "No",
      buildable: lot.constraints?.allConstraintsMet !== false ? "Yes" : "No",
      orientation: lot.orientation || "horizontal",
      houseFootprint: lot.houseFootprint?.area || 0
    }));
  };

  // Export lot data as CSV
  const exportLotListCSV = () => {
    const lotData = getLotData();
    if (lotData.length === 0) {
      toast({
        title: "No Data",
        description: "No lot data available to export",
        variant: "destructive"
      });
      return;
    }

    const headers = ["Lot #", "Area (sf)", "Width (ft)", "Depth (ft)", "Faces Road", "Buildable"];
    const csvContent = [
      headers.join(","),
      ...lotData.map(lot => [
        lot.lotNumber,
        lot.area,
        lot.width,
        lot.depth,
        lot.frontage,
        lot.buildable
      ].join(","))
    ].join("\\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lot-list-${projectId}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    toast({
      title: "Export Complete",
      description: "Lot list exported as CSV file"
    });
  };

  // Handle lot row click for highlighting
  const handleLotClick = (lotNumber: number) => {
    setHighlightedLot(highlightedLot === lotNumber ? null : lotNumber);
  };

  // Calculate road and utility statistics
  const getRoadUtilityStats = () => {
    const layoutSolution = analysisData?.layoutSolution;
    const siteData = analysisData?.siteData || analysisData?.buildableArea;
    
    if (!layoutSolution) {
      return {
        totalRoadLength: 0,
        culDeSacCount: 0,
        rowWidth: 50,
        pavementWidth: 24,
        detentionPondSF: 0,
        detentionPondPercent: 0,
        siteAreaSF: 0,
        mainRoads: 0,
        residentialRoads: 0
      };
    }

    const roads = layoutSolution.roads || [];
    
    // Calculate total road length
    const totalRoadLength = Math.round(layoutSolution.totalRoadLength || 0);
    
    // Count cul-de-sacs
    const culDeSacCount = roads.filter((road: any) => road.isDeadEnd && road.width > 30).length;
    
    // Count road types
    const mainRoads = roads.filter((road: any) => road.type === 'main_collector' || road.type === 'main').length;
    const residentialRoads = roads.filter((road: any) => road.type === 'residential' || road.type === 'access').length;
    
    // Calculate site area
    const totalAcreage = siteData?.totalAcres || 
                        (layoutSolution.buildableAreaUsed + layoutSolution.detentionArea + (totalRoadLength * 30)) / 43560;
    const siteAreaSF = Math.round(totalAcreage * 43560);
    
    // Calculate detention pond stats
    const detentionPondSF = Math.round(layoutSolution.detentionArea || 0);
    const detentionPondPercent = siteAreaSF > 0 ? Math.round((detentionPondSF / siteAreaSF) * 100 * 10) / 10 : 0;
    
    // Use zoning parameters for ROW and pavement width, with defaults
    const rowWidth = zoningParams?.road_width ? Math.round(zoningParams.road_width * 2.08) : 50; // Convert to ROW
    const pavementWidth = zoningParams?.road_width || 24;

    return {
      totalRoadLength,
      culDeSacCount,
      rowWidth,
      pavementWidth,
      detentionPondSF,
      detentionPondPercent,
      siteAreaSF,
      mainRoads,
      residentialRoads
    };
  };

  // Calculate financial metrics for yield report
  const getFinancialMetrics = () => {
    const layoutSolution = analysisData?.layoutSolution;
    const siteData = analysisData?.siteData || analysisData?.buildableArea;
    
    if (!layoutSolution) {
      return {
        grossSiteAcreage: 0,
        netBuildableArea: 0,
        totalLots: 0,
        averageLotSize: 0,
        grossProjectRevenue: 0,
        totalDevelopmentCost: 0,
        estimatedProfit: 0,
        profitMargin: 0,
        revenuePerAcre: 0,
        costPerSF: 0
      };
    }

    // Site areas
    const grossSiteAcreage = siteData?.totalAcres || 
                            (layoutSolution.buildableAreaUsed + layoutSolution.detentionArea + (layoutSolution.totalRoadLength * 30)) / 43560;
    const netBuildableArea = layoutSolution.buildableAreaUsed / 43560; // Convert to acres
    
    // Lot metrics
    const totalLots = layoutSolution.totalLots || 0;
    const averageLotSize = totalLots > 0 ? Math.round(layoutSolution.buildableAreaUsed / totalLots) : 0;
    
    // Financial calculations
    const grossProjectRevenue = totalLots * financialAssumptions.avgHomeSalePrice;
    const totalDevelopmentCost = totalLots * financialAssumptions.developmentCostPerLot;
    const estimatedProfit = grossProjectRevenue - totalDevelopmentCost;
    const profitMargin = grossProjectRevenue > 0 ? (estimatedProfit / grossProjectRevenue) * 100 : 0;
    
    // Additional metrics
    const revenuePerAcre = grossSiteAcreage > 0 ? grossProjectRevenue / grossSiteAcreage : 0;
    const costPerSF = layoutSolution.buildableAreaUsed > 0 ? totalDevelopmentCost / layoutSolution.buildableAreaUsed : 0;

    return {
      grossSiteAcreage: Math.round(grossSiteAcreage * 100) / 100,
      netBuildableArea: Math.round(netBuildableArea * 100) / 100,
      totalLots,
      averageLotSize,
      grossProjectRevenue,
      totalDevelopmentCost,
      estimatedProfit,
      profitMargin: Math.round(profitMargin * 10) / 10,
      revenuePerAcre: Math.round(revenuePerAcre),
      costPerSF: Math.round(costPerSF * 100) / 100
    };
  };

  // Handle financial assumption updates
  const updateFinancialAssumption = (field: keyof typeof financialAssumptions, value: number) => {
    setFinancialAssumptions(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <div className="space-y-4">
      {/* Sticky Layout Summary Bar */}
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">{summary.totalAcreage}</div>
                  <div className="text-sm text-muted-foreground">Site Acreage</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">{summary.totalLots}</div>
                  <div className="text-sm text-muted-foreground">Lots Generated</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">{summary.averageLotSize.toLocaleString()}</div>
                  <div className="text-sm text-muted-foreground">Avg Lot Size (sf)</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">{summary.roadLength.toLocaleString()}</div>
                  <div className="text-sm text-muted-foreground">Total Road Length (ft)</div>
                </div>
                <div className="text-center">
                  <Badge variant={summary.layoutEngine === 'constraint_based' ? 'default' : 'secondary'} className="px-3 py-1">
                    <div className="text-center">
                      <div className="text-sm font-semibold">
                        {summary.layoutEngine === 'constraint_based' ? 'Constraint-Based' : 'Grid Heuristic'}
                      </div>
                      <div className="text-xs opacity-80">Layout Engine</div>
                    </div>
                  </Badge>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => exportLayout('svg')}>
                  <Download className="h-4 w-4 mr-2" />
                  SVG
                </Button>
                <Button size="sm" variant="outline" onClick={() => exportLayout('png')}>
                  <Download className="h-4 w-4 mr-2" />
                  PNG
                </Button>
                <Button size="sm" variant="outline" onClick={() => exportLayout('pdf')}>
                  <Download className="h-4 w-4 mr-2" />
                  PDF
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Layout Interface */}
      <Tabs defaultValue="layout" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="layout" className="flex items-center gap-2">
            <Map className="h-4 w-4" />
            Layout View
          </TabsTrigger>
          <TabsTrigger value="lots" className="flex items-center gap-2">
            <Home className="h-4 w-4" />
            Lot List
          </TabsTrigger>
          <TabsTrigger value="roads" className="flex items-center gap-2">
            <Road className="h-4 w-4" />
            Roads & Utilities
          </TabsTrigger>
          <TabsTrigger value="report" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Yield Report
          </TabsTrigger>
          <TabsTrigger value="export" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Export
          </TabsTrigger>
        </TabsList>

        {/* Layout View Tab */}
        <TabsContent value="layout" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            {/* Map View */}
            <div className="lg:col-span-3">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    Layout Map View
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="relative bg-gray-50 rounded-lg overflow-hidden">
                    <svg
                      id="layout-svg"
                      width={900}
                      height={700}
                      viewBox="0 0 900 700"
                      className="border border-gray-200 bg-white"
                    >
                      {/* Background Survey Image Overlay */}
                      {overlays.surveyOverlay && surveyImageUrl && (
                        <>
                          <defs>
                            <pattern id="survey-bg" patternUnits="userSpaceOnUse" width={900} height={700}>
                              <image
                                href={surveyImageUrl}
                                x="0"
                                y="0"
                                width={900}
                                height={700}
                                opacity="0.3"
                                preserveAspectRatio="xMidYMid slice"
                              />
                            </pattern>
                          </defs>
                          {overlays.surveyOverlay && <rect width={900} height={700} fill="url(#survey-bg)" />}
                        </>
                      )}

                      {/* Full Parcel Boundary Based on Survey */}
                      {overlays.propertyBoundary && (
                        <g>
                          {/* Main property boundary - enhanced from survey data */}
                          <rect
                            x="40"
                            y="40"
                            width={820}
                            height={620}
                            fill="none"
                            stroke="#dc2626"
                            strokeWidth="4"
                            strokeDasharray="20,10"
                          />
                          
                          {/* Property corner markers */}
                          <g fill="#dc2626">
                            <circle cx="40" cy="40" r="3" />
                            <circle cx="860" cy="40" r="3" />
                            <circle cx="860" cy="660" r="3" />
                            <circle cx="40" cy="660" r="3" />
                          </g>
                          
                          {/* Property labels */}
                          <text x="450" y="30" textAnchor="middle" fontSize="12" fill="#dc2626" fontWeight="bold">
                            PROPERTY BOUNDARY
                          </text>
                        </g>
                      )}

                      {/* Setback Boundaries */}
                      {overlays.setbackBoundaries && zoningParams && (
                        <g>
                          <rect
                            x={40 + (zoningParams.side_setback || 10)}
                            y={40 + (zoningParams.front_setback || 25)}
                            width={820 - 2 * (zoningParams.side_setback || 10)}
                            height={620 - (zoningParams.front_setback || 25) - (zoningParams.rear_setback || 15)}
                            fill="none"
                            stroke="#f59e0b"
                            strokeWidth="2"
                            strokeDasharray="8,4"
                            opacity="0.8"
                          />
                          <text x="60" y={40 + (zoningParams.front_setback || 25) - 5} fontSize="10" fill="#f59e0b">
                            SETBACK LINE
                          </text>
                        </g>
                      )}

                      {/* Enhanced Road Network with Curves and Cul-de-sacs */}
                      {overlays.roads && analysisData?.layoutSolution?.roads && analysisData.layoutSolution.roads.map((road: any, index: number) => (
                        <g key={`road-${index}`}>
                          {road.isDeadEnd && road.width > 30 ? (
                            // Enhanced Cul-de-sac with proper turnaround
                            overlays.culDeSacs && (
                              <g>
                                <circle
                                  cx={road.x1 * 0.9}
                                  cy={road.y1 * 0.9}
                                  r={(road.width / 2) * 0.9}
                                  fill="rgba(100, 100, 100, 0.9)"
                                  stroke="#4a5568"
                                  strokeWidth="3"
                                />
                                {/* Cul-de-sac center island */}
                                <circle
                                  cx={road.x1 * 0.9}
                                  cy={road.y1 * 0.9}
                                  r={(road.width / 4) * 0.9}
                                  fill="rgba(34, 197, 94, 0.6)"
                                  stroke="#16a34a"
                                  strokeWidth="2"
                                />
                                <text
                                  x={road.x1 * 0.9}
                                  y={road.y1 * 0.9 + 4}
                                  textAnchor="middle"
                                  fontSize="9"
                                  fill="#1e40af"
                                  fontWeight="bold"
                                >
                                  CUL-DE-SAC
                                </text>
                              </g>
                            )
                          ) : (
                            // Enhanced Regular Roads with better styling
                            <g>
                              <line
                                x1={road.x1 * 0.9}
                                y1={road.y1 * 0.9}
                                x2={road.x2 * 0.9}
                                y2={road.y2 * 0.9}
                                stroke="#4a5568"
                                strokeWidth={Math.max(road.width * 0.9, 12)}
                                strokeLinecap="round"
                              />
                              {/* Road centerline */}
                              <line
                                x1={road.x1 * 0.9}
                                y1={road.y1 * 0.9}
                                x2={road.x2 * 0.9}
                                y2={road.y2 * 0.9}
                                stroke="#fbbf24"
                                strokeWidth="2"
                                strokeDasharray="10,5"
                                opacity="0.8"
                              />
                            </g>
                          )}
                        </g>
                      ))}

                      {/* Individual Lot Boundaries with Numbers */}
                      {analysisData?.layoutSolution?.lots && analysisData.layoutSolution.lots.map((lot: any, index: number) => {
                        const lotNumber = lot.lotNumber || index + 1;
                        const isHighlighted = highlightedLot === lotNumber;
                        
                        return (
                          <g key={`lot-${index}`}>
                            {/* Lot boundary with highlighting */}
                            {overlays.lotBoundaries && (
                              <rect
                                x={lot.x * 0.9}
                                y={lot.y * 0.9}
                                width={lot.width * 0.9}
                                height={lot.height * 0.9}
                                fill={isHighlighted 
                                  ? 'rgba(239, 68, 68, 0.3)' 
                                  : lot.orientation === 'cul_de_sac' 
                                    ? 'rgba(34, 197, 94, 0.12)' 
                                    : 'rgba(59, 130, 246, 0.1)'
                                }
                                stroke={isHighlighted 
                                  ? '#ef4444' 
                                  : lot.orientation === 'cul_de_sac' 
                                    ? '#22c55e' 
                                    : '#3b82f6'
                                }
                                strokeWidth={isHighlighted ? "4" : "2"}
                                className={isHighlighted ? "animate-pulse" : ""}
                              />
                            )}
                            
                            {/* House Footprint (1900 sf) */}
                            {overlays.houseFootprints && lot.houseFootprint && (
                              <g>
                                <rect
                                  x={lot.houseFootprint.x * 0.9}
                                  y={lot.houseFootprint.y * 0.9}
                                  width={lot.houseFootprint.width * 0.9}
                                  height={lot.houseFootprint.height * 0.9}
                                  fill="rgba(75, 85, 99, 0.8)"
                                  stroke="#374151"
                                  strokeWidth="1.5"
                                />
                                {/* House label */}
                                <text
                                  x={lot.houseFootprint.x * 0.9 + (lot.houseFootprint.width * 0.9) / 2}
                                  y={lot.houseFootprint.y * 0.9 + (lot.houseFootprint.height * 0.9) / 2 + 3}
                                  textAnchor="middle"
                                  fontSize="8"
                                  fill="white"
                                  fontWeight="bold"
                                >
                                  {lot.houseFootprint.area}sf
                                </text>
                              </g>
                            )}
                            
                            {/* Lot Number with highlighting */}
                            {overlays.lotNumbers && (
                              <g>
                                <circle
                                  cx={lot.x * 0.9 + 20}
                                  cy={lot.y * 0.9 + 20}
                                  r={isHighlighted ? "16" : "12"}
                                  fill={isHighlighted ? "#ef4444" : "#1e40af"}
                                  stroke="white"
                                  strokeWidth="2"
                                  className={isHighlighted ? "animate-pulse" : ""}
                                />
                                <text
                                  x={lot.x * 0.9 + 20}
                                  y={lot.y * 0.9 + 25}
                                  textAnchor="middle"
                                  fontSize={isHighlighted ? "12" : "11"}
                                  fill="white"
                                  fontWeight="bold"
                                >
                                  {lotNumber}
                                </text>
                              </g>
                            )}
                            
                            {/* Lot area label */}
                            {overlays.lotBoundaries && (
                              <text
                                x={lot.x * 0.9 + (lot.width * 0.9) / 2}
                                y={lot.y * 0.9 + (lot.height * 0.9) - 8}
                                textAnchor="middle"
                                fontSize="9"
                                fill="#6b7280"
                                fontWeight="500"
                              >
                                {Math.round(lot.area).toLocaleString()} sf
                              </text>
                            )}
                          </g>
                        );
                      })}

                      {/* Enhanced Detention Pond */}
                      {overlays.detentionArea && analysisData?.layoutSolution?.infrastructure && 
                       analysisData.layoutSolution.infrastructure.map((infra: any, index: number) => (
                        infra.type === 'detention_pond' && (
                          <g key={`detention-${index}`}>
                            {/* Pond with naturalistic shape */}
                            <ellipse
                              cx={(infra.x + infra.width / 2) * 0.9}
                              cy={(infra.y + infra.height / 2) * 0.9}
                              rx={(infra.width / 2) * 0.9}
                              ry={(infra.height / 2) * 0.9}
                              fill="rgba(59, 130, 246, 0.6)"
                              stroke="#2563eb"
                              strokeWidth="3"
                            />
                            {/* Pond vegetation around edges */}
                            <ellipse
                              cx={(infra.x + infra.width / 2) * 0.9}
                              cy={(infra.y + infra.height / 2) * 0.9}
                              rx={(infra.width / 2 + 10) * 0.9}
                              ry={(infra.height / 2 + 10) * 0.9}
                              fill="none"
                              stroke="rgba(34, 197, 94, 0.4)"
                              strokeWidth="8"
                            />
                            <text
                              x={(infra.x + infra.width / 2) * 0.9}
                              y={(infra.y + infra.height / 2) * 0.9 - 8}
                              textAnchor="middle"
                              fontSize="12"
                              fill="#1e40af"
                              fontWeight="bold"
                            >
                              DETENTION POND
                            </text>
                            <text
                              x={(infra.x + infra.width / 2) * 0.9}
                              y={(infra.y + infra.height / 2) * 0.9 + 8}
                              textAnchor="middle"
                              fontSize="10"
                              fill="#1e40af"
                            >
                              {Math.round(infra.area).toLocaleString()} SF
                            </text>
                          </g>
                        )
                      ))}

                      {/* Utilities (if enabled) */}
                      {overlays.utilities && (
                        <g>
                          {/* Water main */}
                          <line x1="50" y1="680" x2="850" y2="680" stroke="#3b82f6" strokeWidth="4" strokeDasharray="8,4" />
                          <text x="860" y="685" fontSize="10" fill="#3b82f6" fontWeight="bold">WATER</text>
                          
                          {/* Sewer main */}
                          <line x1="50" y1="690" x2="850" y2="690" stroke="#8b5cf6" strokeWidth="4" strokeDasharray="12,4" />
                          <text x="860" y="695" fontSize="10" fill="#8b5cf6" fontWeight="bold">SEWER</text>
                        </g>
                      )}

                      {/* Scale and North Arrow */}
                      <g transform="translate(750, 600)">
                        {/* North arrow */}
                        <g>
                          <path d="M 0 -20 L 8 0 L 0 -16 L -8 0 Z" fill="#374151" />
                          <text x="0" y="15" textAnchor="middle" fontSize="10" fontWeight="bold">N</text>
                        </g>
                        
                        {/* Scale bar */}
                        <g transform="translate(-50, 30)">
                          <line x1="0" y1="0" x2="50" y2="0" stroke="#374151" strokeWidth="2" />
                          <line x1="0" y1="-3" x2="0" y2="3" stroke="#374151" strokeWidth="2" />
                          <line x1="50" y1="-3" x2="50" y2="3" stroke="#374151" strokeWidth="2" />
                          <text x="25" y="-8" textAnchor="middle" fontSize="9">100 ft</text>
                        </g>
                      </g>
                    </svg>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Overlay Controls */}
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    Layer Controls
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {Object.entries(overlays).map(([key, value]) => (
                    <div key={key} className="flex items-center justify-between">
                      <Label htmlFor={key} className="text-sm capitalize">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </Label>
                      <Switch
                        id={key}
                        checked={value}
                        onCheckedChange={() => toggleOverlay(key as keyof LayoutOverlays)}
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Layout Engine</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Badge variant={zoningParams?.layout_engine === 'constraint_based' ? 'default' : 'secondary'}>
                      {zoningParams?.layout_engine === 'constraint_based' ? 'Constraint-Based' : 'Grid Heuristic'}
                    </Badge>
                    <p className="text-xs text-muted-foreground">
                      {zoningParams?.layout_engine === 'constraint_based' 
                        ? 'Advanced solver with curved roads and optimized lot placement'
                        : 'Basic grid-based layout generator'
                      }
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Lot List Tab */}
        <TabsContent value="lots">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Lot Inventory</span>
                <Button onClick={exportLotListCSV} size="sm" variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Export CSV
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {getLotData().length > 0 ? (
                <div className="space-y-4">
                  {highlightedLot && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-sm text-blue-800">
                        <strong>Lot {highlightedLot}</strong> is highlighted in the layout view. Click another row to highlight a different lot, or click the same row to remove highlighting.
                      </p>
                    </div>
                  )}
                  
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-20">Lot #</TableHead>
                          <TableHead className="text-right">Area (sf)</TableHead>
                          <TableHead className="text-right">Width (ft)</TableHead>
                          <TableHead className="text-right">Depth (ft)</TableHead>
                          <TableHead className="text-center">Faces Road</TableHead>
                          <TableHead className="text-center">Buildable</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {getLotData().map((lot, index) => (
                          <TableRow 
                            key={`lot-row-${lot.lotNumber}`}
                            className={`cursor-pointer transition-colors ${
                              highlightedLot === lot.lotNumber 
                                ? 'bg-red-50 border-red-200 border-2' 
                                : 'hover:bg-muted/50'
                            }`}
                            onClick={() => handleLotClick(lot.lotNumber)}
                          >
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-2">
                                <div className={`w-4 h-4 rounded-full ${
                                  lot.orientation === 'cul_de_sac' ? 'bg-green-500' : 'bg-blue-500'
                                }`} />
                                {lot.lotNumber}
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-mono">
                              {lot.area.toLocaleString()}
                            </TableCell>
                            <TableCell className="text-right font-mono">
                              {lot.width}
                            </TableCell>
                            <TableCell className="text-right font-mono">
                              {lot.depth}
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant={lot.frontage === "Yes" ? "default" : "secondary"}>
                                {lot.frontage}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant={lot.buildable === "Yes" ? "default" : "destructive"}>
                                {lot.buildable}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm text-muted-foreground pt-4 border-t">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full bg-blue-500" />
                        <span>Standard Lots</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full bg-green-500" />
                        <span>Cul-de-sac Lots</span>
                      </div>
                    </div>
                    <div>
                      Total: {getLotData().length} lots | 
                      Buildable: {getLotData().filter(lot => lot.buildable === "Yes").length} | 
                      Road Access: {getLotData().filter(lot => lot.frontage === "Yes").length}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  <Home className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-semibold mb-2">No Lots Generated</h3>
                  <p>Generate a layout to view the lot inventory.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Road & Utility Plan Tab */}
        <TabsContent value="roads">
          <div className="space-y-6">
            {/* Infrastructure Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Road className="h-5 w-5" />
                  Infrastructure Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {(() => {
                    const roadStats = getRoadUtilityStats();
                    return (
                      <>
                        <div className="space-y-4">
                          <h3 className="font-semibold text-lg">Road Network</h3>
                          <div className="space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">Total Road Length</span>
                              <span className="font-mono text-lg font-semibold">{roadStats.totalRoadLength.toLocaleString()} ft</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">Number of Cul-de-sacs</span>
                              <span className="font-mono text-lg font-semibold">{roadStats.culDeSacCount}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">Main Roads</span>
                              <span className="font-mono text-lg font-semibold">{roadStats.mainRoads}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">Residential Roads</span>
                              <span className="font-mono text-lg font-semibold">{roadStats.residentialRoads}</span>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h3 className="font-semibold text-lg">Road Specifications</h3>
                          <div className="space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">Right-of-Way Width</span>
                              <Badge variant="outline" className="font-mono">
                                {roadStats.rowWidth} ft
                              </Badge>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">Pavement Width</span>
                              <Badge variant="outline" className="font-mono">
                                {roadStats.pavementWidth} ft
                              </Badge>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">Total ROW Area</span>
                              <span className="font-mono text-lg font-semibold">
                                {Math.round(roadStats.totalRoadLength * roadStats.rowWidth).toLocaleString()} sf
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h3 className="font-semibold text-lg">Stormwater Management</h3>
                          <div className="space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">Site Area</span>
                              <span className="font-mono text-lg font-semibold">
                                {roadStats.siteAreaSF.toLocaleString()} sf
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">Detention Pond Size</span>
                              <span className="font-mono text-lg font-semibold">
                                {roadStats.detentionPondSF.toLocaleString()} sf
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">% of Site Area</span>
                              <Badge variant={roadStats.detentionPondPercent >= 10 ? "default" : "secondary"}>
                                {roadStats.detentionPondPercent}%
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </CardContent>
            </Card>

            {/* Detailed Infrastructure Plan */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Road Details Table */}
              <Card>
                <CardHeader>
                  <CardTitle>Road Network Details</CardTitle>
                </CardHeader>
                <CardContent>
                  {analysisData?.layoutSolution?.roads && analysisData.layoutSolution.roads.length > 0 ? (
                    <div className="space-y-4">
                      <div className="rounded-md border">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Road ID</TableHead>
                              <TableHead>Type</TableHead>
                              <TableHead className="text-right">Length (ft)</TableHead>
                              <TableHead className="text-right">Width (ft)</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {analysisData.layoutSolution.roads.map((road: any, index: number) => (
                              <TableRow key={`road-detail-${index}`}>
                                <TableCell className="font-mono">
                                  {road.id || `Road ${index + 1}`}
                                </TableCell>
                                <TableCell>
                                  <Badge variant={
                                    road.type === 'main_collector' || road.type === 'main' ? 'default' : 
                                    road.isDeadEnd ? 'secondary' : 'outline'
                                  }>
                                    {road.isDeadEnd ? 'Cul-de-sac' : 
                                     road.type === 'main_collector' || road.type === 'main' ? 'Main' : 
                                     'Residential'}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right font-mono">
                                  {Math.round(road.length || 0).toLocaleString()}
                                </TableCell>
                                <TableCell className="text-right font-mono">
                                  {Math.round(road.width || 0)}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-muted-foreground py-8">
                      <Road className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <h3 className="text-lg font-semibold mb-2">No Road Data</h3>
                      <p>Generate a layout to view road details.</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Infrastructure Specifications */}
              <Card>
                <CardHeader>
                  <CardTitle>Design Standards</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div>
                      <h4 className="font-semibold mb-3">Road Standards</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Main Collector ROW:</span>
                          <span className="font-mono">60 ft</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Residential ROW:</span>
                          <span className="font-mono">{getRoadUtilityStats().rowWidth} ft</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Pavement Width:</span>
                          <span className="font-mono">{getRoadUtilityStats().pavementWidth} ft</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Cul-de-sac Radius:</span>
                          <span className="font-mono">40 ft</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-3">Utility Standards</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Water Main:</span>
                          <span className="font-mono">8" diameter</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Sewer Main:</span>
                          <span className="font-mono">8" diameter</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Storm Drain:</span>
                          <span className="font-mono">15" diameter</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Utility Easement:</span>
                          <span className="font-mono">10 ft</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-3">Stormwater Management</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Required Detention:</span>
                          <span className="font-mono">10% of site</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Provided Detention:</span>
                          <span className="font-mono">{getRoadUtilityStats().detentionPondPercent}% of site</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Pond Volume:</span>
                          <span className="font-mono">{Math.round(getRoadUtilityStats().detentionPondSF * 2).toLocaleString()} cf</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Yield & Financial Report Tab */}
        <TabsContent value="report">
          <div className="space-y-6">
            {/* Financial Assumptions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Financial Assumptions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="homeSalePrice">Average Home Sale Price</Label>
                    <div className="flex items-center gap-2">
                      <span className="text-lg">$</span>
                      <input
                        id="homeSalePrice"
                        type="number"
                        value={financialAssumptions.avgHomeSalePrice}
                        onChange={(e) => updateFinancialAssumption('avgHomeSalePrice', parseInt(e.target.value) || 0)}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        placeholder="450000"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">Estimated average sale price per home</p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="developmentCost">Development Cost Per Lot</Label>
                    <div className="flex items-center gap-2">
                      <span className="text-lg">$</span>
                      <input
                        id="developmentCost"
                        type="number"
                        value={financialAssumptions.developmentCostPerLot}
                        onChange={(e) => updateFinancialAssumption('developmentCostPerLot', parseInt(e.target.value) || 0)}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        placeholder="35000"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">Infrastructure, utilities, and development costs</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Financial Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Yield & Financial Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const metrics = getFinancialMetrics();
                  return (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      {/* Site Metrics */}
                      <div className="space-y-4">
                        <h3 className="font-semibold text-lg">Site Analysis</h3>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Gross Site Acreage</span>
                            <span className="font-mono text-lg font-semibold">{metrics.grossSiteAcreage} ac</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Net Buildable Area</span>
                            <span className="font-mono text-lg font-semibold">{metrics.netBuildableArea} ac</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Buildable %</span>
                            <Badge variant="outline">
                              {metrics.grossSiteAcreage > 0 ? Math.round((metrics.netBuildableArea / metrics.grossSiteAcreage) * 100) : 0}%
                            </Badge>
                          </div>
                        </div>
                      </div>

                      {/* Lot Metrics */}
                      <div className="space-y-4">
                        <h3 className="font-semibold text-lg">Lot Yield</h3>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Number of Lots</span>
                            <span className="font-mono text-lg font-semibold text-primary">{metrics.totalLots}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Average Lot Size</span>
                            <span className="font-mono text-lg font-semibold">{metrics.averageLotSize.toLocaleString()} sf</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Density</span>
                            <Badge variant="outline">
                              {metrics.grossSiteAcreage > 0 ? Math.round(metrics.totalLots / metrics.grossSiteAcreage * 10) / 10 : 0} lots/ac
                            </Badge>
                          </div>
                        </div>
                      </div>

                      {/* Revenue Analysis */}
                      <div className="space-y-4">
                        <h3 className="font-semibold text-lg">Revenue Analysis</h3>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Gross Project Revenue</span>
                            <span className="font-mono text-lg font-semibold text-green-600">
                              ${metrics.grossProjectRevenue.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Revenue Per Acre</span>
                            <span className="font-mono text-lg font-semibold">
                              ${metrics.revenuePerAcre.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Revenue Per Lot</span>
                            <span className="font-mono text-lg font-semibold">
                              ${financialAssumptions.avgHomeSalePrice.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Profitability */}
                      <div className="space-y-4">
                        <h3 className="font-semibold text-lg">Profitability</h3>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Development Cost</span>
                            <span className="font-mono text-lg font-semibold text-red-600">
                              ${metrics.totalDevelopmentCost.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Estimated Profit</span>
                            <span className={`font-mono text-lg font-semibold ${metrics.estimatedProfit > 0 ? 'text-green-600' : 'text-red-600'}`}>
                              ${metrics.estimatedProfit.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Profit Margin</span>
                            <Badge variant={metrics.profitMargin > 20 ? "default" : metrics.profitMargin > 10 ? "secondary" : "destructive"}>
                              {metrics.profitMargin}%
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>

            {/* Detailed Financial Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Cost Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const metrics = getFinancialMetrics();
                    const infraCost = metrics.totalDevelopmentCost * 0.6; // Infrastructure
                    const utilityCost = metrics.totalDevelopmentCost * 0.25; // Utilities
                    const otherCost = metrics.totalDevelopmentCost * 0.15; // Other costs
                    
                    return (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm">Infrastructure (60%)</span>
                            <span className="font-mono">${Math.round(infraCost).toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div className="bg-blue-500 h-2 rounded-full" style={{width: '60%'}}></div>
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm">Utilities (25%)</span>
                            <span className="font-mono">${Math.round(utilityCost).toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div className="bg-green-500 h-2 rounded-full" style={{width: '25%'}}></div>
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm">Other Costs (15%)</span>
                            <span className="font-mono">${Math.round(otherCost).toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div className="bg-orange-500 h-2 rounded-full" style={{width: '15%'}}></div>
                          </div>
                        </div>
                        
                        <div className="pt-4 border-t">
                          <div className="flex justify-between items-center font-semibold">
                            <span>Total Development Cost</span>
                            <span className="font-mono">${metrics.totalDevelopmentCost.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Key Performance Indicators</CardTitle>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const metrics = getFinancialMetrics();
                    return (
                      <div className="space-y-6">
                        <div>
                          <h4 className="font-semibold mb-3">Financial Metrics</h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span>ROI (Return on Investment):</span>
                              <span className="font-mono">
                                {metrics.totalDevelopmentCost > 0 ? Math.round((metrics.estimatedProfit / metrics.totalDevelopmentCost) * 100) : 0}%
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>Cost Per Square Foot:</span>
                              <span className="font-mono">${metrics.costPerSF}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Revenue Per Square Foot:</span>
                              <span className="font-mono">
                                ${metrics.totalLots > 0 && metrics.averageLotSize > 0 ? 
                                  Math.round(financialAssumptions.avgHomeSalePrice / metrics.averageLotSize * 100) / 100 : 0}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div>
                          <h4 className="font-semibold mb-3">Development Efficiency</h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span>Lots Per Gross Acre:</span>
                              <span className="font-mono">
                                {metrics.grossSiteAcreage > 0 ? Math.round(metrics.totalLots / metrics.grossSiteAcreage * 10) / 10 : 0}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>Lots Per Net Acre:</span>
                              <span className="font-mono">
                                {metrics.netBuildableArea > 0 ? Math.round(metrics.totalLots / metrics.netBuildableArea * 10) / 10 : 0}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>Land Utilization:</span>
                              <span className="font-mono">
                                {metrics.grossSiteAcreage > 0 ? Math.round((metrics.netBuildableArea / metrics.grossSiteAcreage) * 100) : 0}%
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Enhanced Export Tab */}
        <TabsContent value="export">
          <div className="space-y-6">
            {/* Layout Export Options */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Download className="h-5 w-5" />
                  Layout Export Options
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-semibold">Standard Formats</h3>
                    <div className="space-y-3">
                      <Button 
                        variant="outline" 
                        onClick={() => exportLayout('svg')} 
                        disabled={loading}
                        className="w-full justify-start"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download as SVG
                        <Badge variant="secondary" className="ml-auto">Ready</Badge>
                      </Button>
                      
                      <Button 
                        variant="outline" 
                        onClick={() => exportLayout('png')} 
                        disabled={loading}
                        className="w-full justify-start"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download as PNG
                        <Badge variant="outline" className="ml-auto">Coming Soon</Badge>
                      </Button>
                      
                      <Button 
                        variant="outline" 
                        onClick={() => exportLayout('pdf')} 
                        disabled={loading}
                        className="w-full justify-start"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download as PDF
                        <Badge variant="outline" className="ml-auto">Coming Soon</Badge>
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-semibold">Enhanced Options</h3>
                    <div className="space-y-3">
                      <Button 
                        variant="outline" 
                        onClick={exportAnnotatedSVG} 
                        disabled={loading}
                        className="w-full justify-start"
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Annotated Layout (SVG)
                        <Badge variant="secondary" className="ml-auto">Ready</Badge>
                      </Button>
                      
                      <Button 
                        variant="outline" 
                        onClick={exportLotListCSV} 
                        disabled={loading}
                        className="w-full justify-start"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Export Lot List (CSV)
                        <Badge variant="secondary" className="ml-auto">Ready</Badge>
                      </Button>
                    </div>
                  </div>
                </div>
                
                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h4 className="font-semibold text-blue-800 mb-2">Export Information</h4>
                  <ul className="text-sm text-blue-700 space-y-1">
                    <li>• SVG files are vector-based and can be scaled without quality loss</li>
                    <li>• Annotated layouts include project title, lot count, and generation date</li>
                    <li>• CSV exports contain detailed lot information for spreadsheet analysis</li>
                    <li>• PNG and PDF exports will be available with professional formatting</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Sharing Options */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Map className="h-5 w-5" />
                  Sharing & Collaboration
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <h3 className="font-semibold mb-3">Public Sharing</h3>
                    <div className="space-y-4">
                      <div className="flex gap-3">
                        <Button 
                          onClick={generateShareableLink}
                          disabled={isGeneratingLink}
                          className="flex-shrink-0"
                        >
                          {isGeneratingLink ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          ) : (
                            <Map className="h-4 w-4 mr-2" />
                          )}
                          Generate Public Link
                        </Button>
                        
                        {shareableLink && (
                          <div className="flex-1 flex items-center gap-2">
                            <input
                              type="text"
                              value={shareableLink}
                              readOnly
                              className="flex-1 h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            />
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => navigator.clipboard.writeText(shareableLink)}
                            >
                              Copy
                            </Button>
                          </div>
                        )}
                      </div>
                      
                      {shareableLink && (
                        <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                          <p className="text-sm text-green-800">
                            <strong>Shareable link generated!</strong> Anyone with this link can view the layout (read-only).
                            The link includes lot boundaries, road network, and basic project information.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold mb-3">Email Reports (Future)</h3>
                    <div className="space-y-3">
                      <Button 
                        variant="outline" 
                        disabled
                        className="w-full md:w-auto justify-start opacity-50"
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Email Layout Report
                        <Badge variant="outline" className="ml-2">Coming Soon</Badge>
                      </Button>
                      
                      <Button 
                        variant="outline" 
                        disabled
                        className="w-full md:w-auto justify-start opacity-50"
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Email Financial Summary
                        <Badge variant="outline" className="ml-2">Coming Soon</Badge>
                      </Button>
                    </div>
                    
                    <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                      <h4 className="font-semibold text-gray-700 mb-2">Planned Email Features</h4>
                      <ul className="text-sm text-gray-600 space-y-1">
                        <li>• Send comprehensive layout reports to investors</li>
                        <li>• Automated financial summaries with key metrics</li>
                        <li>• Custom branding and professional formatting</li>
                        <li>• Scheduled report delivery options</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Export History & Settings */}
            <Card>
              <CardHeader>
                <CardTitle>Export Settings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold mb-3">Default Export Settings</h3>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span>SVG Quality:</span>
                        <Badge variant="outline">Vector (Scalable)</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span>Include Annotations:</span>
                        <Badge variant="outline">Yes</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span>File Naming:</span>
                        <Badge variant="outline">project-id-date</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span>Public Links Expire:</span>
                        <Badge variant="outline">Never</Badge>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold mb-3">Export Statistics</h3>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span>Total Exports:</span>
                        <span className="font-mono">0</span>
                      </div>
                      <div className="flex justify-between">
                        <span>SVG Downloads:</span>
                        <span className="font-mono">0</span>
                      </div>
                      <div className="flex justify-between">
                        <span>CSV Downloads:</span>
                        <span className="font-mono">0</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Public Links Created:</span>
                        <span className="font-mono">0</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
