import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { LayoutVisualizer } from '@/components/LayoutVisualizer';
import { SVGLayoutOverlay } from '@/components/SVGLayoutOverlay';
import { 
  MapPin, 
  Home, 
  Navigation as Road, 
  Eye,
  EyeOff,
  Map,
  Building
} from 'lucide-react';

export interface LayoutOverlays {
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
  curvedRoads: boolean;
  detentionZones: boolean;
}

interface LayoutViewTabProps {
  overlays: LayoutOverlays;
  onToggleOverlay: (overlay: keyof LayoutOverlays) => void;
  analysisData: any;
  projectData: any;
  surveyImageUrl?: string;
  highlightedLot: number | null;
}

export const LayoutViewTab: React.FC<LayoutViewTabProps> = ({
  overlays,
  onToggleOverlay,
  analysisData,
  projectData,
  surveyImageUrl,
  highlightedLot
}) => {
  // Debug logging to see what data we're receiving
  console.log('LayoutViewTab - analysisData:', analysisData);
  console.log('LayoutViewTab - has layoutSolution:', !!analysisData?.layoutSolution);
  console.log('LayoutViewTab - layoutSolution lots count:', analysisData?.layoutSolution?.lots?.length);
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Left Panel - Controls */}
      <div className="lg:col-span-1 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-4 w-4" />
              Layer Controls
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {/* Basic Layers */}
              <div className="space-y-3 pb-3 border-b">
                <h4 className="text-sm font-medium text-muted-foreground">Basic Layers</h4>
                
                <div className="flex items-center justify-between">
                  <Label htmlFor="lot-numbers" className="text-sm">Lot Numbers</Label>
                  <Switch
                    id="lot-numbers"
                    checked={overlays.lotNumbers}
                    onCheckedChange={() => onToggleOverlay('lotNumbers')}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <Label htmlFor="lot-boundaries" className="text-sm">Lot Boundaries</Label>
                  <Switch
                    id="lot-boundaries"
                    checked={overlays.lotBoundaries}
                    onCheckedChange={() => onToggleOverlay('lotBoundaries')}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <Label htmlFor="house-footprints" className="text-sm flex items-center gap-2">
                    <Home className="h-3 w-3" />
                    House Footprints
                  </Label>
                  <Switch
                    id="house-footprints"
                    checked={overlays.houseFootprints}
                    onCheckedChange={() => onToggleOverlay('houseFootprints')}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <Label htmlFor="property-boundary" className="text-sm">Property Boundary</Label>
                  <Switch
                    id="property-boundary"
                    checked={overlays.propertyBoundary}
                    onCheckedChange={() => onToggleOverlay('propertyBoundary')}
                  />
                </div>
              </div>

              {/* Infrastructure Layers */}
              <div className="space-y-3 pb-3 border-b">
                <h4 className="text-sm font-medium text-muted-foreground">Infrastructure</h4>
                
                <div className="flex items-center justify-between">
                  <Label htmlFor="roads" className="text-sm flex items-center gap-2">
                    <Road className="h-3 w-3" />
                    Roads
                  </Label>
                  <Switch
                    id="roads"
                    checked={overlays.roads}
                    onCheckedChange={() => onToggleOverlay('roads')}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <Label htmlFor="cul-de-sacs" className="text-sm">Cul-de-sacs</Label>
                  <Switch
                    id="cul-de-sacs"
                    checked={overlays.culDeSacs}
                    onCheckedChange={() => onToggleOverlay('culDeSacs')}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <Label htmlFor="utilities" className="text-sm flex items-center gap-2">
                    <Building className="h-3 w-3" />
                    Utilities
                  </Label>
                  <Switch
                    id="utilities"
                    checked={overlays.utilities}
                    onCheckedChange={() => onToggleOverlay('utilities')}
                  />
                </div>
              </div>

              {/* Environmental Layers */}
              <div className="space-y-3 pb-3 border-b">
                <h4 className="text-sm font-medium text-muted-foreground">Environmental</h4>
                
                <div className="flex items-center justify-between">
                  <Label htmlFor="detention-area" className="text-sm flex items-center gap-2">
                    <MapPin className="h-3 w-3" />
                    Detention Area
                  </Label>
                  <Switch
                    id="detention-area"
                    checked={overlays.detentionArea}
                    onCheckedChange={() => onToggleOverlay('detentionArea')}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <Label htmlFor="setback-boundaries" className="text-sm">Setback Lines</Label>
                  <Switch
                    id="setback-boundaries"
                    checked={overlays.setbackBoundaries}
                    onCheckedChange={() => onToggleOverlay('setbackBoundaries')}
                  />
                </div>
              </div>

              {/* Survey Layer */}
              {surveyImageUrl && (
                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-muted-foreground">Survey</h4>
                  
                  <div className="flex items-center justify-between">
                    <Label htmlFor="survey-overlay" className="text-sm flex items-center gap-2">
                      <Map className="h-3 w-3" />
                      Survey Overlay
                    </Label>
                    <Switch
                      id="survey-overlay"
                      checked={overlays.surveyOverlay}
                      onCheckedChange={() => onToggleOverlay('surveyOverlay')}
                    />
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right Panel - Layout Visualization */}
      <div className="lg:col-span-3">
        <Card>
          <CardHeader>
            <CardTitle>Site Layout</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative bg-muted/20 rounded-lg p-4 min-h-[600px] flex items-center justify-center">
              {analysisData?.layoutSolution ? (
                <div className="w-full h-full">
                  <svg
                    id="layout-svg"
                    viewBox="0 0 800 600"
                    className="w-full h-full border rounded"
                    style={{ minHeight: '600px' }}
                  >
                    {/* Base layout */}
                    <SVGLayoutOverlay
                      analysisData={analysisData}
                      surveyImageUrl={surveyImageUrl}
                    />
                    
                    {/* Enhanced curved roads overlay */}
                    {overlays.curvedRoads && (
                      <g className="curved-roads-enhanced">
                        {/* Placeholder curved roads implementation */}
                        <text x="20" y="580" fontSize="10" fill="#666" fontStyle="italic">
                          🔄 Enhanced curved roads: Coming soon with proper geometry
                        </text>
                      </g>
                    )}
                    
                    {/* Enhanced detention zones overlay */}
                    {overlays.detentionZones && (
                      <g className="detention-zones-enhanced">
                        {/* Placeholder detention zones implementation */}
                        <text x="20" y="560" fontSize="10" fill="#666" fontStyle="italic">
                          🔄 Enhanced detention zones: Coming soon with stormwater calculations
                        </text>
                      </g>
                    )}
                  </svg>
                </div>
              ) : (
                <div className="text-center text-muted-foreground">
                  <Map className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No layout data available</p>
                  <p className="text-sm">Generate a layout to view the visualization</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};