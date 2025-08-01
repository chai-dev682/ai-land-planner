import React from 'react';

interface CurvedRoadSegment {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  controlX?: number;
  controlY?: number;
  width: number;
  type: 'curve' | 'cul_de_sac' | 'turnaround';
  radius?: number;
}

interface CurvedRoadRendererProps {
  roads: any[];
  siteWidth: number;
  siteHeight: number;
  scale: number;
}

export const CurvedRoadRenderer: React.FC<CurvedRoadRendererProps> = ({
  roads,
  siteWidth,
  siteHeight,
  scale
}) => {
  // Generate placeholder curved road segments based on straight roads
  const generateCurvedSegments = (): CurvedRoadSegment[] => {
    const segments: CurvedRoadSegment[] = [];
    
    // TODO: Replace with actual curved road generation algorithm
    // For now, we'll create mock curved segments at road intersections
    
    roads.forEach((road, index) => {
      const roadWidth = 24; // Standard road width
      
      // Create cul-de-sacs at dead ends
      if (road.isDeadEnd) {
        const radius = 40; // 80' diameter turnaround
        segments.push({
          id: `cul-de-sac-${index}`,
          startX: road.endX * scale,
          startY: road.endY * scale,
          endX: road.endX * scale,
          endY: road.endY * scale,
          width: roadWidth,
          type: 'cul_de_sac',
          radius: radius * scale
        });
      }
      
      // Add curves at corners (simplified approach)
      if (index > 0) {
        const prevRoad = roads[index - 1];
        const angle = Math.atan2(road.endY - road.startY, road.endX - road.startX);
        const prevAngle = Math.atan2(prevRoad.endY - prevRoad.startY, prevRoad.endX - prevRoad.startX);
        
        // If significant angle change, add a curve
        if (Math.abs(angle - prevAngle) > Math.PI / 6) {
          const curveRadius = 25 * scale;
          const midX = (road.startX + prevRoad.endX) * scale / 2;
          const midY = (road.startY + prevRoad.endY) * scale / 2;
          
          segments.push({
            id: `curve-${index}`,
            startX: prevRoad.endX * scale,
            startY: prevRoad.endY * scale,
            endX: road.startX * scale,
            endY: road.startY * scale,
            controlX: midX + curveRadius * Math.cos(angle + Math.PI / 2),
            controlY: midY + curveRadius * Math.sin(angle + Math.PI / 2),
            width: roadWidth,
            type: 'curve'
          });
        }
      }
    });
    
    return segments;
  };

  const curvedSegments = generateCurvedSegments();

  const renderCulDeSac = (segment: CurvedRoadSegment) => {
    if (!segment.radius) return null;
    
    return (
      <g key={segment.id}>
        {/* Cul-de-sac circle */}
        <circle
          cx={segment.startX}
          cy={segment.startY}
          r={segment.radius}
          fill="none"
          stroke="#666"
          strokeWidth="2"
          strokeDasharray="4,4"
        />
        
        {/* Pavement area */}
        <circle
          cx={segment.startX}
          cy={segment.startY}
          r={segment.radius - segment.width / 2}
          fill="#d4d4d4"
          fillOpacity="0.3"
        />
        
        {/* Center island (optional) */}
        <circle
          cx={segment.startX}
          cy={segment.startY}
          r={Math.max(8, segment.radius * 0.2)}
          fill="#90EE90"
          fillOpacity="0.6"
          stroke="#228B22"
          strokeWidth="1"
        />
        
        {/* Label */}
        <text
          x={segment.startX}
          y={segment.startY - segment.radius - 10}
          textAnchor="middle"
          fontSize="10"
          fill="#333"
          fontWeight="bold"
        >
          80' Turnaround
        </text>
        
        {/* Dimension line */}
        <line
          x1={segment.startX - segment.radius}
          y1={segment.startY - segment.radius - 5}
          x2={segment.startX + segment.radius}
          y2={segment.startY - segment.radius - 5}
          stroke="#666"
          strokeWidth="1"
          markerEnd="url(#arrowhead)"
          markerStart="url(#arrowhead)"
        />
      </g>
    );
  };

  const renderCurve = (segment: CurvedRoadSegment) => {
    if (!segment.controlX || !segment.controlY) return null;
    
    const pathData = `M ${segment.startX} ${segment.startY} Q ${segment.controlX} ${segment.controlY} ${segment.endX} ${segment.endY}`;
    
    return (
      <g key={segment.id}>
        {/* Curved road path */}
        <path
          d={pathData}
          fill="none"
          stroke="#d4d4d4"
          strokeWidth={segment.width}
          strokeLinecap="round"
        />
        
        {/* Road centerline */}
        <path
          d={pathData}
          fill="none"
          stroke="#666"
          strokeWidth="1"
          strokeDasharray="5,5"
        />
        
        {/* Curve radius indicator */}
        <circle
          cx={segment.controlX}
          cy={segment.controlY}
          r="3"
          fill="#ff6b6b"
          opacity="0.7"
        />
        
        {/* Label */}
        <text
          x={segment.controlX}
          y={segment.controlY - 10}
          textAnchor="middle"
          fontSize="8"
          fill="#666"
        >
          R=25'
        </text>
      </g>
    );
  };

  return (
    <g className="curved-roads">
      {/* Arrow marker definition */}
      <defs>
        <marker
          id="arrowhead"
          markerWidth="6"
          markerHeight="4"
          refX="3"
          refY="2"
          orient="auto"
        >
          <polygon
            points="0 0, 6 2, 0 4"
            fill="#666"
          />
        </marker>
      </defs>
      
      {/* Render all curved segments */}
      {curvedSegments.map(segment => {
        switch (segment.type) {
          case 'cul_de_sac':
          case 'turnaround':
            return renderCulDeSac(segment);
          case 'curve':
            return renderCurve(segment);
          default:
            return null;
        }
      })}
      
      {/* Development notes overlay */}
      <text
        x={20}
        y={siteHeight * scale - 40}
        fontSize="10"
        fill="#666"
        fontStyle="italic"
      >
        🔄 Curved Roads: Placeholder geometry - will be enhanced with proper curve algorithms
      </text>
    </g>
  );
};