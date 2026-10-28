function same(a: unknown, b: unknown, n: string) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${n}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); console.log('pass', n); }
import { joinNotes, splitNotes } from '../writtenNotes';
same(splitNotes('পুরোনো বিবরণ\nদ্বিতীয় লাইন'), ['পুরোনো বিবরণ\nদ্বিতীয় লাইন'], 'old single description stays one note');
same(splitNotes(joinNotes(['এক', 'দুই\nলাইন', 'তিন'])), ['এক', 'দুই\nলাইন', 'তিন'], 'several notes round-trip');
same(splitNotes(''), [], 'empty has no notes');
