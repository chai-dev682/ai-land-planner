import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { calculateRoadUtilityStats, type RoadUtilityStats } from '@/utils/layoutCalculations';
import { 
  Navigation as Road, 
  Droplets, 
  Zap, 
  Building,
  MapPin,
  TrendingUp
} from 'lucide-react';

interface RoadsUtilitiesTabProps {
  analysisData: any;
  zoningParams: any;
}

export const RoadsUtilitiesTab: React.FC<RoadsUtilitiesTabProps> = ({
  analysisData,
  zoningParams
}) => {
  const stats = calculateRoadUtilityStats(analysisData, zoningParams);

  const formatNumber = (num: number) => num.toLocaleString();

  return (
    <div className="space-y-6">
      {/* Infrastructure Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Road className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold">{formatNumber(stats.totalRoadLength)}</div>
                <div className="text-sm text-muted-foreground">Total Road Length (ft)</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-secondary/10 rounded-lg">
                <MapPin className="h-5 w-5 text-secondary" />
              </div>
              <div>
                <div className="text-2xl font-bold">{stats.culDeSacCount}</div>
                <div className="text-sm text-muted-foreground">Cul-de-sacs</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-accent/10 rounded-lg">
                <Droplets className="h-5 w-5 text-accent" />
              </div>
              <div>
                <div className="text-2xl font-bold">{formatNumber(stats.detentionPondSF)}</div>
                <div className="text-sm text-muted-foreground">Detention Area (sf)</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-muted/10 rounded-lg">
                <TrendingUp className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <div className="text-2xl font-bold">{stats.detentionPondPercent}%</div>
                <div className="text-sm text-muted-foreground">Detention % of Site</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Road Network Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Road className="h-5 w-5" />
              Road Network
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-muted/30 rounded-lg">
                <div className="text-lg font-bold">{stats.mainRoads}</div>
                <div className="text-sm text-muted-foreground">Main Roads</div>
              </div>
              <div className="text-center p-3 bg-muted/30 rounded-lg">
                <div className="text-lg font-bold">{stats.residentialRoads}</div>
                <div className="text-sm text-muted-foreground">Residential Roads</div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">Right-of-Way Width:</span>
                <Badge variant="outline">{stats.rowWidth} ft</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Pavement Width:</span>
                <Badge variant="outline">{stats.pavementWidth} ft</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Total Linear Feet:</span>
                <Badge>{formatNumber(stats.totalRoadLength)} ft</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building className="h-5 w-5" />
              Utilities & Infrastructure
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Droplets className="h-4 w-4 text-blue-500" />
                <span className="text-sm flex-1">Water Lines</span>
                <Badge variant="outline">{formatNumber(stats.totalRoadLength)} ft</Badge>
              </div>
              
              <div className="flex items-center gap-3">
                <Droplets className="h-4 w-4 text-green-500" />
                <span className="text-sm flex-1">Sewer Lines</span>
                <Badge variant="outline">{formatNumber(stats.totalRoadLength)} ft</Badge>
              </div>
              
              <div className="flex items-center gap-3">
                <Zap className="h-4 w-4 text-yellow-500" />
                <span className="text-sm flex-1">Electric Lines</span>
                <Badge variant="outline">{formatNumber(stats.totalRoadLength)} ft</Badge>
              </div>
              
              <div className="flex items-center gap-3">
                <Zap className="h-4 w-4 text-orange-500" />
                <span className="text-sm flex-1">Gas Lines</span>
                <Badge variant="outline">{formatNumber(stats.totalRoadLength)} ft</Badge>
              </div>
            </div>

            <div className="mt-4 p-3 bg-accent/10 rounded-lg">
              <div className="text-sm font-medium mb-2">Utility Notes:</div>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• Utilities follow road centerlines</li>
                <li>• Easement widths per local standards</li>
                <li>• Fire hydrants every 500-600 ft</li>
                <li>• Storm drainage to detention pond</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Design Standards */}
      <Card>
        <CardHeader>
          <CardTitle>Design Standards & Requirements</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-3">Road Standards</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Minimum Road Width:</span>
                  <span>{stats.pavementWidth} ft</span>
                </div>
                <div className="flex justify-between">
                  <span>Right-of-Way Width:</span>
                  <span>{stats.rowWidth} ft</span>
                </div>
                <div className="flex justify-between">
                  <span>Cul-de-sac Diameter:</span>
                  <span>100 ft</span>
                </div>
                <div className="flex justify-between">
                  <span>Maximum Grade:</span>
                  <span>8%</span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-3">Stormwater Management</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Detention Required:</span>
                  <span>Yes</span>
                </div>
                <div className="flex justify-between">
                  <span>Detention Area:</span>
                  <span>{formatNumber(stats.detentionPondSF)} sf</span>
                </div>
                <div className="flex justify-between">
                  <span>% of Total Site:</span>
                  <span>{stats.detentionPondPercent}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Design Storm:</span>
                  <span>100-year</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};