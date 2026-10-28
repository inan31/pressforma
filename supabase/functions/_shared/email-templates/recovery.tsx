import * as React from 'npm:react@18.3.1'
import { BrandEmail, LINK_NOTE } from './layout.tsx'
export const RecoveryEmail = ({ confirmationUrl }: { siteName?: string; confirmationUrl: string }) => (
  <BrandEmail preview="PressForma পাসওয়ার্ড রিসেট / Reset your password"
    bn={{ title: 'পাসওয়ার্ড রিসেট করুন', lines: ['আপনার PressForma অ্যাকাউন্টের পাসওয়ার্ড বদলানোর অনুরোধ পেয়েছি। নতুন পাসওয়ার্ড দিতে নিচের বাটনে চাপ দিন।'] }}
    en={{ title: 'Reset your password', lines: ['We received a request to reset the password for your PressForma account. Use the button above to set a new password.'] }}
    button={{ bn: 'নতুন পাসওয়ার্ড দিন', en: 'Reset password', url: confirmationUrl }}
    note={{ bn: LINK_NOTE.bn + ' আপনার বর্তমান পাসওয়ার্ড অপরিবর্তিত থাকবে।', en: LINK_NOTE.en + ' Your current password will remain unchanged.' }} />
)
export default RecoveryEmail
