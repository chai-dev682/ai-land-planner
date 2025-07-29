// Layout Solver Factory
// Creates and manages different layout solver implementations
// Makes it easy to add new solvers (like OR-Tools API) in the future

import { LayoutSolver, LayoutSolverFactory } from '../types/layoutSolver';
import { GridHeuristicSolver } from './solvers/gridHeuristicSolver';
import { ConstraintBasedSolver } from './solvers/constraintBasedSolver';

export class DefaultLayoutSolverFactory implements LayoutSolverFactory {
  
  createSolver(type: 'grid_heuristic' | 'constraint_based' | 'ortools_api'): LayoutSolver {
    switch (type) {
      case 'grid_heuristic':
        return new GridHeuristicSolver();
        
      case 'constraint_based':
        return new ConstraintBasedSolver();
        
      case 'ortools_api':
        // Future implementation: return new ORToolsAPISolver();
        throw new Error('OR-Tools API solver not yet implemented. Use constraint_based for now.');
        
      default:
        throw new Error(`Unknown solver type: ${type}`);
    }
  }
  
  getSupportedSolvers(): string[] {
    return ['grid_heuristic', 'constraint_based'];
  }
}

// Singleton factory instance
export const layoutSolverFactory = new DefaultLayoutSolverFactory();

// Convenience function for getting a solver
export function createLayoutSolver(type: 'grid_heuristic' | 'constraint_based' | 'ortools_api'): LayoutSolver {
  return layoutSolverFactory.createSolver(type);
}

// Future OR-Tools API Solver Interface (for documentation)
/*
export class ORToolsAPISolver extends LayoutSolver {
  private apiEndpoint: string;
  
  constructor(apiEndpoint: string = 'https://api.example.com/ortools') {
    super();
    this.apiEndpoint = apiEndpoint;
  }
  
  getMetadata(): SolverMetadata {
    return {
      name: 'OR-Tools API Solver',
      version: '2.0.0',
      description: 'Google OR-Tools constraint programming via API',
      capabilities: ['linear_programming', 'constraint_programming', 'routing', 'scheduling'],
      isRemote: true
    };
  }
  
  async solve(
    constraints: SiteConstraints,
    unbuildableZones: UnbuildableZone[]
  ): Promise<LayoutSolution> {
    const payload = {
      site_constraints: constraints,
      unbuildable_zones: unbuildableZones,
      solver_config: {
        time_limit_seconds: 30,
        num_search_workers: 4,
        log_search_progress: true
      }
    };
    
    const response = await fetch(`${this.apiEndpoint}/solve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) {
      throw new Error(`OR-Tools API error: ${response.statusText}`);
    }
    
    const result = await response.json();
    return this.transformAPIResponse(result);
  }
  
  private transformAPIResponse(apiResponse: any): LayoutSolution {
    // Transform API response to our LayoutSolution format
    return {
      lots: apiResponse.lots.map(lot => ({
        id: lot.id,
        x: lot.position.x,
        y: lot.position.y,
        width: lot.dimensions.width,
        height: lot.dimensions.height,
        area: lot.area,
        orientation: lot.orientation,
        accessRoadId: lot.access_road_id,
        frontage: lot.frontage,
        isValid: lot.is_valid,
        constraints: lot.constraint_violations
      })),
      roads: apiResponse.roads,
      totalLots: apiResponse.metrics.total_lots,
      totalRoadLength: apiResponse.metrics.total_road_length,
      buildableAreaUsed: apiResponse.metrics.buildable_area_used,
      detentionArea: apiResponse.metrics.detention_area,
      efficiency: apiResponse.metrics.efficiency,
      objective: apiResponse.objective_value,
      feasible: apiResponse.is_feasible,
      solverUsed: 'OR-Tools API v2.0',
      solvingTime: apiResponse.solving_time_ms,
      constraints: {
        allLotsHaveAccess: apiResponse.constraint_status.all_lots_have_access,
        allConstraintsMet: apiResponse.constraint_status.all_constraints_met,
        detentionRequirementMet: apiResponse.constraint_status.detention_requirement_met
      }
    };
  }
}
*/