-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'planner', 'client', 'viewer');

-- Create enum for file types
CREATE TYPE public.file_type AS ENUM ('survey', 'drawing', 'photo', 'document', 'cad');

-- Create enum for project status
CREATE TYPE public.project_status AS ENUM ('draft', 'in_progress', 'under_review', 'approved', 'completed');

-- Create enum for layout status
CREATE TYPE public.layout_status AS ENUM ('generated', 'modified', 'approved', 'rejected');

-- Create user_roles table for role-based access
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL DEFAULT 'client',
    assigned_by UUID REFERENCES auth.users(id),
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create project_files table to track all file uploads
CREATE TABLE public.project_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    file_name TEXT NOT NULL,
    file_url TEXT NOT NULL,
    file_type file_type NOT NULL,
    file_size BIGINT,
    mime_type TEXT,
    description TEXT,
    is_primary BOOLEAN DEFAULT false,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on project_files
ALTER TABLE public.project_files ENABLE ROW LEVEL SECURITY;

-- Create zoning_parameters table for structured zoning data
CREATE TABLE public.zoning_parameters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    
    -- Zoning classification
    zoning_type TEXT,
    zoning_district TEXT,
    
    -- Lot requirements
    minimum_lot_size INTEGER, -- square feet
    maximum_lot_coverage DECIMAL(5,2), -- percentage
    minimum_lot_width DECIMAL(8,2), -- feet
    minimum_lot_depth DECIMAL(8,2), -- feet
    
    -- Setbacks
    front_setback DECIMAL(6,2), -- feet
    rear_setback DECIMAL(6,2), -- feet
    side_setback DECIMAL(6,2), -- feet
    corner_side_setback DECIMAL(6,2), -- feet
    
    -- Building requirements
    maximum_building_height DECIMAL(6,2), -- feet
    maximum_stories INTEGER,
    minimum_floor_area INTEGER, -- square feet
    
    -- Density
    maximum_density DECIMAL(8,4), -- units per acre
    minimum_open_space DECIMAL(5,2), -- percentage
    
    -- Parking
    parking_spaces_per_unit DECIMAL(3,1),
    
    -- Infrastructure
    road_width DECIMAL(6,2), -- feet
    sidewalk_width DECIMAL(6,2), -- feet
    utility_easement_width DECIMAL(6,2), -- feet
    
    -- Additional requirements
    additional_requirements JSONB DEFAULT '{}',
    
    -- Approval and versioning
    is_approved BOOLEAN DEFAULT false,
    approved_by UUID REFERENCES auth.users(id),
    approved_at TIMESTAMP WITH TIME ZONE,
    version INTEGER DEFAULT 1,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on zoning_parameters
ALTER TABLE public.zoning_parameters ENABLE ROW LEVEL SECURITY;

-- Create generated_layouts table for layout versions and metadata
CREATE TABLE public.generated_layouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    zoning_parameters_id UUID REFERENCES public.zoning_parameters(id),
    
    -- Layout metadata
    layout_name TEXT DEFAULT 'Layout',
    layout_description TEXT,
    status layout_status DEFAULT 'generated',
    version INTEGER DEFAULT 1,
    
    -- Layout statistics
    total_lots INTEGER,
    total_area DECIMAL(10,4), -- acres
    buildable_area DECIMAL(10,4), -- acres
    road_area DECIMAL(10,4), -- acres
    open_space_area DECIMAL(10,4), -- acres
    average_lot_size DECIMAL(10,2), -- square feet
    density DECIMAL(8,4), -- units per acre
    efficiency_score DECIMAL(5,2), -- percentage
    
    -- Layout data
    layout_geometry JSONB, -- Geometric data for lots, roads, etc.
    analysis_data JSONB, -- AI analysis results
    optimization_parameters JSONB, -- Parameters used for optimization
    
    -- File exports
    cad_file_url TEXT,
    pdf_export_url TEXT,
    svg_export_url TEXT,
    
    -- Approval workflow
    is_approved BOOLEAN DEFAULT false,
    approved_by UUID REFERENCES auth.users(id),
    approved_at TIMESTAMP WITH TIME ZONE,
    rejection_reason TEXT,
    
    -- Parent layout (for variations)
    parent_layout_id UUID REFERENCES public.generated_layouts(id),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on generated_layouts
ALTER TABLE public.generated_layouts ENABLE ROW LEVEL SECURITY;

