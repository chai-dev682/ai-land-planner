/**
 * Layout Engine Manager
 * Provides an abstraction layer for different layout engines
 * Makes it easy to swap or upgrade layout engines (e.g., to use real OR-Tools via API)
 */

import { createLayoutSolver } from './layoutSolverFactory';
import type { LayoutSolution, SiteConstraints, UnbuildableZone } from '../types/layoutSolver';

export interface LayoutEngineConfig {
  type: 'grid_heuristic' | 'constraint_based' | 'ortools_api';
  name: string;
  description: string;
  isRemote: boolean;
  capabilities: string[];
}

export interface LayoutGenerationOptions {
  engine?: 'grid_heuristic' | 'constraint_based' | 'ortools_api';
  timeLimit?: number;
  searchWorkers?: number;
  logProgress?: boolean;
}

/**
 * Layout Engine Manager class
 * Handles engine selection, validation, and execution
 */
export class LayoutEngineManager {
  private defaultEngine: 'grid_heuristic' | 'constraint_based' = 'constraint_based';
  
  /**
   * Get available layout engines with their metadata
   */
  getAvailableEngines(): LayoutEngineConfig[] {
    return [
      {
        type: 'grid_heuristic',
        name: 'Grid Heuristic Solver',
        description: 'Fast grid-based layout generation with road network planning',
        isRemote: false,
        capabilities: ['grid_layout', 'road_network', 'fast_generation']
      },
      {
        type: 'constraint_based',
        name: 'Constraint-Based Solver',
        description: 'Advanced constraint programming for optimized layouts',
        isRemote: false,
        capabilities: ['constraint_programming', 'optimization', 'setback_compliance']
      },
      {
        type: 'ortools_api',
        name: 'OR-Tools API Solver',
        description: 'Google OR-Tools constraint programming via cloud API (coming soon)',
        isRemote: true,
        capabilities: ['linear_programming', 'constraint_programming', 'routing', 'scheduling']
      }
    ];
  }

  /**
   * Check if an engine is available and supported
   */
  isEngineSupported(engineType: string): boolean {
    const supportedEngines = ['grid_heuristic', 'constraint_based'];
    return supportedEngines.includes(engineType);
  }

  /**
   * Get the best available engine for given requirements
   */
  selectOptimalEngine(requirements?: {
    fast?: boolean;
    optimization?: boolean;
    remote?: boolean;
  }): 'grid_heuristic' | 'constraint_based' {
    if (requirements?.fast) {
      return 'grid_heuristic';
    }
    if (requirements?.optimization) {
      return 'constraint_based';
    }
    return this.defaultEngine;
  }

  /**
   * Generate layout using specified or optimal engine
   */
  async generateLayout(
    constraints: SiteConstraints,
    unbuildableZones: UnbuildableZone[],
    options: LayoutGenerationOptions = {}
  ): Promise<LayoutSolution> {
    const engineType = options.engine || this.selectOptimalEngine();
    
    if (!this.isEngineSupported(engineType)) {
      throw new Error(`Layout engine "${engineType}" is not supported or not yet implemented`);
    }

    try {
      const solver = createLayoutSolver(engineType);
      const solution = await solver.solve(constraints, unbuildableZones);
      
      // Enhance solution with engine metadata
      return {
        ...solution,
        solverUsed: `${solver.getMetadata().name} v${solver.getMetadata().version}`
      };
    } catch (error) {
      throw new Error(`Layout generation failed with ${engineType}: ${error.message}`);
    }
  }

