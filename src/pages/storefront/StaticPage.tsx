import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { StaticPage as StaticPageType } from '../../types/database';
import { SEO } from '../../components/common/SEO';

export function StaticPage() {
  const { slug } = useParams<{ slug: string }>();

  const { data: page, isLoading } = useQuery({
    queryKey: ['static-page', slug],
    queryFn: async () => {
      const { data } = await supabase
        .from('static_pages')
        .select('*')
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle();
      return data as StaticPageType | null;
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14 animate-pulse space-y-4">
        <div className="h-8 w-1/2 bg-stone-200 rounded" />
        <div className="h-4 w-full bg-stone-200 rounded" />
        <div className="h-4 w-5/6 bg-stone-200 rounded" />
      </div>
    );
  }

  if (!page) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-2xl font-bold">Page Not Found</h1>
        <Link to="/" className="inline-block mt-4 text-accent underline">
          Return Home
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <SEO title={page.meta_title || page.title} description={page.meta_description} />
      <h1 className="font-serif text-3xl font-bold text-stone-900 pb-4 border-b border-stone-200">
        {page.title}
      </h1>
      <div className="mt-6 space-y-4 text-stone-700 leading-relaxed whitespace-pre-line text-sm sm:text-base">
        {page.content}
      </div>
    </div>
  );
}
