# Setup Guide

## Quick Start

1. **Install Node.js** (v14 or higher)
   - Download from [nodejs.org](https://nodejs.org/)

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Set up Environment Variables**
   - Create a `.env` file in the root directory
   - Add your OpenAI API key:
   ```
   OPENAI_API_KEY=your_openai_api_key_here
   PORT=3000
   ```

4. **Get OpenAI API Key**
   - Sign up at [OpenAI Platform](https://platform.openai.com/)
   - Go to [API Keys](https://platform.openai.com/api-keys)
   - Create a new API key
   - Copy the key to your `.env` file

5. **Start the Server**
   ```bash
   npm start
   ```
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

6. **Open in Browser**
   - Navigate to `http://localhost:3000`
   - Upload an invoice or bill
   - Wait for AI processing
   - View and export the processed data

## System Requirements

- Node.js v14 or higher
- nodejs or yarn
- OpenAI API key (for AI processing)
- At least 2GB RAM (for OCR processing)

## Optional: HEIC Support

HEIC file support requires additional system dependencies:

### Windows
- Install [ImageMagick](https://imagemagick.org/script/download.php)
- Or use Windows Subsystem for Linux (WSL)

### macOS
- HEIC support is built-in
- No additional setup needed

### Linux
```bash
sudo apt-get update
sudo apt-get install libheif-dev
```

## Troubleshooting

### "Cannot find module" errors
- Run `npm install` again
- Delete `node_modules` and `package-lock.json`, then run `npm install`

### HEIC files not working
- Install system dependencies (see above)
- Try converting HEIC to PNG/JPG first

### OpenAI API errors
- Check your API key is correct
- Verify you have API credits
- Check API rate limits

### OCR not working
- Ensure images are clear and readable
- Try higher resolution images
- Check file is not corrupted

## Features

✅ Multi-format support (PNG, JPG, HEIC, PDF)
✅ AI-powered data extraction
✅ Indian Rupees (INR) currency display
✅ Export to PDF, PNG, JPG
✅ Modern, responsive UI
✅ Drag-and-drop file upload

## Support

For issues and questions, please check the README.md file or open an issue on the repository.

