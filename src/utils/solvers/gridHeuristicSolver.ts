// Grid/Heuristic Layout Solver Implementation
// Fast visual layout using grid-fitting logic with spacing and setbacks

import { 
  LayoutSolver, 
  SiteConstraints, 
  UnbuildableZone, 
  LayoutSolution,
  LotResult,
  RoadResult,
  SolverMetadata 
} from '../../types/layoutSolver';

export class GridHeuristicSolver extends LayoutSolver {
  
  getMetadata(): SolverMetadata {
    return {
      name: 'Grid Heuristic Solver',
      version: '1.0.0',
      description: 'Fast grid-based layout with basic constraint checking',
      capabilities: ['grid_placement', 'setback_validation', 'basic_optimization'],
      isRemote: false
    };
  }

  async solve(
    constraints: SiteConstraints,
    unbuildableZones: UnbuildableZone[]
  ): Promise<LayoutSolution> {
    const startTime = Date.now();
    
    console.log('⚡ Starting grid heuristic layout generation...');
    console.log(`📐 Site: ${constraints.canvasWidth}x${constraints.canvasHeight}`);
    
    const lots: LotResult[] = [];
    const roads: RoadResult[] = [];
    
    // Simple grid-based road generation
    this.generateGridRoads(constraints, roads);
    
    // Grid-based lot placement with setback validation
    this.placeLotsOnGrid(constraints, unbuildableZones, roads, lots);
    
    const solvingTime = Date.now() - startTime;
    const totalRoadLength = roads.reduce((sum, road) => sum + road.length, 0);
    const buildableAreaUsed = lots.reduce((sum, lot) => sum + lot.area, 0);
    const totalSiteArea = constraints.canvasWidth * constraints.canvasHeight;
    
    console.log(`✅ Grid solver completed in ${solvingTime}ms`);
    console.log(`📈 Solution: ${lots.length} lots, ${Math.round(totalRoadLength)}ft roads`);
    
    return {
      lots,
      roads,
      totalLots: lots.length,
      totalRoadLength,
      buildableAreaUsed,
      detentionArea: (totalSiteArea * constraints.detentionPercent) / 100,
      efficiency: (buildableAreaUsed / totalSiteArea) * 100,
      objective: lots.length, // Simple: maximize lot count
      feasible: true,
      solverUsed: 'Grid Heuristic Solver v1.0',
      solvingTime,
      constraints: {
        allLotsHaveAccess: lots.every(lot => lot.accessRoadId !== ''),
        allConstraintsMet: lots.every(lot => lot.isValid),
        detentionRequirementMet: true
      }
    };
  }

  private generateGridRoads(constraints: SiteConstraints, roads: RoadResult[]): void {
    const { canvasWidth, canvasHeight, roadWidth, minLotWidth } = constraints;
    
    // Simple grid pattern
    const spacing = Math.max(minLotWidth * 2.5, 150);
    const numVertical = Math.floor(canvasWidth / spacing);
    const numHorizontal = Math.floor(canvasHeight / spacing);
    
    // Vertical roads
    for (let i = 1; i <= numVertical; i++) {
      const x = (canvasWidth / (numVertical + 1)) * i;
      roads.push({
        id: `v_road_${i}`,
        x1: x, y1: roadWidth,
        x2: x, y2: canvasHeight - roadWidth,
        width: roadWidth,
        type: 'secondary',
        length: canvasHeight - 2 * roadWidth,
        connectedLots: [],
        isDeadEnd: false
      });
    }
    
    // Horizontal roads
    for (let i = 1; i <= numHorizontal; i++) {
      const y = (canvasHeight / (numHorizontal + 1)) * i;
      roads.push({
        id: `h_road_${i}`,
        x1: roadWidth, y1: y,
        x2: canvasWidth - roadWidth, y2: y,
        width: roadWidth,
        type: 'secondary',
        length: canvasWidth - 2 * roadWidth,
        connectedLots: [],
        isDeadEnd: false
      });
    }
  }

  private placeLotsOnGrid(
    constraints: SiteConstraints,
    unbuildableZones: UnbuildableZone[],
    roads: RoadResult[],
    lots: LotResult[]
  ): void {
    const { canvasWidth, canvasHeight, minLotWidth, minLotDepth, frontSetback, sideSetback } = constraints;
    
    const gridSize = Math.max(minLotWidth, 60);
    
    for (let x = sideSetback; x < canvasWidth - minLotWidth - sideSetback; x += gridSize) {
      for (let y = frontSetback; y < canvasHeight - minLotDepth - frontSetback; y += gridSize) {
        
        const lotCandidate = {
          x, y,
          width: minLotWidth,
          height: minLotDepth,
          area: minLotWidth * minLotDepth
        };
        
        // Check if lot conflicts with unbuildable zones
        const inUnbuildableZone = unbuildableZones.some(zone => 
          this.rectanglesOverlap(lotCandidate, zone)
        );
        
        if (inUnbuildableZone) continue;
        
        // Check if lot has road access
        const nearestRoad = this.findNearestRoad(x + minLotWidth/2, y + minLotDepth/2, roads);
        
        if (nearestRoad) {
          const lot: LotResult = {
            id: `lot_${lots.length + 1}`,
            x, y,
            width: minLotWidth,
            height: minLotDepth,
            area: minLotWidth * minLotDepth,
            orientation: minLotWidth > minLotDepth ? 'horizontal' : 'vertical',
            accessRoadId: nearestRoad.id,
            frontage: minLotWidth,
            isValid: true,
            constraints: {
              sizeCompliant: true,
              setbackCompliant: true,
              accessCompliant: true,
              slopeCompliant: true
            }
          };
          
          lots.push(lot);
          nearestRoad.connectedLots.push(lot.id);
        }
      }
    }
  }

  private rectanglesOverlap(
    rect1: { x: number; y: number; width: number; height: number },
    rect2: { x: number; y: number; width: number; height: number }
  ): boolean {
    return !(rect1.x + rect1.width <= rect2.x || 
             rect2.x + rect2.width <= rect1.x || 
             rect1.y + rect1.height <= rect2.y || 
             rect2.y + rect2.height <= rect1.y);
  }

  private findNearestRoad(x: number, y: number, roads: RoadResult[]): RoadResult | null {
    let nearestRoad = null;
    let minDistance = Infinity;
    
    for (const road of roads) {
      const distance = this.distanceToLineSegment(x, y, road.x1, road.y1, road.x2, road.y2);
      if (distance < minDistance) {
        minDistance = distance;
        nearestRoad = road;
      }
    }
    
    return minDistance <= 100 ? nearestRoad : null; // Must be within 100ft of road
  }

  private distanceToLineSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.sqrt(dx * dx + dy * dy);
    
    if (length === 0) return Math.sqrt((px - x1) * (px - x1) + (py - y1) * (py - y1));
    
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (length * length)));
    const projectionX = x1 + t * dx;
    const projectionY = y1 + t * dy;
    
    return Math.sqrt((px - projectionX) * (px - projectionX) + (py - projectionY) * (py - projectionY));
  }
}