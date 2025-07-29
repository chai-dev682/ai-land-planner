-- Add promo code tracking to generated_layouts table
ALTER TABLE public.generated_layouts 
ADD COLUMN promo_code_id TEXT,
ADD COLUMN promo_code_applied TEXT,
ADD COLUMN discount_amount INTEGER DEFAULT 0,
ADD COLUMN original_amount INTEGER;