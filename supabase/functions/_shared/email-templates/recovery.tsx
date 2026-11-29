import * as React from 'npm:react@18.3.1'
import { BrandEmail, LINK_NOTE } from './layout.tsx'
export const RecoveryEmail = ({ confirmationUrl }: { siteName?: string; confirmationUrl: string }) => (
  <BrandEmail
    preview="Reset your PressForma password"
    title="Reset your password"
    lines={['We received a request to reset the password for your PressForma account. Click the button below to choose a new password.']}
    button={{ label: 'Reset Password', url: confirmationUrl }}
    note={`${LINK_NOTE} Your current password will remain unchanged if you ignore this message.`}
  />
)
export default RecoveryEmail
