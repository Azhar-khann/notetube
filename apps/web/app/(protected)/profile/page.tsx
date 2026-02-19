'use client'
import React, { useState } from 'react';
import { CreditCard, Mail, Calendar, UserCheck, Zap, AlertCircle, Loader2, Clock } from 'lucide-react';
import { IconUser } from '@tabler/icons-react';
import ContactForm from './components/ContactForm';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@clerk/nextjs';
import { useQuery } from '@tanstack/react-query';
import { fetchUserProfile } from './apiCalls';
import { redirectToLemonSqueezyCheckout, lemonSqueezyBillingPortal } from '@/lib/lemonsqueezy';

export default function ProfileComponent() {
    const { getToken } = useAuth();
    const [isSubscriptionLoading, setIsSubscriptionLoading] = useState(false);

    // Fetch user profile
    const { data: user, isLoading, error } = useQuery({
        queryKey: ['userProfile'],
        queryFn: async () => {
            const token = await getToken();
            if (!token) throw new Error('No authentication token');
            return fetchUserProfile(token);
        },
    });

    if (isLoading) {
        return (
            <div className="min-h-screen p-4 sm:p-6 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
                    
                </div>
            </div>
        );
    }

    if (error || !user) {
        return (
            <div className="min-h-screen p-4 sm:p-6 flex items-center justify-center">
                <div className="text-center">
                    <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                    <p className="text-gray-600">Failed to load profile. Please try again.</p>
                </div>
            </div>
        );
    }

    const displayUser = user;

    const isProUser = displayUser.subscription.toLowerCase() === 'pro';
    const isActiveSubscription = displayUser.status.toLowerCase() === 'active';
    const isCancelledSubscription = displayUser.status.toLowerCase() === 'cancelled';
    const isInactiveSubscription = displayUser.status.toLowerCase() === 'inactive';
    const lemonSqueezyCustomerId = displayUser.lemonsqueezy_customer_id;
    const hasPaidBefore = lemonSqueezyCustomerId !== null;
    const isOnTrial = displayUser.isOnTrial;
    const trialEndsAt = displayUser.trialEndsAt;

    async function handleBillingPortal() {
        if (!lemonSqueezyCustomerId) return;

        setIsSubscriptionLoading(true);
        try {
            const portalUrl = await lemonSqueezyBillingPortal(lemonSqueezyCustomerId);
            window.location.href = portalUrl;
        } catch (error) {
            console.error('Failed to open billing portal:', error);
            setIsSubscriptionLoading(false);
        }
    }

    async function upgradeToPro() {
        if (!displayUser.id) return;

        setIsSubscriptionLoading(true);
        try {
            const checkoutUrl = await redirectToLemonSqueezyCheckout({ userId: displayUser.id });
            window.location.href = checkoutUrl;
        } catch (error) {
            console.error('Failed to create checkout:', error);
            setIsSubscriptionLoading(false);
        }
    }


    return (
        <div className="min-h-screen p-4 sm:p-6 ">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="flex items-start sm:items-center justify-between mb-4 sm:mb-6">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <IconUser className="inline-block text-gray-600 h-7 w-7 sm:h-9 sm:w-9 mb-2 sm:mb-3" strokeWidth={0} fill='currentColor'/>
                            <h1 className="text-2xl font-medium mb-2" style={{color: 'rgb(91 91 91)'}}>My Profile</h1>
                        </div>
                        <p className="text-xs sm:text-sm md:text-base text-gray-600">Manage your account and subscription.</p>
                    </div>
                </div>

                {/* Divider Line */}
                <hr className="mb-6 sm:mb-8 md:mb-10 mt-4 sm:mt-6 md:mt-8 border-t border-gray-200" />

                {/* Main Layout - Two Column Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 mb-6 sm:mb-8">
                    
                    {/* Left Column - Profile Info */}
                    {/* Account Details */}
                    <div className="p-4 sm:p-6 md:p-8  rounded-xl sm:rounded-2xl ">
                        <h3 className="text-lg sm:text-xl font-medium text-gray-600 mb-4 sm:mb-6">Account Details</h3>
                        
                        <div className="space-y-3 sm:space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-2 sm:py-3 border-b border-gray-100 last:border-b-0 gap-1 sm:gap-0">
                                <div className="flex items-center gap-2 sm:gap-3">
                                    <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-gray-500 flex-shrink-0" strokeWidth={2.5} />
                                    <span className="text-xs sm:text-sm text-gray-600">Email Address</span>
                                </div>
                                <span className="text-xs sm:text-sm font-medium text-black break-all sm:break-normal ml-6 sm:ml-0">{displayUser.email}</span>
                            </div>
                            
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-2 sm:py-3 border-b border-gray-100 last:border-b-0 gap-1 sm:gap-0">
                                <div className="flex items-center gap-2 sm:gap-3">
                                    <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-gray-500 flex-shrink-0" strokeWidth={2.5} />
                                    <span className="text-xs sm:text-sm text-gray-600">Member Since</span>
                                </div>
                                <span className="text-xs sm:text-sm font-medium text-black ml-6 sm:ml-0">{formatDate(displayUser.created_at)}</span>
                            </div>
                            
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-2 sm:py-3 gap-1 sm:gap-0">
                                <div className="flex items-center gap-2 sm:gap-3">
                                    <UserCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-gray-500 flex-shrink-0" strokeWidth={2.5} />
                                    <span className="text-xs sm:text-sm text-gray-600">Account Status</span>
                                </div>
                                <div className="flex items-center gap-2 ml-6 sm:ml-0">
                                    <div className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${
                                        isActiveSubscription ? 'bg-green-500' : 
                                        isCancelledSubscription ? 'bg-yellow-500' : 'bg-red-500'
                                    }`}></div>
                                    <span className="text-xs sm:text-sm font-medium text-black capitalize">{displayUser.status}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column - Subscription & Actions */}
                    <div className="space-y-4 sm:space-y-6">
                        
                        {/* Alert if inactive */}
                        {isInactiveSubscription && (
                            <div className="bg-red-50 border border-red-200 rounded-xl p-3 sm:p-4 flex items-start gap-2 sm:gap-3">
                                <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-red-500 mt-0.5 flex-shrink-0" />
                                <div>
                                    <h3 className="font-medium text-red-900 mb-1 text-sm sm:text-base">Subscription Expired</h3>
                                    <p className="text-xs sm:text-sm text-red-700">Your Pro subscription has expired. Reactivate to continue using Pro features.</p>
                                </div>
                            </div>
                        )}

                        {/* Alert if on trial */}
                        {isOnTrial && trialEndsAt && (
                            <div className=" rounded-xl p-3 sm:p-4 flex items-start gap-2 sm:gap-3">
                                <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-gray-500 mt-0.5 flex-shrink-0" />
                                <div>
                                    <h3 className="font-medium text-gray-800 mb-1 text-sm sm:text-base">Free Trial Active</h3>
                                    <p className="text-xs sm:text-sm text-gray-700">Your trial ends on {formatDate(trialEndsAt)}. You won&apos;t be charged until then.</p>
                                </div>
                            </div>
                        )}

                        {/* Subscription Details */}
                        <div className="p-4 sm:p-6 md:p-8  rounded-xl sm:rounded-2xl ">
                            <div className="flex items-center justify-between mb-6 sm:mb-8">
                                <h3 className="text-lg sm:text-xl font-medium text-gray-600">Subscription</h3>
                                {isProUser && (
                                    <div className="bg-yellow-600 text-white text-[10px] sm:text-xs font-medium px-2 sm:px-3 py-0.5 sm:py-1 rounded-full">
                                        PRO
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 md:gap-8 mb-6 sm:mb-8">
                                <div>
                                    <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                            <CreditCard className="h-4 w-4 sm:h-5 sm:w-5 text-gray-600" />
                                        </div>
                                        <div>
                                            <div className="text-[10px] sm:text-xs uppercase tracking-wider text-gray-500">Current Plan</div>
                                            <div className="text-base sm:text-lg font-medium text-black capitalize">{isOnTrial ? 'Pro (Trial)' : displayUser.subscription}</div>
                                        </div>
                                    </div>
                                </div>
                                
                                <div>
                                    <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                            <UserCheck className="h-4 w-4 sm:h-5 sm:w-5 text-gray-600" />
                                        </div>
                                        <div>
                                            <div className="text-[10px] sm:text-xs uppercase tracking-wider text-gray-500">Status</div>
                                            <div className="text-base sm:text-lg font-medium text-black capitalize">{displayUser.status}</div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3 sm:gap-4">
                                {hasPaidBefore ? (
                                    <button
                                        onClick={handleBillingPortal}
                                        disabled={isSubscriptionLoading}
                                        className="flex-1 button-color text-white py-2.5 sm:py-3 px-4 sm:px-6 rounded-full font-medium hover:bg-orange-600 transition-colors flex items-center justify-center gap-2 text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isSubscriptionLoading ? (
                                            <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
                                        ) : (
                                            <CreditCard className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                        )}
                                        <span className="hidden sm:inline">{isActiveSubscription ? 'Manage Subscription' : 'Reactivate'}</span>
                                        <span className="sm:hidden">{isActiveSubscription ? 'Manage' : 'Reactivate'}</span>
                                    </button>
                                ) : (
                                    <button
                                        onClick={upgradeToPro}
                                        disabled={isSubscriptionLoading}
                                        className="flex-1 button-color text-white py-2.5 sm:py-3 px-4 sm:px-6 rounded-full font-medium hover:bg-orange-600 transition-colors flex items-center justify-center gap-2 text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isSubscriptionLoading ? (
                                            <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
                                        ) : (
                                            <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                        )}
                                        <span className="hidden sm:inline">Start Free Trial</span>
                                        <span className="sm:hidden">Free Trial</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Contact Form Section */}
                <div className="mt-8 sm:mt-12">
                    <ContactForm />
                </div>
            </div>
        </div>
    );
}