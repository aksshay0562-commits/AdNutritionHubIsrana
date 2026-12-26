export interface CouponDefinition {
  code: string;
  label: string;
  type: 'percent' | 'flat';
  value: number;
  minSubtotal: number;
  maxDiscount: number;
}

export const STORE_COUPONS: CouponDefinition[] = [
  {
    code: 'AD10',
    label: '10% off orders above ₹999 (up to ₹500)',
    type: 'percent',
    value: 10,
    minSubtotal: 999,
    maxDiscount: 500,
  },
  {
    code: 'ISRANA100',
    label: 'Flat ₹100 off orders above ₹999',
    type: 'flat',
    value: 100,
    minSubtotal: 999,
    maxDiscount: 100,
  },
  {
    code: 'FIRST200',
    label: 'Flat ₹200 off orders above ₹1,999',
    type: 'flat',
    value: 200,
    minSubtotal: 1999,
    maxDiscount: 200,
  },
];

export interface CouponResult {
  valid: boolean;
  code: string;
  discountAmount: number;
  label?: string;
  message: string;
}

export function evaluateCoupon(rawCode: string, subtotal: number): CouponResult {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return {
      valid: false,
      code: '',
      discountAmount: 0,
      message: 'Please enter a coupon code.',
    };
  }

  const def = STORE_COUPONS.find((c) => c.code === code);
  if (!def) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      message: `Coupon "${code}" is not valid. Try AD10, ISRANA100, or FIRST200.`,
    };
  }

  if (subtotal < def.minSubtotal) {
    const needed = Math.ceil(def.minSubtotal - subtotal);
    return {
      valid: false,
      code,
      discountAmount: 0,
      label: def.label,
      message: `Add ₹${needed.toLocaleString('en-IN')} more to unlock ${code}.`,
    };
  }

  const rawDiscount =
    def.type === 'percent' ? Math.round((subtotal * def.value) / 100) : def.value;
  const discountAmount = Math.min(rawDiscount, def.maxDiscount, Math.max(0, subtotal - 1));

  return {
    valid: true,
    code: def.code,
    discountAmount,
    label: def.label,
    message: `${def.code} applied — you save ₹${discountAmount.toLocaleString('en-IN')}!`,
  };
}
