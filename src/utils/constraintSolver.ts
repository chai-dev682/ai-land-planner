// Constraint-Based Layout Engine
// Simulates Google OR-Tools constraint solving for lot and road optimization

export interface ConstraintConfig {
  canvasWidth: number;
  canvasHeight: number;
  minLotSize: number;
  minLotWidth: number;
  minLotDepth: number;
  frontSetback: number;
  rearSetback: number;
  sideSetback: number;
  cornerSideSetback: number;
  roadWidth: number;
  sidewalkWidth: number;
  utilityWidth: number;
  maxSlope: number;
  detentionPercent: number;
  layoutGoal: 'maximize_yield' | 'minimize_roads' | 'balanced';
}

export interface LotSolution {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  orientation: 'horizontal' | 'vertical';
  area: number;
  accessRoadId: string;
  frontage: number;
  isValid: boolean;
  constraints: {
    sizeCompliant: boolean;
    setbackCompliant: boolean;
    accessCompliant: boolean;
    slopeCompliant: boolean;
  };
}

export interface RoadSegment {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  type: 'main' | 'secondary' | 'access';
  length: number;
  connectedLots: string[];
  isDeadEnd: boolean;
}

export interface LayoutSolution {
  lots: LotSolution[];
  roads: RoadSegment[];
  totalLots: number;
  totalRoadLength: number;
  buildableAreaUsed: number;
  detentionArea: number;
  efficiency: number;
  objective: number;
  feasible: boolean;
  constraints: {
    allLotsHaveAccess: boolean;
    allConstraintsMet: boolean;
    detentionRequirementMet: boolean;
  };
}

export interface UnbuildableZone {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'steep_slope' | 'buffer' | 'wetland' | 'existing_structure';
}

export class ConstraintBasedLayoutSolver {
  private config: ConstraintConfig;
  private unbuildableZones: UnbuildableZone[];
  private solution: LayoutSolution;
  private iterations: number = 0;
  private maxIterations: number = 1000;

  constructor(config: ConstraintConfig, unbuildableZones: UnbuildableZone[] = []) {
    this.config = config;
    this.unbuildableZones = unbuildableZones;
    this.solution = this.initializeEmptySolution();
  }

  // Main solver entry point
  solve(): LayoutSolution {
    console.log('Starting constraint-based layout optimization...');
    
    // Phase 1: Generate road network based on optimization goal
    this.generateOptimalRoadNetwork();
    
    // Phase 2: Place lots using constraint satisfaction
    this.placeLotsByConstraints();
    
    // Phase 3: Optimize layout iteratively
    this.optimizeLayout();
    
    // Phase 4: Add detention areas and final validation
    this.addDetentionAreas();
    this.validateSolution();
    
    console.log(`Constraint solver completed in ${this.iterations} iterations`);
    console.log(`Solution: ${this.solution.totalLots} lots, ${Math.round(this.solution.totalRoadLength)}ft roads`);
    
    return this.solution;
  }

  private initializeEmptySolution(): LayoutSolution {
    return {
      lots: [],
      roads: [],
      totalLots: 0,
      totalRoadLength: 0,
      buildableAreaUsed: 0,
      detentionArea: 0,
      efficiency: 0,
      objective: 0,
      feasible: false,
      constraints: {
        allLotsHaveAccess: false,
        allConstraintsMet: false,
        detentionRequirementMet: false
      }
    };
  }

  // Phase 1: Generate optimal road network
  private generateOptimalRoadNetwork(): void {
    switch (this.config.layoutGoal) {
      case 'maximize_yield':
        this.generateDenseRoadGrid();
        break;
      case 'minimize_roads':
        this.generateMinimalRoadTree();
        break;
      case 'balanced':
        this.generateHybridRoadNetwork();
        break;
    }
  }

  private generateDenseRoadGrid(): void {
    const roads: RoadSegment[] = [];
    const { canvasWidth, canvasHeight, roadWidth, minLotWidth } = this.config;
    
    // Calculate optimal grid spacing for maximum lot yield
    const optimalSpacing = Math.max(minLotWidth * 2, roadWidth * 3);
    const numVerticalRoads = Math.floor(canvasWidth / optimalSpacing);
    const numHorizontalRoads = Math.floor(canvasHeight / optimalSpacing);
    
    // Create vertical roads
    for (let i = 1; i <= numVerticalRoads; i++) {
      const x = (canvasWidth / (numVerticalRoads + 1)) * i;
      roads.push({
        id: `v_road_${i}`,
        x1: x,
        y1: roadWidth,
        x2: x,
        y2: canvasHeight - roadWidth,
        width: roadWidth,
        type: 'secondary',
        length: canvasHeight - 2 * roadWidth,
        connectedLots: [],
        isDeadEnd: false
      });
    }
    
    // Create horizontal roads
    for (let i = 1; i <= numHorizontalRoads; i++) {
      const y = (canvasHeight / (numHorizontalRoads + 1)) * i;
      roads.push({
        id: `h_road_${i}`,
        x1: roadWidth,
        y1: y,
        x2: canvasWidth - roadWidth,
        y2: y,
        width: roadWidth,
        type: 'secondary',
        length: canvasWidth - 2 * roadWidth,
        connectedLots: [],
        isDeadEnd: false
      });
    }
    
    this.solution.roads = roads;
    this.solution.totalRoadLength = roads.reduce((sum, road) => sum + road.length, 0);
  }

