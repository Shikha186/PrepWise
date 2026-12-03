import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';
import { PLANS } from '../config/plans.js';
import { Payment } from '../models/Payment.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function razorpayClient() {
  if (!env.razorpay.keyId || !env.razorpay.keySecret) throw new ApiError(503, 'Payments are not configured on the server.');
  return new Razorpay({ key_id: env.razorpay.keyId, key_secret: env.razorpay.keySecret });
}

// GET /api/payments/plans
export const getPlans = (_req, res) => res.json({ plans: PLANS, creditsPerInterview: env.credits.perInterview });

// POST /api/payments/order   body: { planId }
// Step 1 of 3. We create the order on the server using the SERVER's price list.
export const createOrder = asyncHandler(async (req, res) => {
  const plan = PLANS.find((p) => p.id === req.body.planId);
  if (!plan) throw new ApiError(400, 'Choose a valid plan.');

  const order = await razorpayClient().orders.create({
    amount: plan.price * 100, // paise
    currency: 'INR',
    receipt: `pw_${Date.now()}`,
    notes: { userId: String(req.user._id), planId: plan.id },
  });

  await Payment.create({ user: req.user._id, planId: plan.id, credits: plan.credits, amount: plan.price, razorpayOrderId: order.id });
  res.status(201).json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: env.razorpay.keyId, plan });
});

// POST /api/payments/verify   body: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
// Step 3 of 3 (step 2 is the Razorpay popup in the browser). We never trust the browser saying "payment done".
// We recompute the HMAC signature with our secret key; only Razorpay + we can produce a matching one.
export const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;
  if (!orderId || !paymentId || !signature) throw new ApiError(400, 'Missing payment details.');
  if (!env.razorpay.keySecret) throw new ApiError(503, 'Payments are not configured on the server.');

  const expected = crypto.createHmac('sha256', env.razorpay.keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new ApiError(400, 'Payment verification failed.');

  // Flip created -> paid atomically. If the request is repeated, this returns null and we do NOT add credits twice.
  const payment = await Payment.findOneAndUpdate(
    { razorpayOrderId: orderId, user: req.user._id, status: 'created' },
    { status: 'paid', razorpayPaymentId: paymentId, razorpaySignature: signature },
    { new: true }
  );

  if (!payment) {
    const already = await Payment.exists({ razorpayOrderId: orderId, user: req.user._id, status: 'paid' });
    if (!already) throw new ApiError(404, 'Order not found.');
    const user = await User.findById(req.user._id);
    return res.json({ credits: user.credits, alreadyApplied: true });
  }

  const user = await User.findByIdAndUpdate(req.user._id, { $inc: { credits: payment.credits } }, { new: true });
  res.json({ credits: user.credits, added: payment.credits });
});

// GET /api/payments/history
export const paymentHistory = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ user: req.user._id, status: 'paid' }).sort({ createdAt: -1 }).limit(20).select('planId credits amount createdAt');
  res.json({ payments });
});
