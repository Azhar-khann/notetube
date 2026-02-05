'use server'

export async function redirectToLemonSqueezyCheckout({userId}: {userId: string}) {
  const response = await fetch('https://api.lemonsqueezy.com/v1/checkouts', {
    method: 'POST',
    headers: {
      'Accept': 'application/vnd.api+json',
      'Content-Type': 'application/vnd.api+json',
      'Authorization': `Bearer ${process.env.LEMONSQUEEZY_API_KEY}`,
    },
    body: JSON.stringify({
      data: {
        type: 'checkouts',
        attributes: {
          checkout_options: {
            embed: false,
          },
          checkout_data: {
            custom: {
              user_id: userId,
            },
          },
        },
        relationships: {
          store: {
            data: {
              type: 'stores',
              id: process.env.LEMONSQUEEZY_STORE_ID,
            },
          },
          variant: {
            data: {
              type: 'variants',
              id: process.env.LEMONSQUEEZY_VARIANT_ID,
            },
          },
        },
      },
    }),
  });

  const checkout = await response.json();

  if (!response.ok || !checkout.data) {
    console.error('LemonSqueezy API error:', checkout);
    throw new Error(checkout.errors?.[0]?.detail || 'Failed to create checkout');
  }

  return checkout.data.attributes.url;
}

export async function lemonSqueezyBillingPortal(customerId: string) {
  const response = await fetch(`https://api.lemonsqueezy.com/v1/customers/${customerId}`, {
    headers: {
      'Accept': 'application/vnd.api+json',
      'Authorization': `Bearer ${process.env.LEMONSQUEEZY_API_KEY}`,
    },
  });

  const customer = await response.json();
  return customer.data.attributes.urls.customer_portal;
}