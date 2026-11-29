/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Hr, Html, Img, Preview, Section, Text } from 'npm:@react-email/components@0.0.22'

const GREEN = '#06402B', AMBER = '#F59E0B'
export const LOGO = 'https://pressforma.online/android-chrome-192x192.png'

interface Props {
  preview: string
  title: string
  lines: string[]
  button?: { label: string; url: string }
  code?: string
  note: string
}

export const BrandEmail = ({ preview, title, lines, button, code, note }: Props) => (
  <Html lang="en" dir="ltr">
    <Head>
      <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700&display=swap" rel="stylesheet" />
    </Head>
    <Preview>{preview}</Preview>
    <Body style={{ backgroundColor: '#ffffff', fontFamily: "'Hind Siliguri',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif", margin: 0, padding: '24px 12px' }}>
      <Container style={{ maxWidth: '560px', margin: '0 auto', border: '1px solid #e5e7eb', borderRadius: '16px', overflow: 'hidden', backgroundColor: '#ffffff' }}>
        <Section style={{ backgroundColor: GREEN, padding: '26px 24px', textAlign: 'center' as const }}>
          <Img src={LOGO} width="58" height="58" alt="PressForma" style={{ margin: '0 auto', borderRadius: '50%', backgroundColor: '#ffffff', padding: '2px' }} />
          <Text style={{ color: '#ffffff', fontSize: '22px', fontWeight: 700, letterSpacing: '-0.01em', margin: '10px 0 0' }}>
            Press<span style={{ color: AMBER }}>Forma</span>
          </Text>
          <Text style={{ color: '#d1fae5', fontSize: '12px', margin: '4px 0 0' }}>
            Print Costing, Layout &amp; Quotation Software
          </Text>
        </Section>
        <Section style={{ padding: '28px 30px' }}>
          <Text style={h}>{title}</Text>
          {lines.map((l, i) => <Text key={i} style={t}>{l}</Text>)}
          {code ? <Text style={codeS}>{code}</Text> : null}
          {button ? <Section style={{ textAlign: 'center' as const, margin: '24px 0' }}>
            <Button href={button.url} style={btn}>{button.label}</Button>
          </Section> : null}
          <Hr style={{ borderColor: '#e5e7eb', margin: '22px 0 16px' }} />
          <Text style={small}>{note}</Text>
        </Section>
        <Section style={{ backgroundColor: '#f9fafb', borderTop: '1px solid #f3f4f6', padding: '16px 20px', textAlign: 'center' as const }}>
          <Text style={{ ...small, margin: 0 }}>PressForma · pressforma.online · Dhanmondi 32, Dhaka, Bangladesh</Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

const h = { fontSize: '21px', fontWeight: 700 as const, color: GREEN, margin: '0 0 12px', lineHeight: '1.3' }
const t = { fontSize: '15px', color: '#374151', lineHeight: '1.65', margin: '0 0 12px' }
const small = { fontSize: '12px', color: '#6b7280', lineHeight: '1.5', margin: '8px 0 0' }
const btn = { backgroundColor: AMBER, color: '#111827', fontSize: '15px', fontWeight: 700 as const, borderRadius: '10px', padding: '14px 28px', textDecoration: 'none', display: 'inline-block' }
const codeS = { fontSize: '30px', letterSpacing: '6px', fontWeight: 700 as const, color: GREEN, textAlign: 'center' as const, backgroundColor: '#f0fdf4', borderRadius: '10px', padding: '12px', margin: '16px 0' }

export const LINK_NOTE =
  'For your security, this link expires shortly (usually within 1 hour) and can be used only once. If you did not request this email, you can safely ignore it.'
