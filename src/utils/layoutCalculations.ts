/**
 * Reusable layout calculation utilities
 * All calculation functions that can be shared across different layout views and components
 */

export interface LayoutSummary {
  totalAcreage: number;
  totalLots: number;
  roadLength: number;
  averageLotSize: number;
  efficiency: number;
  detentionArea: number;
  solver: string;
  layoutEngine: string;
}

export interface RoadUtilityStats {
  totalRoadLength: number;
  culDeSacCount: number;
  rowWidth: number;
  pavementWidth: number;
  detentionPondSF: number;
  detentionPondPercent: number;
  siteAreaSF: number;
  mainRoads: number;
  residentialRoads: number;
}

export interface FinancialMetrics {
  grossSiteAcreage: number;
  netBuildableArea: number;
  totalLots: number;
  averageLotSize: number;
  grossProjectRevenue: number;
  totalDevelopmentCost: number;
  estimatedProfit: number;
  profitMargin: number;
  revenuePerAcre: number;
  costPerSF: number;
}

export interface LotData {
  lotNumber: number;
  area: number;
  width: number;
  depth: number;
  frontage: string;
  buildable: string;
  orientation: string;
  houseFootprint: number;
}

export interface FinancialAssumptions {
  avgHomeSalePrice: number;
  developmentCostPerLot: number;
}

/**
 * Calculate layout summary from analysis data
 */
export function calculateLayoutSummary(
  analysisData: any, 
  zoningParams: any
): LayoutSummary {
  const layoutSolution = analysisData?.layoutSolution;
  const siteData = analysisData?.siteData || analysisData?.buildableArea;
  
  if (layoutSolution) {
    const totalAcreage = siteData?.totalAcres || 
                        (layoutSolution.buildableAreaUsed + layoutSolution.detentionArea + (layoutSolution.totalRoadLength * 30)) / 43560;
    
    return {
      totalAcreage: Math.round(totalAcreage * 100) / 100,
      totalLots: layoutSolution.totalLots || 0,
      roadLength: Math.round(layoutSolution.totalRoadLength || 0),
      averageLotSize: layoutSolution.totalLots > 0 ? 
        Math.round(layoutSolution.buildableAreaUsed / layoutSolution.totalLots) : 0,
      efficiency: Math.round((layoutSolution.efficiency || 0) * 100),
      detentionArea: Math.round(layoutSolution.detentionArea || 0),
      solver: layoutSolution.solverUsed || 'Unknown',
      layoutEngine: zoningParams?.layout_engine || 'unknown'
    };
  }

  // Fallback for no layout solution
  const fallbackAcreage = siteData?.totalAcres || 5;
  return {
    totalAcreage: fallbackAcreage,
    totalLots: 0,
    roadLength: 0,
    averageLotSize: 0,
    efficiency: 0,
    detentionArea: 0,
    solver: 'No Layout Generated',
    layoutEngine: zoningParams?.layout_engine || 'unknown'
  };
}

/**
 * Calculate road and utility statistics
 */
export function calculateRoadUtilityStats(
  analysisData: any, 
  zoningParams: any
): RoadUtilityStats {
  const layoutSolution = analysisData?.layoutSolution;
  const siteData = analysisData?.siteData || analysisData?.buildableArea;
  
  if (!layoutSolution) {
    return {
      totalRoadLength: 0,
      culDeSacCount: 0,
      rowWidth: 50,
      pavementWidth: 24,
      detentionPondSF: 0,
      detentionPondPercent: 0,
      siteAreaSF: 0,
      mainRoads: 0,
      residentialRoads: 0
    };
  }

  const roads = layoutSolution.roads || [];
  
  // Calculate total road length
  const totalRoadLength = Math.round(layoutSolution.totalRoadLength || 0);
  
  // Count cul-de-sacs
  const culDeSacCount = roads.filter((road: any) => road.isDeadEnd && road.width > 30).length;
  
  // Count road types
  const mainRoads = roads.filter((road: any) => road.type === 'main_collector' || road.type === 'main').length;
  const residentialRoads = roads.filter((road: any) => road.type === 'residential' || road.type === 'access').length;
  
  // Calculate site area
  const totalAcreage = siteData?.totalAcres || 
                      (layoutSolution.buildableAreaUsed + layoutSolution.detentionArea + (totalRoadLength * 30)) / 43560;
  const siteAreaSF = Math.round(totalAcreage * 43560);
  
  // Calculate detention pond stats
  const detentionPondSF = Math.round(layoutSolution.detentionArea || 0);
  const detentionPondPercent = siteAreaSF > 0 ? Math.round((detentionPondSF / siteAreaSF) * 100 * 10) / 10 : 0;
  
  // Use zoning parameters for ROW and pavement width, with defaults
  const rowWidth = zoningParams?.road_width ? Math.round(zoningParams.road_width * 2.08) : 50; // Convert to ROW
  const pavementWidth = zoningParams?.road_width || 24;

  return {
    totalRoadLength,
    culDeSacCount,
    rowWidth,
    pavementWidth,
    detentionPondSF,
    detentionPondPercent,
    siteAreaSF,
    mainRoads,
    residentialRoads
  };
}

