import * as React from 'npm:react@18.3.1'
import { BrandEmail } from './layout.tsx'
export const ReauthenticationEmail = ({ token }: { token: string }) => (
  <BrandEmail preview="PressForma নিরাপত্তা কোড / Your verification code"
    bn={{ title: 'নিরাপত্তা কোড', lines: ['নিচের কোডটি দিয়ে আপনার পরিচয় নিশ্চিত করুন।'] }}
    en={{ title: 'Your verification code', lines: ['Use the code above to confirm your identity.'] }}
    code={token}
    note={{ bn: 'কোডটি অল্প সময় কাজ করবে। কাউকে এই কোড জানাবেন না।', en: 'This code expires shortly. Never share it with anyone.' }} />
)
export default ReauthenticationEmail
