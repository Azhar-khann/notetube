'use server'

import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function redirectToStripeCheckout({successUrl = `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,cancelUrl= `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`, userId}: {successUrl?: string; cancelUrl?: string; userId: string}) {

 

    const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        line_items: [
            {
                price: process.env.STRIPE_PRICE_ID, 
                quantity: 1,
            }
        ],
        client_reference_id: userId,
        success_url: successUrl,
        cancel_url: cancelUrl 

    })
    return session.url;
}


export async function stripeBillingPortal(CUSTOMER_ID: string){
    const session = await stripe.billingPortal.sessions.create({
        customer: CUSTOMER_ID,
        return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,
    });
    return session.url
}