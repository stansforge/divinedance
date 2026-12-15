import { siteName, sitePages, siteUrl, type SitePage } from '../config/site';
import { studioContact } from '../config/studio';
import { schoolPrograms } from './school';

const businessId = `${siteUrl}/#studio`;
const business = {
  '@type': 'LocalBusiness',
  '@id': businessId,
  name: siteName,
  alternateName: 'Divine Dance',
  url: `${siteUrl}/`,
  telephone: studioContact.phone,
  email: studioContact.email,
  hasMap: studioContact.mapUrl,
  address: {
    '@type': 'PostalAddress',
    streetAddress: studioContact.address,
    addressLocality: studioContact.city,
    addressCountry: 'RU',
  },
};

function service(name: string, description: string, url: string) {
  return {
    '@type': 'Service',
    '@id': url,
    name,
    description,
    url,
    provider: { '@id': businessId },
    areaServed: { '@type': 'City', name: studioContact.city },
  };
}

export function structuredData(page: SitePage, image: string) {
  const { path, label, title, description } = sitePages[page];
  const url = `${siteUrl}${path}`;
  const graph: object[] = [
    page === 'home' ? { ...business, image } : business,
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      url: `${siteUrl}/`,
      name: siteName,
      publisher: { '@id': businessId },
      inLanguage: 'ru',
    },
    {
      '@type': page === 'contacts' ? 'ContactPage' : 'WebPage',
      '@id': url,
      url,
      name: title,
      description,
      inLanguage: 'ru',
      isPartOf: { '@id': `${siteUrl}/#website` },
      about: { '@id': businessId },
      ...(page === 'home' ? {} : { breadcrumb: { '@id': `${url}#breadcrumbs` } }),
    },
  ];

  if (page !== 'home') {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumbs`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: sitePages.home.label, item: `${siteUrl}/` },
        { '@type': 'ListItem', position: 2, name: label, item: url },
      ],
    });
  }

  if (page === 'school') {
    graph.push(...schoolPrograms.map(({ id, name, description }) =>
      service(name, description, `${url}#${id}`)));
  }
  if (page === 'rent') {
    graph.push(service('Почасовая аренда залов', description, `${url}#rental-halls`));
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}
