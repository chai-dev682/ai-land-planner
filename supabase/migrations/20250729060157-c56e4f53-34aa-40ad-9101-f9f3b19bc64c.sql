-- Create pricing table for dynamic layout pricing
CREATE TABLE public.pricing_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tier_name TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  description TEXT,
  price_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'usd',
  features JSONB DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.pricing_tiers ENABLE ROW LEVEL SECURITY;

-- Create policy for public read access to pricing
CREATE POLICY "Pricing tiers are publicly viewable" 
ON public.pricing_tiers 
FOR SELECT 
USING (is_active = true);

-- Insert default pricing tiers
INSERT INTO public.pricing_tiers (tier_name, display_name, description, price_cents, features) VALUES
('basic', 'Basic Layout', 'Grid/Heuristic layout generation with standard optimization', 9900, '["Grid-based layout", "Standard optimization", "PDF export", "Basic statistics"]'::jsonb),
('pro', 'Pro Layout', 'Constraint-based layout generation with advanced optimization', 19900, '["Constraint-based solver", "Advanced optimization", "Multiple layout alternatives", "CAD file export", "Detailed analytics", "Priority support"]'::jsonb);

-- Create trigger for updating timestamps
CREATE TRIGGER update_pricing_tiers_updated_at
BEFORE UPDATE ON public.pricing_tiers
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();