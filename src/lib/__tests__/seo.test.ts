import { seoWarnings, isPublicRoute } from '../seo';
function same(a: unknown, b: unknown) { if (a !== b) throw new Error(`Expected ${b}, got ${a}`); }
same(seoWarnings('x'.repeat(45), 'y'.repeat(120)).length, 0);
same(seoWarnings('x'.repeat(61), 'y'.repeat(120)).length, 1);
same(seoWarnings('x'.repeat(45), 'y'.repeat(161)).length, 1);
same(isPublicRoute('/about'), true);
same(isPublicRoute('/orders'), false); // private pages never indexed
console.log('SEO rule tests passed');
same(isPublicRoute('/printing-cost-calculator'), true); // calculator intro pages are indexable
same(isPublicRoute('/job'), false); // the calculator itself stays private
