// Pricing lives on the server so the client can never choose its own price.
// `price` is in INR (rupees). Razorpay needs paise, so we multiply by 100 when creating the order.
export const PLANS = [
  { id: 'starter', name: 'Starter', price: 99, credits: 5, blurb: 'Five mock interviews to warm up.' },
  { id: 'pro', name: 'Pro', price: 249, credits: 15, blurb: 'Enough for a full placement season.', popular: true },
  { id: 'max', name: 'Placement Pack', price: 499, credits: 35, blurb: 'Practice every round, as often as you need.' },
];