-- Create layout_comments table for collaboration
CREATE TABLE public.layout_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    layout_id UUID REFERENCES public.generated_layouts(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    parent_comment_id UUID REFERENCES public.layout_comments(id),
    
    content TEXT NOT NULL,
    position_x DECIMAL(10,4), -- X coordinate for spatial comments
    position_y DECIMAL(10,4), -- Y coordinate for spatial comments
    is_resolved BOOLEAN DEFAULT false,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on layout_comments
ALTER TABLE public.layout_comments ENABLE ROW LEVEL SECURITY;

-- Update projects table with new fields
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS status project_status DEFAULT 'draft';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES auth.users(id);
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS assigned_planner_id UUID REFERENCES auth.users(id);

-- Create indexes for better performance
CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX idx_user_roles_role ON public.user_roles(role);
CREATE INDEX idx_project_files_project_id ON public.project_files(project_id);
CREATE INDEX idx_project_files_type ON public.project_files(file_type);
CREATE INDEX idx_zoning_parameters_project_id ON public.zoning_parameters(project_id);
CREATE INDEX idx_generated_layouts_project_id ON public.generated_layouts(project_id);
CREATE INDEX idx_generated_layouts_status ON public.generated_layouts(status);
CREATE INDEX idx_layout_comments_layout_id ON public.layout_comments(layout_id);

-- Create RLS policies for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Create RLS policies for project_files
CREATE POLICY "Users can view files from their projects"
ON public.project_files
FOR SELECT
TO authenticated
USING (
    user_id = auth.uid() OR 
    project_id IN (
        SELECT id FROM public.projects 
        WHERE user_id = auth.uid() OR client_id = auth.uid() OR assigned_planner_id = auth.uid()
    )
);

CREATE POLICY "Users can upload files to their projects"
ON public.project_files
FOR INSERT
TO authenticated
WITH CHECK (
    user_id = auth.uid() AND
    project_id IN (
        SELECT id FROM public.projects 
        WHERE user_id = auth.uid() OR client_id = auth.uid() OR assigned_planner_id = auth.uid()
    )
);

CREATE POLICY "Users can update their own uploaded files"
ON public.project_files
FOR UPDATE
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own uploaded files"
ON public.project_files
FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- Create RLS policies for zoning_parameters
CREATE POLICY "Users can view zoning parameters for their projects"
ON public.zoning_parameters
FOR SELECT
TO authenticated
USING (
    user_id = auth.uid() OR 
    project_id IN (
        SELECT id FROM public.projects 
        WHERE user_id = auth.uid() OR client_id = auth.uid() OR assigned_planner_id = auth.uid()
    )
);

CREATE POLICY "Users can create zoning parameters for their projects"
ON public.zoning_parameters
FOR INSERT
TO authenticated
WITH CHECK (
    user_id = auth.uid() AND
    project_id IN (
        SELECT id FROM public.projects 
        WHERE user_id = auth.uid() OR client_id = auth.uid() OR assigned_planner_id = auth.uid()
    )
);

CREATE POLICY "Users can update zoning parameters for their projects"
ON public.zoning_parameters
FOR UPDATE
TO authenticated
USING (
    project_id IN (
        SELECT id FROM public.projects 
        WHERE user_id = auth.uid() OR assigned_planner_id = auth.uid()
    )
);

-- Create RLS policies for generated_layouts
CREATE POLICY "Users can view layouts for their projects"
ON public.generated_layouts
FOR SELECT
TO authenticated
USING (
    user_id = auth.uid() OR 
    project_id IN (
        SELECT id FROM public.projects 
        WHERE user_id = auth.uid() OR client_id = auth.uid() OR assigned_planner_id = auth.uid()
    )
);

CREATE POLICY "Users can create layouts for their projects"
ON public.generated_layouts
FOR INSERT
TO authenticated
WITH CHECK (
    user_id = auth.uid() AND
    project_id IN (
        SELECT id FROM public.projects 
        WHERE user_id = auth.uid() OR assigned_planner_id = auth.uid()
    )
);

CREATE POLICY "Users can update layouts for their projects"
ON public.generated_layouts
FOR UPDATE
TO authenticated
USING (
    project_id IN (
        SELECT id FROM public.projects 
        WHERE user_id = auth.uid() OR assigned_planner_id = auth.uid()
    )
);

-- Create RLS policies for layout_comments
CREATE POLICY "Users can view comments on accessible layouts"
ON public.layout_comments
FOR SELECT
TO authenticated
USING (
    layout_id IN (
        SELECT id FROM public.generated_layouts 
        WHERE project_id IN (
            SELECT id FROM public.projects 
            WHERE user_id = auth.uid() OR client_id = auth.uid() OR assigned_planner_id = auth.uid()
        )
    )
);

CREATE POLICY "Users can create comments on accessible layouts"
ON public.layout_comments
FOR INSERT
TO authenticated
WITH CHECK (
    user_id = auth.uid() AND
    layout_id IN (
        SELECT id FROM public.generated_layouts 
        WHERE project_id IN (
            SELECT id FROM public.projects 
            WHERE user_id = auth.uid() OR client_id = auth.uid() OR assigned_planner_id = auth.uid()
        )
    )
);

CREATE POLICY "Users can update their own comments"
ON public.layout_comments
FOR UPDATE
TO authenticated
USING (user_id = auth.uid());

-- Update projects RLS policies to include new fields
DROP POLICY IF EXISTS "Users can view their own projects" ON public.projects;
CREATE POLICY "Users can view their own projects"
ON public.projects
FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR client_id = auth.uid() OR assigned_planner_id = auth.uid());

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers to all tables
CREATE TRIGGER update_project_files_updated_at
    BEFORE UPDATE ON public.project_files
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_zoning_parameters_updated_at
    BEFORE UPDATE ON public.zoning_parameters
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_generated_layouts_updated_at
    BEFORE UPDATE ON public.generated_layouts
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_layout_comments_updated_at
    BEFORE UPDATE ON public.layout_comments
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Add trigger to automatically assign client role to new users
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'client');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created_role
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user_role();