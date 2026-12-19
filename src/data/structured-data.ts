import { schoolProgramMetadata, siteName, sitePages, siteUrl, type SitePage } from '../config/site';
import { studioContact } from '../config/studio';
import { schoolProgramPath, schoolPrograms, type SchoolProgram } from './school';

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

function service(name: string, description: string, url: string, id = url) {
  return {
    '@type': 'Service',
    '@id': id,
    name,
    description,
    url,
    provider: { '@id': businessId },
    areaServed: { '@type': 'City', name: studioContact.city },
  };
}

export function structuredData(page: SitePage | SchoolProgram, image: string, programs = schoolPrograms) {
  const program = typeof page === 'string' ? undefined : page;
  const { path, label, title, description } = typeof page === 'string' ? sitePages[page] : schoolProgramMetadata(page);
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
        ...(program ? [{ '@type': 'ListItem', position: 2, name: sitePages.school.label, item: siteUrl + sitePages.school.path }] : []),
        { '@type': 'ListItem', position: program ? 3 : 2, name: label, item: url },
      ],
    });
  }

  if (page === 'school') {
    for (const direction of programs) {
      const directionUrl = siteUrl + schoolProgramPath(direction.id);
      graph.push(service(direction.name, direction.description, directionUrl, directionUrl + '#service'));
    }
  }
  if (program) graph.push(service(program.name, program.description, url, url + '#service'));
  if (page === 'rent') {
    graph.push(service('Почасовая аренда залов', description, `${url}#rental-halls`));
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}
