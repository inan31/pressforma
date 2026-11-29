import * as React from 'npm:react@18.3.1'
import { BrandEmail, LINK_NOTE } from './layout.tsx'
export const MagicLinkEmail = ({ confirmationUrl }: { siteName?: string; confirmationUrl: string }) => (
  <BrandEmail
    preview="Your PressForma sign-in link"
    title="Sign in to PressForma"
    lines={['Click the button below to sign in to your PressForma account.']}
    button={{ label: 'Sign In', url: confirmationUrl }}
    note={LINK_NOTE}
  />
)
export default MagicLinkEmail
