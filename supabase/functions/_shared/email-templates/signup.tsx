import * as React from 'npm:react@18.3.1'
import { BrandEmail, LINK_NOTE } from './layout.tsx'
export const SignupEmail = ({ recipient, confirmationUrl }: { siteName?: string; siteUrl?: string; recipient: string; confirmationUrl: string }) => (
  <BrandEmail preview="আপনার PressForma ইমেইল যাচাই করুন / Verify your email"
    bn={{ title: 'PressForma-তে স্বাগতম', lines: [`আপনার অ্যাকাউন্ট (${recipient}) চালু করতে নিচের বাটনে চাপ দিয়ে ইমেইল যাচাই করুন।`] }}
    en={{ title: 'Welcome to PressForma', lines: [`Please confirm your email address (${recipient}) to activate your account.`] }}
    button={{ bn: 'ইমেইল যাচাই করুন', en: 'Verify email', url: confirmationUrl }} note={LINK_NOTE} />
)
export default SignupEmail
