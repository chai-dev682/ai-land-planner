import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { calculateFinancialMetrics, type FinancialAssumptions, type FinancialMetrics } from '@/utils/layoutCalculations';
import { 
  DollarSign, 
  TrendingUp, 
  Target, 
  Calculator,
  BarChart3,
  PieChart
} from 'lucide-react';

interface YieldReportTabProps {
  analysisData: any;
  financialAssumptions: FinancialAssumptions;
  onUpdateFinancialAssumption: (field: keyof FinancialAssumptions, value: number) => void;
}

export const YieldReportTab: React.FC<YieldReportTabProps> = ({
  analysisData,
  financialAssumptions,
  onUpdateFinancialAssumption
}) => {
  const metrics = calculateFinancialMetrics(analysisData, financialAssumptions);

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-US', { 
      style: 'currency', 
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);

  const formatPercent = (value: number) => `${value.toFixed(1)}%`;

  const getProfitMarginColor = (margin: number) => {
    if (margin >= 30) return 'default';
    if (margin >= 20) return 'secondary';
    return 'destructive';
  };

  return (
    <div className="space-y-6">
      {/* Financial Assumptions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Financial Assumptions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="avg-home-price">Average Home Sale Price</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="avg-home-price"
                  type="number"
                  value={financialAssumptions.avgHomeSalePrice}
                  onChange={(e) => onUpdateFinancialAssumption('avgHomeSalePrice', parseInt(e.target.value) || 0)}
                  className="pl-9"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dev-cost-per-lot">Development Cost Per Lot</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="dev-cost-per-lot"
                  type="number"
                  value={financialAssumptions.developmentCostPerLot}
                  onChange={(e) => onUpdateFinancialAssumption('developmentCostPerLot', parseInt(e.target.value) || 0)}
                  className="pl-9"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Key Financial Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
                <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <div className="text-2xl font-bold">{formatCurrency(metrics.grossProjectRevenue)}</div>
                <div className="text-sm text-muted-foreground">Gross Revenue</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded-lg">
                <BarChart3 className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <div className="text-2xl font-bold">{formatCurrency(metrics.totalDevelopmentCost)}</div>
                <div className="text-sm text-muted-foreground">Total Costs</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                <Target className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="text-2xl font-bold">{formatCurrency(metrics.estimatedProfit)}</div>
                <div className="text-sm text-muted-foreground">Est. Profit</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                <PieChart className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <div className="text-2xl font-bold">{formatPercent(metrics.profitMargin)}</div>
                <div className="text-sm text-muted-foreground">Profit Margin</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Financial Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Project Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">Gross Site Acreage:</span>
                <Badge variant="outline">{metrics.grossSiteAcreage} acres</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Net Buildable Area:</span>
                <Badge variant="outline">{metrics.netBuildableArea} acres</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Total Lots:</span>
                <Badge>{metrics.totalLots} lots</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Average Lot Size:</span>
                <Badge variant="outline">{metrics.averageLotSize.toLocaleString()} sf</Badge>
              </div>
            </div>

            <div className="pt-4 border-t">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Profit Margin:</span>
                <Badge variant={getProfitMarginColor(metrics.profitMargin)}>
                  {formatPercent(metrics.profitMargin)}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Financial Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">Gross Project Revenue:</span>
                <span className="font-medium text-green-600">{formatCurrency(metrics.grossProjectRevenue)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Total Development Cost:</span>
                <span className="font-medium text-red-600">{formatCurrency(metrics.totalDevelopmentCost)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Estimated Profit:</span>
                <span className="font-bold text-blue-600">{formatCurrency(metrics.estimatedProfit)}</span>
              </div>
            </div>

            <div className="pt-4 border-t space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">Revenue per Acre:</span>
                <span className="text-sm">{formatCurrency(metrics.revenuePerAcre)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Cost per Square Foot:</span>
                <span className="text-sm">${metrics.costPerSF}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Indicators */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Indicators</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 bg-muted/30 rounded-lg">
              <div className="text-2xl font-bold text-primary mb-2">
                {(metrics.totalLots / metrics.grossSiteAcreage).toFixed(1)}
              </div>
              <div className="text-sm text-muted-foreground">Lots per Acre</div>
            </div>
            
            <div className="text-center p-4 bg-muted/30 rounded-lg">
              <div className="text-2xl font-bold text-primary mb-2">
                {formatCurrency(metrics.revenuePerAcre)}
              </div>
              <div className="text-sm text-muted-foreground">Revenue per Acre</div>
            </div>
            
            <div className="text-center p-4 bg-muted/30 rounded-lg">
              <div className="text-2xl font-bold text-primary mb-2">
                ${metrics.costPerSF}
              </div>
              <div className="text-sm text-muted-foreground">Cost per SF</div>
            </div>
          </div>

          <div className="mt-6 p-4 bg-accent/10 rounded-lg">
            <h4 className="font-medium mb-2">Market Analysis Notes</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Profit margins above 30% are considered excellent</li>
              <li>• Margins between 20-30% are good for most markets</li>
              <li>• Consider market conditions and competition</li>
              <li>• Factor in holding costs and timeline</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};