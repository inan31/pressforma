import { seoWarnings, isPublicRoute, PUBLIC_PAGES, SEO_PAGES, seoWithinLimits } from '../seo';
import { loginDestination } from '../accessNavigation';
function same(a: unknown, b: unknown) { if (a !== b) throw new Error(`Expected ${b}, got ${a}`); }
same(seoWarnings('x'.repeat(45), 'y'.repeat(120)).length, 0);
same(seoWarnings('x'.repeat(61), 'y'.repeat(120)).length, 1);
same(seoWarnings('x'.repeat(45), 'y'.repeat(161)).length, 1);
same(isPublicRoute('/about'), true);
same(isPublicRoute('/orders'), false); // private pages never indexed
same(isPublicRoute('/printing-cost-calculator'), false); // all tool URLs require login
same(isPublicRoute('/job'), false); // the calculator itself stays private
same(PUBLIC_PAGES.length, 5);
for (const path of ['/', '/about', '/faq', '/terms-privacy', '/contact']) same(isPublicRoute(path), true);

same(isPublicRoute('/refund-policy'), false); // old URL redirects to combined policy
for (const page of SEO_PAGES.filter(p => !PUBLIC_PAGES.includes(p))) same(isPublicRoute(page.route), false);
same(isPublicRoute('/admin'), false); // admin never public
same(isPublicRoute('/our-customers'), false);
same(seoWithinLimits('x'.repeat(60), 'y'.repeat(160)), true);
same(seoWithinLimits('x'.repeat(61), 'y'.repeat(160)), false);
same(seoWithinLimits('x'.repeat(60), 'y'.repeat(161)), false);
for (const page of SEO_PAGES) same(seoWithinLimits(page.title, page.description), true);
same(loginDestination('/job?mode=digital'), '/');
same(loginDestination(undefined), '/');
same(loginDestination('//example.com'), '/');
same(loginDestination('/\\example.com'), '/');
console.log('SEO and login rule tests passed');
