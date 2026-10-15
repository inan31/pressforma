import { mediaDimensions, smallerBlob, isVideoPath } from '../mediaRules';
function eq(a: unknown, b: unknown) { if (a !== b) throw new Error(`Expected ${b}, got ${a}`); }
eq(mediaDimensions(4000, 2000).width, 1600);
eq(mediaDimensions(4000, 2000).height, 800);
eq(mediaDimensions(200, 100).width, 200); // never upscale originals
eq(smallerBlob(new Blob(['small']), new Blob(['larger-file'])).size, 5);
eq(smallerBlob(new Blob(['larger-file']), new Blob(['small'])).size, 5);
eq(isVideoPath('owner/folder/clip.mp4'), true);
eq(isVideoPath('owner/folder/photo.jpg'), false);
console.log('Media preparation rules pass');import { shouldSkipPhoto, pickPhoto } from '../mediaRules';
const KB = 1024;
eq(shouldSkipPhoto(90 * KB), true); // 90KB stays untouched
eq(shouldSkipPhoto(151 * KB), false);
eq(pickPhoto({ size: 2000 * KB }, [{ size: 400 * KB }, { size: 280 * KB }, { size: 200 * KB }]).size, 280 * KB);
eq(pickPhoto({ size: 200 * KB }, [{ size: 14 * KB }]).size, 200 * KB); // never below 150KB
console.log('Photo floor rules pass');
