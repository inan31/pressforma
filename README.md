# PressForma

PressForma is a print-shop estimating, imposition layout, and quotation web application built for offset, packaging, digital roll, and colour laser printing businesses.

## Key Features

- **AI Smart Estimator (`/ai-estimator`):** Powered by **Firebase AI Logic Hybrid Inference** (`@firebase/ai` with `InferenceMode.PREFER_ON_DEVICE` on Chrome Gemini Nano and automatic cloud Gemini fallback). Parses natural-language and voice job descriptions into structured specs, while PressForma's deterministic engine calculates flat packaging dielines, sheet layouts, and press costs.
- **Offset Job & Packaging Costing (`/job`):**
  - Single Job & Packaging (sheet cutting, Sheetwise, Work-and-Turn, Work-and-Tumble / 2-Gripper)
  - Auto Layout & Manual Gang-Run imposition
  - Magazine / Book signatures (4, 8, 16, 32-page formas)
  - Diary / Notebook & Calendar layouts
  - Paper Cutting optimizer & Spine width calculator
- **Digital Roll & Colour Laser (`/job?mode=digital`, `/job?mode=laser`):** Square-foot roll nesting and short-run digital sheet/book costing.
- **Quotations & Cash Memo (`/quotation`):** Bilingual printable PDF quotations, saved calculations, and shop operations (Order Book, Staff Book, Notes, Quick Tasks).
- **Multi-language Interface:** English, Bangla, and international interface translations.

## Tech Stack

- React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui
- Firebase AI Logic (`firebase` / `@firebase/ai`) for Hybrid AI inference
- jsPDF for print-ready layout and quotation PDFs
- Cloud auth, database, and storage

## Local Development

```sh
npm install
npm run dev
```

Configure Firebase AI Logic environment variables (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`) or connect via `/ai-estimator`.
