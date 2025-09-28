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
import { ZoningParametersForm } from '@/components/ZoningParametersForm';
import { SiteAnalysisTab } from '@/components/SiteAnalysisTab';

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
  const [generating, setGenerating] = useState(false);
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
  const [showReplaceUpload, setShowReplaceUpload] = useState(false);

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

      // Fetch the latest zoning parameters from the database
      const { data: zoningData, error: zoningError } = await supabase
        .from('zoning_parameters')
        .select('*')
        .eq('project_id', id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (zoningData && !zoningError) {
        setZoning({
          minLotSize: zoningData.minimum_lot_size?.toString() || '',
          setbackFront: zoningData.front_setback?.toString() || '',
          setbackRear: zoningData.rear_setback?.toString() || '',
          setbackSide: zoningData.side_setback?.toString() || '',
          maxCoverage: zoningData.maximum_lot_coverage?.toString() || '',
          maxHeight: zoningData.maximum_building_height?.toString() || '',
          zoningType: zoningData.zoning_type || '',
          utilities: []
        });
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
    console.log('Generate Layout clicked', { 
      project: !!project, 
      surveyFile: project?.survey_file_name,
      zoningType: zoning.zoningType 
    });
    
    // Prevent multiple simultaneous analysis requests
    if (generating) {
      console.log('Analysis already in progress, ignoring duplicate request');
      return;
    }
    
    if (!project) {
      toast({
        title: "Error",
        description: "Project data not loaded",
        variant: "destructive"
      });
      return;
    }

    if (!project.survey_file_url) {
      toast({
        title: "Error",
        description: "Please upload a survey file first",
        variant: "destructive"
      });
      return;
    }

    setGenerating(true);

    try {
      toast({
        title: "Analysis Started",
        description: "AI is analyzing your survey document..."
      });

      // Call the analyze-survey edge function
      console.log('Calling analyze-survey function...');
      const { data, error } = await supabase.functions.invoke('analyze-survey', {
        body: {
          fileUrl: project.survey_file_url,
          projectId: project.id
        }
      });

      if (error) {
        console.error('Edge function error:', error);
        throw error;
      }

      console.log('Analysis response:', data);

      if (data.success) {
        toast({
          title: "Analysis Complete",
          description: "Survey analyzed successfully. Navigating to results...",
        });

        // Small delay to ensure state is stable before navigation
        setTimeout(() => {
          navigate(`/projects/${project.id}/results`);
        }, 500);
      } else {
        throw new Error(data.error || 'Analysis failed');
      }
    } catch (error) {
      console.error('Error generating layout:', error);
      toast({
        title: "Analysis Failed",
        description: error instanceof Error ? error.message : "Failed to analyze survey document",
        variant: "destructive"
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleFileUploaded = async (fileUrl: string, fileName: string) => {
    // Update local state immediately for UI responsiveness
    setProject(prev => prev ? {
      ...prev,
      survey_file_url: fileUrl,
      survey_file_name: fileName
    } : null);

    // Save to database
    if (project && user) {
      try {
        const { error } = await supabase
          .from('projects')
          .update({
            survey_file_url: fileUrl,
            survey_file_name: fileName,
            updated_at: new Date().toISOString()
          })
          .eq('id', project.id)
          .eq('user_id', user.id);

        if (error) throw error;

        toast({
          title: "Success",
          description: "Survey file saved to project",
        });
      } catch (error) {
        console.error('Error saving file to project:', error);
        toast({
          title: "Warning",
          description: "File uploaded but failed to save to project. Please refresh and try again.",
          variant: "destructive"
        });
      }
    }
    
    // Close the replace upload form after successful upload
    setShowReplaceUpload(false);
  };

  const handleReplaceFile = () => {
    setShowReplaceUpload(true);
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
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="zoning">Zoning & Parameters</TabsTrigger>
          <TabsTrigger value="site-analysis">Site Analysis</TabsTrigger>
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
                      <Button variant="outline" size="sm" onClick={handleReplaceFile}>
                        <Upload className="h-4 w-4 mr-2" />
                        Replace
                      </Button>
                    </div>
                    
                    {showReplaceUpload && (
                      <div className="mt-4 p-4 border rounded-lg bg-muted/10">
                        <div className="flex justify-between items-center mb-4">
                          <h4 className="font-medium">Replace Survey File</h4>
                          <Button variant="ghost" size="sm" onClick={() => setShowReplaceUpload(false)}>
                            Cancel
                          </Button>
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
          <ZoningParametersForm 
            projectId={project.id}
            onSaved={(savedParameters) => {
              console.log('Zoning parameters saved:', savedParameters);
              // Optionally update local state or refetch data
            }}
          />
        </TabsContent>

        <TabsContent value="site-analysis">
          <SiteAnalysisTab 
            projectId={project.id}
            surveyFileUrl={project.survey_file_url}
          />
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
                    disabled={!project.survey_file_name || !zoning.zoningType || generating}
                    className="w-full max-w-md mx-auto"
                  >
                    {generating ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Analyzing Survey...
                      </>
                    ) : (
                      'Generate Optimized Layout'
                    )}
                  </Button>
                  
                  {(!project.survey_file_name || !zoning.zoningType) && (
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>Complete the following to enable layout generation:</p>
                      {!project.survey_file_name && (
                        <p className="text-orange-600">• Upload a survey file in the Overview tab</p>
                      )}
                      {!zoning.zoningType && (
                        <p className="text-orange-600">• Select a zoning type in the Zoning & Parameters tab</p>
                      )}
                    </div>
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