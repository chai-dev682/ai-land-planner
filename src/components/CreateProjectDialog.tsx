import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { FileUpload } from './FileUpload';

interface CreateProjectDialogProps {
  children: React.ReactNode;
  onProjectCreated?: () => void;
}

export const CreateProjectDialog = ({ children, onProjectCreated }: CreateProjectDialogProps) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    surveyFileUrl: '',
    surveyFileName: ''
  });
  const { user } = useAuth();
  const { toast } = useToast();

  const handleFileUploaded = (fileUrl: string, fileName: string) => {
    setFormData(prev => ({
      ...prev,
      surveyFileUrl: fileUrl,
      surveyFileName: fileName
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || !formData.name.trim()) {
      toast({
        title: "Error",
        description: "Please fill in the project name",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      const { data: projectData, error } = await supabase
        .from('projects')
        .insert([
          {
            name: formData.name.trim(),
            description: formData.description.trim() || null,
            user_id: user.id,
            status: 'draft'
          }
        ])
        .select()
        .single();

      if (error) throw error;

      // If file was uploaded, save it to project_files table
      if (formData.surveyFileUrl && formData.surveyFileName && projectData) {
        const { error: fileError } = await supabase
          .from('project_files')
          .insert([
            {
              project_id: projectData.id,
              user_id: user.id,
              file_name: formData.surveyFileName,
              file_url: formData.surveyFileUrl,
              file_type: 'survey',
              is_primary: true
            }
          ]);

        if (fileError) {
          console.error('Error saving file:', fileError);
        }
      }

      toast({
        title: "Success",
        description: "Project created successfully!"
      });

      setFormData({ name: '', description: '', surveyFileUrl: '', surveyFileName: '' });
      setOpen(false);
      onProjectCreated?.();
    } catch (error) {
      console.error('Error creating project:', error);
      toast({
        title: "Error",
        description: "Failed to create project. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Project</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Project Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Enter project name"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Optional project description"
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label>Survey File (Optional)</Label>
            <FileUpload 
              onFileUploaded={handleFileUploaded}
              acceptedFileTypes={['.pdf', '.dwg', '.dxf', '.jpg', '.jpeg', '.png', '.tiff']}
              maxFileSize={50 * 1024 * 1024}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create Project'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};