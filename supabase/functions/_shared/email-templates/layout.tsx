/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Hr, Html, Img, Preview, Section, Text } from 'npm:@react-email/components@0.0.22'

const GREEN = '#06402B', AMBER = '#F59E0B'
export const LOGO = 'https://pressforma.online/android-chrome-192x192.png'

interface Block { title: string; lines: string[] }
interface Props { preview: string; bn: Block; en: Block; button?: { bn: string; en: string; url: string }; code?: string; note: { bn: string; en: string } }

export const BrandEmail = ({ preview, bn, en, button, code, note }: Props) => (
  <Html lang="bn" dir="ltr">
    <Head>
      <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700&family=Noto+Sans+Bengali:wght@400;700&display=swap" rel="stylesheet" />
    </Head>
    <Preview>{preview}</Preview>
    <Body style={{ backgroundColor: '#ffffff', fontFamily: "'Hind Siliguri','Noto Sans Bengali','Nirmala UI','Vrinda',Arial,sans-serif", margin: 0 }}>
      <Container style={{ maxWidth: '560px', margin: '0 auto', border: '1px solid #e5e7eb', borderRadius: '14px', overflow: 'hidden' }}>
        <Section style={{ backgroundColor: GREEN, padding: '22px', textAlign: 'center' as const }}>
          <Img src={LOGO} width="56" height="56" alt="PressForma" style={{ margin: '0 auto', borderRadius: '50%', backgroundColor: '#ffffff' }} />
          <Text style={{ color: '#ffffff', fontSize: '20px', fontWeight: 700, margin: '10px 0 0' }}>PressForma</Text>
        </Section>
        <Section style={{ padding: '26px 28px' }}>
          <Text style={h}>{bn.title}</Text>
          {bn.lines.map((l, i) => <Text key={i} style={t}>{l}</Text>)}
          {code ? <Text style={codeS}>{code}</Text> : null}
          {button ? <Section style={{ textAlign: 'center' as const, margin: '22px 0' }}>
            <Button href={button.url} style={btn}>{button.bn} / {button.en}</Button>
          </Section> : null}
          <Hr style={{ borderColor: '#e5e7eb', margin: '22px 0' }} />
          <Text style={h}>{en.title}</Text>
          {en.lines.map((l, i) => <Text key={i} style={t}>{l}</Text>)}
          <Text style={small}>{note.bn}</Text>
          <Text style={small}>{note.en}</Text>
        </Section>
        <Section style={{ backgroundColor: '#f3f4f6', padding: '14px', textAlign: 'center' as const }}>
          <Text style={{ ...small, margin: 0 }}>PressForma · pressforma.online · Dhanmondi 32, Dhaka, Bangladesh</Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

const h = { fontSize: '19px', fontWeight: 700 as const, color: GREEN, margin: '0 0 10px' }
const t = { fontSize: '15px', color: '#374151', lineHeight: '1.6', margin: '0 0 10px' }
const small = { fontSize: '12px', color: '#6b7280', lineHeight: '1.5', margin: '8px 0 0' }
const btn = { backgroundColor: AMBER, color: '#1f2937', fontSize: '15px', fontWeight: 700 as const, borderRadius: '10px', padding: '13px 22px', textDecoration: 'none' }
const codeS = { fontSize: '30px', letterSpacing: '6px', fontWeight: 700 as const, color: GREEN, textAlign: 'center' as const, backgroundColor: '#f0fdf4', borderRadius: '10px', padding: '12px', margin: '16px 0' }

export const LINK_NOTE = {
  bn: 'নিরাপত্তার জন্য এই লিংক অল্প সময় (সাধারণত ১ ঘণ্টা) কাজ করবে এবং একবারই ব্যবহার করা যাবে। আপনি এই অনুরোধ না করে থাকলে মেইলটি উপেক্ষা করুন।',
  en: 'For your security, this link expires shortly (usually within 1 hour) and can be used only once. If you did not request this, you can safely ignore this email.',
}
