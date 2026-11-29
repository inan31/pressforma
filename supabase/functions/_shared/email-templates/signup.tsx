import * as React from 'npm:react@18.3.1'
import { BrandEmail, LINK_NOTE } from './layout.tsx'
export const SignupEmail = ({ recipient, confirmationUrl }: { siteName?: string; siteUrl?: string; recipient: string; confirmationUrl: string }) => (
  <BrandEmail
    preview="Verify your email to activate your PressForma account"
    title="Welcome to PressForma"
    lines={[
      `Thank you for creating an account with ${recipient}.`,
      'Click the button below to verify your email address and activate your free trial right away.',
    ]}
    button={{ label: 'Verify Email Address', url: confirmationUrl }}
    note={LINK_NOTE}
  />
)
export default SignupEmail
