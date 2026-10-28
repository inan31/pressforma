import * as React from 'npm:react@18.3.1'
import { BrandEmail, LINK_NOTE } from './layout.tsx'
export const EmailChangeEmail = ({ oldEmail, newEmail, confirmationUrl }: { siteName?: string; oldEmail: string; email?: string; newEmail: string; confirmationUrl: string }) => (
  <BrandEmail preview="PressForma ইমেইল বদল নিশ্চিত করুন / Confirm email change"
    bn={{ title: 'ইমেইল বদল নিশ্চিত করুন', lines: [`আপনার অ্যাকাউন্টের ইমেইল ${oldEmail} থেকে ${newEmail} করার অনুরোধ এসেছে। নিশ্চিত করতে নিচের বাটনে চাপ দিন।`] }}
    en={{ title: 'Confirm your email change', lines: [`A request was made to change your account email from ${oldEmail} to ${newEmail}. Please confirm using the button above.`] }}
    button={{ bn: 'বদল নিশ্চিত করুন', en: 'Confirm change', url: confirmationUrl }}
    note={{ bn: LINK_NOTE.bn + ' আপনি না চাইলে দ্রুত পাসওয়ার্ড বদলে নিন।', en: LINK_NOTE.en + ' If this was not you, please change your password right away.' }} />
)
export default EmailChangeEmail
