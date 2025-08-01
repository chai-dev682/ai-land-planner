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
                    {/* Survey overlay background */}
                    {overlays.surveyOverlay && surveyImageUrl && (
                      <defs>
                        <pattern id="survey-bg" patternUnits="userSpaceOnUse" width="800" height="600">
                          <image
                            href={surveyImageUrl}
                            x="0"
                            y="0"
                            width="800"
                            height="600"
                            opacity="0.6"
                            preserveAspectRatio="xMidYMid slice"
                          />
                        </pattern>
                      </defs>
                    )}

                    {overlays.surveyOverlay && surveyImageUrl && (
                      <rect width="800" height="600" fill="url(#survey-bg)" />
                    )}

                    {/* Property boundary */}
                    {overlays.propertyBoundary && (
                      <rect
                        x="10"
                        y="10"
                        width="780"
                        height="580"
                        fill="none"
                        stroke="#dc2626"
                        strokeWidth="3"
                        strokeDasharray="15,10"
                      />
                    )}

                    {/* Setback boundaries */}
                    {overlays.setbackBoundaries && (
                      <rect
                        x="35"
                        y="35"
                        width="730"
                        height="530"
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="2"
                        strokeDasharray="5,5"
                        opacity="0.8"
                      />
                    )}

                    {/* Roads */}
                    {overlays.roads && analysisData?.layoutSolution?.roads && analysisData.layoutSolution.roads.map((road: any, index: number) => {
                      if (road.isDeadEnd && road.width > 30) {
                        // Render cul-de-sac as circle
                        return (
                          <g key={`road-${index}`}>
                            <circle
                              cx={road.x2}
                              cy={road.y2}
                              r={road.width / 2}
                              fill="rgba(100, 100, 100, 0.8)"
                              stroke="#666"
                              strokeWidth="2"
                            />
                            {overlays.culDeSacs && (
                              <text
                                x={road.x2}
                                y={road.y2}
                                textAnchor="middle"
                                fontSize="8"
                                fill="white"
                                fontWeight="bold"
                              >
                                CUL-DE-SAC
                              </text>
                            )}
                          </g>
                        );
                      } else {
                        // Render regular road as line
                        return (
                          <line
                            key={`road-${index}`}
                            x1={road.x1}
                            y1={road.y1}
                            x2={road.x2}
                            y2={road.y2}
                            stroke="#666"
                            strokeWidth={road.width}
                            strokeLinecap="round"
                          />
                        );
                      }
                    })}

                    {/* Lots */}
                    {overlays.lotBoundaries && analysisData?.layoutSolution?.lots && analysisData.layoutSolution.lots.map((lot: any, index: number) => (
                      <g key={`lot-${index}`}>
                        {/* Lot boundary */}
                        <rect
                          x={lot.x}
                          y={lot.y}
                          width={lot.width}
                          height={lot.height}
                          fill={lot.orientation === 'pie' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(59, 130, 246, 0.15)'}
                          stroke={lot.orientation === 'pie' ? '#22c55e' : '#3b82f6'}
                          strokeWidth="1.5"
                        />
                        
                        {/* Lot numbers */}
                        {overlays.lotNumbers && (
                          <text
                            x={lot.x + lot.width / 2}
                            y={lot.y + 14}
                            textAnchor="middle"
                            fontSize="12"
                            fill="#1e40af"
                            fontWeight="bold"
                          >
                            {index + 1}
                          </text>
                        )}
                        
                        {/* House footprints */}
                        {overlays.houseFootprints && (
                          <rect
                            x={lot.x + 10}
                            y={lot.y + 25}
                            width={lot.width - 20}
                            height={lot.height - 45}
                            fill="rgba(75, 85, 99, 0.7)"
                            stroke="#374151"
                            strokeWidth="1"
                          />
                        )}
                      </g>
                    ))}

                    {/* Detention area */}
                    {overlays.detentionArea && analysisData?.layoutSolution?.detentionArea && (
                      <ellipse
                        cx="400"
                        cy="300"
                        rx="60"
                        ry="40"
                        fill="rgba(59, 130, 246, 0.4)"
                        stroke="#2563eb"
                        strokeWidth="2"
                      />
                    )}

                    {/* Utilities */}
                    {overlays.utilities && (
                      <g>
                        <line x1="50" y1="550" x2="750" y2="550" stroke="#3b82f6" strokeWidth="3" strokeDasharray="10,5" opacity="0.7" />
                        <line x1="50" y1="570" x2="750" y2="570" stroke="#8b5cf6" strokeWidth="3" strokeDasharray="10,5" opacity="0.7" />
                        <line x1="50" y1="590" x2="750" y2="590" stroke="#f59e0b" strokeWidth="3" strokeDasharray="10,5" opacity="0.7" />
                        <text x="760" y="555" fontSize="8" fill="#3b82f6">WATER</text>
                        <text x="760" y="575" fontSize="8" fill="#8b5cf6">SEWER</text>
                        <text x="760" y="595" fontSize="8" fill="#f59e0b">ELECTRIC</text>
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