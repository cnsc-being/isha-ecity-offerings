# Miracle of Mind — 4×6 Photo Keepsake Maker

A static, mobile-friendly website for creating 4×6-inch Miracle of Mind photo keepsakes.

## Included files

```text
miracle-of-mind-photo-site/
├── index.html
├── README.md
└── assets/
    ├── miracle-of-mind-logo.webp
    └── miracle-of-mind-qr.webp
```

## Features

- Exact 4×6-inch print canvas:
  - Portrait: **1200 × 1800 px**
  - Landscape: **1800 × 1200 px**
- 300-DPI PNG metadata embedded in the downloaded image.
- Editable main message and date / occasion.
- Download PNG, phone sharing (where supported), and browser print.
- Mobile-friendly layout; photos are processed locally in the browser.

## Test locally

Keep the folder structure intact, then open `index.html` in a browser. For best testing, you can also serve the folder with a local static server.

## Host it free on GitHub Pages

1. Create a new GitHub repository, for example `miracle-of-mind-photo-maker`.
2. Upload **all three items**: `index.html`, `README.md`, and the `assets` folder.
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select the `main` branch and `/ (root)` folder, then click **Save**.
6. Wait for GitHub Pages to publish. Your site URL will appear in the Pages settings, usually:
   `https://YOUR-USERNAME.github.io/miracle-of-mind-photo-maker/`

## Printing notes

- Select **4×6 in / 10×15 cm** photo paper in the printer dialog.
- Choose **Actual size** or **100% scale**. Use **Borderless** only if the printer supports it.
- The generated PNG is 1200×1800 px (portrait) or 1800×1200 px (landscape), with 300-DPI PNG resolution metadata.
- Printer drivers sometimes apply their own margins or automatic cropping. Check the print preview before printing multiple copies.

## Updating the logo or QR code

Replace the corresponding file in `assets/` while keeping the exact filenames:
- `miracle-of-mind-logo.webp`
- `miracle-of-mind-qr.webp`

No build step or external service is required.
