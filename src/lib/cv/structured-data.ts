import profilePhoto from '@/assets/profile-photo.jpg';
import { certifications, education } from '@/data/cv';
import { cvIn } from '@/lib/cv/localized';
import { localePath, type Lang } from '@/lib/i18n/languages';
import type { JsonLd } from '@/lib/json-ld';
import { lastModified } from '@/lib/last-updated';
import { absoluteUrl } from '@/lib/site';

/** The schema.org `Person` that every page is about: one entity (`@id`), described in the page's language. */
export function personSchema(lang: Lang = 'en'): JsonLd {
  const { profile, knowsAbout } = cvIn(lang);
  const apollo = certifications.find((c) => c.issuer === 'Apollo GraphQL');

  return {
    '@type': 'Person',
    '@id': absoluteUrl('/#person'),
    name: profile.name,
    alternateName: profile.alternateNames,
    givenName: profile.givenName,
    familyName: profile.familyName,
    jobTitle: profile.jobTitle,
    description: profile.shortBio,
    url: absoluteUrl('/'),
    // The same photo as the home page hero, so Google can tie the face to the name.
    image: absoluteUrl(profilePhoto.src),
    email: `mailto:${profile.email}`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Mexicali',
      addressRegion: 'Baja California',
      addressCountry: 'MX',
    },
    sameAs: [profile.linkedin.url, profile.github.url],
    knowsAbout,
    alumniOf: { '@type': 'CollegeOrUniversity', name: education.institution },
    ...(apollo && {
      hasCredential: {
        '@type': 'EducationalOccupationalCredential',
        name: apollo.name,
        recognizedBy: { '@type': 'Organization', name: apollo.issuer },
      },
    }),
  };
}

/**
 * JSON-LD for the home page: the `ProfilePage` (Google's profile page guidelines) and the `WebSite`,
 * whose `name` is the site name Google shows above results instead of the bare domain.
 */
export function homePageSchema(lang: Lang = 'en'): JsonLd {
  const { profile } = cvIn(lang);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        url: absoluteUrl(localePath('/', lang)),
        ...(lang !== 'en' && { inLanguage: lang }),
        dateModified: lastModified,
        mainEntity: personSchema(lang),
      },
      {
        '@type': 'WebSite',
        '@id': absoluteUrl('/#website'),
        name: profile.name,
        alternateName: profile.alternateNames,
        url: absoluteUrl('/'),
      },
    ],
  };
}

/** `WebPage` about Pedro, for pages other than the home page, from the page's English path. */
export function webPageSchema(path: string, name: string, lang: Lang = 'en'): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url: absoluteUrl(localePath(path, lang)),
    name,
    ...(lang !== 'en' && { inLanguage: lang }),
    dateModified: lastModified,
    about: personSchema(lang),
  };
}
