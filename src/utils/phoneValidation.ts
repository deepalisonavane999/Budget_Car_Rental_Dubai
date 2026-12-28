const INVALID_PHONE_MSG =
  'Please enter a valid phone number (10–15 digits, with country code like +971 or +91).';

/**
 * Validates customer phone/mobile numbers across forms (Add/Edit Customer, FunnelFlow, CX Pulse).
 * Accepts:
 * - UAE numbers: +971 / 971 (11–12 digits), 05xxxxxxxx (10 digits)
 * - Indian numbers: +91 / 91 (12 digits), 0 + 10 digits (11 digits), or 10-digit mobile
 * - Any valid international or local number with 10–15 digits
 * Rejects:
 * - Fewer than 10 digits (e.g. bare 9-digit numbers) or more than 15 digits
 * - Invalid country-code lengths for +971 (must be 11–12) or +91 (must be 12)
 * - Leading +0 or 000, non-phone characters, or dummy repeated digits (e.g. 0000000000)
 */
export function validatePhoneNumber(
  raw: string,
  options: { required?: boolean; requiredMessage?: string } = {}
): string | null {
  const { required = true, requiredMessage = 'Phone number is required.' } = options;
  const trimmed = (raw || '').trim();

  if (!trimmed) {
    return required ? requiredMessage : null;
  }

  // Only allow optional leading +, digits, spaces, hyphens, parentheses
  if (!/^\+?[\d\s()-]+$/.test(trimmed)) {
    return INVALID_PHONE_MSG;
  }

  const digits = trimmed.replace(/\D/g, '');

  // Reject dummy all-identical digits (e.g. 0000000000, 9999999999)
  if (/^(\d)\1+$/.test(digits)) {
    return INVALID_PHONE_MSG;
  }

  // Must have 10–15 digits overall
  if (digits.length < 10 || digits.length > 15) {
    return INVALID_PHONE_MSG;
  }

  // International format with leading '+'
  if (trimmed.startsWith('+')) {
    if (digits.startsWith('0')) {
      return INVALID_PHONE_MSG;
    }
    if (digits.startsWith('971')) {
      return digits.length === 11 || digits.length === 12 ? null : INVALID_PHONE_MSG;
    }
    if (digits.startsWith('91')) {
      return digits.length === 12 ? null : INVALID_PHONE_MSG;
    }
    return null;
  }

  // Reject invalid triple-zero prefix
  if (digits.startsWith('000')) {
    return INVALID_PHONE_MSG;
  }

  // International 00 prefix (e.g. 00971..., 0091...) must be at least 12 digits
  if (digits.startsWith('00')) {
    return digits.length >= 12 ? null : INVALID_PHONE_MSG;
  }

  return null;
}
