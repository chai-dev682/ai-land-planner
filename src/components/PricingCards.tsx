import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Zap } from 'lucide-react';
import { PromoCodeInput } from '@/components/PromoCodeInput';
import { usePricing } from '@/hooks/usePricing';
import { usePromoCode } from '@/hooks/usePromoCode';
import { supabase } from '@/integrations/supabase/client';

interface PricingCardsProps {
  projectId: string;
  onCheckout?: (tier: string) => void;
}

export const PricingCards = ({ projectId, onCheckout }: PricingCardsProps) => {
  const { pricingTiers, loading, formatPrice } = usePricing();
  const { validatedPromo, calculateDiscountedPrice, getDiscountAmount, hasValidPromo } = usePromoCode();
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  const handleCheckout = async (tier: string) => {
    try {
      setIsProcessing(tier);
      
      const requestBody: any = {
        tier,
        projectId,
      };

      // Include promo code if validated
      if (hasValidPromo && validatedPromo?.promoCodeId) {
        requestBody.promoCodeId = validatedPromo.promoCodeId;
      }

      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: requestBody
      });

      if (error) throw error;

      // Open Stripe checkout in a new tab
      window.open(data.url, '_blank');
      onCheckout?.(tier);
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Failed to start checkout process. Please try again.');
    } finally {
      setIsProcessing(null);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        {[1, 2].map((i) => (
          <Card key={i} className="relative animate-pulse">
            <CardHeader className="text-center">
              <div className="h-6 bg-gray-200 rounded w-3/4 mx-auto mb-2"></div>
              <div className="h-8 bg-gray-200 rounded w-1/2 mx-auto"></div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[1, 2, 3, 4].map((j) => (
                  <div key={j} className="h-4 bg-gray-200 rounded"></div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Promo Code Section */}
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Zap className="h-5 w-5 text-blue-600" />
            Have a Promo Code?
          </CardTitle>
          <CardDescription>
            Enter your promo code below to get a discount on your layout generation.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PromoCodeInput />
        </CardContent>
      </Card>

      {/* Pricing Tiers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {pricingTiers.map((tier) => {
          const originalPrice = tier.price_cents;
          const discountedPrice = hasValidPromo ? calculateDiscountedPrice(originalPrice) : originalPrice;
          const discountAmount = hasValidPromo ? getDiscountAmount(originalPrice) : 0;
          const isPopular = tier.tier_name === 'pro';

          return (
            <Card 
              key={tier.id} 
              className={`relative ${isPopular ? 'border-primary shadow-lg' : ''}`}
            >
              {isPopular && (
                <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-primary">
                  Most Popular
                </Badge>
              )}
              
              <CardHeader className="text-center pb-4">
                <CardTitle className="text-xl">{tier.display_name}</CardTitle>
                <div className="space-y-1">
                  {hasValidPromo && discountAmount > 0 ? (
                    <>
                      <div className="text-sm text-muted-foreground line-through">
                        {formatPrice(originalPrice)}
                      </div>
                      <div className="text-3xl font-bold text-primary">
                        {formatPrice(discountedPrice)}
                      </div>
                      <Badge variant="outline" className="text-green-600 border-green-600">
                        Save {formatPrice(discountAmount)}
                      </Badge>
                    </>
                  ) : (
                    <div className="text-3xl font-bold">
                      {formatPrice(originalPrice)}
                    </div>
                  )}
                </div>
                <CardDescription className="text-sm">
                  {tier.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <ul className="space-y-2">
                  {tier.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button 
                  className="w-full" 
                  size="lg"
                  variant={isPopular ? "default" : "outline"}
                  onClick={() => handleCheckout(tier.tier_name)}
                  disabled={isProcessing !== null}
                >
                  {isProcessing === tier.tier_name ? 'Processing...' : 'Generate Layout'}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};