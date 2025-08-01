import React from 'react';

interface DetentionZone {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  area: number;
  type: 'pond' | 'basin' | 'bioretention';
  depth: number;
  outletX?: number;
  outletY?: number;
}

interface DetentionZoneRendererProps {
  siteWidth: number;
  siteHeight: number;
  scale: number;
  buildableArea: number;
  detentionPercent?: number;
}

export const DetentionZoneRenderer: React.FC<DetentionZoneRendererProps> = ({
  siteWidth,
  siteHeight,
  scale,
  buildableArea,
  detentionPercent = 10
}) => {
  // Calculate detention requirements
  const totalSiteArea = siteWidth * siteHeight;
  const requiredDetentionArea = totalSiteArea * (detentionPercent / 100);
  
  // Generate placeholder detention zones
  const generateDetentionZones = (): DetentionZone[] => {
    const zones: DetentionZone[] = [];
    
    // TODO: Replace with actual stormwater calculation and optimal placement algorithm
    // For now, create mock detention zones based on site geometry
    
    // Main detention pond (70% of total requirement)
    const mainPondArea = requiredDetentionArea * 0.7;
    const mainPondSize = Math.sqrt(mainPondArea);
    
    zones.push({
      id: 'main-pond',
      x: siteWidth * 0.1, // 10% from left edge
      y: siteHeight * 0.75, // Bottom quarter of site
      width: mainPondSize * 1.5, // Rectangular shape
      height: mainPondSize * 0.7,
      area: mainPondArea,
      type: 'pond',
      depth: 6, // 6 feet deep
      outletX: siteWidth * 0.1 + mainPondSize * 1.5,
      outletY: siteHeight * 0.75 + mainPondSize * 0.35
    });
    
    // Secondary bioretention areas (30% of total requirement)
    const secondaryArea = requiredDetentionArea * 0.3;
    const numBioretention = 3;
    const bioSize = Math.sqrt(secondaryArea / numBioretention);
    
    for (let i = 0; i < numBioretention; i++) {
      zones.push({
        id: `bioretention-${i + 1}`,
        x: siteWidth * (0.3 + i * 0.25),
        y: siteHeight * 0.05, // Top of site
        width: bioSize,
        height: bioSize * 0.8,
        area: secondaryArea / numBioretention,
        type: 'bioretention',
        depth: 2 // 2 feet deep
      });
    }
    
    return zones;
  };

  const detentionZones = generateDetentionZones();

  const renderPond = (zone: DetentionZone) => {
    const x = zone.x * scale;
    const y = zone.y * scale;
    const width = zone.width * scale;
    const height = zone.height * scale;
    
    return (
      <g key={zone.id}>
        {/* Pond boundary */}
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill="#4A90E2"
          fillOpacity="0.3"
          stroke="#2E5C8A"
          strokeWidth="2"
          rx="8"
        />
        
        {/* Water surface texture */}
        <pattern id="water-pattern" patternUnits="userSpaceOnUse" width="20" height="20">
          <path d="M0,10 Q5,5 10,10 Q15,15 20,10" stroke="#4A90E2" strokeWidth="1" fill="none" opacity="0.5" />
        </pattern>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill="url(#water-pattern)"
          rx="8"
        />
        
        {/* Pond label */}
        <text
          x={x + width / 2}
          y={y + height / 2}
          textAnchor="middle"
          fontSize="12"
          fill="#2E5C8A"
          fontWeight="bold"
        >
          Detention Pond
        </text>
        
        {/* Area label */}
        <text
          x={x + width / 2}
          y={y + height / 2 + 15}
          textAnchor="middle"
          fontSize="10"
          fill="#2E5C8A"
        >
          {Math.round(zone.area).toLocaleString()} SF
        </text>
        
        {/* Depth label */}
        <text
          x={x + width / 2}
          y={y + height / 2 + 28}
          textAnchor="middle"
          fontSize="9"
          fill="#666"
        >
          {zone.depth}' Deep
        </text>
        
        {/* Outlet pipe */}
        {zone.outletX && zone.outletY && (
          <g>
            <circle
              cx={zone.outletX * scale}
              cy={zone.outletY * scale}
              r="4"
              fill="#333"
              stroke="#666"
              strokeWidth="1"
            />
            <text
              x={zone.outletX * scale + 8}
              y={zone.outletY * scale + 3}
              fontSize="8"
              fill="#333"
            >
              Outlet
            </text>
          </g>
        )}
        
        {/* Dimension lines */}
        <g stroke="#666" strokeWidth="1" fill="#666" fontSize="8">
          {/* Width dimension */}
          <line
            x1={x}
            y1={y - 15}
            x2={x + width}
            y2={y - 15}
            markerEnd="url(#arrowhead)"
            markerStart="url(#arrowhead)"
          />
          <text
            x={x + width / 2}
            y={y - 20}
            textAnchor="middle"
          >
            {Math.round(zone.width)}'
          </text>
          
          {/* Height dimension */}
          <line
            x1={x - 15}
            y1={y}
            x2={x - 15}
            y2={y + height}
            markerEnd="url(#arrowhead)"
            markerStart="url(#arrowhead)"
          />
          <text
            x={x - 20}
            y={y + height / 2}
            textAnchor="middle"
            transform={`rotate(-90, ${x - 20}, ${y + height / 2})`}
          >
            {Math.round(zone.height)}'
          </text>
        </g>
      </g>
    );
  };

  const renderBioretention = (zone: DetentionZone) => {
    const x = zone.x * scale;
    const y = zone.y * scale;
    const width = zone.width * scale;
    const height = zone.height * scale;
    
    return (
      <g key={zone.id}>
        {/* Bioretention boundary */}
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill="#90EE90"
          fillOpacity="0.4"
          stroke="#228B22"
          strokeWidth="2"
          strokeDasharray="4,4"
          rx="4"
        />
        
        {/* Plant symbols */}
        {Array.from({ length: 6 }).map((_, i) => (
          <circle
            key={i}
            cx={x + (i % 3 + 1) * width / 4}
            cy={y + Math.floor(i / 3 + 1) * height / 3}
            r="2"
            fill="#228B22"
          />
        ))}
        
        {/* Label */}
        <text
          x={x + width / 2}
          y={y - 5}
          textAnchor="middle"
          fontSize="9"
          fill="#228B22"
          fontWeight="bold"
        >
          Bioretention
        </text>
        
        {/* Area label */}
        <text
          x={x + width / 2}
          y={y + height + 12}
          textAnchor="middle"
          fontSize="8"
          fill="#228B22"
        >
          {Math.round(zone.area).toLocaleString()} SF
        </text>
      </g>
    );
  };

  const totalDetentionArea = detentionZones.reduce((sum, zone) => sum + zone.area, 0);
  const actualPercent = (totalDetentionArea / totalSiteArea) * 100;

  return (
    <g className="detention-zones">
      {/* Pattern definitions */}
      <defs>
        <pattern id="water-pattern" patternUnits="userSpaceOnUse" width="20" height="20">
          <path d="M0,10 Q5,5 10,10 Q15,15 20,10" stroke="#4A90E2" strokeWidth="1" fill="none" opacity="0.5" />
        </pattern>
      </defs>
      
      {/* Render all detention zones */}
      {detentionZones.map(zone => {
        switch (zone.type) {
          case 'pond':
          case 'basin':
            return renderPond(zone);
          case 'bioretention':
            return renderBioretention(zone);
          default:
            return null;
        }
      })}
      
      {/* Summary statistics */}
      <g className="detention-summary">
        <rect
          x={20}
          y={20}
          width={180}
          height={80}
          fill="white"
          fillOpacity="0.9"
          stroke="#666"
          strokeWidth="1"
          rx="4"
        />
        
        <text x={30} y={35} fontSize="12" fontWeight="bold" fill="#333">
          Detention Summary
        </text>
        
        <text x={30} y={50} fontSize="10" fill="#666">
          Required: {detentionPercent}% ({Math.round(requiredDetentionArea).toLocaleString()} SF)
        </text>
        
        <text x={30} y={65} fontSize="10" fill="#666">
          Provided: {actualPercent.toFixed(1)}% ({Math.round(totalDetentionArea).toLocaleString()} SF)
        </text>
        
        <text x={30} y={80} fontSize="10" fill={actualPercent >= detentionPercent ? "#228B22" : "#FF6B6B"}>
          Status: {actualPercent >= detentionPercent ? "✓ Compliant" : "⚠ Insufficient"}
        </text>
      </g>
      
      {/* Development notes */}
      <text
        x={20}
        y={siteHeight * scale - 20}
        fontSize="10"
        fill="#666"
        fontStyle="italic"
      >
        🔄 Detention Zones: Placeholder 10% requirement - will integrate with actual stormwater calculations
      </text>
    </g>
  );
};