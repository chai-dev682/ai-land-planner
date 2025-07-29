// Abstract Layout Solver Interface
// This interface defines the contract that any layout solver must implement
// making it easy to swap between different solving approaches (heuristic, constraint-based, OR-Tools API, etc.)

export interface SiteConstraints {
  // Site boundary and dimensions
  canvasWidth: number;
  canvasHeight: number;
  
  // Lot size requirements
  minLotSize: number;
  minLotWidth: number;
  minLotDepth: number;
  
  // Setback requirements
  frontSetback: number;
  rearSetback: number;
  sideSetback: number;
  cornerSideSetback: number;
  
  // Infrastructure requirements
  roadWidth: number;
  sidewalkWidth: number;
  utilityWidth: number;
  
  // Environmental constraints
  maxSlope: number;
  detentionPercent: number;
  
  // Optimization goal
  layoutGoal: 'maximize_yield' | 'minimize_roads' | 'balanced';
}

export interface UnbuildableZone {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'steep_slope' | 'buffer' | 'wetland' | 'existing_structure' | 'detention';
  reason?: string;
}

export interface LotResult {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  area: number;
  orientation: 'horizontal' | 'vertical';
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

export interface RoadResult {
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
  // Results
  lots: LotResult[];
  roads: RoadResult[];
  
  // Metrics
  totalLots: number;
  totalRoadLength: number;
  buildableAreaUsed: number;
  detentionArea: number;
  efficiency: number;
  
  // Solution quality
  objective: number;
  feasible: boolean;
  solverUsed: string;
  solvingTime: number;
  
  // Constraint satisfaction
  constraints: {
    allLotsHaveAccess: boolean;
    allConstraintsMet: boolean;
    detentionRequirementMet: boolean;
  };
}

export interface SolverMetadata {
  name: string;
  version: string;
  description: string;
  capabilities: string[];
  isRemote: boolean;
}

// Abstract interface that all layout solvers must implement
export abstract class LayoutSolver {
  abstract getMetadata(): SolverMetadata;
  
  abstract solve(
    constraints: SiteConstraints,
    unbuildableZones: UnbuildableZone[]
  ): Promise<LayoutSolution>;
  
  // Optional: For solvers that support incremental solving
  async solveBatch?(
    constraints: SiteConstraints[],
    unbuildableZones: UnbuildableZone[][]
  ): Promise<LayoutSolution[]> {
    // Default implementation: solve each individually
    const solutions = [];
    for (let i = 0; i < constraints.length; i++) {
      solutions.push(await this.solve(constraints[i], unbuildableZones[i] || []));
    }
    return solutions;
  }
}

// Factory interface for creating layout solvers
export interface LayoutSolverFactory {
  createSolver(type: 'grid_heuristic' | 'constraint_based' | 'ortools_api'): LayoutSolver;
  getSupportedSolvers(): string[];
}