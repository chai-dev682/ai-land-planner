import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Upload, FileText, X } from 'lucide-react';

interface FileUploadProps {
  onFileUploaded?: (fileUrl: string, fileName: string) => void;
  acceptedFileTypes?: string[];
  maxFileSize?: number;
}

export const FileUpload = ({ 
  onFileUploaded, 
  acceptedFileTypes = ['.pdf', '.dwg', '.dxf', '.jpg', '.jpeg', '.png'],
  maxFileSize = 50 * 1024 * 1024 // 50MB
}: FileUploadProps) => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedFile, setUploadedFile] = useState<{ name: string; url: string } | null>(null);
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
    accept: acceptedFileTypes.reduce((acc, type) => ({ ...acc, [type]: [] }), {}),
    maxFiles: 1,
    disabled: uploading
  });

  const removeFile = () => {
    setUploadedFile(null);
  };

  return (
    <div className="space-y-4">
      {!uploadedFile && (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            isDragActive 
              ? 'border-primary bg-primary/5' 
              : 'border-muted-foreground/25 hover:border-primary/50'
          } ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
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
          {!uploading && (
            <Button variant="outline" className="mt-4">
              Select File
            </Button>
          )}
        </div>
      )}

      {uploading && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4" />
            <span className="text-sm">Uploading...</span>
          </div>
          <Progress value={uploadProgress} className="h-2" />
        </div>
      )}

      {uploadedFile && (
        <div className="flex items-center gap-3 p-4 border rounded-lg bg-muted/50">
          <FileText className="h-8 w-8 text-primary" />
          <div className="flex-1">
            <p className="font-medium">{uploadedFile.name}</p>
            <p className="text-sm text-muted-foreground">Upload complete</p>
          </div>
          <Button variant="ghost" size="sm" onClick={removeFile}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
};