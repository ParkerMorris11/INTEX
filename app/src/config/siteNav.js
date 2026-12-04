/**
 * siteNav.js: the one list of main-menu links for every public page.
 * public-top.ejs (inner pages) and home.ejs (home page) both read it through
 * app.locals.siteNav, so the two menus can never drift apart again.
 */
const workLinks = [
  { href: '/our-work/education', label: 'Education', swatch: 'edu' },
  { href: '/our-work/water-shelter', label: 'Water & Shelter', swatch: 'water' },
  { href: '/our-work/jobs', label: 'Local Jobs', swatch: 'jobs' },
  { href: '/businesses', label: 'Local businesses', swatch: 'jobs' },
];

// Shown in the desktop bar after "Our Work".
const desktopLinks = [
  { key: 'map', href: '/map', label: 'Impact map' },
  { key: 'accountability', href: '/accountability', label: 'Accountability' },
  { key: 'about', href: '/about', label: 'About' },
];

// Shown in the phone/tablet menu after "Our Work".
const mobileLinks = [
  { key: 'map', href: '/map', label: 'Impact map', idx: '02' },
  { key: 'accountability', href: '/accountability', label: 'Accountability', idx: '03' },
  { key: 'about', href: '/about', label: 'About', idx: '04' },
  { key: 'involved', href: '/get-involved', label: 'Get involved', idx: '05' },
  { key: 'contact', href: '/contact', label: 'Contact', idx: '06' },
];

module.exports = {
  workLinks,
  desktopLinks,
  mobileLinks,
  ourWorkHref: '/our-work/education',
  giveLabel: 'Give or partner',
  giveHref: '/get-involved',
};
