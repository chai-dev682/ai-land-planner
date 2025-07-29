-- Create storage bucket for survey files
INSERT INTO storage.buckets (id, name, public) VALUES ('survey-files', 'survey-files', false);

-- Create storage policies for survey files
CREATE POLICY "Users can upload their own survey files" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'survey-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own survey files" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'survey-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own survey files" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'survey-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own survey files" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'survey-files' AND auth.uid()::text = (storage.foldername(name))[1]);