  private generateMinimalRoadTree(): void {
    const roads: RoadSegment[] = [];
    const { canvasWidth, canvasHeight, roadWidth } = this.config;
    
    // Single main spine with minimal branches
    const mainSpine = {
      id: 'main_spine',
      x1: canvasWidth * 0.5,
      y1: roadWidth,
      x2: canvasWidth * 0.5,
      y2: canvasHeight - roadWidth,
      width: roadWidth,
      type: 'main' as const,
      length: canvasHeight - 2 * roadWidth,
      connectedLots: [],
      isDeadEnd: false
    };
    
    roads.push(mainSpine);
    
    // Minimal cross roads for access
    const numCrossRoads = 2;
    for (let i = 1; i <= numCrossRoads; i++) {
      const y = canvasHeight * (0.25 + (i - 1) * 0.5);
      
      // Left branch
      roads.push({
        id: `cross_left_${i}`,
        x1: roadWidth,
        y1: y,
        x2: canvasWidth * 0.5,
        y2: y,
        width: roadWidth,
        type: 'access',
        length: canvasWidth * 0.5 - roadWidth,
        connectedLots: [],
        isDeadEnd: true
      });
      
      // Right branch
      roads.push({
        id: `cross_right_${i}`,
        x1: canvasWidth * 0.5,
        y1: y,
        x2: canvasWidth - roadWidth,
        y2: y,
        width: roadWidth,
        type: 'access',
        length: canvasWidth * 0.5 - roadWidth,
        connectedLots: [],
        isDeadEnd: true
      });
    }
    
    this.solution.roads = roads;
    this.solution.totalRoadLength = roads.reduce((sum, road) => sum + road.length, 0);
  }

  private generateHybridRoadNetwork(): void {
    const roads: RoadSegment[] = [];
    const { canvasWidth, canvasHeight, roadWidth, minLotWidth } = this.config;
    
    // Main collector road
    roads.push({
      id: 'main_collector',
      x1: roadWidth,
      y1: canvasHeight * 0.5,
      x2: canvasWidth - roadWidth,
      y2: canvasHeight * 0.5,
      width: roadWidth * 1.2,
      type: 'main',
      length: canvasWidth - 2 * roadWidth,
      connectedLots: [],
      isDeadEnd: false
    });
    
    // Perpendicular access roads
    const spacing = minLotWidth * 3;
    const numAccessRoads = Math.floor(canvasWidth / spacing);
    
    for (let i = 1; i < numAccessRoads; i++) {
      const x = (canvasWidth / numAccessRoads) * i;
      
      // Upper branch
      roads.push({
        id: `access_upper_${i}`,
        x1: x,
        y1: roadWidth,
        x2: x,
        y2: canvasHeight * 0.5,
        width: roadWidth,
        type: 'access',
        length: canvasHeight * 0.5 - roadWidth,
        connectedLots: [],
        isDeadEnd: false
      });
      
      // Lower branch
      roads.push({
        id: `access_lower_${i}`,
        x1: x,
        y1: canvasHeight * 0.5,
        x2: x,
        y2: canvasHeight - roadWidth,
        width: roadWidth,
        type: 'access',
        length: canvasHeight * 0.5 - roadWidth,
        connectedLots: [],
        isDeadEnd: false
      });
    }
    
    this.solution.roads = roads;
    this.solution.totalRoadLength = roads.reduce((sum, road) => sum + road.length, 0);
  }

