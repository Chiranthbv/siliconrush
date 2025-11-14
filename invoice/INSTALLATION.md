# Invoice Processing System Setup Guide

## 🚀 Quick Start

### Prerequisites
- Node.js 14+ installed
- npm or yarn package manager
- OpenAI API key (for AI Vision features)

### Installation

1. **Clone/Extract the project**
   ```bash
   cd invoice
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   # Copy the example file
   cp .env.example .env
   
   # Edit .env and add your OpenAI API key
   # OPENAI_API_KEY=sk-...your-key-here...
   ```

4. **Start the server**
   ```bash
   npm start
   ```

5. **Access the application**
   - Open your browser and navigate to `http://localhost:3000`

---

## 📋 System Overview

### Architecture

```
┌─────────────────────────────────────────────────────┐
│              FRONTEND (Browser)                      │
│  - Image Upload / Camera Capture                    │
│  - Real-time Preview                               │
│  - Results Display & Export                         │
└──────────────────┬──────────────────────────────────┘
                   │ HTTP/REST
┌──────────────────▼──────────────────────────────────┐
│           EXPRESS SERVER (Node.js)                   │
├─────────────────────────────────────────────────────┤
│  /api/process-invoice  ─┐                           │
│                         │                           │
└──────────────────┬──────▼──────────────────────────┘
                   │
        ┌──────────┴──────────┐
        │                     │
┌───────▼────────┐   ┌────────▼─────────┐
│ IMAGE PIPELINE │   │  PDF EXTRACTION  │
├────────────────┤   ├──────────────────┤
│ - Upload       │   │ - PDF Parse      │
│ - Preprocess   │   │ - Text Extract   │
│ - Enhancement  │   └──────────────────┘
└────────┬────────┘
         │
   ┌─────┴─────────────────┬──────────────┐
   │                       │              │
   v                       v              v
TESSERACT.JS          GPT-4o VISION   RESULTS MERGER
(OCR Extraction)      (AI Analysis)   (Combine Results)
   │                       │              │
   └───────────┬───────────┘──────────────┘
               │
        ┌──────▼───────┐
        │ JSON OUTPUT  │
        │ - Vendor     │
        │ - Invoice #  │
        │ - Total      │
        │ - Items      │
        │ - Metadata   │
        └──────────────┘
```

### Processing Workflow

1. **Image Upload/Capture**
   - User uploads image or captures via camera
   - File type validation (PNG, JPG, HEIC, PDF)

2. **Image Preprocessing** (`imagePreprocessor.js`)
   - Grayscale conversion
   - Contrast normalization
   - Edge sharpening
   - Brightness adjustment
   - Denoise/morphological operations
   - Optimal resizing

3. **Parallel Extraction** (Parallel processing)
   - **Path A: Tesseract.js OCR** (`ocrExtractor.js`)
     - Optimized PSM mode for document segmentation
     - Preserve interword spaces
     - Extract with confidence scores
   
   - **Path B: GPT-4o Vision** (`aiVisionExtractor.js`)
     - Direct image analysis
     - Advanced handwriting recognition
     - Contextual understanding

4. **Results Merging** (`resultsMerger.js`)
   - Compare OCR vs AI results
   - Merge for completeness
   - Resolve conflicts intelligently
   - Generate extraction metadata

5. **Structured Data Extraction**
   - Parse merged text using GPT-4
   - Extract structured fields:
     - Vendor, Invoice #, Date
     - Line items with quantities and prices
     - Totals and tax information
     - Customer and vendor details

6. **Display & Export**
   - Real-time dashboard display
   - Export to PDF, PNG, JPG
   - Copy extracted text
   - View raw extraction results

---

## 🔧 Configuration

### Environment Variables (`.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `OPENAI_API_KEY` | - | **Required** for AI Vision features |
| `PORT` | 3000 | Server port |
| `NODE_ENV` | development | Environment mode |
| `MAX_FILE_SIZE` | 10485760 | Max file size (10MB) |
| `OCR_LANG` | eng | Tesseract language |
| `OCR_PSM_MODE` | 1 | Page Segmentation Mode |
| `IMAGE_BRIGHTNESS` | 1.1 | Brightness adjustment |
| `IMAGE_CONTRAST` | 1.2 | Contrast adjustment |
| `USE_GPT4_VISION` | true | Enable GPT-4o Vision |
| `MERGE_OCR_AND_AI` | true | Merge results |

### OCR PSM Modes

- `0` - Orientation and script detection only
- `1` - **Automatic page segmentation with OSD** (Recommended)
- `3` - Fully automatic page segmentation
- `6` - Uniform block of text

### OpenAI API Key Setup

