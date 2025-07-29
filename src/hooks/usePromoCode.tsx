import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface PromoCodeDiscount {
  type: 'percentage' | 'fixed';
  value: number;
  currency?: string;
}

export interface PromoCodeValidation {
  valid: boolean;
  promoCodeId?: string;
  couponId?: string;
  discount?: PromoCodeDiscount;
  message?: string;
  error?: string;
}

export const usePromoCode = () => {
  const [promoCode, setPromoCode] = useState('');
  const [validatedPromo, setValidatedPromo] = useState<PromoCodeValidation | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  const validatePromoCode = async (code: string): Promise<PromoCodeValidation> => {
    if (!code.trim()) {
      const result = { valid: false, error: 'Please enter a promo code' };
      setValidatedPromo(result);
      return result;
    }

    setIsValidating(true);
    try {
      const { data, error } = await supabase.functions.invoke('validate-promo-code', {
        body: { promoCode: code.trim().toUpperCase() }
      });

      if (error) throw error;

      setValidatedPromo(data);
      return data;
    } catch (error) {
      console.error('Error validating promo code:', error);
      const result = { 
        valid: false, 
        error: error instanceof Error ? error.message : 'Failed to validate promo code' 
      };
      setValidatedPromo(result);
      return result;
    } finally {
      setIsValidating(false);
    }
  };

  const applyPromoCode = async (code: string) => {
    const result = await validatePromoCode(code);
    if (result.valid) {
      setPromoCode(code.trim().toUpperCase());
    }
    return result;
  };

  const clearPromoCode = () => {
    setPromoCode('');
    setValidatedPromo(null);
  };

  const calculateDiscountedPrice = (originalPriceCents: number): number => {
    if (!validatedPromo?.valid || !validatedPromo.discount) {
      return originalPriceCents;
    }

    const { type, value } = validatedPromo.discount;
    
    if (type === 'percentage') {
      return Math.round(originalPriceCents * (1 - value / 100));
    } else {
      // Fixed amount discount (value is in cents)
      return Math.max(0, originalPriceCents - value);
    }
  };

  const getDiscountAmount = (originalPriceCents: number): number => {
    return originalPriceCents - calculateDiscountedPrice(originalPriceCents);
  };

  return {
    promoCode,
    validatedPromo,
    isValidating,
    validatePromoCode,
    applyPromoCode,
    clearPromoCode,
    calculateDiscountedPrice,
    getDiscountAmount,
    hasValidPromo: validatedPromo?.valid === true,
  };
};