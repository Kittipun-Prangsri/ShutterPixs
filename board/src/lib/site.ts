// Contact links come from env so no personal contact details are hardcoded. Unset = hidden.
export const site = {
  name: 'ShutterPixs',
  tagline: 'Wedding & Graduation Photography',
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL || '',
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || '',
  line: process.env.NEXT_PUBLIC_LINE_URL || '',
  tiktok: process.env.NEXT_PUBLIC_TIKTOK_URL || '',
  phone: process.env.NEXT_PUBLIC_PHONE || '',
};
