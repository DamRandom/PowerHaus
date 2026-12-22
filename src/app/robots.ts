import type { MetadataRoute } from 'next';
import { STORE_CONFIG } from '@/config/store';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = STORE_CONFIG.siteUrl.replace(/\/$/, '');

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/checkout'],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
