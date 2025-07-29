// Main Layout Generation Function
// Clean abstraction layer that can be easily replaced with any solver implementation

import { 
  SiteConstraints, 
  UnbuildableZone, 
  LayoutSolution 
} from '../types/layoutSolver';
import { createLayoutSolver } from './layoutSolverFactory';

// Main function for generating layouts with any solver
export async function generateConstraintLayout(
  zoningParams: {
    lot_width: number;
    lot_depth: number;
    front_setback: number;
    side_setback: number;
    rear_setback: number;
    road_width: number;
    layout_engine: 'grid_heuristic' | 'constraint_based';
  },
  canvasWidth: number,
  canvasHeight: number,
  slopeZones: Array<{ x: number; y: number; width: number; height: number; slope: number }> = [],
  bufferZones: Array<{ x: number; y: number; width: number; height: number; type: string }> = [],
  maxSlope: number = 15,
  detentionPercent: number = 5,
  layoutGoal: 'maximize_yield' | 'minimize_roads' | 'balanced' = 'balanced'
): Promise<LayoutSolution> {
  
  console.log(`🎯 Generating layout using: ${zoningParams.layout_engine}`);
  
  // Transform input parameters to solver constraints
  const constraints: SiteConstraints = {
    canvasWidth,
    canvasHeight,
    minLotSize: zoningParams.lot_width * zoningParams.lot_depth,
    minLotWidth: zoningParams.lot_width,
    minLotDepth: zoningParams.lot_depth,
    frontSetback: zoningParams.front_setback,
    rearSetback: zoningParams.rear_setback,
    sideSetback: zoningParams.side_setback,
    cornerSideSetback: zoningParams.side_setback * 1.5, // Typically larger
    roadWidth: zoningParams.road_width,
    sidewalkWidth: 5, // Standard
    utilityWidth: 10, // Standard
    maxSlope,
    detentionPercent,
    layoutGoal
  };
  
  // Transform slope and buffer zones to unbuildable zones
  const unbuildableZones: UnbuildableZone[] = [
    // Convert steep slope areas
    ...slopeZones
      .filter(zone => zone.slope > maxSlope)
      .map(zone => ({
        x: zone.x,
        y: zone.y,
        width: zone.width,
        height: zone.height,
        type: 'steep_slope' as const,
        reason: `Slope ${zone.slope}% exceeds max ${maxSlope}%`
      })),
    
    // Convert buffer zones
    ...bufferZones.map(zone => ({
      x: zone.x,
      y: zone.y,
      width: zone.width,
      height: zone.height,
      type: 'buffer' as const,
      reason: `Buffer zone: ${zone.type}`
    }))
  ];
  
  console.log(`📊 Site constraints:`, {
    size: `${canvasWidth}x${canvasHeight}`,
    minLot: `${zoningParams.lot_width}x${zoningParams.lot_depth}`,
    setbacks: `F:${zoningParams.front_setback} S:${zoningParams.side_setback} R:${zoningParams.rear_setback}`,
    roadWidth: zoningParams.road_width,
    unbuildableZones: unbuildableZones.length,
    goal: layoutGoal
  });
  
  // Create and run the appropriate solver
  try {
    const solver = createLayoutSolver(zoningParams.layout_engine);
    const solution = await solver.solve(constraints, unbuildableZones);
    
    console.log(`✅ Layout generation completed:`, {
      solver: solution.solverUsed,
      lots: solution.totalLots,
      roads: `${Math.round(solution.totalRoadLength)}ft`,
      efficiency: `${solution.efficiency.toFixed(1)}%`,
      feasible: solution.feasible,
      time: `${solution.solvingTime}ms`
    });
    
    return solution;
    
  } catch (error) {
    console.error('❌ Layout generation failed:', error);
    
    // Return failed solution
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
      solverUsed: `${zoningParams.layout_engine} (failed)`,
      solvingTime: 0,
      constraints: {
        allLotsHaveAccess: false,
        allConstraintsMet: false,
        detentionRequirementMet: false
      }
    };
  }
}

// Legacy wrapper to maintain compatibility
export function generateLayoutWithConstraints(
  zoningParams: any,
  canvasWidth: number,
  canvasHeight: number,
  slopeZones: any[] = [],
  bufferZones: any[] = []
): Promise<LayoutSolution> {
  return generateConstraintLayout(
    zoningParams,
    canvasWidth,
    canvasHeight,
    slopeZones,
    bufferZones
  );
}

// Utility function to validate solver availability
export function isSolverSupported(solverType: string): boolean {
  try {
    createLayoutSolver(solverType as any);
    return true;
  } catch {
    return false;
  }
}

// Get list of available solvers
export function getAvailableSolvers(): Array<{type: string; name: string; description: string}> {
  const solvers = [];
  
  try {
    const gridSolver = createLayoutSolver('grid_heuristic');
    const gridMeta = gridSolver.getMetadata();
    solvers.push({
      type: 'grid_heuristic',
      name: gridMeta.name,
      description: gridMeta.description
    });
  } catch {}
  
  try {
    const constraintSolver = createLayoutSolver('constraint_based');
    const constraintMeta = constraintSolver.getMetadata();
    solvers.push({
      type: 'constraint_based',
      name: constraintMeta.name,
      description: constraintMeta.description
    });
  } catch {}
  
  return solvers;
}