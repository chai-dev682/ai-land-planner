import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

export interface PricingTier {
  id: string;
  tier_name: string;
  display_name: string;
  description: string;
  price_cents: number;
  currency: string;
  features: string[];
  is_active: boolean;
}

export const usePricing = () => {
  const [pricingTiers, setPricingTiers] = useState<PricingTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPricing = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('pricing_tiers')
          .select('*')
          .eq('is_active', true)
          .order('price_cents', { ascending: true });

        if (error) throw error;
        
        // Transform data to ensure features is a string array
        const transformedData = (data || []).map(tier => ({
          id: tier.id,
          tier_name: tier.tier_name,
          display_name: tier.display_name,
          description: tier.description || '',
          price_cents: tier.price_cents,
          currency: tier.currency,
          features: Array.isArray(tier.features) ? tier.features.filter((f): f is string => typeof f === 'string') : [],
          is_active: tier.is_active,
        }));
        
        setPricingTiers(transformedData);
      } catch (err) {
        console.error('Error fetching pricing:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch pricing');
      } finally {
        setLoading(false);
      }
    };

    fetchPricing();
  }, []);

  const getPricingByTier = (tierName: string) => {
    return pricingTiers.find(tier => tier.tier_name === tierName);
  };

  const formatPrice = (priceCents: number, currency = 'usd') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(priceCents / 100);
  };

  return {
    pricingTiers,
    loading,
    error,
    getPricingByTier,
    formatPrice,
  };
};