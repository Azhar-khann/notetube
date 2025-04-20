
import { redirectToStripeCheckout } from "@/lib/stripe";
import { redirect } from "next/navigation";
import { auth } from '@clerk/nextjs/server'

interface Props {
  searchParams: { [key: string]: string | string[] | undefined };
}

export default async function AuthCallback({ searchParams }: Props) {
    const plan = searchParams.plan as string;
    const { userId } = await auth()

    // Get the subscription intent from URL parameters
    if (plan.toLocaleLowerCase() === 'pro') {
        if (!userId) {
            redirect("/login");
        }
        const stripeUrl = await redirectToStripeCheckout({userId})
        redirect(stripeUrl as string)
    }

    // Default redirect to dashboard
    redirect("/dashboard");
}