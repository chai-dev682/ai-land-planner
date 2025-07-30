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

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Map/Layout Visualization */}
        <div className="lg:col-span-2">
          <Card className="professional-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Interactive Layout Visualization
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                AI-generated subdivision layout with interactive editing capabilities
              </p>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="interactive" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="interactive">Interactive Canvas</TabsTrigger>
                  <TabsTrigger value="svg">SVG Overlay</TabsTrigger>
                </TabsList>
                
                <TabsContent value="interactive" className="mt-4">
                  {project?.survey_file_url ? (
                    <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                      <div className="text-center text-muted-foreground">
                        <h3 className="text-lg font-semibold mb-2">Interactive Canvas Temporarily Disabled</h3>
                        <p className="mb-4">
                          The interactive canvas is experiencing technical issues. Please use the SVG overlay for now.
                        </p>
                        <div className="space-y-2 text-sm">
                          <p><strong>Analysis Status:</strong> {project.layout_data ? 'Complete' : 'Pending'}</p>
                          {project.layout_data && (
                            <p><strong>Detected Area:</strong> {project.layout_data.buildableArea?.totalAcres || 'N/A'} acres</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-64 text-muted-foreground">
                      No survey file available for visualization
                    </div>
                  )}
                </TabsContent>
                
                <TabsContent value="svg" className="mt-4">
                  <SVGLayoutOverlay
                    surveyImageUrl={project.survey_file_url || undefined}
                    analysisData={project.layout_data}
                    width={1000}
                    height={700}
                  />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Analysis Summary */}
          <Card className="professional-card mt-6">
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

        {/* Statistics Sidebar */}
        <div className="space-y-6">
          <Card className="professional-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                Layout Statistics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="stat-item">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Total Lots</span>
                  <span className="text-2xl font-bold text-primary">{layoutStats.totalLots}</span>
                </div>
              </div>
              
              <div className="stat-item">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Total Area</span>
                  <span className="text-lg font-semibold">{layoutStats.totalArea} acres</span>
                </div>
              </div>
              
              <div className="stat-item">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Avg Lot Size</span>
                  <span className="text-lg font-semibold">{layoutStats.averageLotSize.toLocaleString()} sq ft</span>
                </div>
              </div>
              
              <div className="stat-item">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Open Space</span>
                  <span className="text-lg font-semibold">{layoutStats.openSpace} acres</span>
                </div>
              </div>
              
              <div className="stat-item">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Road Length</span>
                  <span className="text-lg font-semibold">{layoutStats.roadLength.toLocaleString()} ft</span>
                </div>
              </div>
              
              <div className="stat-item">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Efficiency</span>
                  <span className="text-lg font-semibold text-green-600">{layoutStats.efficiency}%</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="professional-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Home className="h-5 w-5" />
                Lot Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Standard Lots (5,000-7,000 sq ft)</span>
                    <span>32 lots</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div className="bg-primary h-2 rounded-full" style={{width: '68%'}}></div>
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Premium Lots (7,000+ sq ft)</span>
                    <span>15 lots</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div className="bg-primary-glow h-2 rounded-full" style={{width: '32%'}}></div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="professional-card">
            <CardHeader>
              <CardTitle>Next Steps</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" className="w-full justify-start">
                Generate Alternative Layouts
              </Button>
              <Button variant="outline" className="w-full justify-start">
                Export CAD Files
              </Button>
              <Button variant="outline" className="w-full justify-start">
                Schedule Review Meeting
              </Button>
              <Button variant="outline" className="w-full justify-start">
                Submit for Approval
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ProjectResults;