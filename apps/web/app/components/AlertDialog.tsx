'use client'
import { AlertTriangle, Info, CheckCircle, AlertCircle } from 'lucide-react';
import { ReactNode } from 'react';
import DemoDisabled from './DemoDisabled';

type AlertVariant = 'danger' | 'warning' | 'info' | 'success';

interface AlertDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: () => void;
  title: string;
  description: string;
  itemName?: string;
  variant?: AlertVariant;
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
  children?: ReactNode;
}

const variantConfig = {
  danger: {
    icon: AlertTriangle,
    iconBgColor: 'bg-red-100',
    iconColor: 'text-red-600',
    confirmBgColor: 'bg-red-600 hover:bg-red-700',
  },
  warning: {
    icon: AlertCircle,
    iconBgColor: 'bg-yellow-100',
    iconColor: 'text-yellow-600',
    confirmBgColor: 'bg-yellow-600 hover:bg-yellow-700',
  },
  info: {
    icon: Info,
    iconBgColor: 'bg-blue-100',
    iconColor: 'text-blue-600',
    confirmBgColor: 'bg-blue-600 hover:bg-blue-700',
  },
  success: {
    icon: CheckCircle,
    iconBgColor: 'bg-green-100',
    iconColor: 'text-green-600',
    confirmBgColor: 'bg-green-600 hover:bg-green-700',
  },
};

export default function AlertDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  itemName,
  variant = 'danger',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  showCancel = true,
  children,
}: AlertDialogProps) {
  if (!isOpen) return null;

  const config = variantConfig[variant];
  const Icon = config.icon;

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-[#f9f5ed] rounded-2xl p-6 w-full max-w-md mx-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            
            <h3 className="text-medium font-semibold text-gray-800">{title}</h3>
          </div>
          
        </div>

        <div className="mb-6">
          <p className="text-gray-600 text-sm mb-2">{description}</p>
          {itemName && (
            <p className="text-gray-800 font-medium text-sm  p-3 rounded-lg mt-3">
              &quot;{itemName}&quot;
            </p>
          )}
          {children && (
            <div className="mt-4">
              {children}
            </div>
          )}
        </div>

        <div className="flex gap-3 justify-end">
          {showCancel && (
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-full text-sm font-medium transition-colors"
            >
              {cancelText}
            </button>
          )}
          {/* Every confirmation in the app confirms a delete, so the read-only demo shows it but keeps it inert. */}
          {onConfirm && (
            <DemoDisabled>
            <button
              onClick={handleConfirm}
              className={`px-4 py-2 ${config.confirmBgColor} text-white rounded-full text-sm font-medium transition-colors flex items-center gap-2`}
            >
              <Icon className="w-4 h-4" />
              {confirmText}
            </button>
            </DemoDisabled>
          )}
        </div>
      </div>
    </div>
  );
}