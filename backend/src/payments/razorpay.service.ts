import { Injectable, InternalServerErrorException } from '@nestjs/common';
import Razorpay from 'razorpay';
import { validatePaymentVerification } from 'razorpay/dist/utils/razorpay-utils';

// Razorpay client and secrets are only touched when a subscription
// endpoint is actually called, not at app boot - donations/one-time flow
// (and the rest of the app) must keep working even if this feature isn't
// configured yet.
@Injectable()
export class RazorpayService {
  private client: Razorpay | null = null;

  private requireEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
      throw new InternalServerErrorException(
        `${name} is not configured. Donations require RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to be set (RAZORPAY_WEBHOOK_SECRET is additionally required for monthly pledges).`,
      );
    }
    return value;
  }

  get keyId(): string {
    return this.requireEnv('RAZORPAY_KEY_ID');
  }

  private getClient(): Razorpay {
    if (!this.client) {
      this.client = new Razorpay({
        key_id: this.requireEnv('RAZORPAY_KEY_ID'),
        key_secret: this.requireEnv('RAZORPAY_KEY_SECRET'),
      });
    }
    return this.client;
  }

  async createMonthlyPlan(
    amount: number,
    currency: string,
    projectTitle: string,
  ) {
    return this.getClient().plans.create({
      period: 'monthly',
      interval: 1,
      item: {
        name: `Monthly donation - ${projectTitle}`,
        amount: Math.round(amount * 100), // Razorpay amounts are in paise
        currency,
      },
    });
  }

  async createSubscription(planId: string, notes: Record<string, string>) {
    return this.getClient().subscriptions.create({
      plan_id: planId,
      customer_notify: 1,
      // Razorpay requires a bounded number of billing cycles; 120 months
      // (~10 years) stands in for "until cancelled" - the donor can cancel
      // (via admin, for now) well before this is ever reached.
      total_count: 120,
      notes,
    });
  }

  async cancelSubscription(razorpaySubscriptionId: string) {
    return this.getClient().subscriptions.cancel(razorpaySubscriptionId);
  }

  async createOrder(
    amount: number,
    currency: string,
    notes: Record<string, string>,
  ) {
    return this.getClient().orders.create({
      amount: Math.round(amount * 100), // Razorpay amounts are in paise
      currency,
      notes,
    });
  }

  // Cryptographic proof the payment actually happened - the signature can
  // only be produced by someone holding RAZORPAY_KEY_SECRET (Razorpay
  // itself), so a client can't fake a successful payment by just calling
  // this endpoint with made-up IDs.
  verifyOrderPaymentSignature(
    orderId: string,
    paymentId: string,
    signature: string,
  ): boolean {
    const secret = this.requireEnv('RAZORPAY_KEY_SECRET');
    return validatePaymentVerification(
      { order_id: orderId, payment_id: paymentId },
      signature,
      secret,
    );
  }

  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    const secret = this.requireEnv('RAZORPAY_WEBHOOK_SECRET');
    return Razorpay.validateWebhookSignature(rawBody, signature, secret);
  }
}
