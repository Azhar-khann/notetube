'use client'
import React from 'react';
import { CreditCard, Mail, Calendar, Crown, UserCheck, Zap, AlertCircle } from 'lucide-react';
import { lemonSqueezyBillingPortal, redirectToLemonSqueezyCheckout } from '@/lib/lemonsqueezy';
import { useQuery } from '@tanstack/react-query';
import { fetchUser } from '@/lib/apicalls';
import { useAuth } from '@clerk/nextjs'
import ProfileSkeleton from './ProfileSkeleton';

export default function ProfileComponent() {
    const {userId } = useAuth()

    const { data: user, isLoading } = useQuery({
        queryKey: ['userprofile'],
        queryFn: () => fetchUser(),

    });

    if (isLoading) return <ProfileSkeleton />;
    if (!user) return null;

    const isProUser = user.subscription.toLowerCase() === 'pro';
    const isActiveSubscription = user.status.toLowerCase() === 'active';
    const isCancelledSubscription = user.status.toLowerCase() === 'cancelled';
    const isInactiveSubscription = user.status.toLowerCase() === 'inactive';
    const lemonSqueezyCustomerId = user.lemonsqueezy_customer_id;
    // if lemonSqueezyCustomerId is not null, user has paid before
    const hasPaidBefore = lemonSqueezyCustomerId !== null;

    async function handleBillingPortal() {
        const billingPortalUrl = await lemonSqueezyBillingPortal(lemonSqueezyCustomerId) as string 
        window.location.href = billingPortalUrl
    };

    async function upgradeToPro() {
        const checkoutUrl = await redirectToLemonSqueezyCheckout({userId:userId!})
        window.location.href = checkoutUrl as string
    }

    const getDisplayName = (firstName?: string, lastName?: string) => {
        if (firstName && lastName) return `${firstName} ${lastName}`;
        if (firstName) return firstName;
        if (lastName) return lastName;
        return 'Member (No name)';
    };

    const getInitials = (firstName?: string, lastName?: string) => {
        if (!firstName && !lastName) return '??';
        return `${firstName?.[0] || ''}${lastName?.[0] || firstName?.[1] || ''}`.toUpperCase();
    };
    
    const getPlanBadgeStyle = () => {
        if (isProUser && isActiveSubscription) {
            return 'bg-gradient-to-r from-violet-600 to-indigo-600';
        } else if (isProUser && isCancelledSubscription) {
            return 'bg-gradient-to-r from-amber-600 to-orange-600';
        } else if (isProUser && isInactiveSubscription) {
            return 'bg-gradient-to-r from-gray-600 to-gray-700';
        }
        return 'bg-gradient-to-r from-blue-600 to-cyan-600';
    };

    const getStatusBadge = () => {
        if (isProUser && isActiveSubscription) {
            return (
                <span className="flex items-center bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-medium">
                    Active
                </span>
            );
        } else if (isProUser && isCancelledSubscription) {
            return (
                <span className="flex items-center bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-medium">
                    Cancelled
                </span>
            );
        } else if (isProUser && isInactiveSubscription) {
            return (
                <span className="flex items-center bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-medium">
                    Inactive
                </span>
            );
        }
        return null;
    };

    return (
        <div className="flex justify-center items-start min-h-screen mt-10 p-4">
            <div className="w-full max-w-xl bg-white rounded-xl shadow-lg border-[1px] border-gray-200 p-7">
                <div className="p-6">
                    {/* Header with Avatar */}
                    <div className="flex flex-col items-center mb-8">
                        <div className="relative">
                            <div className={`w-20 h-20 rounded-2xl overflow-hidden bg-gradient-to-r from-violet-600 to-indigo-600 flex items-center justify-center text-white text-2xl font-bold transform rotate-3 shadow-lg`}>
                                {getInitials(user.firstName, user.lastName)}
                            </div>
                            {isProUser && isActiveSubscription && (
                                <div className="absolute -bottom-2 -right-2 bg-white rounded-full p-1 shadow-md">
                                    <Crown className="h-5 w-5 text-yellow-500" />
                                </div>
                            )}
                        </div>

                        <h2 className="text-2xl font-bold text-center mt-4">
                            {getDisplayName(user.firstName, user.lastName)}
                        </h2>

                        <div className="mt-3 flex items-center gap-2">
                            <div className={`flex items-center ${getPlanBadgeStyle()} text-white px-4 py-1.5 rounded-full text-sm font-medium shadow-md capitalize`}>
                                {isActiveSubscription ? <Crown className="h-4 w-4 mr-1" /> : 
                                 isInactiveSubscription ? <AlertCircle className="h-4 w-4 mr-1" /> :
                                 <Zap className="h-4 w-4 mr-1" />}
                                {user.subscription} Plan
                            </div>
                            {getStatusBadge()}
                        </div>

                        {isInactiveSubscription && (
                            <div className="mt-4 text-center text-sm text-red-600 bg-red-50 px-4 py-2 rounded-lg">
                                <AlertCircle className="h-4 w-4 inline mr-1" />
                                Your Pro subscription has expired. Reactivate to access Pro features.
                            </div>
                        )}
                    </div>

                    <div className="h-px bg-gray-200 my-6" />

                    {/* User Details */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="bg-gray-100 p-2 rounded-lg">
                                <Mail className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Email</p>
                                <p className="font-medium">{user.email}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="bg-gray-100 p-2 rounded-lg">
                                <Calendar className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Member Since</p>
                                <p className="font-medium">
                                    {user.created_at.split('T')[0]}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="h-px bg-gray-200 my-6" />

                    {/* Subscription Section */}
                    <div className={`rounded-lg p-4 mb-6 ${isInactiveSubscription ? 'bg-red-50' : isProUser ? 'bg-gray-50' : 'bg-blue-50'}`}>
                        <h3 className="text-lg font-semibold mb-4">Subscription Details</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg ${isInactiveSubscription ? 'bg-red-100' : isProUser ? 'bg-gray-100' : 'bg-blue-100'}`}>
                                    <CreditCard className="h-4 w-4 text-blue-600" />
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">Current Plan</p>
                                    <p className="font-medium">{user.subscription}</p>
                                </div>
                            </div>
                            
                            <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg ${isInactiveSubscription ? 'bg-red-100' : isProUser ? 'bg-gray-100' : 'bg-blue-100'}`}>
                                    <UserCheck className="h-4 w-4 text-blue-600" />
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">Membership Status</p>
                                    <p className="font-medium capitalize">{user.status}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Subscription Management */}
                    <div className="flex flex-col gap-3">
                        {hasPaidBefore ? (
                            <button 
                                onClick={handleBillingPortal}
                                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors font-medium"
                            >
                                <CreditCard className="h-4 w-4" />
                                {isActiveSubscription ? 'Manage Subscription' : 'Reactivate Subscription'}
                            </button>
                        ) : (
                            <button 
                                onClick={upgradeToPro}
                                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-black  text-white rounded-lg hover:bg-gray-800  transition-colors font-medium"
                            >
                                <Zap className="h-4 w-4" />
                                Upgrade to Pro
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}