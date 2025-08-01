import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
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
  houseFootprints: boolean;
  detentionArea: boolean;
  roads: boolean;
  setbacks: boolean;
  utilities: boolean;
  propertyBoundary: boolean;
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
    houseFootprints: true,
    detentionArea: true,
    roads: true,
    setbacks: false,
    utilities: false,
    propertyBoundary: true
  });
  
  const [zoningParams, setZoningParams] = useState<ZoningParameters | null>(null);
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
          description: `${format.toUpperCase()} export coming soon. SVG export is available now.`
        });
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
                      width={800}
                      height={600}
                      viewBox="0 0 800 600"
                      className="border border-gray-200"
                    >
                      {/* Background Survey Image */}
                      {surveyImageUrl && (
                        <>
                          <defs>
                            <pattern id="survey-bg" patternUnits="userSpaceOnUse" width={800} height={600}>
                              <image
                                href={surveyImageUrl}
                                x="0"
                                y="0"
                                width={800}
                                height={600}
                                opacity="0.4"
                                preserveAspectRatio="xMidYMid slice"
                              />
                            </pattern>
                          </defs>
                          <rect width={800} height={600} fill="url(#survey-bg)" />
                        </>
                      )}

                      {/* Property Boundary */}
                      {overlays.propertyBoundary && (
                        <rect
                          x="20"
                          y="20"
                          width={760}
                          height={560}
                          fill="none"
                          stroke="#dc2626"
                          strokeWidth="3"
                          strokeDasharray="15,10"
                        />
                      )}

                      {/* Render Generated Layout */}
                      {analysisData?.layoutSolution?.lots && analysisData.layoutSolution.lots.map((lot: any, index: number) => (
                        <g key={`lot-${index}`}>
                          {/* Lot boundary */}
                          <rect
                            x={lot.x * 0.8}
                            y={lot.y * 0.8}
                            width={lot.width * 0.8}
                            height={lot.height * 0.8}
                            fill="rgba(59, 130, 246, 0.15)"
                            stroke="#3b82f6"
                            strokeWidth="1.5"
                          />
                          
                          {/* House footprint */}
                          {overlays.houseFootprints && lot.houseFootprint && (
                            <rect
                              x={lot.houseFootprint.x * 0.8}
                              y={lot.houseFootprint.y * 0.8}
                              width={lot.houseFootprint.width * 0.8}
                              height={lot.houseFootprint.height * 0.8}
                              fill="rgba(75, 85, 99, 0.7)"
                              stroke="#374151"
                              strokeWidth="1"
                            />
                          )}
                          
                          {/* Lot number */}
                          {overlays.lotNumbers && (
                            <text
                              x={lot.x * 0.8 + (lot.width * 0.8) / 2}
                              y={lot.y * 0.8 + 16}
                              textAnchor="middle"
                              fontSize="12"
                              fill="#1e40af"
                              fontWeight="bold"
                            >
                              {lot.lotNumber || index + 1}
                            </text>
                          )}
                        </g>
                      ))}

                      {/* Render Roads */}
                      {overlays.roads && analysisData?.layoutSolution?.roads && analysisData.layoutSolution.roads.map((road: any, index: number) => (
                        <g key={`road-${index}`}>
                          {road.isDeadEnd && road.width > 30 ? (
                            // Cul-de-sac
                            <circle
                              cx={road.x1 * 0.8}
                              cy={road.y1 * 0.8}
                              r={(road.width / 2) * 0.8}
                              fill="rgba(100, 100, 100, 0.8)"
                              stroke="#666"
                              strokeWidth="2"
                            />
                          ) : (
                            // Regular road
                            <line
                              x1={road.x1 * 0.8}
                              y1={road.y1 * 0.8}
                              x2={road.x2 * 0.8}
                              y2={road.y2 * 0.8}
                              stroke="#666"
                              strokeWidth={Math.max(road.width * 0.8, 8)}
                              strokeLinecap="round"
                            />
                          )}
                        </g>
                      ))}

                      {/* Detention Area */}
                      {overlays.detentionArea && analysisData?.layoutSolution?.infrastructure && 
                       analysisData.layoutSolution.infrastructure.map((infra: any, index: number) => (
                        infra.type === 'detention_pond' && (
                          <g key={`detention-${index}`}>
                            <ellipse
                              cx={(infra.x + infra.width / 2) * 0.8}
                              cy={(infra.y + infra.height / 2) * 0.8}
                              rx={(infra.width / 2) * 0.8}
                              ry={(infra.height / 2) * 0.8}
                              fill="rgba(59, 130, 246, 0.5)"
                              stroke="#2563eb"
                              strokeWidth="2"
                            />
                            <text
                              x={(infra.x + infra.width / 2) * 0.8}
                              y={(infra.y + infra.height / 2) * 0.8}
                              textAnchor="middle"
                              fontSize="10"
                              fill="#1e40af"
                              fontWeight="bold"
                            >
                              DETENTION POND
                            </text>
                          </g>
                        )
                      ))}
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

        {/* Other tabs would be implemented here */}
        <TabsContent value="lots">
          <Card>
            <CardHeader>
              <CardTitle>Lot Inventory</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center text-muted-foreground py-8">
                Lot list view coming soon...
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="roads">
          <Card>
            <CardHeader>
              <CardTitle>Roads & Utilities Plan</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center text-muted-foreground py-8">
                Infrastructure details coming soon...
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="report">
          <Card>
            <CardHeader>
              <CardTitle>Yield Analysis Report</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center text-muted-foreground py-8">
                Comprehensive yield report coming soon...
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="export">
          <Card>
            <CardHeader>
              <CardTitle>Export Options</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Button variant="outline" onClick={() => exportLayout('svg')} disabled={loading}>
                    <Download className="h-4 w-4 mr-2" />
                    Export SVG
                  </Button>
                  <Button variant="outline" onClick={() => exportLayout('png')} disabled={loading}>
                    <Download className="h-4 w-4 mr-2" />
                    Export PNG
                  </Button>
                  <Button variant="outline" onClick={() => exportLayout('pdf')} disabled={loading}>
                    <Download className="h-4 w-4 mr-2" />
                    Export PDF
                  </Button>
                </div>
                <div className="text-sm text-muted-foreground">
                  SVG export is immediately available. PNG and PDF export functionality will be added soon.
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