  // Phase 2: Place lots using constraint satisfaction
  private placeLotsByConstraints(): void {
    const lots: LotSolution[] = [];
    const { minLotSize, minLotWidth, minLotDepth } = this.config;
    
    // Generate potential lot locations based on road network
    const candidates = this.generateLotCandidates();
    
    // Sort candidates by objective function
    const sortedCandidates = this.sortCandidatesByObjective(candidates);
    
    // Place lots greedily while satisfying constraints
    for (const candidate of sortedCandidates) {
      if (this.canPlaceLot(candidate, lots)) {
        const candidateWithOrientation = {
          ...candidate,
          orientation: candidate.orientation || 'horizontal' as const
        };
        const lot = this.createValidatedLot(candidateWithOrientation);
        if (lot.isValid) {
          lots.push(lot);
          this.assignLotToRoad(lot);
        }
      }
    }
    
    this.solution.lots = lots;
    this.solution.totalLots = lots.length;
    this.solution.buildableAreaUsed = lots.reduce((sum, lot) => sum + lot.area, 0);
  }

  private generateLotCandidates(): Array<{x: number, y: number, width: number, height: number, orientation: 'horizontal' | 'vertical'}> {
    const candidates = [];
    const { canvasWidth, canvasHeight, minLotWidth, minLotDepth, roadWidth } = this.config;
    const step = Math.min(minLotWidth / 4, 20); // Fine-grained placement
    
    // Try both orientations for each position
    for (let x = roadWidth; x < canvasWidth - minLotWidth; x += step) {
      for (let y = roadWidth; y < canvasHeight - minLotDepth; y += step) {
        // Horizontal orientation (wider than deep)
        candidates.push({
          x, y,
          width: minLotWidth,
          height: minLotDepth,
          orientation: 'horizontal' as const
        });
        
        // Vertical orientation (deeper than wide)
        if (minLotDepth !== minLotWidth) {
          candidates.push({
            x, y,
            width: minLotDepth,
            height: minLotWidth,
            orientation: 'vertical' as const
          });
        }
        
        // Larger lots if space permits
        const largerWidth = minLotWidth * 1.5;
        const largerHeight = minLotDepth * 1.2;
        
        if (x + largerWidth < canvasWidth && y + largerHeight < canvasHeight) {
          candidates.push({
            x, y,
            width: largerWidth,
            height: largerHeight,
            orientation: 'horizontal' as const
          });
        }
      }
    }
    
    return candidates;
  }

  private sortCandidatesByObjective(candidates: Array<{x: number, y: number, width: number, height: number, orientation: 'horizontal' | 'vertical'}>): Array<{x: number, y: number, width: number, height: number, orientation: 'horizontal' | 'vertical'}> {
    return candidates.sort((a, b) => {
      switch (this.config.layoutGoal) {
        case 'maximize_yield':
          // Prefer smaller lots and positions that allow more lots nearby
          return a.width * a.height - b.width * b.height;
        
        case 'minimize_roads':
          // Prefer lots closer to existing road intersections
          const aDistToRoad = this.getDistanceToNearestRoad(a.x + a.width/2, a.y + a.height/2);
          const bDistToRoad = this.getDistanceToNearestRoad(b.x + b.width/2, b.y + b.height/2);
          return aDistToRoad - bDistToRoad;
        
        case 'balanced':
          // Balance between lot size and road accessibility
          const aScore = (a.width * a.height) * 0.5 + this.getDistanceToNearestRoad(a.x + a.width/2, a.y + a.height/2) * 0.5;
          const bScore = (b.width * b.height) * 0.5 + this.getDistanceToNearestRoad(b.x + b.width/2, b.y + b.height/2) * 0.5;
          return aScore - bScore;
        
        default:
          return 0;
      }
    });
  }

  private canPlaceLot(candidate: {x: number, y: number, width: number, height: number}, existingLots: LotSolution[]): boolean {
    // Check overlap with existing lots
    for (const lot of existingLots) {
      if (this.rectanglesOverlap(candidate, lot)) {
        return false;
      }
    }
    
    // Check unbuildable zones
    for (const zone of this.unbuildableZones) {
      if (this.rectanglesOverlap(candidate, zone)) {
        return false;
      }
    }
    
    // Check minimum distance from roads
    const minDistToRoad = this.config.frontSetback;
    const distToRoad = this.getDistanceToNearestRoad(candidate.x + candidate.width/2, candidate.y + candidate.height/2);
    
    return distToRoad >= minDistToRoad && distToRoad <= minDistToRoad * 3;
  }

