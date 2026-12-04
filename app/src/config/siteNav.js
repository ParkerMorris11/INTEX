/**
 * siteNav.js: the one list of main-menu links for every public page.
 * public-top.ejs (inner pages) and home.ejs (home page) both read it through
 * app.locals.siteNav, so the two menus can never drift apart again.
 *
 * Bar: Home | About | Our Work (menu) | Impact (menu) | Contact | [Get involved]
 */
const workLinks = [
  { href: '/our-work/education', label: 'Education', swatch: 'edu' },
  { href: '/our-work/water-shelter', label: 'Water & Shelter', swatch: 'water' },
  { href: '/our-work/jobs', label: 'Local Jobs', swatch: 'jobs' },
  { href: '/businesses', label: 'Local businesses', swatch: 'jobs' },
];

const impactLinks = [
  { href: '/map', label: 'Impact map', key: 'map' },
  { href: '/accountability', label: 'Accountability', key: 'accountability' },
];

// Items in the desktop bar, in order. A "drop" opens a small menu of links.
const navItems = [
  { kind: 'link', key: 'home', href: '/', label: 'Home' },
  { kind: 'link', key: 'about', href: '/about', label: 'About' },
  { kind: 'drop', id: 'work', label: 'Our Work', href: '/our-work/education', keys: ['work', 'businesses'], links: workLinks },
  { kind: 'drop', id: 'impact', label: 'Impact', href: '/map', keys: ['map', 'accountability'], links: impactLinks },
  { kind: 'link', key: 'contact', href: '/contact', label: 'Contact' },
];

module.exports = {
  workLinks,
  impactLinks,
  navItems,
  ourWorkHref: '/our-work/education',
  giveLabel: 'Get involved',
  giveHref: '/get-involved',
};
