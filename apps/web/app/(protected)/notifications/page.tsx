"use client";
import {
  IconBell,
  IconCircleCheck,
  IconAlertTriangle,
  IconStar,
  IconCheck,
} from "@tabler/icons-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "./apiCalls";
import { Notification } from "./types";
import { useToast } from "@/app/external/hooks/use-toast";
import { formatRelativeTime } from "@/lib/utils";
import GeneralModal from "@/app/components/GeneralModal";
import { useState } from "react";
import { useAuth } from "@clerk/nextjs";

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getToken } = useAuth();
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);

  // Fetch notifications using React Query
  const { data: notifications = [], isLoading } = useQuery<Notification[]>({
    queryKey: ["notifications"],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return fetchNotifications(token);
    },
  });

  // Mark single notification as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return markNotificationAsRead(token, notificationId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to mark as read.",
        variant: "destructive",
      });
    },
  });

  // Mark all notifications as read mutation
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return markAllNotificationsAsRead(token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast({
        title: "Success",
        description: "All notifications marked as read.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to mark all as read.",
        variant: "destructive",
      });
    },
  });

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "goal_deadline":
        return (
          <IconAlertTriangle
            className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500"
            strokeWidth={2}
          />
        );
      case "goal_completed":
        return <IconStar className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-500" strokeWidth={2} />;
      default:
        return <IconBell className="w-4 h-4 sm:w-5 sm:h-5 text-gray-500" strokeWidth={2} />;
    }
  };

  const markAsRead = (notificationId: string) => {
    markAsReadMutation.mutate(notificationId);
  };

  const markAllAsRead = () => {
    markAllAsReadMutation.mutate();
  };

  const handleNotificationClick = (notification: Notification) => {
    setSelectedNotification(notification);
  };

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6 md:py-8 ">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-0 mb-2">
          <div className="flex-col items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2">
                <IconBell className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-[#5b5b5b]" strokeWidth={1.5} />
                <h1 className="text-2xl md:text-[1.8rem] font-medium text-[#5b5b5b] mb-0.5 sm:mb-1">
                Notifications
                </h1>
            </div> 
            <p className="text-gray-600 text-xs sm:text-sm ">
            Stay updated with your goals and achievements
            </p>
          </div> 
          

          {notifications.length > 0 && (
            <button
              onClick={markAllAsRead}
              disabled={markAllAsReadMutation.isPending}
              className="px-3 py-1.5 sm:px-4 sm:py-2 button-color text-white hover:bg-orange-600 rounded-full transition-colors text-xs sm:text-sm font-medium flex items-center gap-1.5 sm:gap-2 disabled:opacity-50 disabled:cursor-not-allowed self-end sm:self-auto"
            >
              <IconCircleCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={2} />
              <span className="hidden sm:inline">
                {markAllAsReadMutation.isPending
                  ? "Marking..."
                  : "Mark all as read"}
              </span>
              <span className="sm:hidden">
                {markAllAsReadMutation.isPending ? "Marking..." : "Mark all"}
              </span>
            </button>
          )}
        </div>
        

        {/* Divider Line */}
        <hr className="mb-6 sm:mb-8 md:mb-10 mt-4 sm:mt-6 md:mt-8 border-t border-gray-200" />

        {/* Loading State */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl border bg-gray-100 animate-fade-in h-48 sm:h-56"
              />
            ))}
          </div>
        )}

        {/* Notifications Grid - Responsive columns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
          {notifications.length === 0 && !isLoading ? (
            <div className="col-span-full text-center py-8 sm:py-12">
              <IconBell className="w-10 h-10 sm:w-12 sm:h-12 text-gray-300 mx-auto mb-3 sm:mb-4" strokeWidth={1.5} />
              <h3 className="text-base sm:text-lg font-medium text-gray-700 mb-1 sm:mb-2">
                No notifications
              </h3>
              <p className="text-sm sm:text-base text-gray-500">
                You&apos;re all caught up! No new notifications.
              </p>
            </div>
          ) : (
            notifications.map((notification) => (
              <div
                key={notification.id}
                onClick={() => handleNotificationClick(notification)}
                className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl border transition-all hover:shadow-lg bg-[#f9f9f3] flex flex-col min-h-[12rem] sm:h-[14rem] group relative cursor-pointer"
              >
                {/* Subtle Check Button - Top Right */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    markAsRead(notification.id);
                  }}
                  disabled={markAsReadMutation.isPending}
                  className="absolute top-3 right-3 sm:top-4 sm:right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1 sm:p-1.5 hover:bg-gray-200 rounded-full disabled:opacity-50"
                  title="Mark as read"
                >
                  <IconCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-600" strokeWidth={2.5} />
                </button>

                {/* Card Header */}
                <div className="flex items-start mb-2 sm:mb-3">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    {getNotificationIcon(notification.type)}
                    {!notification.isRead && (
                      <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-orange-500 rounded-full"></span>
                    )}
                  </div>
                </div>

                {/* Card Content */}
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 mb-1.5 sm:mb-2 text-sm sm:text-base">
                    {notification.title}
                  </h3>

                  <p className="text-gray-600 text-xs sm:text-sm leading-relaxed line-clamp-3">
                    {notification.message}
                  </p>
                </div>

                {/* Timestamp - Bottom Left */}
                <div className="mt-2 sm:mt-3 pt-2 sm:pt-3">
                  <span className="text-[10px] sm:text-xs text-gray-500">
                    {formatRelativeTime(notification.timestamp)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* General Modal for full notification view */}
      <GeneralModal
        isOpen={selectedNotification !== null}
        onClose={() => setSelectedNotification(null)}
        title={selectedNotification?.title || ""}
        description={selectedNotification?.message || ""}
      />
    </div>
  );
}