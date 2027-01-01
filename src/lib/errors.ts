/**
 * Converts any technical/database/network error into a polite user-facing message.
 * Never exposes internal error messages, SQL details, RLS policies, or stack traces.
 */
export function toPoliteError(err: unknown, fallback = 'Something went wrong. Please try again in a moment.'): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : '';

  const lower = raw.toLowerCase();

  if (lower.includes('rate_limit') || lower.includes('too many')) {
    return 'Too many requests right now. Please wait a moment and try again.';
  }
  if (lower.includes('invalid login') || lower.includes('incorrect password') || lower.includes('invalid_credentials')) {
    return 'We could not sign you in. Please check your email and password and try again.';
  }
  if (lower.includes('already exists') || lower.includes('already registered') || lower.includes('duplicate')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address before signing in.';
  }
  if (lower.includes('insufficient_stock')) {
    return 'One or more items in your bag are low on stock. Please adjust the quantity and try again.';
  }
  if (lower.includes('product_unavailable')) {
    return 'One or more items in your bag are no longer available. Please remove them and try again.';
  }
  if (lower.includes('empty_bag')) {
    return 'Your bag is empty.';
  }
  if (lower.includes('payment_unavailable')) {
    return 'The selected payment method is currently unavailable. Please choose another option.';
  }
  if (lower.includes('payment_reference_required')) {
    return 'Please enter your payment transaction ID to complete your order.';
  }
  if (lower.includes('delivery_unavailable')) {
    return 'The selected delivery partner is currently unavailable. Please choose another courier.';
  }
  if (lower.includes('permission') || lower.includes('row-level') || lower.includes('not permitted') || lower.includes('unauthorized') || lower.includes('401') || lower.includes('403')) {
    return 'You do not have permission to perform this action.';
  }
  if (lower.includes('network') || lower.includes('fetch') || lower.includes('offline')) {
    return 'Connection issue detected. Please check your internet connection and try again.';
  }

  return fallback;
}