  private createValidatedLot(candidate: {x: number, y: number, width: number, height: number, orientation: 'horizontal' | 'vertical'}): LotSolution {
    const area = candidate.width * candidate.height;
    const nearestRoad = this.findNearestRoad(candidate.x + candidate.width/2, candidate.y + candidate.height/2);
    
    const constraints = {
      sizeCompliant: area >= this.config.minLotSize,
      setbackCompliant: this.validateSetbacks(candidate),
      accessCompliant: nearestRoad !== null,
      slopeCompliant: true // Simplified - would check actual slope data
    };
    
    return {
      id: `lot_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      x: candidate.x,
      y: candidate.y,
      width: candidate.width,
      height: candidate.height,
      orientation: candidate.orientation,
      area,
      accessRoadId: nearestRoad?.id || '',
      frontage: this.calculateFrontage(candidate, nearestRoad),
      isValid: Object.values(constraints).every(Boolean),
      constraints
    };
  }

  // Phase 3: Iterative optimization
  private optimizeLayout(): void {
    let improved = true;
    this.iterations = 0;
    
    while (improved && this.iterations < this.maxIterations) {
      improved = false;
      this.iterations++;
      
      // Try to improve the current solution
      switch (this.config.layoutGoal) {
        case 'maximize_yield':
          improved = this.tryAddMoreLots();
          break;
        case 'minimize_roads':
          improved = this.tryReduceRoadLength();
          break;
        case 'balanced':
          improved = this.tryBalancedOptimization();
          break;
      }
      
      if (this.iterations % 100 === 0) {
        console.log(`Optimization iteration ${this.iterations}, current lots: ${this.solution.totalLots}`);
      }
    }
  }

  private tryAddMoreLots(): boolean {
    const originalLotCount = this.solution.totalLots;
    
    // Try to find gaps where additional lots can fit
    const gaps = this.findLotGaps();
    
    for (const gap of gaps) {
      if (gap.width * gap.height >= this.config.minLotSize) {
        const newLot = this.createValidatedLot({
          x: gap.x,
          y: gap.y,
          width: Math.min(gap.width, this.config.minLotWidth * 1.5),
          height: Math.min(gap.height, this.config.minLotDepth * 1.5),
          orientation: gap.width > gap.height ? 'horizontal' : 'vertical'
        });
        
        if (newLot.isValid && this.canPlaceLot(newLot, this.solution.lots)) {
          this.solution.lots.push(newLot);
          this.assignLotToRoad(newLot);
          this.solution.totalLots++;
          this.solution.buildableAreaUsed += newLot.area;
        }
      }
    }
    
    return this.solution.totalLots > originalLotCount;
  }

  private tryReduceRoadLength(): boolean {
    const originalRoadLength = this.solution.totalRoadLength;
    
    // Try to eliminate unnecessary road segments
    const unnecessaryRoads = this.solution.roads.filter(road => 
      road.connectedLots.length === 0 && road.type !== 'main'
    );
    
    for (const road of unnecessaryRoads) {
      // Check if removing this road would still leave all lots accessible
      if (this.wouldLotsRemainAccessible(road.id)) {
        this.solution.roads = this.solution.roads.filter(r => r.id !== road.id);
        this.solution.totalRoadLength -= road.length;
      }
    }
    
    return this.solution.totalRoadLength < originalRoadLength;
  }

  private tryBalancedOptimization(): boolean {
    const improved1 = this.tryAddMoreLots();
    const improved2 = this.tryReduceRoadLength();
    return improved1 || improved2;
  }

  // Phase 4: Add detention areas and validate
  private addDetentionAreas(): void {
    const { canvasWidth, canvasHeight, detentionPercent } = this.config;
    const totalSiteArea = canvasWidth * canvasHeight;
    const requiredDetentionArea = totalSiteArea * (detentionPercent / 100);
    
    if (requiredDetentionArea > 0) {
      const detentionLocation = this.findOptimalDetentionLocation(requiredDetentionArea);
      this.solution.detentionArea = requiredDetentionArea;
      
      // Remove any lots that conflict with detention area
      this.solution.lots = this.solution.lots.filter(lot => 
        !this.rectanglesOverlap(lot, detentionLocation)
      );
      
      this.solution.totalLots = this.solution.lots.length;
      this.solution.buildableAreaUsed = this.solution.lots.reduce((sum, lot) => sum + lot.area, 0);
    }
  }

  private validateSolution(): void {
    const allLotsHaveAccess = this.solution.lots.every(lot => lot.accessRoadId !== '');
    const allConstraintsMet = this.solution.lots.every(lot => lot.isValid);
    const detentionRequirementMet = this.solution.detentionArea >= 
      (this.config.canvasWidth * this.config.canvasHeight * this.config.detentionPercent / 100);
    
    this.solution.constraints = {
      allLotsHaveAccess,
      allConstraintsMet,
      detentionRequirementMet
    };
    
    this.solution.feasible = allLotsHaveAccess && allConstraintsMet && detentionRequirementMet;
    
    // Calculate efficiency and objective
    const totalSiteArea = this.config.canvasWidth * this.config.canvasHeight;
    this.solution.efficiency = (this.solution.buildableAreaUsed / totalSiteArea) * 100;
    
    switch (this.config.layoutGoal) {
      case 'maximize_yield':
        this.solution.objective = this.solution.totalLots;
        break;
      case 'minimize_roads':
        this.solution.objective = -this.solution.totalRoadLength; // Negative because we want to minimize
        break;
      case 'balanced':
        this.solution.objective = this.solution.totalLots * 100 - this.solution.totalRoadLength;
        break;
    }
  }

  // Helper methods
  private rectanglesOverlap(rect1: {x: number, y: number, width: number, height: number}, 
                          rect2: {x: number, y: number, width: number, height: number}): boolean {
    return !(rect1.x + rect1.width <= rect2.x || 
             rect2.x + rect2.width <= rect1.x || 
             rect1.y + rect1.height <= rect2.y || 
             rect2.y + rect2.height <= rect1.y);
  }

  private getDistanceToNearestRoad(x: number, y: number): number {
    let minDistance = Infinity;
    
    for (const road of this.solution.roads) {
      const distance = this.distanceToLineSegment(x, y, road.x1, road.y1, road.x2, road.y2);
      minDistance = Math.min(minDistance, distance);
    }
    
    return minDistance;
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

  private findNearestRoad(x: number, y: number): RoadSegment | null {
    let nearestRoad = null;
    let minDistance = Infinity;
    
    for (const road of this.solution.roads) {
      const distance = this.distanceToLineSegment(x, y, road.x1, road.y1, road.x2, road.y2);
      if (distance < minDistance) {
        minDistance = distance;
        nearestRoad = road;
      }
    }
    
    return nearestRoad;
  }

  private validateSetbacks(lot: {x: number, y: number, width: number, height: number}): boolean {
    // Simplified setback validation - would need more complex logic for real implementation
    const { frontSetback, rearSetback, sideSetback } = this.config;
    
    return lot.x >= sideSetback && 
           lot.y >= frontSetback && 
           lot.x + lot.width <= this.config.canvasWidth - sideSetback &&
           lot.y + lot.height <= this.config.canvasHeight - rearSetback;
  }

  private calculateFrontage(lot: {x: number, y: number, width: number, height: number}, road: RoadSegment | null): number {
    if (!road) return 0;
    
    // Simplified frontage calculation
    const isHorizontalRoad = Math.abs(road.y2 - road.y1) < Math.abs(road.x2 - road.x1);
    return isHorizontalRoad ? lot.width : lot.height;
  }

  private assignLotToRoad(lot: LotSolution): void {
    const road = this.findNearestRoad(lot.x + lot.width/2, lot.y + lot.height/2);
    if (road) {
      road.connectedLots.push(lot.id);
      lot.accessRoadId = road.id;
    }
  }

  private findLotGaps(): Array<{x: number, y: number, width: number, height: number}> {
    // Simplified gap finding - would need more sophisticated spatial analysis
    const gaps = [];
    const gridSize = 50;
    
    for (let x = 0; x < this.config.canvasWidth; x += gridSize) {
      for (let y = 0; y < this.config.canvasHeight; y += gridSize) {
        const testArea = { x, y, width: gridSize, height: gridSize };
        
        let occupied = false;
        for (const lot of this.solution.lots) {
          if (this.rectanglesOverlap(testArea, lot)) {
            occupied = true;
            break;
          }
        }
        
        if (!occupied) {
          gaps.push(testArea);
        }
      }
    }
    
    return gaps;
  }

  private wouldLotsRemainAccessible(roadIdToRemove: string): boolean {
    // Check if all lots would still have road access without this road
    return this.solution.lots.every(lot => {
      if (lot.accessRoadId === roadIdToRemove) {
        // Find alternative road access
        const alternativeRoad = this.solution.roads.find(road => 
          road.id !== roadIdToRemove && 
          this.distanceToLineSegment(lot.x + lot.width/2, lot.y + lot.height/2, road.x1, road.y1, road.x2, road.y2) <= this.config.frontSetback * 2
        );
        return alternativeRoad !== undefined;
      }
      return true;
    });
  }

  private findOptimalDetentionLocation(requiredArea: number): {x: number, y: number, width: number, height: number} {
    const size = Math.sqrt(requiredArea);
    
    // Place in corner or edge area with minimal impact on lots
    return {
      x: this.config.canvasWidth - size - 20,
      y: this.config.canvasHeight - size - 20,
      width: size,
      height: size
    };
  }
}