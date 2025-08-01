import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { calculateLayoutSummary } from '@/utils/layoutCalculations';
import { 
  Save, 
  Star, 
  StarOff, 
  Eye, 
  GitBranch,
  Clock,
  Cpu,
  Home,
  Navigation
} from 'lucide-react';

interface LayoutVersion {
  id: string;
  version_number: number;
  version_name: string | null;
  layout_data: any;
  layout_engine: string;
  total_lots: number | null;
  total_road_length: number | null;
  efficiency_score: number | null;
  is_primary: boolean;
  is_favorite: boolean;
  created_at: string;
  notes: string | null;
}

interface LayoutVersionsTabProps {
  projectId: string;
  currentAnalysisData: any;
  zoningParams: any;
  onSwitchToVersion: (versionData: any) => void;
}

export const LayoutVersionsTab: React.FC<LayoutVersionsTabProps> = ({
  projectId,
  currentAnalysisData,
  zoningParams,
  onSwitchToVersion
}) => {
  const [versions, setVersions] = useState<LayoutVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingVersion, setSavingVersion] = useState(false);
  const [versionName, setVersionName] = useState('');
  const [versionNotes, setVersionNotes] = useState('');
  const { toast } = useToast();

  // Fetch layout versions
  useEffect(() => {
    fetchVersions();
    
    // Set up real-time subscription
    const subscription = supabase
      .channel('layout_versions')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'layout_versions',
        filter: `project_id=eq.${projectId}`
      }, () => {
        fetchVersions();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [projectId]);

  const fetchVersions = async () => {
    try {
      const { data, error } = await supabase
        .from('layout_versions')
        .select('*')
        .eq('project_id', projectId)
        .order('version_number', { ascending: false });

      if (error) throw error;
      setVersions(data || []);
    } catch (error) {
      console.error('Error fetching layout versions:', error);
      toast({
        title: "Error",
        description: "Failed to fetch layout versions",
        variant: "destructive"
      });
    }
  };

  const saveCurrentAsVersion = async () => {
    if (!currentAnalysisData?.layoutSolution) {
      toast({
        title: "No Layout Data",
        description: "Generate a layout first before saving as version",
        variant: "destructive"
      });
      return;
    }

    setSavingVersion(true);
    try {
      const summary = calculateLayoutSummary(currentAnalysisData, zoningParams);
      
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('layout_versions')
        .insert({
          project_id: projectId,
          user_id: user?.id,
          version_number: 1, // Will be auto-incremented by trigger
          layout_data: currentAnalysisData,
          version_name: versionName || null,
          notes: versionNotes || null,
          layout_engine: zoningParams?.layout_engine || 'grid_heuristic',
          total_lots: summary.totalLots,
          total_road_length: summary.roadLength,
          efficiency_score: summary.efficiency
        });

      if (error) throw error;

      setVersionName('');
      setVersionNotes('');
      
      toast({
        title: "Version Saved",
        description: "Layout version has been saved successfully"
      });
    } catch (error) {
      console.error('Error saving version:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save layout version",
        variant: "destructive"
      });
    } finally {
      setSavingVersion(false);
    }
  };

  const switchToVersion = async (version: LayoutVersion) => {
    setLoading(true);
    try {
      onSwitchToVersion(version.layout_data);
      toast({
        title: "Version Loaded",
        description: `Switched to version ${version.version_number}`
      });
    } catch (error) {
      toast({
        title: "Load Failed",
        description: "Failed to load layout version",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const setPrimaryVersion = async (versionId: string) => {
    try {
      const { error } = await supabase
        .from('layout_versions')
        .update({ is_primary: true })
        .eq('id', versionId)
        .eq('project_id', projectId);

      if (error) throw error;
      
      toast({
        title: "Primary Version Set",
        description: "This version is now set as the primary layout"
      });
    } catch (error) {
      toast({
        title: "Update Failed",
        description: "Failed to set primary version",
        variant: "destructive"
      });
    }
  };

  const toggleFavorite = async (versionId: string, currentFavorite: boolean) => {
    try {
      const { error } = await supabase
        .from('layout_versions')
        .update({ is_favorite: !currentFavorite })
        .eq('id', versionId);

      if (error) throw error;
      
      toast({
        title: currentFavorite ? "Removed from Favorites" : "Added to Favorites",
        description: currentFavorite ? "Version removed from favorites" : "Version marked as favorite"
      });
    } catch (error) {
      toast({
        title: "Update Failed",
        description: "Failed to update favorite status",
        variant: "destructive"
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getEngineColor = (engine: string) => {
    switch (engine) {
      case 'constraint_based': return 'default';
      case 'grid_heuristic': return 'secondary';
      case 'ortools_api': return 'destructive';
      default: return 'outline';
    }
  };

  return (
    <div className="space-y-6">
      {/* Save Current Version */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Save className="h-5 w-5" />
            Save Current Layout as Version
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="version-name">Version Name (Optional)</Label>
              <Input
                id="version-name"
                placeholder="e.g., Final Design, Client Review, etc."
                value={versionName}
                onChange={(e) => setVersionName(e.target.value)}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="version-notes">Notes (Optional)</Label>
              <Input
                id="version-notes"
                placeholder="Brief description of changes..."
                value={versionNotes}
                onChange={(e) => setVersionNotes(e.target.value)}
              />
            </div>
          </div>
          
          <Button 
            onClick={saveCurrentAsVersion} 
            disabled={savingVersion}
            className="w-full md:w-auto"
          >
            {savingVersion ? (
              <>Saving...</>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save as New Version
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Versions List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitBranch className="h-5 w-5" />
            Layout Versions ({versions.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {versions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <GitBranch className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No saved versions yet</p>
              <p className="text-sm">Save your current layout to create the first version</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Version</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Engine</TableHead>
                    <TableHead className="text-center">
                      <Home className="h-4 w-4 mx-auto" />
                    </TableHead>
                    <TableHead className="text-center">
                      <Navigation className="h-4 w-4 mx-auto" />
                    </TableHead>
                    <TableHead>Efficiency</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {versions.map((version) => (
                    <TableRow key={version.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">v{version.version_number}</span>
                          {version.is_primary && (
                            <Badge variant="default">Primary</Badge>
                          )}
                          {version.is_favorite && (
                            <Star className="h-4 w-4 text-yellow-500 fill-current" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {version.version_name || <span className="text-muted-foreground italic">Unnamed</span>}
                      </TableCell>
                      <TableCell>
                        <Badge variant={getEngineColor(version.layout_engine)}>
                          {version.layout_engine?.replace('_', ' ') || 'Unknown'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {version.total_lots || '-'}
                      </TableCell>
                      <TableCell className="text-center">
                        {version.total_road_length ? `${Math.round(version.total_road_length).toLocaleString()} ft` : '-'}
                      </TableCell>
                      <TableCell>
                        {version.efficiency_score ? `${version.efficiency_score}%` : '-'}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {formatDate(version.created_at)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => switchToVersion(version)}
                            disabled={loading}
                          >
                            <Eye className="h-3 w-3" />
                          </Button>
                          
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setPrimaryVersion(version.id)}
                            disabled={version.is_primary}
                          >
                            <Cpu className="h-3 w-3" />
                          </Button>
                          
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleFavorite(version.id, version.is_favorite)}
                          >
                            {version.is_favorite ? (
                              <Star className="h-3 w-3 text-yellow-500 fill-current" />
                            ) : (
                              <StarOff className="h-3 w-3" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};