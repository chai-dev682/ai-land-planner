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

  // Generate lots based on AI analysis
  const generateLots = () => {
    if (!analysisData?.zoningRecommendations) return [];

    const lots = [];
    const recommendations = analysisData.zoningRecommendations;
    const minLotSize = recommendations.minimumLotSize || 5000;
    const lotWidth = Math.sqrt(minLotSize * 0.6);
    const lotHeight = minLotSize / lotWidth;

    // Scale to SVG dimensions
    const scaledWidth = (lotWidth / 100) * width * 0.1;
    const scaledHeight = (lotHeight / 100) * height * 0.1;

    const lotsPerRow = Math.floor((width * 0.8) / (scaledWidth + 15));
    const rowCount = Math.floor((height * 0.8) / (scaledHeight + 20));

    for (let row = 0; row < rowCount; row++) {
      for (let col = 0; col < lotsPerRow; col++) {
        const x = width * 0.1 + col * (scaledWidth + 15);
        const y = height * 0.1 + row * (scaledHeight + 20);

        lots.push({
          id: `lot-${row}-${col}`,
          x,
          y,
          width: scaledWidth,
          height: scaledHeight,
          lotNumber: row * lotsPerRow + col + 1
        });
      }
    }

    return lots;
  };

  // Generate road network
  const generateRoads = () => {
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

              {/* Roads */}
              {showRoads && roads.map((road) => (
                <g key={road.id}>
                  <path
                    d={road.points}
                    stroke="#6b7280"
                    strokeWidth={road.width}
                    fill="none"
                    opacity="0.8"
                  />
                  {road.type === 'main' && (
                    <text
                      x={width / 2}
                      y={height * 0.5 - 5}
                      textAnchor="middle"
                      fontSize="12"
                      fill="#374151"
                      fontWeight="bold"
                    >
                      Main Access Road
                    </text>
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
                        cx={road.x1}
                        cy={road.y1}
                        r={road.width / 2}
                        fill="rgba(100, 100, 100, 0.8)"
                        stroke="#666"
                        strokeWidth="2"
                      />
                      <text
                        x={road.x1}
                        y={road.y1}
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
                  <rect
                    x={lot.x}
                    y={lot.y}
                    width={lot.width}
                    height={lot.height}
                    fill={lot.orientation === 'pie' ? 'rgba(147, 197, 114, 0.4)' : 'rgba(74, 144, 226, 0.3)'}
                    fillOpacity={lotOpacity}
                    stroke={lot.orientation === 'pie' ? '#93c572' : '#4a90e2'}
                    strokeWidth="1"
                  />
                  <text
                    x={lot.x + lot.width / 2}
                    y={lot.y + lot.height / 2}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#333"
                    dy="0.3em"
                    fontWeight="bold"
                  >
                    {index + 1}
                  </text>
                  <text
                    x={lot.x + lot.width / 2}
                    y={lot.y + lot.height / 2 + 12}
                    textAnchor="middle"
                    fontSize="8"
                    fill="#666"
                    dy="0.3em"
                  >
                    {Math.round(lot.area).toLocaleString()} SF
                  </text>
                </g>
              ))}

              {/* Fallback: Render generated lots if no layout solution */}
              {showLots && !analysisData?.layoutSolution?.lots && lots.map((lot) => (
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
          <CardTitle>Generated Layout Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="font-medium">Total Lots</p>
              <p className="text-2xl font-bold text-primary">
                {analysisData?.layoutSolution?.lots?.length || lots.length || 0}
              </p>
            </div>
            <div>
              <p className="font-medium">Roads & Cul-de-sacs</p>
              <p className="text-2xl font-bold text-primary">
                {analysisData?.layoutSolution?.roads?.length || roads.length || 0}
              </p>
            </div>
            <div>
              <p className="font-medium">Road Length</p>
              <p className="text-2xl font-bold text-primary">
                {Math.round(analysisData?.layoutSolution?.totalRoadLength || 0)} ft
              </p>
            </div>
            <div>
              <p className="font-medium">Efficiency</p>
              <p className="text-2xl font-bold text-primary">
                {Math.round((analysisData?.layoutSolution?.efficiency || 0) * 100)}%
              </p>
            </div>
          </div>
          
          {analysisData?.layoutSolution?.lots && (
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