-- Create site_analysis table for storing site analysis data
CREATE TABLE public.site_analysis (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL,
  user_id UUID NOT NULL,
  natural_features TEXT,
  environmental_constraints TEXT,
  development_zones TEXT,
  road_access TEXT,
  ai_recommendations TEXT,
  user_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.site_analysis ENABLE ROW LEVEL SECURITY;

-- Create policies for site_analysis
CREATE POLICY "Users can view site analysis for their projects" 
ON public.site_analysis 
FOR SELECT 
USING (
  project_id IN (
    SELECT projects.id
    FROM projects
    WHERE (projects.user_id = auth.uid() OR projects.client_id = auth.uid() OR projects.assigned_planner_id = auth.uid())
  )
);

CREATE POLICY "Users can create site analysis for their projects" 
ON public.site_analysis 
FOR INSERT 
WITH CHECK (
  user_id = auth.uid() AND 
  project_id IN (
    SELECT projects.id
    FROM projects
    WHERE (projects.user_id = auth.uid() OR projects.assigned_planner_id = auth.uid())
  )
);

CREATE POLICY "Users can update site analysis for their projects" 
ON public.site_analysis 
FOR UPDATE 
USING (
  project_id IN (
    SELECT projects.id
    FROM projects
    WHERE (projects.user_id = auth.uid() OR projects.assigned_planner_id = auth.uid())
  )
);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_site_analysis_updated_at
BEFORE UPDATE ON public.site_analysis
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();