1. Go to [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create or copy your API key
3. Add to `.env` file:
   ```
   OPENAI_API_KEY=sk-...your-key-here...
   ```

---

## 📦 Dependencies

### Core
- **Express.js** - Web framework
- **multer** - File upload handling
- **CORS** - Cross-origin requests
- **dotenv** - Environment variables

### Processing
- **tesseract.js** - OCR engine
- **OpenAI** - GPT-4o Vision API
- **sharp** - Image preprocessing
- **pdf-parse** - PDF extraction
- **heic-convert** - HEIC image conversion

### Development
- **nodemon** - Auto-reload on changes

---

## 🎯 Features

### Image Processing
✅ Automatic image enhancement for OCR
✅ Support for multiple formats (PNG, JPG, HEIC, PDF)
✅ Grayscale conversion for better text recognition
✅ Contrast and brightness optimization
✅ Edge sharpening for text clarity
✅ Denoise capabilities

### Text Extraction
✅ Tesseract.js OCR with optimized settings
✅ GPT-4o Vision for advanced analysis
✅ Parallel extraction (both methods simultaneously)
✅ Result merging for maximum accuracy
✅ Fallback mechanisms if one method fails

### Structured Data Extraction
✅ Vendor/Company name detection
✅ Invoice number and date extraction
✅ Line item extraction (quantity, price, amount)
✅ Tax and total calculation
✅ GST/GSTIN detection
✅ Customer and vendor information
✅ Payment method and due date extraction

### Export Formats
✅ PDF export with formatted results
✅ PNG export of extracted data
✅ JPG export of results
✅ JSON structured data
✅ Raw text copy to clipboard

### User Interface
✅ Drag-and-drop upload
✅ Camera capture capability
✅ Real-time processing feedback
✅ Beautiful, responsive design
✅ Results display with summary
✅ Export functionality

---

## 🚦 API Endpoints

### Process Invoice
```http
POST /api/process-invoice
Content-Type: multipart/form-data

Parameters:
  - file: Image or PDF file

Response:
{
  "success": true,
  "data": {
    "vendor": "Company Name",
    "invoiceNumber": "INV-001",
    "date": "2024-01-15",
    "items": [
      {
        "description": "Item 1",
        "quantity": 2,
        "unitPrice": 100,
        "amount": 200
      }
    ],
    "subtotal": 1000,
    "tax": 180,
    "taxRate": 18,
    "total": 1180,
    "currency": "INR",
    "vendorInfo": { ... },
    "customerInfo": { ... },
    "rawText": "Full extracted text..."
  }
}
```

---

## 🔍 Extraction Quality Tips

### For Best Results:

1. **Image Quality**
   - Use clear, well-lit photos
   - Ensure text is legible (at least 12pt)
   - Minimize shadows and glare
   - Keep invoice flat and in focus

2. **Document Type**
   - Works best with invoices, receipts, bills
   - Supports both printed and handwritten documents
   - Can process tables and structured layouts

3. **File Format**
   - PNG: Best quality, no compression loss
   - JPG: Good balance of quality and size
   - HEIC: Supported with automatic conversion
   - PDF: For document files

4. **Accuracy Optimization**
   - System uses both OCR and AI Vision
   - Results are merged for maximum accuracy
   - Confidence scores indicate extraction quality

---

## 📊 Troubleshooting

### Issue: API Key Error
```
Error: OPENAI_API_KEY not configured
```
**Solution:** Add your OpenAI API key to `.env` file

### Issue: Tesseract Worker Error
```
Error: Tesseract worker failed
```
**Solution:** Ensure tesseract.js is properly installed
```bash
npm install tesseract.js --save
```

### Issue: File Upload Fails
```
Error: File size exceeds 10MB limit
```
**Solution:** Use smaller images or reduce file size

### Issue: No Text Extracted
- Check image clarity and brightness
- Try uploading a different format
- Ensure text is readable (minimum 12pt)

### Issue: Incorrect Data Extraction
- Multiple extractions can improve accuracy
- Try rotating the image
- Enhance contrast in the original image

---

## 🔐 Security Notes

- File uploads are validated (type and size)
- Uploaded files are deleted after processing
- API keys should never be committed to version control
- Use `.env.example` as template, never commit `.env`

---

## 📈 Performance

### Typical Processing Times
- Image upload: < 1 second
- Preprocessing: 2-3 seconds
- OCR extraction: 10-15 seconds
- AI Vision: 3-5 seconds
- Merging: < 1 second
- Structured extraction: 2-3 seconds

**Total typical time: 20-30 seconds** (depends on image size and quality)

---

## 🐛 Debug Mode

To enable verbose logging:
```bash
DEBUG=* npm start
```

Check browser console for client-side logs
Check terminal for server-side logs

---

## 📞 Support

For issues or questions:
1. Check the troubleshooting section
2. Review console logs for errors
3. Verify `.env` configuration
4. Ensure all dependencies are installed

---

## 📄 License

MIT License - See LICENSE file for details
