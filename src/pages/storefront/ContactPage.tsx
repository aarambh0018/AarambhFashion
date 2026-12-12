import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Phone, MapPin, Send, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useSiteSettings } from '../../hooks/useStoreData';
import { SEO } from '../../components/common/SEO';

const contactSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Enter a valid email'),
  phone: z.string().optional(),
  subject: z.string().min(3, 'Subject is required'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});

type ContactForm = z.infer<typeof contactSchema>;

export function ContactPage() {
  const { data: settings } = useSiteSettings();
  const [submitted, setSubmitted] = useState(false);

  const contactPhone = settings?.contact_phone || '+91 94086 82274';
  const whatsappDigits = (settings?.whatsapp_number || '919408682274').replace(/\D/g, '');
  const whatsappUrl = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    'Hi Aarambh Fashion! I have an inquiry regarding your collection.'
  )}`;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactForm>({ resolver: zodResolver(contactSchema) });

  const onSubmit = async (values: ContactForm) => {
    const { error } = await supabase.from('contact_messages').insert({
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone?.trim() || '',
      subject: values.subject.trim(),
      message: values.message.trim(),
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Message sent! Our team will get back to you within 24 hours.');
    setSubmitted(true);
    reset();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <SEO title="Contact Us" description="Get in touch with Aarambh Fashion." />
      <div className="text-center max-w-xl mx-auto">
        <p className="text-xs uppercase tracking-[0.2em] text-accent-gold font-medium mb-2">
          Concierge
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900">Contact Us</h1>
        <p className="text-sm text-stone-600 mt-2 leading-relaxed">
          Have a question about sizing, orders, or bridal styling? Reach us directly on WhatsApp or send us a note.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-10">
        <div className="space-y-6 bg-white p-6 rounded-2xl border border-stone-200/80 h-fit">
          <div className="flex items-start gap-3">
            <Phone className="w-5 h-5 text-accent shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-stone-900">Phone</p>
              <a
                href={`tel:${contactPhone.replace(/\s+/g, '')}`}
                className="text-sm text-stone-600 hover:text-accent transition tabular-nums"
              >
                {contactPhone}
              </a>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-accent shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-stone-900">Email</p>
              <p className="text-sm text-stone-600">
                {settings?.contact_email || 'care@aarambhfashion.in'}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-accent shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-stone-900">Studio Address</p>
              <p className="text-sm text-stone-600">{settings?.store_address}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-stone-100">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 bg-[#1B5E3A] hover:bg-[#154A2E] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp Me
            </a>
          </div>
        </div>

        <div className="md:col-span-2 bg-white border border-stone-200/80 rounded-2xl p-6 sm:p-8">
          {submitted ? (
            <div className="text-center py-8">
              <p className="text-lg font-semibold text-emerald-700">Thank you for reaching out!</p>
              <p className="text-sm text-stone-600 mt-2">
                Your inquiry has been logged and our support team will reply shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-4 text-sm text-accent underline"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    {...register('name')}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-stone-300 rounded-lg text-sm focus:outline-none focus:bg-white focus:border-accent"
                  />
                  {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Email</label>
                  <input
                    type="email"
                    {...register('email')}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-stone-300 rounded-lg text-sm focus:outline-none focus:bg-white focus:border-accent"
                  />
                  {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Phone (Optional)</label>
                  <input
                    type="tel"
                    {...register('phone')}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-stone-300 rounded-lg text-sm focus:outline-none focus:bg-white focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">Subject</label>
                  <input
                    type="text"
                    {...register('subject')}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-stone-300 rounded-lg text-sm focus:outline-none focus:bg-white focus:border-accent"
                  />
                  {errors.subject && <p className="text-xs text-red-600 mt-1">{errors.subject.message}</p>}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Message</label>
                <textarea
                  rows={4}
                  {...register('message')}
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-stone-300 rounded-lg text-sm focus:outline-none focus:bg-white focus:border-accent"
                />
                {errors.message && <p className="text-xs text-red-600 mt-1">{errors.message.message}</p>}
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white px-6 py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {isSubmitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
