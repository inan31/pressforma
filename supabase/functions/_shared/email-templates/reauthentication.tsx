import * as React from 'npm:react@18.3.1'
import { BrandEmail } from './layout.tsx'
export const ReauthenticationEmail = ({ token }: { token: string }) => (
  <BrandEmail
    preview="Your PressForma verification code"
    title="Your verification code"
    lines={['Enter the code below to confirm your identity on PressForma.']}
    code={token}
    note="This code expires shortly. Never share it with anyone."
  />
)
export default ReauthenticationEmail
