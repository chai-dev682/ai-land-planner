-- Add layout_goal field to zoning_parameters table
ALTER TABLE public.zoning_parameters 
ADD COLUMN layout_goal TEXT DEFAULT 'balanced' CHECK (layout_goal IN ('maximize_yield', 'minimize_roads', 'balanced'));