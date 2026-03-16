/**
 * Stripe Payment Service
 * Handles Stripe checkout integration
 */

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder');

class StripeService {
  /**
   * Create Stripe checkout session
   * @param {Array} lineItems - Array of {name, price, quantity}
   * @param {string} successUrl
   * @param {string} cancelUrl
   * @param {Object} metadata - Additional metadata
   * @returns {Promise<{id: string, url: string}>}
   */
  async createCheckoutSession(lineItems, successUrl, cancelUrl, metadata = {}) {
    try {
      const stripeLineItems = lineItems.map(item => ({
        price_data: {
          currency: 'vnd',
          product_data: {
            name: item.name || 'Sản phẩm',
          },
          unit_amount: Math.round(item.price),
        },
        quantity: item.quantity,
      }));

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: stripeLineItems,
        mode: 'payment',
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: metadata,
      });

      return session;
    } catch (error) {
      console.error('❌ createCheckoutSession error:', error);
      throw error;
    }
  }

  /**
   * Retrieve checkout session
   */
  async retrieveSession(sessionId) {
    try {
      return await stripe.checkout.sessions.retrieve(sessionId);
    } catch (error) {
      console.error('❌ retrieveSession error:', error);
      return null;
    }
  }

  /**
   * Handle Stripe webhook events
   * @param {Object} event - Stripe event
   * @returns {Promise<void>}
   */
  async handleWebhook(event) {
    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object;
        console.log('✅ Payment successful for order:', session.metadata.order_id);
        // Update order status in database
        return { success: true, orderId: session.metadata.order_id };
        
      case 'payment_intent.payment_failed':
        const failedPayment = event.data.object;
        console.log('❌ Payment failed:', failedPayment.id);
        return { success: false };
        
      default:
        console.log(`Unhandled event type: ${event.type}`);
        return { success: true };
    }
  }

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(payload, signature, webhookSecret) {
    try {
      return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    } catch (error) {
      console.error('❌ Webhook signature verification failed:', error);
      throw error;
    }
  }
}

module.exports = new StripeService();
