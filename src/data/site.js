import siteContent from '../content/site.json'
import { TODO } from '../lib/content'

/**
 * Every fact here is a placeholder. Nothing on this site was supplied by the
 * owner yet, so the values come from /src/content/site.json and read
 * "[TODO: ...]" until they are replaced.
 */
export const site = {
  name: siteContent.name,
  wordmark: siteContent.name,
  city: siteContent.city,
  country: siteContent.country,
  email: siteContent.email,
  phone: siteContent.phone,
  address: [siteContent.addressLine1, siteContent.addressLine2],
  instagram: '#',
  instagramHandle: TODO('instagram handle'),
  tagline: siteContent.tagline,
  intro: siteContent.intro,
  founder: siteContent.founder,
  founded: siteContent.founded,
  hours: siteContent.hours,
  availability: siteContent.availability,
  workingArea: siteContent.workingArea,
  languages: siteContent.languages,
  clients: siteContent.clients,
  nav: [
    { label: 'Works', to: '/works' },
    { label: 'Selected', to: '/selected' },
    { label: 'Journal', to: '/journal' },
    { label: 'About', to: '/about' },
    { label: 'Contact', to: '/contact' },
    { label: 'Home', to: '/' },
  ],
  social: siteContent.social,
}

export const studioMeta = {
  heroLeft: TODO('caption under the hero, in your words'),
  heroRight: TODO('camera settings you want shown, or nothing'),
}

/* Categories that are visible in the photograph. No format words. */
export const filterPresets = [
  { id: 'portrait', a: 'Portrait', b: 'Portrait', category: 'Portrait', label: 'Portrait' },
  { id: 'fashion', a: 'Fashion', b: 'Fashion', category: 'Fashion', label: 'Fashion' },
  { id: 'street', a: 'Street', b: 'Street', category: 'Street', label: 'Street' },
  {
    id: 'architecture',
    a: 'Architecture',
    b: 'Architecture',
    category: 'Architecture',
    label: 'Architecture',
  },
  { id: 'landscape', a: 'Landscape', b: 'Landscape', category: 'Landscape', label: 'Landscape' },
  {
    id: 'still-life',
    a: 'Still life',
    b: 'Still life',
    category: 'Still life',
    label: 'Still life',
  },
  { id: 'studio', a: 'Studio', b: 'Studio', category: 'Studio', label: 'Studio' },
  { id: 'all', a: 'All', b: 'All', category: 'All', label: 'All' },
]
