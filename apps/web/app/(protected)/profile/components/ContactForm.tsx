'use client'

import { useState } from 'react'
import { Send } from 'lucide-react'
import { useToast } from '@/app/external/hooks/use-toast'
import { ReloadIcon } from '@radix-ui/react-icons'
import emailjs from '@emailjs/browser'

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  })
  const [errors, setErrors] = useState({
    name: '',
    email: '',
    message: ''
  })
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const validateForm = () => {
    let valid = true
    const newErrors = {
      name: '',
      email: '',
      message: ''
    }

    if (formData.name.length < 2) {
      newErrors.name = 'Name must be at least 2 characters'
      valid = false
    }

    if (!formData.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      newErrors.email = 'Please enter a valid email address'
      valid = false
    }

    if (formData.message.length < 10) {
      newErrors.message = 'Message must be at least 10 characters'
      valid = false
    }

    setErrors(newErrors)
    return valid
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setIsLoading(true)
    try {
      const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID
      const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID
      const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY

      if (!serviceId || !templateId || !publicKey) {
        throw new Error('Missing EmailJS configuration')
      }

      await emailjs.send(
        serviceId,
        templateId,
        {
          from_name: formData.name,
          from_email: formData.email,
          message: formData.message,
          to_email: 'azharuddin.work.office@gmail.com'
        },
        publicKey
      )
      
      toast({
        title: "Success!",
        description: "Your message has been sent.",
      })
      setFormData({ name: '', email: '', message: '' })
    } catch (error) {
      console.error('Email error:', error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send message. Please try again.",
        variant: "destructive"
      })
    }
    setIsLoading(false)
  }

  return (
    <div className="flex items-start mt-6 sm:mt-8 md:mt-10 p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-xl border-gray-200 p-2 sm:p-4">
        <div>
          <div className="text-center mb-6 sm:mb-8">
            <h2 className="text-xl sm:text-2xl font-semibold text-gray-600">Contact</h2>
            <p className="mt-2 text-xs sm:text-sm text-gray-600 px-2">
              I&apos;d love to hear from you. Send us a message and I&apos;ll respond as soon as possible.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="mt-1 w-full border-b bg-transparent border-gray-300 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:border-orange-600 transition-colors"
              />
              {errors.name && (
                <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.name}</p>
              )}
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="mt-1 w-full border-b bg-transparent border-gray-300 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:border-orange-600 transition-colors"
              />
              {errors.email && (
                <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.email}</p>
              )}
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Message</label>
              <textarea
                value={formData.message}
                onChange={(e) => setFormData({...formData, message: e.target.value})}
                className="mt-1 h-28 sm:h-32 resize-none bg-transparent border-b border-gray-300 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:border-orange-600 transition-colors w-full"
              />
              {errors.message && (
                <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.message}</p>
              )}
            </div>

            <div className="flex justify-center pt-2">
              <button 
                type="submit" 
                className="p-2 px-4 sm:px-5 button-color hover:bg-orange-600 rounded-full text-white flex items-center gap-2 text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <ReloadIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>Send Message</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}