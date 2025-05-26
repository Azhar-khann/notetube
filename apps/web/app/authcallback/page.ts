import { redirectToLemonSqueezyCheckout } from "@/lib/lemonsqueezy";
import { redirect } from "next/navigation";
import { auth } from '@clerk/nextjs/server'

interface Props {
  searchParams: { [key: string]: string | string[] | undefined };
}

export default async function AuthCallback({ searchParams }: Props) {
    const plan = searchParams.plan as string;
    const { userId } = await auth()

    // Get the subscription intent from URL parameters
    if (plan.toLowerCase() === 'pro') {
        if (!userId) {
            redirect("/login");
        }
        const checkoutUrl = await redirectToLemonSqueezyCheckout({userId})
        redirect(checkoutUrl as string)
    }

    // Default redirect to dashboard
    redirect("/dashboard");
}