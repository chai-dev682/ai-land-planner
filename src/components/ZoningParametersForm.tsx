import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Save, Building, Ruler, Home, Car, Target, Settings } from 'lucide-react';

interface ZoningParametersProps {
  projectId: string;
  onSaved?: (parameters: any) => void;
}

interface ZoningParams {
  zoning_type: string;
  zoning_district: string;
  minimum_lot_size: number | null;
  maximum_lot_coverage: number | null;
  lot_buildable_coverage: number | null;
  minimum_lot_width: number | null;
  minimum_lot_depth: number | null;
  front_setback: number | null;
  rear_setback: number | null;
  side_setback: number | null;
  corner_side_setback: number | null;
  maximum_building_height: number | null;
  maximum_stories: number | null;
  minimum_floor_area: number | null;
  maximum_density: number | null;
  minimum_open_space: number | null;
  minimum_green_space: number | null;
  parking_spaces_per_unit: number | null;
  road_width: number | null;
  sidewalk_width: number | null;
  utility_easement_width: number | null;
  additional_requirements: any;
  layout_goal: string;
  layout_engine: string;
}

export const ZoningParametersForm: React.FC<ZoningParametersProps> = ({
  projectId,
  onSaved
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [parameters, setParameters] = useState<Partial<ZoningParams>>({
    zoning_type: '',
    zoning_district: '',
    additional_requirements: {},
    layout_goal: 'balanced',
    layout_engine: 'grid_heuristic'
  });

  useEffect(() => {
    if (projectId) {
      fetchExistingParameters();
    }
  }, [projectId]);

  const fetchExistingParameters = async () => {
    try {
      const { data, error } = await supabase
        .from('zoning_parameters')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;
      
      if (data) {
        setParameters(data);
      }
    } catch (error) {
      console.error('Error fetching zoning parameters:', error);
      toast({
        title: "Error",
        description: "Failed to load existing zoning parameters",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user || !projectId) return;

    // Validate required fields
    if (!parameters.zoning_type) {
      toast({
        title: "Validation Error",
        description: "Please select a zoning type before saving",
        variant: "destructive"
      });
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('zoning_parameters')
        .upsert({
          project_id: projectId,
          user_id: user.id,
          ...parameters,
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Success",
        description: "Zoning parameters saved successfully"
      });

      onSaved?.(data);
    } catch (error) {
      console.error('Error saving zoning parameters:', error);
      toast({
        title: "Error",
        description: "Failed to save zoning parameters",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const updateParameter = (key: keyof ZoningParams, value: any) => {
    setParameters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building className="h-5 w-5" />
          Zoning Parameters
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Zoning Classification */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Zoning Type <span className="text-destructive">*</span></Label>
            <Select
              value={parameters.zoning_type || ''}
              onValueChange={(value) => updateParameter('zoning_type', value)}
            >
              <SelectTrigger className={!parameters.zoning_type ? "border-destructive" : ""}>
                <SelectValue placeholder="Select zoning type (required)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="residential-single">Single Family Residential</SelectItem>
                <SelectItem value="residential-multi">Multi-Family Residential</SelectItem>
                <SelectItem value="mixed-use">Mixed Use</SelectItem>
                <SelectItem value="commercial">Commercial</SelectItem>
                <SelectItem value="industrial">Industrial</SelectItem>
              </SelectContent>
            </Select>
            {!parameters.zoning_type && (
              <p className="text-sm text-destructive">Zoning type is required for layout generation</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>Zoning District</Label>
            <Input
              value={parameters.zoning_district || ''}
              onChange={(e) => updateParameter('zoning_district', e.target.value)}
              placeholder="e.g., R-1, R-2, C-1"
            />
          </div>
        </div>

        {/* Layout Engine Selection */}
        <div className="space-y-4">
          <h3 className="font-semibold flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Layout Engine
          </h3>
          <div className="space-y-2">
            <Label>Generation Method</Label>
            <Select
              value={parameters.layout_engine || 'grid_heuristic'}
              onValueChange={(value) => updateParameter('layout_engine', value)}
            >
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Select layout generation method" />
              </SelectTrigger>
              <SelectContent className="bg-background border border-border z-50">
                <SelectItem value="grid_heuristic">Grid/Heuristic-Based (Fast)</SelectItem>
                <SelectItem value="constraint_based">Constraint-Based Optimization (Advanced)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              {parameters.layout_engine === 'grid_heuristic' && 
                "Fast visual layout using rectangular grid placement with spacing and setbacks."
              }
              {parameters.layout_engine === 'constraint_based' && 
                "Advanced logic that considers slope, access, buffers, and optimization constraints."
              }
            </p>
          </div>
        </div>

        {/* Layout Goal */}
        <div className="space-y-4">
          <h3 className="font-semibold flex items-center gap-2">
            <Target className="h-4 w-4" />
            Layout Goal
          </h3>
          <div className="space-y-2">
            <Label>Optimization Strategy</Label>
            <Select
              value={parameters.layout_goal || 'balanced'}
              onValueChange={(value) => updateParameter('layout_goal', value)}
            >
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Select layout optimization goal" />
              </SelectTrigger>
              <SelectContent className="bg-background border border-border z-50">
                <SelectItem value="maximize_yield">Maximize Lot Yield</SelectItem>
                <SelectItem value="minimize_roads">Minimize Road Length</SelectItem>
                <SelectItem value="balanced">Balanced Layout</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              {parameters.layout_goal === 'maximize_yield' && 
                "Prioritize creating the highest number of legal lots that meet zoning requirements."
              }
              {parameters.layout_goal === 'minimize_roads' && 
                "Generate a compact layout with the fewest road segments possible."
              }
              {parameters.layout_goal === 'balanced' && 
                "Strike a middle ground between lot yield and infrastructure costs."
              }
            </p>
          </div>
        </div>

        {/* Lot Requirements */}
        <div className="space-y-4">
          <h3 className="font-semibold flex items-center gap-2">
            <Home className="h-4 w-4" />
            Lot Requirements
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Minimum Lot Size (sq ft)</Label>
              <Input
                type="number"
                value={parameters.minimum_lot_size || ''}
                onChange={(e) => updateParameter('minimum_lot_size', e.target.value ? parseInt(e.target.value) : null)}
                placeholder="5000"
              />
            </div>
            <div className="space-y-2">
              <Label>Maximum Coverage (%)</Label>
              <Input
                type="number"
                step="0.01"
                value={parameters.maximum_lot_coverage || ''}
                onChange={(e) => updateParameter('maximum_lot_coverage', e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="35"
              />
            </div>
            <div className="space-y-2">
              <Label>Lot Buildable Coverage (%)</Label>
              <Input
                type="number"
                step="0.01"
                value={parameters.lot_buildable_coverage || ''}
                onChange={(e) => updateParameter('lot_buildable_coverage', e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="40"
              />
            </div>
            <div className="space-y-2">
              <Label>Minimum Width (ft)</Label>
              <Input
                type="number"
                step="0.01"
                value={parameters.minimum_lot_width || ''}
                onChange={(e) => updateParameter('minimum_lot_width', e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="50"
              />
            </div>
          </div>
        </div>

        {/* Setbacks */}
        <div className="space-y-4">
          <h3 className="font-semibold flex items-center gap-2">
            <Ruler className="h-4 w-4" />
            Setbacks (feet)
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Front</Label>
              <Input
                type="number"
                step="0.01"
                value={parameters.front_setback || ''}
                onChange={(e) => updateParameter('front_setback', e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="25"
              />
            </div>
            <div className="space-y-2">
              <Label>Rear</Label>
              <Input
                type="number"
                step="0.01"
                value={parameters.rear_setback || ''}
                onChange={(e) => updateParameter('rear_setback', e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="20"
              />
            </div>
            <div className="space-y-2">
              <Label>Side</Label>
              <Input
                type="number"
                step="0.01"
                value={parameters.side_setback || ''}
                onChange={(e) => updateParameter('side_setback', e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="10"
              />
            </div>
            <div className="space-y-2">
              <Label>Corner Side</Label>
              <Input
                type="number"
                step="0.01"
                value={parameters.corner_side_setback || ''}
                onChange={(e) => updateParameter('corner_side_setback', e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="15"
              />
            </div>
          </div>
        </div>

        {/* Infrastructure */}
        <div className="space-y-4">
          <h3 className="font-semibold flex items-center gap-2">
            <Car className="h-4 w-4" />
            Infrastructure
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Road Width (ft)</Label>
              <Input
                type="number"
                step="0.01"
                value={parameters.road_width || ''}
                onChange={(e) => updateParameter('road_width', e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="28"
              />
            </div>
            <div className="space-y-2">
              <Label>Sidewalk Width (ft)</Label>
              <Input
                type="number"
                step="0.01"
                value={parameters.sidewalk_width || ''}
                onChange={(e) => updateParameter('sidewalk_width', e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="5"
              />
            </div>
            <div className="space-y-2">
              <Label>Utility Easement (ft)</Label>
              <Input
                type="number"
                step="0.01"
                value={parameters.utility_easement_width || ''}
                onChange={(e) => updateParameter('utility_easement_width', e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="10"
              />
            </div>
          </div>
        </div>

        {/* Project Constraints */}
        <div className="space-y-4">
          <h3 className="font-semibold flex items-center gap-2">
            <Target className="h-4 w-4" />
            Project Constraints
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Minimum Green Space (%)</Label>
              <Input
                type="number"
                step="0.01"
                value={parameters.minimum_green_space || ''}
                onChange={(e) => updateParameter('minimum_green_space', e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="15"
              />
            </div>
            <div className="space-y-2">
              <Label>Minimum Open Space (%)</Label>
              <Input
                type="number"
                step="0.01"
                value={parameters.minimum_open_space || ''}
                onChange={(e) => updateParameter('minimum_open_space', e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="20"
              />
            </div>
          </div>
        </div>

        <Button onClick={handleSave} disabled={saving} className="w-full">
          <Save className="h-4 w-4 mr-2" />
          {saving ? 'Saving...' : 'Save Zoning Parameters'}
        </Button>
      </CardContent>
    </Card>
  );
};