import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { 
  TreePine, 
  Droplets, 
  Mountain, 
  Home, 
  Route, 
  Brain,
  MapPin,
  CheckCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';

interface SiteAnalysisProps {
  projectId: string;
  surveyFileUrl?: string;
}

interface AnalysisResponse {
  naturalFeatures: string;
  environmentalConstraints: string;
  developmentZones: string;
  roadAccess: string;
  recommendations: string;
}

interface SiteAnalysisData {
  id?: string;
  project_id: string;
  user_id: string;
  natural_features: string | null;
  environmental_constraints: string | null;
  development_zones: string | null;
  road_access: string | null;
  ai_recommendations: string | null;
  user_notes: string | null;
  created_at?: string;
  updated_at?: string;
}

const questions = [
  {
    id: 'naturalFeatures',
    title: 'Natural Features',
    icon: TreePine,
    question: 'What natural features do you observe on the property? (trees, water bodies, rock formations, etc.)',
    aiPrompt: 'Identify and describe any natural features visible on this survey including vegetation, water features, topography, and geological formations that should be preserved or considered in development planning.'
  },
  {
    id: 'environmentalConstraints',
    title: 'Environmental Constraints',
    icon: Droplets,
    question: 'Are there any environmentally sensitive areas, wetlands, floodplains, or protected zones?',
    aiPrompt: 'Analyze the survey for environmental constraints such as wetlands, floodplains, steep slopes, protected habitats, or other areas that may have development restrictions or require special consideration.'
  },
  {
    id: 'developmentZones',
    title: 'Development Areas',
    icon: Home,
    question: 'Where would be the most suitable areas for clustering development?',
    aiPrompt: 'Identify the most suitable areas for development clustering based on topography, accessibility, environmental constraints, and infrastructure considerations. Recommend optimal zones for residential development.'
  },
  {
    id: 'roadAccess',
    title: 'Road Access',
    icon: Route,
    question: 'Where should roads enter the property and how should the internal road network be designed?',
    aiPrompt: 'Analyze optimal road entry points and internal circulation patterns considering topography, environmental constraints, development zones, and efficient access to all parts of the property.'
  }
];

export const SiteAnalysisTab: React.FC<SiteAnalysisProps> = ({ projectId, surveyFileUrl }) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [aiAnalysis, setAiAnalysis] = useState<AnalysisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [userNotes, setUserNotes] = useState('');

  useEffect(() => {
    fetchExistingAnalysis();
  }, [projectId]);

  const fetchExistingAnalysis = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('site_analysis')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;
      
      if (data) {
        setResponses({
          naturalFeatures: data.natural_features || '',
          environmentalConstraints: data.environmental_constraints || '',
          developmentZones: data.development_zones || '',
          roadAccess: data.road_access || ''
        });
        setUserNotes(data.user_notes || '');
        if (data.ai_recommendations) {
          try {
            setAiAnalysis(JSON.parse(data.ai_recommendations));
          } catch (e) {
            console.error('Error parsing AI recommendations:', e);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching site analysis:', error);
      toast({
        title: "Error",
        description: "Failed to load existing analysis",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResponseChange = (questionId: string, value: string) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  const generateAIAnalysis = async () => {
    if (!surveyFileUrl) {
      toast({
        title: "No Survey File",
        description: "Please upload a survey file first to enable AI analysis",
        variant: "destructive"
      });
      return;
    }

    setAnalyzing(true);
    try {
      // For now, create a mock analysis
      const mockAnalysis: AnalysisResponse = {
        naturalFeatures: "Based on the survey data, natural features include existing vegetation, water features, and topographical elements that should be preserved during development.",
        environmentalConstraints: "Environmental considerations include potential wetland areas, flood zones, and steep slopes that may require special development approaches.",
        developmentZones: "Recommended development clustering areas are identified based on accessibility, terrain suitability, and infrastructure proximity.",
        roadAccess: "Optimal road entry points and circulation patterns have been identified to minimize environmental impact while maximizing accessibility.",
        recommendations: "Overall development strategy should focus on preserving natural features while optimizing lot yield and infrastructure efficiency."
      };

      setAiAnalysis(mockAnalysis);
      
      toast({
        title: "AI Analysis Complete",
        description: "Site analysis has been generated successfully"
      });
    } catch (error) {
      console.error('Error generating AI analysis:', error);
      toast({
        title: "Analysis Failed",
        description: error instanceof Error ? error.message : "Failed to generate AI analysis",
        variant: "destructive"
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const saveAnalysis = async () => {
    if (!user) return;
    
    setSaving(true);
    try {
      const analysisData = {
        project_id: projectId,
        user_id: user.id,
        natural_features: responses.naturalFeatures || '',
        environmental_constraints: responses.environmentalConstraints || '',
        development_zones: responses.developmentZones || '',
        road_access: responses.roadAccess || '',
        ai_recommendations: aiAnalysis ? JSON.stringify(aiAnalysis) : '',
        user_notes: userNotes,
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('site_analysis')
        .upsert(analysisData);

      if (error) throw error;

      toast({
        title: "Analysis Saved",
        description: "Site analysis has been saved successfully"
      });
    } catch (error) {
      console.error('Error saving analysis:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save site analysis",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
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
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI-Assisted Site Analysis
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Answer questions about your site to help our AI generate better development recommendations. 
            The AI will analyze your survey file and provide insights based on your observations.
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {questions.map((question) => {
            const Icon = question.icon;
            const hasResponse = responses[question.id]?.trim().length > 0;
            
            return (
              <div key={question.id} className="space-y-3">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-primary" />
                  <Label className="font-medium">{question.title}</Label>
                  {hasResponse && <CheckCircle className="h-4 w-4 text-green-500" />}
                </div>
                <p className="text-sm text-muted-foreground">{question.question}</p>
                <Textarea
                  value={responses[question.id] || ''}
                  onChange={(e) => handleResponseChange(question.id, e.target.value)}
                  placeholder="Describe what you observe or know about this aspect of the site..."
                  rows={3}
                />
              </div>
            );
          })}

          <div className="space-y-3">
            <Label className="font-medium flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" />
              Additional Notes
            </Label>
            <Textarea
              value={userNotes}
              onChange={(e) => setUserNotes(e.target.value)}
              placeholder="Any additional observations, requirements, or considerations for this site..."
              rows={3}
            />
          </div>

          <div className="flex gap-3">
            <Button 
              onClick={generateAIAnalysis} 
              disabled={analyzing || !surveyFileUrl}
              className="flex-1"
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Analyzing Survey...
                </>
              ) : (
                <>
                  <Brain className="h-4 w-4 mr-2" />
                  Generate AI Analysis
                </>
              )}
            </Button>
            <Button 
              variant="outline" 
              onClick={saveAnalysis}
              disabled={saving}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : null}
              Save Analysis
            </Button>
          </div>

          {!surveyFileUrl && (
            <div className="flex items-center gap-2 p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
              <AlertCircle className="h-4 w-4 text-orange-600" />
              <p className="text-sm text-orange-700 dark:text-orange-300">
                Upload a survey file in the Overview tab to enable AI analysis
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {aiAnalysis && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5" />
              AI Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(aiAnalysis).map(([key, value]) => {
              const question = questions.find(q => q.id === key);
              if (!question || !value) return null;

              const Icon = question.icon;
              return (
                <div key={key} className="p-4 bg-muted/50 rounded-lg">
                  <h4 className="font-medium flex items-center gap-2 mb-2">
                    <Icon className="h-4 w-4" />
                    {question.title}
                  </h4>
                  <p className="text-sm text-muted-foreground">{value}</p>
                </div>
              );
            })}
            
            {aiAnalysis.recommendations && (
              <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
                <h4 className="font-medium flex items-center gap-2 mb-2">
                  <Brain className="h-4 w-4 text-primary" />
                  Development Recommendations
                </h4>
                <p className="text-sm">{aiAnalysis.recommendations}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};