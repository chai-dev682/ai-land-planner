import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { MapPin, Satellite, Layers, Settings } from 'lucide-react';

interface SVGLayoutOverlayProps {
  surveyImageUrl?: string;
  analysisData?: any;
  width?: number;
  height?: number;
}

export const SVGLayoutOverlay: React.FC<SVGLayoutOverlayProps> = ({
  surveyImageUrl,
  analysisData,
  width = 800,
  height = 600
}) => {
  const [showLots, setShowLots] = useState(true);
  const [showRoads, setShowRoads] = useState(true);
  const [showUtilities, setShowUtilities] = useState(true);
  const [showSetbacks, setShowSetbacks] = useState(true);
  const [lotOpacity, setLotOpacity] = useState(0.3);
  const { toast } = useToast();

  // Generate lots from AI layout solution
  const generateLots = () => {
    // First check if we have AI-generated layout solution
    if (analysisData?.layoutSolution?.lots) {
      console.log('SVGLayoutOverlay - Using layoutSolution data');
      const solutionLots = analysisData.layoutSolution.lots;
      
      return solutionLots.map((lot) => ({
        id: lot.id,
        x: lot.x,
        y: lot.y,
        width: lot.width,
        height: lot.height,
        lotNumber: lot.id.split('_').pop() || '1',
        area: lot.area,
        frontage: lot.frontage,
        shape: lot.orientation || 'rectangular'
      }));
    }
    
    // Check for legacy subdivisionDesign structure
    if (analysisData?.subdivisionDesign?.lots) {
      console.log('SVGLayoutOverlay - Using subdivisionDesign data');
      const designLots = analysisData.subdivisionDesign.lots;
      const siteData = analysisData.siteData;
      
      // Scale lots to SVG viewport
      const scaleX = width / (siteData?.propertyWidth || 1000);
      const scaleY = height / (siteData?.propertyDepth || 1000);
      
      return designLots.map((lot) => ({
        id: `lot-${lot.lotNumber}`,
        x: lot.x * scaleX,
        y: lot.y * scaleY,
        width: lot.width * scaleX,
        height: lot.depth * scaleY,
        lotNumber: lot.lotNumber,
        area: lot.area,
        frontage: lot.frontage,
        shape: lot.shape || 'rectangular'
      }));
    }
    
    // Fallback to basic grid layout
    if (!analysisData?.zoningRecommendations) return [];

    const lots = [];
    const recommendations = analysisData.zoningRecommendations;
    const minLotSize = recommendations.minimumLotSize || 8000;
    const lotWidth = Math.sqrt(minLotSize * 0.6);
    const lotHeight = minLotSize / lotWidth;

    // Scale to SVG dimensions
    const scaledWidth = (lotWidth / 100) * width * 0.08;
    const scaledHeight = (lotHeight / 100) * height * 0.08;

    const lotsPerRow = Math.floor((width * 0.8) / (scaledWidth + 10));
    const rowCount = Math.floor((height * 0.8) / (scaledHeight + 15));

    for (let row = 0; row < rowCount; row++) {
      for (let col = 0; col < lotsPerRow; col++) {
        const x = width * 0.1 + col * (scaledWidth + 10);
        const y = height * 0.1 + row * (scaledHeight + 15);

        lots.push({
          id: `lot-${row}-${col}`,
          x,
          y,
          width: scaledWidth,
          height: scaledHeight,
          lotNumber: row * lotsPerRow + col + 1,
          area: minLotSize,
          shape: 'rectangular'
        });
      }
    }

    return lots;
  };

  // Generate road network from AI layout solution
  const generateRoads = () => {
    // Use AI-generated layout solution roads if available
    if (analysisData?.layoutSolution?.roads) {
      console.log('SVGLayoutOverlay - Using layoutSolution roads');
      const solutionRoads = analysisData.layoutSolution.roads;
      
      return solutionRoads.map((road, index) => {
        if (road.isDeadEnd) {
          // Create cul-de-sac
          return {
            id: road.id,
            type: 'cul-de-sac',
            name: road.id,
            isCulDeSac: true,
            centerX: road.x2,
            centerY: road.y2,
            radius: road.width / 2,
            width: road.width
          };
        } else {
          // Regular road
          return {
            id: road.id,
            type: road.type,
            name: road.id,
            x1: road.x1,
            y1: road.y1,
            x2: road.x2,
            y2: road.y2,
            width: road.width
          };
        }
      });
    }
    
    // Use AI-generated subdivision design roads if available (legacy)
    if (analysisData?.subdivisionDesign?.roads) {
      const designRoads = analysisData.subdivisionDesign.roads;
      const siteData = analysisData.siteData;
      
      // Scale roads to SVG viewport
      const scaleX = width / (siteData?.propertyWidth || 1000);
      const scaleY = height / (siteData?.propertyDepth || 1000);
      
      return designRoads.map((road, index) => {
        if (road.isCurved && road.type === 'cul-de-sac') {
          // Create curved path for cul-de-sac
          const centerX = road.centerX * scaleX;
          const centerY = road.centerY * scaleY;
          const radius = road.radius * scaleX;
          return {
            id: `road-${index}`,
            type: road.type,
            name: road.name,
            isCulDeSac: true,
            centerX,
            centerY,
            radius,
            width: road.width
          };
        } else {
          // Regular road
          return {
            id: `road-${index}`,
            type: road.type,
            name: road.name,
            points: `M${road.startX * scaleX},${road.startY * scaleY} L${road.endX * scaleX},${road.endY * scaleY}`,
            width: road.width * (scaleX + scaleY) / 2
          };
        }
      });
    }
    
    // Fallback road network
    const roads = [
      // Main access road
      {
        id: 'main-road',
        type: 'main',
        points: `M${width * 0.05},${height * 0.5} L${width * 0.95},${height * 0.5}`,
        width: 25
      },
      // Internal roads
      ...Array.from({ length: 3 }, (_, i) => ({
        id: `internal-road-${i}`,
        type: 'internal',
        points: `M${width * (0.25 + i * 0.25)},${height * 0.1} L${width * (0.25 + i * 0.25)},${height * 0.9}`,
        width: 15
      }))
    ];

    return roads;
  };

  // Generate utility lines
  const generateUtilities = () => {
    return [
      {
        id: 'water-main',
        type: 'water',
        points: `M${width * 0.1},${height * 0.85} L${width * 0.9},${height * 0.85}`,
        color: '#3b82f6'
      },
      {
        id: 'sewer-main',
        type: 'sewer',
        points: `M${width * 0.1},${height * 0.9} L${width * 0.9},${height * 0.9}`,
        color: '#8b5cf6'
      },
      {
        id: 'electric-main',
        type: 'electric',
        points: `M${width * 0.1},${height * 0.95} L${width * 0.9},${height * 0.95}`,
        color: '#f59e0b'
      }
    ];
  };

  const lots = generateLots();
  const roads = generateRoads();
  const utilities = generateUtilities();

  const setbacks = analysisData?.zoningRecommendations?.suggestedSetbacks;

  const exportSVG = () => {
    const svgElement = document.getElementById('layout-svg');
    if (!svgElement) return;

    const serializer = new XMLSerializer();
    const svgData = serializer.serializeToString(svgElement);
    const blob = new Blob([svgData], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.download = 'subdivision-layout.svg';
    link.href = url;
    link.click();

    URL.revokeObjectURL(url);
    toast({
      title: "SVG Exported",
      description: "Layout exported as SVG file"
    });
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5" />
            SVG Layout Controls
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="show-lots"
                checked={showLots}
                onChange={(e) => setShowLots(e.target.checked)}
                className="rounded"
              />
              <Label htmlFor="show-lots">Lots</Label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="show-roads"
                checked={showRoads}
                onChange={(e) => setShowRoads(e.target.checked)}
                className="rounded"
              />
              <Label htmlFor="show-roads">Roads</Label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="show-utilities"
                checked={showUtilities}
                onChange={(e) => setShowUtilities(e.target.checked)}
                className="rounded"
              />
              <Label htmlFor="show-utilities">Utilities</Label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="show-setbacks"
                checked={showSetbacks}
                onChange={(e) => setShowSetbacks(e.target.checked)}
                className="rounded"
              />
              <Label htmlFor="show-setbacks">Setbacks</Label>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Label htmlFor="lot-opacity">Lot Opacity:</Label>
              <Input
                id="lot-opacity"
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={lotOpacity}
                onChange={(e) => setLotOpacity(parseFloat(e.target.value))}
                className="w-20"
              />
              <span className="text-sm text-muted-foreground">{Math.round(lotOpacity * 100)}%</span>
            </div>
            <Button onClick={exportSVG} size="sm" variant="outline">
              Export SVG
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* SVG Layout */}
      <Card>
        <CardContent className="p-0">
          <div className="relative bg-gray-50 rounded-lg overflow-hidden">
            <svg
              id="layout-svg"
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              className="border border-gray-200"
            >
              {/* Background Survey Image */}
              {surveyImageUrl && (
                <defs>
                  <pattern id="survey-bg" patternUnits="userSpaceOnUse" width={width} height={height}>
                    <image
                      href={surveyImageUrl}
                      x="0"
                      y="0"
                      width={width}
                      height={height}
                      opacity="0.6"
                      preserveAspectRatio="xMidYMid slice"
                    />
                  </pattern>
                </defs>
              )}

              {surveyImageUrl && (
                <rect
                  width={width}
                  height={height}
                  fill="url(#survey-bg)"
                />
              )}

              {/* Property Boundary */}
              <rect
                x="10"
                y="10"
                width={width - 20}
                height={height - 20}
                fill="none"
                stroke="#dc2626"
                strokeWidth="3"
                strokeDasharray="15,10"
              />

              {/* Setback Lines */}
              {showSetbacks && setbacks && (
                <rect
                  x={10 + (setbacks.side || 10)}
                  y={10 + (setbacks.front || 25)}
                  width={width - 20 - 2 * (setbacks.side || 10)}
                  height={height - 20 - (setbacks.front || 25) - (setbacks.rear || 20)}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="2"
                  strokeDasharray="5,5"
                  opacity="0.8"
                />
              )}

              {/* AI-Generated Roads */}
              {showRoads && roads.map((road) => (
                <g key={road.id}>
                  {road.isCulDeSac ? (
                    // Render cul-de-sac as circle
                    <>
                      <circle
                        cx={road.centerX}
                        cy={road.centerY}
                        r={road.radius}
                        fill="rgba(75, 85, 99, 0.8)"
                        stroke="#374151"
                        strokeWidth="2"
                      />
                      <text
                        x={road.centerX}
                        y={road.centerY}
                        textAnchor="middle"
                        fontSize="10"
                        fill="white"
                        fontWeight="bold"
                      >
                        {road.name || 'CUL-DE-SAC'}
                      </text>
                    </>
                  ) : (
                    // Regular road
                    <>
                      <path
                        d={road.points}
                        stroke="#4b5563"
                        strokeWidth={road.width || 20}
                        fill="none"
                        opacity="0.8"
                        strokeLinecap="round"
                      />
                      {road.name && (
                        <text
                          x={road.points ? 
                            (parseFloat(road.points.split('M')[1].split(',')[0]) + 
                             parseFloat(road.points.split('L')[1].split(',')[0])) / 2 : 
                            width / 2}
                          y={road.points ? 
                            (parseFloat(road.points.split(',')[1].split(' ')[0]) + 
                             parseFloat(road.points.split(',')[2])) / 2 - 5 : 
                            height * 0.5 - 5}
                          textAnchor="middle"
                          fontSize="10"
                          fill="#374151"
                          fontWeight="bold"
                        >
                          {road.name}
                        </text>
                      )}
                    </>
                  )}
                </g>
              ))}

              {/* Utility Lines */}
              {showUtilities && utilities.map((utility) => (
                <g key={utility.id}>
                  <path
                    d={utility.points}
                    stroke={utility.color}
                    strokeWidth="3"
                    strokeDasharray="10,5"
                    fill="none"
                    opacity="0.7"
                  />
                  <text
                    x={width * 0.95}
                    y={parseFloat(utility.points.split(',')[1].split(' ')[0]) + 15}
                    textAnchor="end"
                    fontSize="10"
                    fill={utility.color}
                    fontWeight="500"
                  >
                    {utility.type.toUpperCase()}
                  </text>
                </g>
              ))}

              {/* Render actual generated roads */}
              {showRoads && analysisData?.layoutSolution?.roads && analysisData.layoutSolution.roads.map((road: any, index: number) => {
                if (road.isDeadEnd && road.width > 30) {
                  // Render cul-de-sac as circle
                  return (
                    <g key={`generated-road-${index}`}>
                      <circle
                        cx={road.x2}
                        cy={road.y2}
                        r={road.width / 2}
                        fill="rgba(100, 100, 100, 0.8)"
                        stroke="#666"
                        strokeWidth="2"
                      />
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
                    </g>
                  );
                } else {
                  // Render regular road as line
                  return (
                    <line
                      key={`generated-road-${index}`}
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

              {/* Render actual generated lots */}
              {showLots && analysisData?.layoutSolution?.lots && analysisData.layoutSolution.lots.map((lot: any, index: number) => (
                <g key={`generated-lot-${index}`}>
                  {/* Lot boundary */}
                  <rect
                    x={lot.x}
                    y={lot.y}
                    width={lot.width}
                    height={lot.height}
                    fill={lot.orientation === 'cul_de_sac' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(59, 130, 246, 0.15)'}
                    fillOpacity={lotOpacity}
                    stroke={lot.orientation === 'cul_de_sac' ? '#22c55e' : '#3b82f6'}
                    strokeWidth="1.5"
                  />
                  
                  {/* House footprint if available */}
                  {lot.houseFootprint && (
                    <rect
                      x={lot.houseFootprint.x}
                      y={lot.houseFootprint.y}
                      width={lot.houseFootprint.width}
                      height={lot.houseFootprint.height}
                      fill="rgba(75, 85, 99, 0.7)"
                      stroke="#374151"
                      strokeWidth="1"
                    />
                  )}
                  
                  {/* Lot number */}
                  <text
                    x={lot.x + lot.width / 2}
                    y={lot.y + 14}
                    textAnchor="middle"
                    fontSize="12"
                    fill="#1e40af"
                    fontWeight="bold"
                  >
                    {lot.lotNumber || index + 1}
                  </text>
                  
                  {/* Lot area */}
                  <text
                    x={lot.x + lot.width / 2}
                    y={lot.y + lot.height - 8}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#6b7280"
                  >
                    {Math.round(lot.area).toLocaleString()} sf
                  </text>
                </g>
              ))}

              {/* Enhanced Layout Solution Infrastructure */}
              {analysisData?.layoutSolution?.infrastructure && analysisData.layoutSolution.infrastructure.map((infra: any, index: number) => (
                <g key={`layout-infrastructure-${index}`}>
                  {infra.type === 'detention_pond' && (
                    <>
                      <ellipse
                        cx={infra.x + infra.width / 2}
                        cy={infra.y + infra.height / 2}
                        rx={infra.width / 2}
                        ry={infra.height / 2}
                        fill="rgba(59, 130, 246, 0.5)"
                        stroke="#2563eb"
                        strokeWidth="2"
                      />
                      <text
                        x={infra.x + infra.width / 2}
                        y={infra.y + infra.height / 2 - 5}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#1e40af"
                        fontWeight="bold"
                      >
                        DETENTION
                      </text>
                      <text
                        x={infra.x + infra.width / 2}
                        y={infra.y + infra.height / 2 + 8}
                        textAnchor="middle"
                        fontSize="8"
                        fill="#1e40af"
                      >
                        {Math.round(infra.area).toLocaleString()} SF
                      </text>
                    </>
                  )}
                </g>
              ))}

              {/* AI-Generated Infrastructure (Detention Ponds, etc.) */}
              {analysisData?.subdivisionDesign?.infrastructure && analysisData.subdivisionDesign.infrastructure.map((infra: any, index: number) => {
                const siteData = analysisData.siteData;
                const scaleX = width / (siteData?.propertyWidth || 1000);
                const scaleY = height / (siteData?.propertyDepth || 1000);
                
                return (
                  <g key={`infrastructure-${index}`}>
                    {infra.type === 'detention_pond' && (
                      <>
                        <ellipse
                          cx={infra.x * scaleX + (infra.width * scaleX) / 2}
                          cy={infra.y * scaleY + (infra.height * scaleY) / 2}
                          rx={(infra.width * scaleX) / 2}
                          ry={(infra.height * scaleY) / 2}
                          fill="rgba(59, 130, 246, 0.4)"
                          stroke="#2563eb"
                          strokeWidth="2"
                        />
                        <text
                          x={infra.x * scaleX + (infra.width * scaleX) / 2}
                          y={infra.y * scaleY + (infra.height * scaleY) / 2}
                          textAnchor="middle"
                          fontSize="10"
                          fill="#1e40af"
                          fontWeight="bold"
                        >
                          DETENTION
                        </text>
                        <text
                          x={infra.x * scaleX + (infra.width * scaleX) / 2}
                          y={infra.y * scaleY + (infra.height * scaleY) / 2 + 12}
                          textAnchor="middle"
                          fontSize="8"
                          fill="#1e40af"
                        >
                          POND
                        </text>
                      </>
                    )}
                  </g>
                );
              })}

              {/* AI-Generated Lots from Subdivision Design */}
              {showLots && analysisData?.subdivisionDesign?.lots && analysisData.subdivisionDesign.lots.map((lot: any) => {
                const siteData = analysisData.siteData;
                const scaleX = width / (siteData?.propertyWidth || 1000);
                const scaleY = height / (siteData?.propertyDepth || 1000);
                
                return (
                  <g key={`ai-lot-${lot.lotNumber}`}>
                    <rect
                      x={lot.x * scaleX}
                      y={lot.y * scaleY}
                      width={lot.width * scaleX}
                      height={lot.depth * scaleY}
                      fill={lot.shape === 'pie-shaped' ? 'rgba(147, 197, 114, 0.4)' : 'rgba(34, 197, 94, 0.4)'}
                      fillOpacity={lotOpacity}
                      stroke={lot.shape === 'pie-shaped' ? '#93c572' : '#22c55e'}
                      strokeWidth="1.5"
                    />
                    <text
                      x={lot.x * scaleX + (lot.width * scaleX) / 2}
                      y={lot.y * scaleY + (lot.depth * scaleY) / 2}
                      textAnchor="middle"
                      fontSize="12"
                      fill="#166534"
                      dy="0.3em"
                      fontWeight="bold"
                    >
                      {lot.lotNumber}
                    </text>
                    <text
                      x={lot.x * scaleX + (lot.width * scaleX) / 2}
                      y={lot.y * scaleY + (lot.depth * scaleY) / 2 + 14}
                      textAnchor="middle"
                      fontSize="8"
                      fill="#166534"
                      dy="0.3em"
                    >
                      {Math.round(lot.area).toLocaleString()} SF
                    </text>
                  </g>
                );
              })}

              {/* Fallback: Render generated lots if no layout solution */}
              {showLots && !analysisData?.subdivisionDesign?.lots && !analysisData?.layoutSolution?.lots && lots.map((lot) => (
                <g key={lot.id}>
                  <rect
                    x={lot.x}
                    y={lot.y}
                    width={lot.width}
                    height={lot.height}
                    fill="#22c55e"
                    fillOpacity={lotOpacity}
                    stroke="#16a34a"
                    strokeWidth="1"
                  />
                  <text
                    x={lot.x + lot.width / 2}
                    y={lot.y + lot.height / 2}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#166534"
                    fontWeight="bold"
                  >
                    {lot.lotNumber}
                  </text>
                </g>
              ))}

              {/* Legend */}
              <g id="legend" transform={`translate(${width - 150}, 20)`}>
                <rect x="0" y="0" width="140" height="120" fill="white" fillOpacity="0.9" stroke="#d1d5db" strokeWidth="1" rx="4"/>
                <text x="10" y="20" fontSize="12" fontWeight="bold" fill="#374151">Legend</text>
                
                <line x1="10" y1="35" x2="25" y2="35" stroke="#dc2626" strokeWidth="3" strokeDasharray="15,10"/>
                <text x="30" y="39" fontSize="10" fill="#374151">Boundary</text>
                
                <rect x="10" y="45" width="15" height="8" fill="#22c55e" fillOpacity={lotOpacity} stroke="#16a34a"/>
                <text x="30" y="53" fontSize="10" fill="#374151">Lots</text>
                
                <line x1="10" y1="65" x2="25" y2="65" stroke="#6b7280" strokeWidth="3"/>
                <text x="30" y="69" fontSize="10" fill="#374151">Roads</text>
                
                <line x1="10" y1="80" x2="25" y2="80" stroke="#3b82f6" strokeWidth="2" strokeDasharray="5,3"/>
                <text x="30" y="84" fontSize="10" fill="#374151">Utilities</text>
                
                <line x1="10" y1="95" x2="25" y2="95" stroke="#f59e0b" strokeWidth="2" strokeDasharray="5,5"/>
                <text x="30" y="99" fontSize="10" fill="#374151">Setbacks</text>
              </g>
            </svg>
          </div>
        </CardContent>
      </Card>

      {/* Statistics */}
      <Card>
        <CardHeader>
          <CardTitle>Subdivision Layout Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="font-medium">Total Lots</p>
              <p className="text-2xl font-bold text-primary">
                {analysisData?.statistics?.totalLots || 
                 analysisData?.subdivisionDesign?.totalLots || 
                 analysisData?.layoutSolution?.lots?.length || 
                 lots.length || 0}
              </p>
            </div>
            <div>
              <p className="font-medium">Average Lot Size</p>
              <p className="text-lg font-bold text-primary">
                {analysisData?.statistics?.averageLotSize ? 
                  `${Math.round(analysisData.statistics.averageLotSize).toLocaleString()} SF` : 
                  'N/A'}
              </p>
            </div>
            <div>
              <p className="font-medium">Road Length</p>
              <p className="text-lg font-bold text-primary">
                {analysisData?.statistics?.totalRoadLength ? 
                  `${Math.round(analysisData.statistics.totalRoadLength).toLocaleString()} ft` : 
                  Math.round(analysisData?.layoutSolution?.totalRoadLength || 0) + ' ft'}
              </p>
            </div>
            <div>
              <p className="font-medium">Open Space</p>
              <p className="text-lg font-bold text-primary">
                {analysisData?.statistics?.openSpace ? 
                  `${analysisData.statistics.openSpace.toFixed(1)} acres` : 
                  'N/A'}
              </p>
            </div>
            <div>
              <p className="font-medium">Detention Area</p>
              <p className="text-lg font-bold text-primary">
                {analysisData?.statistics?.detentionArea ? 
                  `${Math.round(analysisData.statistics.detentionArea).toLocaleString()} SF` : 
                  'N/A'}
              </p>
            </div>
            <div>
              <p className="font-medium">Lot Yield</p>
              <p className="text-lg font-bold text-primary">
                {analysisData?.statistics?.lotYield ? 
                  `${analysisData.statistics.lotYield.toFixed(1)} lots/acre` : 
                  'N/A'}
              </p>
            </div>
            <div>
              <p className="font-medium">Efficiency</p>
              <p className="text-lg font-bold text-primary">
                {analysisData?.statistics?.efficiency ? 
                  `${Math.round(analysisData.statistics.efficiency)}%` : 
                  Math.round((analysisData?.layoutSolution?.efficiency || 0) * 100) + '%'}
              </p>
            </div>
            <div>
              <p className="font-medium">Total Site</p>
              <p className="text-lg font-bold text-primary">
                {analysisData?.siteData?.totalAcres ? 
                  `${analysisData.siteData.totalAcres} acres` : 
                  'N/A'}
              </p>
            </div>
          </div>
          
          {/* AI Subdivision Design Stats */}
          {analysisData?.subdivisionDesign?.lots && (
            <div className="mt-4 pt-4 border-t">
              <h4 className="font-semibold mb-2">Lot Distribution</h4>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Rectangular Lots</p>
                  <p className="font-medium">
                    {analysisData.subdivisionDesign.lots.filter((lot: any) => lot.shape === 'rectangular').length}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Pie-Shaped Lots</p>
                  <p className="font-medium">
                    {analysisData.subdivisionDesign.lots.filter((lot: any) => lot.shape === 'pie-shaped').length}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Irregular Lots</p>
                  <p className="font-medium">
                    {analysisData.subdivisionDesign.lots.filter((lot: any) => lot.shape === 'irregular').length}
                  </p>
                </div>
              </div>
            </div>
          )}
          
          {/* Fallback to layoutSolution stats */}
          {!analysisData?.subdivisionDesign?.lots && analysisData?.layoutSolution?.lots && (
            <div className="mt-4 pt-4 border-t">
              <h4 className="font-semibold mb-2">Lot Distribution</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Standard Lots</p>
                  <p className="font-medium">
                    {analysisData.layoutSolution.lots.filter((lot: any) => lot.orientation !== 'pie').length}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Pie Lots (Cul-de-sac)</p>
                  <p className="font-medium">
                    {analysisData.layoutSolution.lots.filter((lot: any) => lot.orientation === 'pie').length}
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};