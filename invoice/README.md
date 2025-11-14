# AI Invoice Processor

An intelligent web application that uses AI to extract and process data from invoices and bills. Upload images (PNG, JPG, HEIC) or PDF files, and get accurately extracted invoice data displayed in a user-friendly format with amounts in Indian Rupees.

## Features

- 📄 **Multi-format Support**: Upload PNG, JPG, HEIC, and PDF files
- 🤖 **AI-Powered Processing**: Uses OpenAI GPT-4 Vision API for accurate text extraction and data structuring
- ✍️ **Handwritten Text Support**: Advanced AI Vision model can read handwritten invoices and notes
- 🖼️ **Image Enhancement**: Automatic image preprocessing (contrast, brightness, sharpening) for better OCR results
- 🔄 **Dual Processing**: Combines OCR and AI Vision for maximum accuracy
- 💰 **Indian Rupees**: All amounts displayed in ₹ (INR)
- 📊 **Structured Data**: Extracts invoice number, date, items, taxes, totals, vendor info, GST details
- 📤 **Export Options**: Export processed invoices as PDF, PNG, or JPG
- 🎨 **Modern UI**: Beautiful, responsive design with drag-and-drop file upload
- ⚡ **Fast Processing**: Efficient OCR and AI processing pipeline

## Prerequisites

- Node.js (v14 or higher)
- nodejs or yarn
- OpenAI API key (for AI processing)

## Installation

1. Clone the repository or navigate to the project directory:
```bash
cd invoice
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory:
```bash
cp .env.example .env
```

4. Add your OpenAI API key to the `.env` file:
```
OPENAI_API_KEY=your_openai_api_key_here
```

## Usage

1. Start the server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

2. Open your browser and navigate to:
```
http://localhost:3000
```

3. Upload an invoice or bill:
   - Click "Choose File" or drag and drop a file
   - Supported formats: PNG, JPG, HEIC, PDF
   - Wait for AI processing (usually 10-30 seconds)

4. View processed data:
   - Invoice details are displayed in a formatted card
   - All amounts are shown in Indian Rupees (₹)
   - Items, taxes, and totals are clearly displayed

5. Export the invoice:
   - Click "Export PDF" to download as PDF
   - Click "Export PNG" to download as PNG image
   - Click "Export JPG" to download as JPG image

## How It Works

1. **File Upload**: User uploads an invoice file (image or PDF)
2. **Text Extraction**: 
   - **PDFs**: Text is extracted directly from PDF
   - **Images**: 
     - **AI-Powered Extraction**: Uses OpenAI GPT-4 Vision API for direct text extraction (especially effective for handwritten text)
     - **OCR Enhancement**: Images are preprocessed (grayscale, contrast enhancement, sharpening) before OCR
     - **Dual Processing**: Both OCR (Tesseract.js) and AI Vision run in parallel for maximum accuracy
     - **Smart Combination**: AI Vision results are preferred, with OCR as backup and for additional text
   - **HEIC**: Converted to PNG first, then processed
3. **AI Processing**: 
   - OpenAI GPT-4 Vision analyzes the image directly for structured data extraction
   - Handles handwritten invoices, calculations, and complex layouts
   - Extracts invoice details, line items, totals, and vendor information
4. **Data Display**: Structured invoice data is displayed in a user-friendly format with HTML tables
5. **Export**: Users can export the processed invoice in multiple formats (PDF, PNG, JPG)

## API Endpoints

### POST `/api/process-invoice`
Process an uploaded invoice file.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body: `file` (file upload)

**Response:**
```json
{
  "success": true,
  "data": {
    "vendor": "Company Name",
    "invoiceNumber": "INV-001",
    "date": "2024-01-15",
    "items": [...],
    "subtotal": 1000.00,
    "tax": 180.00,
    "total": 1180.00,
    "currency": "INR",
    ...
  }
}
```

## Project Structure

```
invoice/
├── backend/
│   └── invoiceProcessor.js    # AI processing logic
├── frontend/
│   ├── index.html             # Main HTML file
│   ├── styles.css             # Styles
│   └── script.js              # Client-side JavaScript
├── uploads/                   # Temporary file uploads (gitignored)
├── server.js                  # Express server
├── package.json               # Dependencies
├── .env                       # Environment variables (create this)
└── README.md                  # This file
```

## Configuration

### OpenAI API Key
Get your API key from [OpenAI Platform](https://platform.openai.com/api-keys) and add it to `.env` file.

### Port Configuration
Change the server port by modifying `PORT` in `.env` file (default: 3000).

## Troubleshooting

### "No text could be extracted"
- Ensure the image/PDF is clear and readable
- Check if the file is corrupted
- Try a different file format

### "Failed to process invoice"
- Check if OpenAI API key is correctly set in `.env`
- Verify your API key has sufficient credits
- Check server logs for detailed error messages

### HEIC files not working
- Ensure `heic-convert` package is installed
- HEIC conversion requires additional system dependencies on some platforms

## Technologies Used

- **Backend**: Node.js, Express.js
- **AI/ML**: OpenAI GPT-3.5/GPT-4, Tesseract.js (OCR)
- **File Processing**: Multer, pdf-parse, sharp, heic-convert
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Export**: html2canvas, jsPDF

## License

MIT

## Contributing

Feel free to submit issues and enhancement requests!

## Support

For issues and questions, please open an issue on the repository.

