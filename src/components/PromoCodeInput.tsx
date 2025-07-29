import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, XCircle, Loader2, Tag, X } from 'lucide-react';
import { usePromoCode } from '@/hooks/usePromoCode';

interface PromoCodeInputProps {
  onPromoApplied?: (promoCode: string) => void;
  onPromoRemoved?: () => void;
  disabled?: boolean;
}

export const PromoCodeInput = ({ 
  onPromoApplied, 
  onPromoRemoved, 
  disabled = false 
}: PromoCodeInputProps) => {
  const [inputValue, setInputValue] = useState('');
  const {
    promoCode,
    validatedPromo,
    isValidating,
    applyPromoCode,
    clearPromoCode,
    hasValidPromo
  } = usePromoCode();

  const handleApplyPromo = async () => {
    const result = await applyPromoCode(inputValue);
    if (result.valid) {
      setInputValue('');
      onPromoApplied?.(inputValue.trim().toUpperCase());
    }
  };

  const handleRemovePromo = () => {
    clearPromoCode();
    setInputValue('');
    onPromoRemoved?.();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !disabled && !isValidating && inputValue.trim()) {
      handleApplyPromo();
    }
  };

  if (hasValidPromo) {
    return (
      <div className="space-y-3">
        <Label className="text-sm font-medium">Promo Code Applied</Label>
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4" />
                <span className="font-medium">{promoCode}</span>
                <span className="text-sm">- {validatedPromo?.message}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRemovePromo}
                disabled={disabled}
                className="h-6 w-6 p-0 text-green-600 hover:text-green-700"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Label htmlFor="promo-code" className="text-sm font-medium">
        Promo Code (Optional)
      </Label>
      <div className="flex gap-2">
        <Input
          id="promo-code"
          placeholder="Enter promo code"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value.toUpperCase())}
          onKeyPress={handleKeyPress}
          disabled={disabled || isValidating}
          className="flex-1"
        />
        <Button
          onClick={handleApplyPromo}
          disabled={disabled || isValidating || !inputValue.trim()}
          variant="outline"
          className="px-4"
        >
          {isValidating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            'Apply'
          )}
        </Button>
      </div>
      
      {validatedPromo && !validatedPromo.valid && (
        <Alert className="border-red-200 bg-red-50">
          <XCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            {validatedPromo.error}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};