/**
 * Calculate financial metrics for yield report
 */
export function calculateFinancialMetrics(
  analysisData: any, 
  financialAssumptions: FinancialAssumptions
): FinancialMetrics {
  const layoutSolution = analysisData?.layoutSolution;
  const siteData = analysisData?.siteData || analysisData?.buildableArea;
  
  if (!layoutSolution) {
    return {
      grossSiteAcreage: 0,
      netBuildableArea: 0,
      totalLots: 0,
      averageLotSize: 0,
      grossProjectRevenue: 0,
      totalDevelopmentCost: 0,
      estimatedProfit: 0,
      profitMargin: 0,
      revenuePerAcre: 0,
      costPerSF: 0
    };
  }

  // Site areas
  const grossSiteAcreage = siteData?.totalAcres || 
                          (layoutSolution.buildableAreaUsed + layoutSolution.detentionArea + (layoutSolution.totalRoadLength * 30)) / 43560;
  const netBuildableArea = layoutSolution.buildableAreaUsed / 43560; // Convert to acres
  
  // Lot metrics
  const totalLots = layoutSolution.totalLots || 0;
  const averageLotSize = totalLots > 0 ? Math.round(layoutSolution.buildableAreaUsed / totalLots) : 0;
  
  // Financial calculations
  const grossProjectRevenue = totalLots * financialAssumptions.avgHomeSalePrice;
  const totalDevelopmentCost = totalLots * financialAssumptions.developmentCostPerLot;
  const estimatedProfit = grossProjectRevenue - totalDevelopmentCost;
  const profitMargin = grossProjectRevenue > 0 ? (estimatedProfit / grossProjectRevenue) * 100 : 0;
  
  // Additional metrics
  const revenuePerAcre = grossSiteAcreage > 0 ? grossProjectRevenue / grossSiteAcreage : 0;
  const costPerSF = layoutSolution.buildableAreaUsed > 0 ? totalDevelopmentCost / layoutSolution.buildableAreaUsed : 0;

  return {
    grossSiteAcreage: Math.round(grossSiteAcreage * 100) / 100,
    netBuildableArea: Math.round(netBuildableArea * 100) / 100,
    totalLots,
    averageLotSize,
    grossProjectRevenue,
    totalDevelopmentCost,
    estimatedProfit,
    profitMargin: Math.round(profitMargin * 10) / 10,
    revenuePerAcre: Math.round(revenuePerAcre),
    costPerSF: Math.round(costPerSF * 100) / 100
  };
}

/**
 * Generate lot data for table display
 */
export function generateLotData(analysisData: any): LotData[] {
  const lots = analysisData?.layoutSolution?.lots || [];
  return lots.map((lot: any, index: number) => ({
    lotNumber: lot.lotNumber || index + 1,
    area: Math.round(lot.area),
    width: Math.round(lot.width),
    depth: Math.round(lot.height),
    frontage: lot.accessRoadId ? "Yes" : "No",
    buildable: lot.constraints?.allConstraintsMet !== false ? "Yes" : "No",
    orientation: lot.orientation || "horizontal",
    houseFootprint: lot.houseFootprint?.area || 0
  }));
}

/**
 * Export lot data as CSV
 */
export function exportLotDataAsCSV(lotData: LotData[], projectId: string): void {
  if (lotData.length === 0) {
    throw new Error("No lot data available to export");
  }

  const headers = ["Lot #", "Area (sf)", "Width (ft)", "Depth (ft)", "Faces Road", "Buildable"];
  const csvContent = [
    headers.join(","),
    ...lotData.map(lot => [
      lot.lotNumber,
      lot.area,
      lot.width,
      lot.depth,
      lot.frontage,
      lot.buildable
    ].join(","))
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `lot-list-${projectId}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}