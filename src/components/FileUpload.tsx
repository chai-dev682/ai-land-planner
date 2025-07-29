import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Upload, FileText, X, Brain, CheckCircle, AlertCircle } from 'lucide-react';

interface FileUploadProps {
  onFileUploaded?: (fileUrl: string, fileName: string) => void;
  onAnalysisComplete?: (analysis: any) => void;
  acceptedFileTypes?: string[];
  maxFileSize?: number;
  projectId?: string;
  enableAIAnalysis?: boolean;
}

export const FileUpload = ({ 
  onFileUploaded,
  onAnalysisComplete,
  acceptedFileTypes = ['.pdf', '.dwg', '.dxf', '.jpg', '.jpeg', '.png'],
  maxFileSize = 50 * 1024 * 1024, // 50MB
  projectId,
  enableAIAnalysis = false
}: FileUploadProps) => {
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedFile, setUploadedFile] = useState<{ name: string; url: string } | null>(null);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  const uploadFile = async (file: File) => {
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in to upload files",
        variant: "destructive"
      });
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      // Create unique file path with user ID
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

      // Upload file to Supabase Storage
      const { data, error } = await supabase.storage
        .from('survey-files')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) throw error;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('survey-files')
        .getPublicUrl(fileName);

      setUploadedFile({ name: file.name, url: publicUrl });
      onFileUploaded?.(publicUrl, file.name);
      
      toast({
        title: "Success",
        description: "File uploaded successfully!"
      });

      // Trigger AI analysis if enabled and projectId is provided
      if (enableAIAnalysis && projectId) {
        await analyzeFile(publicUrl);
      }

    } catch (error) {
      console.error('Error uploading file:', error);
      toast({
        title: "Error",
        description: "Failed to upload file. Please try again.",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const analyzeFile = async (fileUrl: string) => {
    if (!projectId) return;
    
    setAnalyzing(true);
    setAnalysisError(null);
    
    try {
      const { data, error } = await supabase.functions.invoke('analyze-survey', {
        body: { fileUrl, projectId }
      });

      if (error) throw error;

      if (data.error) {
        throw new Error(data.error);
      }

      if (data.analysis) {
        setAnalysisResult(data.analysis);
        if (onAnalysisComplete) {
          onAnalysisComplete(data.analysis);
        }

        toast({
          title: "AI Analysis Complete",
          description: "Survey document has been analyzed and recommendations generated.",
        });
      } else {
        // AI analysis not available
        toast({
          title: "AI Analysis Unavailable",
          description: data.message || "AI analysis is currently not available.",
          variant: "destructive",
        });
      }

    } catch (error) {
      console.error('Analysis error:', error);
      setAnalysisError(error.message || 'Analysis failed');
      toast({
        title: "Analysis failed",
        description: "There was an error analyzing your file. Please try again.",
        variant: "destructive",
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      if (file.size > maxFileSize) {
        toast({
          title: "Error",
          description: `File size must be less than ${maxFileSize / (1024 * 1024)}MB`,
          variant: "destructive"
        });
        return;
      }
      uploadFile(file);
    }
  }, [maxFileSize]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/tiff': ['.tiff'],
      'application/octet-stream': ['.dwg', '.dxf']
    },
    maxFiles: 1,
    disabled: uploading || analyzing
  });

  const removeFile = () => {
    setUploadedFile(null);
    setAnalysisResult(null);
    setAnalysisError(null);
  };

  const replaceFile = () => {
    removeFile();
  };

  if (uploading || analyzing) {
    return (
      <div className="border-2 border-dashed border-muted rounded-lg p-8 text-center bg-muted/10">
        {uploading ? (
          <>
            <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium text-foreground mb-2">Uploading...</p>
            <Progress value={uploadProgress} className="w-full max-w-xs mx-auto" />
            <p className="text-sm text-muted-foreground mt-2">{uploadProgress}% complete</p>
          </>
        ) : (
          <>
            <Brain className="mx-auto h-12 w-12 text-primary mb-4 animate-pulse" />
            <p className="text-lg font-medium text-foreground mb-2">Analyzing with AI...</p>
            <p className="text-sm text-muted-foreground">Extracting buildable areas, slopes, and constraints</p>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!uploadedFile && (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            isDragActive 
              ? 'border-primary bg-primary/5' 
              : 'border-muted-foreground/25 hover:border-primary/50'
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-lg font-medium mb-2">
            {isDragActive ? 'Drop the file here' : 'Drag & drop a survey file here'}
          </p>
          <p className="text-sm text-muted-foreground mb-4">
            or click to browse your computer
          </p>
          <p className="text-xs text-muted-foreground">
            Supports: {acceptedFileTypes.join(', ')} • Max {maxFileSize / (1024 * 1024)}MB
          </p>
          <Button variant="outline" className="mt-4">
            Select File
          </Button>
        </div>
      )}

      {uploadedFile && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 border rounded-lg bg-success/5 border-success">
            <CheckCircle className="h-8 w-8 text-success" />
            <div className="flex-1">
              <p className="font-medium">{uploadedFile.name}</p>
              <p className="text-sm text-muted-foreground">Upload complete</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={replaceFile}>
                Replace
              </Button>
              <Button variant="ghost" size="sm" onClick={removeFile}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {enableAIAnalysis && analysisResult && (
            <div className="border-2 border-primary rounded-lg p-6 bg-primary/5">
              <div className="flex items-center space-x-3 mb-4">
                <Brain className="h-6 w-6 text-primary" />
                <h3 className="font-medium text-foreground">AI Analysis Complete</h3>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium text-foreground">Buildable Area:</p>
                  <p className="text-muted-foreground">{analysisResult.buildableArea?.totalAcres || 'N/A'} acres</p>
                </div>
                <div>
                  <p className="font-medium text-foreground">Average Slope:</p>
                  <p className="text-muted-foreground">{analysisResult.slopes?.averageSlope || 'N/A'}%</p>
                </div>
                <div>
                  <p className="font-medium text-foreground">Recommended Density:</p>
                  <p className="text-muted-foreground">{analysisResult.zoningRecommendations?.maxDensity || 'N/A'} units/acre</p>
                </div>
                <div>
                  <p className="font-medium text-foreground">Min Lot Size:</p>
                  <p className="text-muted-foreground">{analysisResult.zoningRecommendations?.minimumLotSize || 'N/A'} sq ft</p>
                </div>
              </div>
            </div>
          )}

          {enableAIAnalysis && analysisError && (
            <div className="border-2 border-destructive rounded-lg p-6 bg-destructive/5">
              <div className="flex items-center space-x-3">
                <AlertCircle className="h-6 w-6 text-destructive" />
                <div>
                  <p className="font-medium text-foreground">Analysis Failed</p>
                  <p className="text-sm text-muted-foreground">{analysisError}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};