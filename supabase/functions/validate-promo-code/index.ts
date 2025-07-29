import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[VALIDATE-PROMO-CODE] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");

    const { promoCode } = await req.json();
    if (!promoCode || typeof promoCode !== 'string') {
      throw new Error("Promo code is required");
    }

    logStep("Validating promo code", { promoCode });

    const stripe = new Stripe(stripeKey, { apiVersion: "2023-10-16" });

    // First, try to find the promotion code
    const promotionCodes = await stripe.promotionCodes.list({
      code: promoCode,
      active: true,
      limit: 1,
    });

    if (promotionCodes.data.length === 0) {
      logStep("Promo code not found or inactive", { promoCode });
      return new Response(JSON.stringify({ 
        valid: false, 
        error: "Invalid or expired promo code" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const promotionCode = promotionCodes.data[0];
    const coupon = promotionCode.coupon;

    // Check if the coupon is valid and active
    if (!coupon.valid) {
      logStep("Coupon is not valid", { couponId: coupon.id });
      return new Response(JSON.stringify({ 
        valid: false, 
        error: "Promo code is no longer valid" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Check redemption limits
    if (coupon.max_redemptions && coupon.times_redeemed >= coupon.max_redemptions) {
      logStep("Coupon redemption limit reached", { 
        maxRedemptions: coupon.max_redemptions, 
        timesRedeemed: coupon.times_redeemed 
      });
      return new Response(JSON.stringify({ 
        valid: false, 
        error: "Promo code has reached its usage limit" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Check expiration
    if (coupon.redeem_by && coupon.redeem_by < Math.floor(Date.now() / 1000)) {
      logStep("Coupon has expired", { redeemBy: coupon.redeem_by });
      return new Response(JSON.stringify({ 
        valid: false, 
        error: "Promo code has expired" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Calculate discount information
    let discountInfo = {
      type: coupon.percent_off ? 'percentage' : 'fixed',
      value: coupon.percent_off || coupon.amount_off || 0,
      currency: coupon.currency,
    };

    logStep("Promo code validated successfully", { 
      promoCode, 
      couponId: coupon.id,
      discountInfo 
    });

    return new Response(JSON.stringify({
      valid: true,
      promoCodeId: promotionCode.id,
      couponId: coupon.id,
      discount: discountInfo,
      message: `Promo code applied! ${
        discountInfo.type === 'percentage' 
          ? `${discountInfo.value}% off` 
          : `$${(discountInfo.value / 100).toFixed(2)} off`
      }`
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in validate-promo-code", { message: errorMessage });
    return new Response(JSON.stringify({ 
      valid: false, 
      error: errorMessage 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});