// Supabase Edge Function: send-order-email
// Sends order confirmation email to the customer and notification to admin via Resend.
// Deploy: supabase functions deploy send-order-email
// Secrets: RESEND_API_KEY, ADMIN_NOTIFICATION_EMAIL, FROM_EMAIL

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface OrderEmailPayload {
  order_number: string;
  customer_email: string;
  customer_name: string;
  total_amount: number;
  estimated_delivery: string;
  shipping_address: {
    address_line1: string;
    city: string;
    state: string;
    pin_code: string;
    phone: string;
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const payload: OrderEmailPayload = await req.json();
    const resendKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail = Deno.env.get('FROM_EMAIL') || 'Aarambh Fashion <orders@aarambhfashion.in>';
    const adminEmail = Deno.env.get('ADMIN_NOTIFICATION_EMAIL');

    if (!resendKey) {
      return new Response(
        JSON.stringify({ sent: false, reason: 'RESEND_API_KEY not configured. In-app admin notification active.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    const customerHtml = `
      <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; color: #1a1a1a;">
        <div style="border-bottom: 2px solid #7c2d12; padding: 20px 0; text-align: center;">
          <h1 style="margin: 0; letter-spacing: 2px; color: #7c2d12;">AARAMBH FASHION</h1>
        </div>
        <div style="padding: 24px 0;">
          <h2>Thank you for your order, ${payload.customer_name}!</h2>
          <p>Your Cash on Delivery order <strong>${payload.order_number}</strong> has been received and is currently <strong>Pending Confirmation</strong>.</p>
          <div style="background: #fafaf9; border: 1px solid #e7e5e4; padding: 16px; border-radius: 6px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Order Number:</strong> ${payload.order_number}</p>
            <p style="margin: 4px 0;"><strong>Payable on Delivery:</strong> ₹${payload.total_amount.toLocaleString('en-IN')}</p>
            <p style="margin: 4px 0;"><strong>Estimated Delivery:</strong> ${payload.estimated_delivery}</p>
            <p style="margin: 4px 0;"><strong>Deliver to:</strong> ${payload.shipping_address.address_line1}, ${payload.shipping_address.city}, ${payload.shipping_address.state} - ${payload.shipping_address.pin_code}</p>
          </div>
          <p style="font-size: 14px; color: #57534e;">You can track or cancel your order anytime before dispatch from your Aarambh Fashion account.</p>
        </div>
      </div>
    `;

    // Send to customer
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [payload.customer_email],
        subject: `Order Confirmed: ${payload.order_number} | Aarambh Fashion`,
        html: customerHtml,
      }),
    });

    // Send to admin if configured
    if (adminEmail) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [adminEmail],
          subject: `New COD Order ${payload.order_number} (₹${payload.total_amount})`,
          html: `<p>New COD order <strong>${payload.order_number}</strong> placed by ${payload.customer_name} (${payload.shipping_address.phone}) for ₹${payload.total_amount}.</p>`,
        }),
      });
    }

    return new Response(JSON.stringify({ sent: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
