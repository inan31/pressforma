import * as React from 'npm:react@18.3.1'
import { BrandEmail, LINK_NOTE } from './layout.tsx'
export const InviteEmail = ({ confirmationUrl }: { siteName?: string; siteUrl?: string; confirmationUrl: string }) => (
  <BrandEmail
    preview="You are invited to join PressForma"
    title="You are invited to PressForma"
    lines={['You have been invited to join PressForma. Click the button below to accept your invitation and set up your account.']}
    button={{ label: 'Accept Invitation', url: confirmationUrl }}
    note={LINK_NOTE}
  />
)
export default InviteEmail
