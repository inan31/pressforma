import * as React from 'npm:react@18.3.1'
import { BrandEmail, LINK_NOTE } from './layout.tsx'
export const MagicLinkEmail = ({ confirmationUrl }: { siteName?: string; confirmationUrl: string }) => (
  <BrandEmail preview="PressForma লগইন লিংক / Your sign-in link"
    bn={{ title: 'লগইন লিংক', lines: ['PressForma-তে ঢুকতে নিচের বাটনে চাপ দিন।'] }}
    en={{ title: 'Your sign-in link', lines: ['Use the button above to sign in to PressForma.'] }}
    button={{ bn: 'লগইন করুন', en: 'Sign in', url: confirmationUrl }} note={LINK_NOTE} />
)
export default MagicLinkEmail
