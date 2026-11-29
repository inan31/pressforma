import * as React from 'npm:react@18.3.1'
import { BrandEmail, LINK_NOTE } from './layout.tsx'
export const EmailChangeEmail = ({ oldEmail, newEmail, confirmationUrl }: { siteName?: string; oldEmail: string; email?: string; newEmail: string; confirmationUrl: string }) => (
  <BrandEmail
    preview="Confirm your PressForma email change"
    title="Confirm your email change"
    lines={[`A request was made to change your PressForma account email from ${oldEmail} to ${newEmail}. Click the button below to confirm.`]}
    button={{ label: 'Confirm Email Change', url: confirmationUrl }}
    note={`${LINK_NOTE} If you did not request this change, please update your password right away.`}
  />
)
export default EmailChangeEmail
