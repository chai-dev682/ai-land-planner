-- Create layout_versions table to store multiple layout iterations for each project
CREATE TABLE public.layout_versions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL,
  user_id UUID NOT NULL,
  version_number INTEGER NOT NULL,
  version_name TEXT,
  layout_engine TEXT NOT NULL DEFAULT 'grid_heuristic',
  layout_data JSONB NOT NULL,
  zoning_parameters_id UUID,
  
  -- Quick access metrics
  total_lots INTEGER,
  total_road_length NUMERIC,
  efficiency_score NUMERIC,
  buildable_area NUMERIC,
  
  -- Version management
  is_primary BOOLEAN DEFAULT false,
  is_favorite BOOLEAN DEFAULT false,
  notes TEXT,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.layout_versions ENABLE ROW LEVEL SECURITY;

-- Create policies for layout versions
CREATE POLICY "Users can view layout versions for their projects" 
ON public.layout_versions 
FOR SELECT 
USING (
  project_id IN (
    SELECT projects.id
    FROM projects
    WHERE (projects.user_id = auth.uid() OR projects.client_id = auth.uid() OR projects.assigned_planner_id = auth.uid())
  )
);

CREATE POLICY "Users can create layout versions for their projects" 
ON public.layout_versions 
FOR INSERT 
WITH CHECK (
  (user_id = auth.uid()) AND 
  (project_id IN (
    SELECT projects.id
    FROM projects
    WHERE (projects.user_id = auth.uid() OR projects.assigned_planner_id = auth.uid())
  ))
);

CREATE POLICY "Users can update layout versions for their projects" 
ON public.layout_versions 
FOR UPDATE 
USING (
  project_id IN (
    SELECT projects.id
    FROM projects
    WHERE (projects.user_id = auth.uid() OR projects.assigned_planner_id = auth.uid())
  )
);

CREATE POLICY "Users can delete layout versions for their projects" 
ON public.layout_versions 
FOR DELETE 
USING (
  project_id IN (
    SELECT projects.id
    FROM projects
    WHERE projects.user_id = auth.uid()
  )
);

-- Create indexes for performance
CREATE INDEX idx_layout_versions_project_id ON public.layout_versions(project_id);
CREATE INDEX idx_layout_versions_user_id ON public.layout_versions(user_id);
CREATE INDEX idx_layout_versions_created_at ON public.layout_versions(created_at DESC);
CREATE INDEX idx_layout_versions_is_primary ON public.layout_versions(project_id, is_primary) WHERE is_primary = true;

-- Create trigger for updated_at
CREATE TRIGGER update_layout_versions_updated_at
BEFORE UPDATE ON public.layout_versions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to ensure only one primary version per project
CREATE OR REPLACE FUNCTION public.ensure_single_primary_layout()
RETURNS TRIGGER AS $$
BEGIN
  -- If setting this version as primary, unset all other primary versions for this project
  IF NEW.is_primary = true THEN
    UPDATE public.layout_versions 
    SET is_primary = false 
    WHERE project_id = NEW.project_id AND id != NEW.id AND is_primary = true;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ensure_single_primary_layout_trigger
BEFORE INSERT OR UPDATE ON public.layout_versions
FOR EACH ROW
EXECUTE FUNCTION public.ensure_single_primary_layout();

-- Function to auto-increment version numbers
CREATE OR REPLACE FUNCTION public.set_layout_version_number()
RETURNS TRIGGER AS $$
BEGIN
  -- Auto-increment version number if not provided
  IF NEW.version_number IS NULL THEN
    SELECT COALESCE(MAX(version_number), 0) + 1 
    INTO NEW.version_number 
    FROM public.layout_versions 
    WHERE project_id = NEW.project_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_layout_version_number_trigger
BEFORE INSERT ON public.layout_versions
FOR EACH ROW
EXECUTE FUNCTION public.set_layout_version_number();

-- Enable realtime for layout versions
ALTER TABLE public.layout_versions REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.layout_versions;