  /**
   * Compare multiple engines by generating layouts with each
   */
  async compareEngines(
    constraints: SiteConstraints,
    unbuildableZones: UnbuildableZone[],
    engines: ('grid_heuristic' | 'constraint_based')[] = ['grid_heuristic', 'constraint_based']
  ): Promise<{
    engine: string;
    solution: LayoutSolution;
    performance: {
      solvingTime: number;
      efficiency: number;
      totalLots: number;
    };
  }[]> {
    const results = [];
    
    for (const engine of engines) {
      if (!this.isEngineSupported(engine)) {
        continue;
      }
      
      try {
        const startTime = Date.now();
        const solution = await this.generateLayout(constraints, unbuildableZones, { engine });
        const endTime = Date.now();
        
        results.push({
          engine,
          solution,
          performance: {
            solvingTime: endTime - startTime,
            efficiency: solution.efficiency || 0,
            totalLots: solution.totalLots || 0
          }
        });
      } catch (error) {
        console.warn(`Engine ${engine} failed:`, error.message);
      }
    }
    
    return results;
  }

  /**
   * Validate layout constraints for a specific engine
   */
  validateConstraints(
    constraints: SiteConstraints,
    engineType: 'grid_heuristic' | 'constraint_based' | 'ortools_api'
  ): { valid: boolean; warnings: string[]; errors: string[] } {
    const warnings: string[] = [];
    const errors: string[] = [];

    // Basic validation
    if (!constraints.canvasWidth || !constraints.canvasHeight) {
      errors.push("Site dimensions are required");
    }

    if (constraints.canvasWidth < 50 || constraints.canvasHeight < 50) {
      warnings.push("Site may be too small for effective subdivision");
    }

    // Engine-specific validations
    switch (engineType) {
      case 'grid_heuristic':
        if (constraints.minLotWidth && constraints.minLotWidth < 30) {
          warnings.push("Grid heuristic works best with lot widths >= 30ft");
        }
        break;
        
      case 'constraint_based':
        if (!constraints.frontSetback || !constraints.rearSetback) {
          warnings.push("Setback values recommended for constraint-based solver");
        }
        break;
        
      case 'ortools_api':
        errors.push("OR-Tools API solver not yet implemented");
        break;
    }

    return {
      valid: errors.length === 0,
      warnings,
      errors
    };
  }

  /**
   * Get engine metadata by type
   */
  getEngineMetadata(engineType: string): LayoutEngineConfig | null {
    return this.getAvailableEngines().find(engine => engine.type === engineType) || null;
  }

  /**
   * Set default engine
   */
  setDefaultEngine(engineType: 'grid_heuristic' | 'constraint_based'): void {
    if (this.isEngineSupported(engineType)) {
      this.defaultEngine = engineType;
    } else {
      throw new Error(`Engine "${engineType}" is not supported`);
    }
  }

  /**
   * Get performance recommendations for engine selection
   */
  getEngineRecommendations(siteSize: { width: number; height: number }): {
    recommended: 'grid_heuristic' | 'constraint_based';
    reason: string;
    alternatives: string[];
  } {
    const siteArea = siteSize.width * siteSize.height;
    
    if (siteArea > 2000000) { // > ~46 acres
      return {
        recommended: 'grid_heuristic',
        reason: 'Grid heuristic is faster for large sites',
        alternatives: ['Use constraint_based for better optimization (slower)']
      };
    }
    
    if (siteArea < 50000) { // < ~1.15 acres
      return {
        recommended: 'constraint_based',
        reason: 'Constraint-based provides better optimization for small sites',
        alternatives: ['Use grid_heuristic for faster generation']
      };
    }
    
    return {
      recommended: 'constraint_based',
      reason: 'Constraint-based provides good balance of optimization and performance',
      alternatives: ['Use grid_heuristic for faster generation']
    };
  }
}

// Singleton instance
export const layoutEngineManager = new LayoutEngineManager();

// Convenience functions
export function generateLayoutWithEngine(
  constraints: SiteConstraints,
  unbuildableZones: UnbuildableZone[],
  options?: LayoutGenerationOptions
): Promise<LayoutSolution> {
  return layoutEngineManager.generateLayout(constraints, unbuildableZones, options);
}

export function getAvailableLayoutEngines(): LayoutEngineConfig[] {
  return layoutEngineManager.getAvailableEngines();
}

export function isLayoutEngineSupported(engineType: string): boolean {
  return layoutEngineManager.isEngineSupported(engineType);
}