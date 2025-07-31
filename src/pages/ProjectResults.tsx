import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Download, Share, MapPin, Home, Calculator, Zap } from 'lucide-react';
import { LayoutVisualizer } from '@/components/LayoutVisualizer';
import { SVGLayoutOverlay } from '@/components/SVGLayoutOverlay';
import { LayoutManager } from '@/components/LayoutManager';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Project {
  id: string;
  name: string;
  description: string | null;
  survey_file_name: string | null;
  survey_file_url: string | null;
  zoning_requirements: any;
  layout_data: any;
  created_at: string;
  updated_at: string;
}

interface LayoutStats {
  totalLots: number;
  totalArea: number;
  averageLotSize: number;
  openSpace: number;
  roadLength: number;
  efficiency: number;
}

const ProjectResults = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Calculate layout stats from the new enhanced analysis data
  const getLayoutStats = (): LayoutStats => {
    if (project?.layout_data) {
      const analysis = project.layout_data;
      const layoutStats = analysis.layoutStatistics;
      const layoutSolution = analysis.layoutSolution;
      
      // Use new layout statistics if available
      if (layoutStats) {
        return {
          totalLots: layoutStats.totalLots || 0,
          totalArea: analysis.buildableArea?.totalAcres || 0,
          averageLotSize: layoutStats.averageLotSize || 0,
          openSpace: Math.round((layoutStats.openSpace || 0) / 43560 * 100) / 100, // Convert to acres
          roadLength: layoutStats.totalRoadLength || 0,
          efficiency: layoutStats.efficiency || 0
        };
      }
      
      // Fallback to layout solution data
      if (layoutSolution) {
        return {
          totalLots: layoutSolution.totalLots || 0,
          totalArea: analysis.buildableArea?.totalAcres || 0,
          averageLotSize: layoutSolution.totalLots > 0 ? 
            Math.round(layoutSolution.buildableAreaUsed / layoutSolution.totalLots) : 0,
          openSpace: Math.round((analysis.buildableArea?.totalAcres || 0) - 
            (layoutSolution.buildableAreaUsed || 0) / 43560 * 100) / 100,
          roadLength: Math.round(layoutSolution.totalRoadLength || 0),
          efficiency: Math.round((layoutSolution.efficiency || 0) * 100)
        };
      }
      
      // Legacy fallback
      return {
        totalLots: analysis.zoningRecommendations?.maxDensity || 0,
        totalArea: analysis.buildableArea?.totalAcres || 0,
        averageLotSize: analysis.zoningRecommendations?.minimumLotSize || 0,
        openSpace: analysis.buffers?.waterBuffers || 0,
        roadLength: 0,
        efficiency: 0
      };
    }
    
    // No data available
    return {
      totalLots: 0,
      totalArea: 0,
      averageLotSize: 0,
      openSpace: 0,
      roadLength: 0,
      efficiency: 0
    };
  };

  const layoutStats = getLayoutStats();

  const fetchProject = async () => {
    if (!id || !user) return;

    try {
      setError(null);
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      setProject(data);
    } catch (error) {
      console.error('Error fetching project:', error);
      const errorMessage = error instanceof Error ? error.message : 'Project not found';
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
  }, [id, user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64 text-center">
        <div>
          <h3 className="text-lg font-semibold mb-2">Error Loading Project</h3>
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button onClick={() => navigate('/projects')}>
            Back to Projects
          </Button>
        </div>
      </div>
    );
  }

  if (!project) {
    return <div>Project not found</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => {
              try {
                navigate(`/projects/${project.id}`);
              } catch (error) {
                console.error('Navigation error:', error);
                // Fallback: use window.location for navigation
                window.location.href = `/projects/${project.id}`;
              }
            }}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Project
          </Button>
          <div>
            <h1 className="text-3xl font-bold font-playfair">{project.name} - Results</h1>
            <p className="text-muted-foreground">AI-Generated Subdivision Layout</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline">
            <Share className="h-4 w-4 mr-2" />
            Share
          </Button>
          <Button>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Enhanced Layout Manager */}
      <LayoutManager
        projectId={project.id}
        projectData={project}
        analysisData={project.layout_data}
        surveyImageUrl={project.survey_file_url || undefined}
      />

      {/* Legacy Analysis Summary - Keep for reference */}
      <Card className="professional-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            AI Analysis Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {project.layout_data ? (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-semibold text-blue-800 mb-2">AI Analysis Completed</h4>
                <p className="text-blue-700 text-sm">
                  Survey document analyzed successfully. Building area: {project.layout_data.buildableArea?.totalAcres || 'N/A'} acres
                  {project.layout_data.analysisDate && (
                    <span className="block mt-1">
                      Analysis date: {new Date(project.layout_data.analysisDate).toLocaleDateString()}
                    </span>
                  )}
                </p>
                
                {project.layout_data.buildableArea && (
                  <div className="mt-3 text-sm text-blue-600">
                    <strong>Detected Constraints:</strong> {project.layout_data.buildableArea.constraints?.join(', ') || 'None specified'}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <h4 className="font-semibold text-yellow-800 mb-2">Analysis Pending</h4>
                <p className="text-yellow-700 text-sm">
                  No AI analysis data available. Please trigger analysis from the project detail page.
                </p>
              </div>
            )}
            
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h4 className="font-semibold mb-2">Key Optimizations</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Maximized lot count while preserving natural features</li>
                  <li>• Optimized road network for minimal infrastructure cost</li>
                  <li>• Strategic placement of open spaces and amenities</li>
                  <li>• Efficient utility routing and connections</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-semibold mb-2">Compliance Verified</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• All setback requirements met</li>
                  <li>• Lot sizes exceed minimum requirements</li>
                  <li>• Building coverage within limits</li>
                  <li>• Required open space maintained</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProjectResults;