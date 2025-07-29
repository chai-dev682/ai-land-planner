import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Settings, MapPin, Calculator, Brain, Upload } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileUpload } from '@/components/FileUpload';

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

interface ZoningRequirements {
  minLotSize: string;
  setbackFront: string;
  setbackRear: string;
  setbackSide: string;
  maxCoverage: string;
  maxHeight: string;
  zoningType: string;
  utilities: string[];
}

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [zoning, setZoning] = useState<ZoningRequirements>({
    minLotSize: '',
    setbackFront: '',
    setbackRear: '',
    setbackSide: '',
    maxCoverage: '',
    maxHeight: '',
    zoningType: '',
    utilities: []
  });
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const fetchProject = async () => {
    if (!id || !user) return;

    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      
      setProject(data);
      
      // Load existing zoning requirements if they exist
      if (data.zoning_requirements) {
        setZoning(data.zoning_requirements as unknown as ZoningRequirements);
      }

      // Load existing analysis result if available
      if (data.layout_data && typeof data.layout_data === 'object' && 
          'analysisSource' in data.layout_data && data.layout_data.analysisSource === 'ai_vision') {
        setAnalysisResult(data.layout_data);
      }
    } catch (error) {
      console.error('Error fetching project:', error);
      toast({
        title: "Error",
        description: "Project not found",
        variant: "destructive"
      });
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  };

  const saveZoningRequirements = async () => {
    if (!project) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('projects')
        .update({ 
          zoning_requirements: zoning as any,
          updated_at: new Date().toISOString()
        })
        .eq('id', project.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Zoning requirements saved successfully!"
      });
    } catch (error) {
      console.error('Error saving zoning requirements:', error);
      toast({
        title: "Error",
        description: "Failed to save zoning requirements",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const generateLayout = async () => {
    if (!project) return;

    toast({
      title: "Analysis Started",
      description: "Generating optimized subdivision layout..."
    });

    // Navigate to results page
    navigate(`/projects/${project.id}/results`);
  };

  const handleFileUploaded = (fileUrl: string, fileName: string) => {
    setProject(prev => prev ? {
      ...prev,
      survey_file_url: fileUrl,
      survey_file_name: fileName
    } : null);
  };

  const handleAnalysisComplete = (analysis: any) => {
    setAnalysisResult(analysis);
    
    // Auto-populate zoning fields based on AI analysis
    if (analysis.zoningRecommendations) {
      const recommendations = analysis.zoningRecommendations;
      setZoning(prev => ({
        ...prev,
        minLotSize: recommendations.minimumLotSize?.toString() || prev.minLotSize,
        setbackFront: recommendations.suggestedSetbacks?.front?.toString() || prev.setbackFront,
        setbackRear: recommendations.suggestedSetbacks?.rear?.toString() || prev.setbackRear,
        setbackSide: recommendations.suggestedSetbacks?.side?.toString() || prev.setbackSide,
        maxCoverage: '35', // Default reasonable value
        maxHeight: '35' // Default reasonable value
      }));
    }

    toast({
      title: "AI Analysis Complete",
      description: "Zoning recommendations have been auto-populated based on the analysis.",
    });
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

  if (!project) {
    return <div>Project not found</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => navigate('/projects')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Projects
        </Button>
        <div>
          <h1 className="text-3xl font-bold font-playfair">{project.name}</h1>
          <p className="text-muted-foreground">{project.description}</p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="zoning">Zoning & Parameters</TabsTrigger>
          <TabsTrigger value="analysis">Generate Layout</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="professional-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Project Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="font-medium">Project Name</Label>
                  <p className="text-sm text-muted-foreground">{project.name}</p>
                </div>
                {project.description && (
                  <div>
                    <Label className="font-medium">Description</Label>
                    <p className="text-sm text-muted-foreground">{project.description}</p>
                  </div>
                )}
                <div>
                  <Label className="font-medium">Created</Label>
                  <p className="text-sm text-muted-foreground">
                    {new Date(project.created_at).toLocaleDateString()}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="professional-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Survey Data
                </CardTitle>
              </CardHeader>
              <CardContent>
                {project.survey_file_name ? (
                  <div className="space-y-4">
                    <div>
                      <Label className="font-medium">Survey File</Label>
                      <p className="text-sm text-muted-foreground">{project.survey_file_name}</p>
                    </div>
                    
                    {analysisResult && (
                      <div className="p-4 border rounded-lg bg-primary/5 border-primary">
                        <div className="flex items-center gap-2 mb-3">
                          <Brain className="h-4 w-4 text-primary" />
                          <span className="font-medium text-sm">AI Analysis Available</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="font-medium">Buildable Area:</span>
                            <span className="text-muted-foreground ml-1">
                              {analysisResult.buildableArea?.totalAcres || 'N/A'} acres
                            </span>
                          </div>
                          <div>
                            <span className="font-medium">Avg Slope:</span>
                            <span className="text-muted-foreground ml-1">
                              {analysisResult.slopes?.averageSlope || 'N/A'}%
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" asChild>
                        <a href={project.survey_file_url} target="_blank" rel="noopener noreferrer">
                          View File
                        </a>
                      </Button>
                      <Button variant="outline" size="sm">
                        <Upload className="h-4 w-4 mr-2" />
                        Replace
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="text-center py-4">
                      <p className="text-muted-foreground mb-4">Upload a survey file to enable AI-powered analysis</p>
                    </div>
                    <FileUpload 
                      onFileUploaded={handleFileUploaded}
                      onAnalysisComplete={handleAnalysisComplete}
                      projectId={project.id}
                      enableAIAnalysis={true}
                      acceptedFileTypes={['.pdf', '.dwg', '.dxf', '.jpg', '.jpeg', '.png', '.tiff']}
                      maxFileSize={50 * 1024 * 1024}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="zoning">
          <Card className="professional-card">
            <CardHeader>
              <CardTitle>Zoning Requirements & Layout Parameters</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="zoningType">Zoning Type</Label>
                  <Select value={zoning.zoningType} onValueChange={(value) => setZoning(prev => ({ ...prev, zoningType: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select zoning type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="residential-single">Single Family Residential</SelectItem>
                      <SelectItem value="residential-multi">Multi-Family Residential</SelectItem>
                      <SelectItem value="mixed-use">Mixed Use</SelectItem>
                      <SelectItem value="commercial">Commercial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="minLotSize">Minimum Lot Size (sq ft)</Label>
                  <Input
                    id="minLotSize"
                    value={zoning.minLotSize}
                    onChange={(e) => setZoning(prev => ({ ...prev, minLotSize: e.target.value }))}
                    placeholder="e.g., 5000"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="setbackFront">Front Setback (ft)</Label>
                  <Input
                    id="setbackFront"
                    value={zoning.setbackFront}
                    onChange={(e) => setZoning(prev => ({ ...prev, setbackFront: e.target.value }))}
                    placeholder="e.g., 25"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="setbackRear">Rear Setback (ft)</Label>
                  <Input
                    id="setbackRear"
                    value={zoning.setbackRear}
                    onChange={(e) => setZoning(prev => ({ ...prev, setbackRear: e.target.value }))}
                    placeholder="e.g., 20"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="setbackSide">Side Setback (ft)</Label>
                  <Input
                    id="setbackSide"
                    value={zoning.setbackSide}
                    onChange={(e) => setZoning(prev => ({ ...prev, setbackSide: e.target.value }))}
                    placeholder="e.g., 10"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxCoverage">Max Building Coverage (%)</Label>
                  <Input
                    id="maxCoverage"
                    value={zoning.maxCoverage}
                    onChange={(e) => setZoning(prev => ({ ...prev, maxCoverage: e.target.value }))}
                    placeholder="e.g., 35"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxHeight">Max Building Height (ft)</Label>
                  <Input
                    id="maxHeight"
                    value={zoning.maxHeight}
                    onChange={(e) => setZoning(prev => ({ ...prev, maxHeight: e.target.value }))}
                    placeholder="e.g., 35"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="utilities">Utility Requirements</Label>
                <Textarea
                  id="utilities"
                  value={zoning.utilities.join(', ')}
                  onChange={(e) => setZoning(prev => ({ ...prev, utilities: e.target.value.split(', ').filter(Boolean) }))}
                  placeholder="e.g., Water, Sewer, Electric, Gas, Internet"
                  rows={3}
                />
              </div>

              <Button onClick={saveZoningRequirements} disabled={saving} className="w-full">
                {saving ? 'Saving...' : 'Save Zoning Requirements'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analysis">
          <Card className="professional-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                Generate Subdivision Layout
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center py-8">
                <h3 className="text-xl font-semibold mb-4">Ready to Generate Layout</h3>
                <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
                  Our AI will analyze your survey data and zoning requirements to generate an optimized 
                  subdivision layout that maximizes lot yield while ensuring compliance.
                </p>
                
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-3 text-sm">
                    <div className="flex items-center justify-center gap-2 p-4 bg-muted/50 rounded-lg">
                      <div className={`w-3 h-3 rounded-full ${project.survey_file_name ? 'bg-green-500' : 'bg-gray-400'}`} />
                      Survey Data {project.survey_file_name ? 'Ready' : 'Missing'}
                    </div>
                    <div className="flex items-center justify-center gap-2 p-4 bg-muted/50 rounded-lg">
                      <div className={`w-3 h-3 rounded-full ${zoning.zoningType ? 'bg-green-500' : 'bg-gray-400'}`} />
                      Zoning Rules {zoning.zoningType ? 'Configured' : 'Pending'}
                    </div>
                    <div className="flex items-center justify-center gap-2 p-4 bg-muted/50 rounded-lg">
                      <div className="w-3 h-3 rounded-full bg-primary" />
                      AI Analysis Ready
                    </div>
                  </div>
                  
                  <Button 
                    size="lg" 
                    onClick={generateLayout}
                    disabled={!project.survey_file_name || !zoning.zoningType}
                    className="w-full max-w-md mx-auto"
                  >
                    Generate Optimized Layout
                  </Button>
                  
                  {(!project.survey_file_name || !zoning.zoningType) && (
                    <p className="text-sm text-muted-foreground">
                      Please upload a survey file and configure zoning requirements to continue.
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ProjectDetail;