import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { LayoutViewTab, type LayoutOverlays } from '@/components/layout-tabs/LayoutViewTab';
import { LotListTab } from '@/components/layout-tabs/LotListTab';
import { RoadsUtilitiesTab } from '@/components/layout-tabs/RoadsUtilitiesTab';
import { YieldReportTab } from '@/components/layout-tabs/YieldReportTab';
import { ExportTab } from '@/components/layout-tabs/ExportTab';
import { LayoutVersionsTab } from '@/components/layout-tabs/LayoutVersionsTab';
import { EngineeringTab } from '@/components/layout-tabs/EngineeringTab';
import { calculateLayoutSummary, type FinancialAssumptions } from '@/utils/layoutCalculations';
import { 
  MapPin, 
  Home, 
  Navigation as Road, 
  FileText, 
  Download, 
  BarChart3,
  GitBranch
} from 'lucide-react';

interface LayoutManagerProps {
  projectId: string;
  projectData: any;
  analysisData: any;
  surveyImageUrl?: string;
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
    surveyOverlay: true,
    curvedRoads: false,
    detentionZones: false
  });
  
  const [zoningParams, setZoningParams] = useState<ZoningParameters | null>(null);
  const [highlightedLot, setHighlightedLot] = useState<number | null>(null);
  const [financialAssumptions, setFinancialAssumptions] = useState<FinancialAssumptions>({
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

  const summary = calculateLayoutSummary(analysisData, zoningParams);

  const toggleOverlay = (overlay: keyof LayoutOverlays) => {
    setOverlays(prev => ({ ...prev, [overlay]: !prev[overlay] }));
  };

  const exportLayout = async (format: 'pdf' | 'png' | 'svg') => {
    setLoading(true);
    try {
      // Try to find the SVG element from different tabs
      let svgElement = document.getElementById('layout-svg') || 
                      document.getElementById('enhanced-layout-svg');
      
      if (!svgElement) {
        toast({
          title: "Export Failed",
          description: "Please switch to the 'Layout View' tab first to enable export functionality.",
          variant: "destructive"
        });
        return;
      }

      if (format === 'svg') {
        const serializer = new XMLSerializer();
        const svgData = serializer.serializeToString(svgElement);
        const blob = new Blob([svgData], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.download = `${projectData?.name || 'layout'}-${projectId}.svg`;
        link.href = url;
        link.click();

        URL.revokeObjectURL(url);
        
        toast({
          title: "Export Complete",
          description: `Layout exported as SVG`
        });
      } else {
        toast({
          title: "Export Format",
          description: `${format.toUpperCase()} export functionality will be available soon. SVG export is available now.`
        });
        return;
      }
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: "Export Failed",
        description: "Unable to export layout. Please try switching to the Layout View tab first.",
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
      // Try to find the SVG element from different tabs
      let svgElement = document.getElementById('layout-svg') || 
                      document.getElementById('enhanced-layout-svg');
      
      if (!svgElement) {
        toast({
          title: "Export Failed",
          description: "Please switch to the 'Layout View' tab first to enable export functionality.",
          variant: "destructive"
        });
        return;
      }

      // Clone the SVG and add annotations
      const clonedSvg = svgElement.cloneNode(true) as SVGElement;
      
      // Add title and project info
      const titleGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      titleGroup.innerHTML = `
        <rect x="20" y="10" width="760" height="60" fill="white" stroke="#333" stroke-width="2"/>
        <text x="400" y="30" text-anchor="middle" font-size="16" font-weight="bold" fill="#333">
          ${projectData?.name || 'Subdivision Layout'}
        </text>
        <text x="400" y="50" text-anchor="middle" font-size="12" fill="#666">
          ${summary.totalLots} Lots | ${summary.totalAcreage} Acres | Generated: ${new Date().toLocaleDateString()}
        </text>
      `;
      clonedSvg.insertBefore(titleGroup, clonedSvg.firstChild);

      const serializer = new XMLSerializer();
      const svgData = serializer.serializeToString(clonedSvg);
      const blob = new Blob([svgData], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.download = `${projectData?.name || 'layout'}-annotated-${projectId}.svg`;
      link.href = url;
      link.click();

      URL.revokeObjectURL(url);

      toast({
        title: "Export Complete",
        description: "Annotated layout exported as SVG"
      });
    } catch (error) {
      console.error('Annotated export error:', error);
      toast({
        title: "Export Failed",
        description: "Unable to export annotated layout. Please switch to the 'Layout View' tab first.",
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

  // Handle lot row click for highlighting
  const handleLotClick = (lotNumber: number) => {
    setHighlightedLot(highlightedLot === lotNumber ? null : lotNumber);
  };

  // Handle financial assumption updates
  const updateFinancialAssumption = (field: keyof FinancialAssumptions, value: number) => {
    setFinancialAssumptions(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSwitchToVersion = (versionData: any) => {
    // TODO: Update the current analysis data with the version data
    console.log('Switching to version data:', versionData);
    // This would typically update the parent component's state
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
                      <div className="text-xs font-bold">{summary.layoutEngine?.replace('_', ' ') || 'Unknown'}</div>
                      <div className="text-xs opacity-80">Engine</div>
                    </div>
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Layout Management Interface */}
      <Tabs defaultValue="layout" className="space-y-4">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="layout" className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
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
          <TabsTrigger value="yield" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Yield Report
          </TabsTrigger>
          <TabsTrigger value="engineering" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Engineering
          </TabsTrigger>
          <TabsTrigger value="export" className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Export
          </TabsTrigger>
          <TabsTrigger value="versions" className="flex items-center gap-2">
            <GitBranch className="h-4 w-4" />
            Versions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="layout">
          <LayoutViewTab
            overlays={overlays}
            onToggleOverlay={toggleOverlay}
            analysisData={analysisData}
            projectData={projectData}
            surveyImageUrl={surveyImageUrl}
            highlightedLot={highlightedLot}
          />
        </TabsContent>

        <TabsContent value="lots">
          <LotListTab
            analysisData={analysisData}
            projectId={projectId}
            highlightedLot={highlightedLot}
            onLotClick={handleLotClick}
          />
        </TabsContent>

        <TabsContent value="roads">
          <RoadsUtilitiesTab
            analysisData={analysisData}
            zoningParams={zoningParams}
          />
        </TabsContent>

        <TabsContent value="yield">
          <YieldReportTab
            analysisData={analysisData}
            financialAssumptions={financialAssumptions}
            onUpdateFinancialAssumption={updateFinancialAssumption}
          />
        </TabsContent>

        <TabsContent value="engineering">
          <EngineeringTab
            projectId={projectId}
            analysisData={analysisData}
            projectName={projectData?.title}
          />
        </TabsContent>

        <TabsContent value="export">
          <ExportTab
            projectId={projectId}
            projectData={projectData}
            analysisData={analysisData}
            shareableLink={shareableLink}
            isGeneratingLink={isGeneratingLink}
            onExportLayout={exportLayout}
            onExportAnnotatedSVG={exportAnnotatedSVG}
            onGenerateShareableLink={generateShareableLink}
            loading={loading}
          />
        </TabsContent>

        <TabsContent value="versions">
          <LayoutVersionsTab
            projectId={projectId}
            currentAnalysisData={analysisData}
            zoningParams={zoningParams}
            onSwitchToVersion={handleSwitchToVersion}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};