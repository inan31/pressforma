import * as React from 'npm:react@18.3.1'
import { BrandEmail, LINK_NOTE } from './layout.tsx'
export const InviteEmail = ({ confirmationUrl }: { siteName?: string; siteUrl?: string; confirmationUrl: string }) => (
  <BrandEmail preview="PressForma-তে আমন্ত্রণ / You are invited"
    bn={{ title: 'PressForma-তে আমন্ত্রণ', lines: ['আপনাকে PressForma ব্যবহারের আমন্ত্রণ জানানো হয়েছে। অ্যাকাউন্ট চালু করতে নিচের বাটনে চাপ দিন।'] }}
    en={{ title: 'You are invited to PressForma', lines: ['You have been invited to join PressForma. Use the button above to accept and set up your account.'] }}
    button={{ bn: 'আমন্ত্রণ গ্রহণ করুন', en: 'Accept invitation', url: confirmationUrl }} note={LINK_NOTE} />
)
export default InviteEmail
