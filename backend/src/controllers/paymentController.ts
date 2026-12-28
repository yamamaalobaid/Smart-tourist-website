import { Request, Response } from 'express';
import Stripe from 'stripe';
import { Booking, Notification, Place } from '../models';

const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();
const stripe = stripeSecret ? new Stripe(stripeSecret, { apiVersion: '2025-06-30.basil' as any }) : null;

export const createPaymentSession = async (req: any, res: Response) => {
  if (!stripe) return res.status(503).json({ success: false, message: 'خدمة Stripe للدفع غير مفعلة حالياً' });
  const booking = await Booking.findById(req.body.bookingId);
  if (!booking) return res.status(404).json({ success: false, message: 'الحجز غير موجود' });
  if (String(booking.userId) !== String(req.user.id)) return res.status(403).json({ success: false, message: 'غير مصرح بالدفع لهذا الحجز' });
  if (booking.status !== 'confirmed' && booking.status !== 'pending') return res.status(400).json({ success: false, message: 'الحجز غير قابل للدفع حالياً' });
  if (booking.paymentStatus !== 'pending') return res.status(409).json({ success: false, message: 'تم معالجة دفع هذا الحجز مسبقاً' });
  if (!Number.isFinite(Number(booking.totalAmount)) || Number(booking.totalAmount) <= 0) return res.status(409).json({ success: false, message: 'السعر النهائي لم يحدد بعد' });

  const place = await Place.findById(booking.placeId).lean();
  const frontendUrl = process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:3000';
  const amountInUsd = Math.max(1, Math.round((Number(booking.totalAmount) / 4500) * 100));
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: req.user.email,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: amountInUsd,
          product_data: {
            name: place?.nameAr || place?.nameEn || 'حجز سياحي',
            description: `حجز ${booking.bookingNumber}`,
          },
        },
      }],
      success_url: `${frontendUrl}/bookings?payment=success&booking_id=${booking._id}`,
      cancel_url: `${frontendUrl}/bookings?payment=cancelled&booking_id=${booking._id}`,
      metadata: { bookingId: String(booking._id), bookingNumber: booking.bookingNumber },
    });
    return res.json({ success: true, data: { sessionId: session.id, url: session.url } });
  } catch (error: any) {
    console.error('Stripe session error:', error);
    return res.status(502).json({ success: false, message: 'تعذر إنشاء جلسة Stripe للدفع' });
  }
};

export const getPaymentDetails = async (req: any, res: Response) => {
  const booking = await Booking.findById(req.params.bookingId).lean();
  if (!booking) return res.status(404).json({ success: false, message: 'الحجز غير موجود' });
  if (String(booking.userId) !== String(req.user.id)) return res.status(403).json({ success: false, message: 'غير مصرح بالوصول لهذا الحجز' });
  const place = await Place.findById(booking.placeId).lean();
  return res.json({
    success: true,
    data: {
      bookingNumber: booking.bookingNumber,
      totalAmount: booking.totalAmount,
      currency: booking.currency,
      paymentStatus: booking.paymentStatus,
      paymentMethod: booking.paymentMethod,
      placeName: place?.nameAr || place?.nameEn,
    },
  });
};

export const stripeWebhook = async (req: Request, res: Response) => {
  if (!stripe) return res.status(503).json({ error: 'Stripe is not configured' });
  const signature = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!signature || !webhookSecret) return res.status(500).json({ error: 'Webhook configuration is incomplete' });
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature as string, webhookSecret);
  } catch (error: any) {
    return res.status(400).send(`Webhook Error: ${error.message}`);
  }
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const bookingId = session.metadata?.bookingId;
    if (bookingId) {
      const booking = await Booking.findByIdAndUpdate(bookingId, {
        status: 'confirmed',
        paymentStatus: 'paid',
        paymentMethod: 'stripe',
        transactionId: session.payment_intent?.toString() || session.id,
        confirmedAt: new Date(),
      }, { new: true });
      if (booking) {
        await Notification.create({
          userId: booking.userId,
          type: 'booking',
          titleAr: 'تم تأكيد الدفع والحجز',
          titleEn: 'Payment and booking confirmed',
          messageAr: `تم تأكيد دفع الحجز ${booking.bookingNumber}.`,
          messageEn: `Payment for booking ${booking.bookingNumber} was confirmed.`,
          data: { bookingId: booking._id, status: booking.status, paymentStatus: booking.paymentStatus, type: 'booking_confirmation' },
        });
      }
    }
  }
  if (event.type === 'checkout.session.expired') {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.metadata?.bookingId) {
      await Booking.findByIdAndUpdate(session.metadata.bookingId, {
        paymentStatus: 'failed',
        cancellationReason: 'انتهت صلاحية جلسة الدفع',
      });
    }
  }
  return res.json({ received: true });
};

