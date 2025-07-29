-- Add layout_engine field to zoning_parameters table
ALTER TABLE public.zoning_parameters 
ADD COLUMN layout_engine text DEFAULT 'grid_heuristic' CHECK (layout_engine IN ('grid_heuristic', 'constraint_based'));