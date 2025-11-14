# Architecture & Technical Documentation

## System Architecture

### Modular Design

The system is built with modular components that work together:

```
┌─────────────────────────────────────────────────────────┐
│                  invoiceProcessor.js                    │
│              (Main Orchestration Module)                │
└────────────┬────────────────┬────────────────┬──────────┘
             │                │                │
    ┌────────▼────────┐ ┌─────▼──────────┐  ┌─▼────────────┐
    │ Image Pipeline  │ │ PDF Extraction │  │  File Type   │
    │                 │ │                │  │  Handling    │
    │ - HEIC Convert  │ │ - pdf-parse    │  │              │
    │ - Format Check  │ │ - Text Extract │  │ - HEIC/HEIF  │
    └────────┬────────┘ └────────────────┘  │ - JPG/PNG    │
             │                              │ - PDF        │
             └──────────────┬────────────────┴──────────────┘
                            │
                    ┌───────▼──────────────┐
                    │  imagePreprocessor   │
                    │    (Image Enhance)   │
                    │                      │
                    │  - Greyscale         │
                    │  - Normalize         │
                    │  - Sharpen           │
                    │  - Denoise           │
                    │  - Resize            │
                    │  - Binary Convert    │
                    └───────┬──────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
    ┌───▼──────────┐   ┌────▼────────┐   ┌─────▼──────────┐
    │ ocrExtractor │   │aiVisionExtra-│   │ resultsMerger  │
    │ (Tesseract)  │   │  tor (GPT-4o)│   │   (Combine)    │
    │              │   │              │   │                │
    │ - Extract    │   │ - Extract    │   │ - Compare      │
    │ - Confidence │   │ - Structured │   │ - Merge        │
    │ - Regions    │   │ - Quality    │   │ - Resolve      │
    │ - Languages  │   │   Analysis   │   │ - Report       │
    └───┬──────────┘   └────┬────────┘   └─────┬──────────┘
        │                   │                   │
        └───────────────────┼───────────────────┘
                            │
                    ┌───────▼──────────────┐
                    │  Structured Data     │
                    │  Extraction (GPT-4)  │
                    │                      │
                    │ - Parse merged text  │
                    │ - Extract fields     │
                    │ - JSON output        │
                    └───────┬──────────────┘
                            │
                    ┌───────▼──────────────┐
                    │   Final Output       │
                    │                      │
                    │ - Vendor             │
                    │ - Invoice #          │
                    │ - Total              │
                    │ - Items              │
                    │ - Customer Info      │
                    │ - Metadata           │
                    └──────────────────────┘
```

---

## Module Details

### 1. imagePreprocessor.js

**Purpose:** Image enhancement for optimal OCR and AI Vision results

**Key Methods:**
- `enhance()` - Apply comprehensive preprocessing
- `rotate()` - Correct image orientation
- `resize()` - Scale image to optimal size
- `toBinary()` - Convert to black and white
- `applySteps()` - Apply multiple steps in sequence

**Processing Steps:**
1. Grayscale conversion
2. Contrast normalization
3. Edge sharpening
4. Brightness adjustment
5. Morphological operations
6. Final enhancement

**Usage Example:**
```javascript
const ImagePreprocessor = require('./backend/imagePreprocessor');

const enhancedBuffer = await ImagePreprocessor.enhance(imageBuffer, {
  brightness: 1.1,
  contrast: 1.2,
  sharpen: true,
  denoise: true,
  normalize: true
});
```

---

### 2. ocrExtractor.js

**Purpose:** Extract text using Tesseract.js with optimized settings

**Key Methods:**
- `extract()` - Extract text from image
- `extractWithConfidence()` - Include confidence scores
- `extractRegions()` - Extract specific image regions
- `detectLanguage()` - Detect text language
- `cleanText()` - Validate and clean extracted text
- `compareExtractionMethods()` - Test different PSM modes

**Optimization Settings:**
- LSTM OCR engine mode for accuracy
- Auto page segmentation with OSD
- Interword space preservation
- User words list (invoice, vendor, total, etc.)

**PSM Modes:**
- Mode 1: Auto page segmentation with OSD (Recommended)
- Mode 3: Fully automatic page segmentation
- Mode 6: Uniform block of text

**Usage Example:**
```javascript
const OCRExtractor = require('./backend/ocrExtractor');

const text = await OCRExtractor.extract(enhancedBuffer, {
  language: 'eng',
  preserveInterwordSpaces: true,
  psm: 1
});
```

---

### 3. aiVisionExtractor.js

**Purpose:** Analyze images using OpenAI's GPT-4o Vision API

**Key Methods:**
- `extractText()` - Extract raw text from image
- `extractStructuredData()` - Extract structured invoice data
- `extractFields()` - Extract specific fields
- `analyzeImageQuality()` - Evaluate image quality

**Features:**
- Direct image analysis without preprocessing
- Advanced text recognition (handwritten/printed)
- Contextual understanding
- Quality analysis and recommendations
- Field-specific extraction

**Usage Example:**
```javascript
const AIVisionExtractor = require('./backend/aiVisionExtractor');

const structuredData = await AIVisionExtractor.extractStructuredData(
  imageBase64,
  {
    detailLevel: 'high',
    temperature: 0.1,
    maxTokens: 4000
  }
);
```

---

### 4. resultsMerger.js

**Purpose:** Intelligently combine OCR and AI Vision results

**Key Methods:**
- `mergeTextResults()` - Merge extracted text
- `mergeStructuredData()` - Merge structured data
- `mergeAmounts()` - Intelligently merge numeric amounts
- `mergeLineItems()` - Combine line item lists
- `generateReport()` - Create extraction report

**Merge Logic:**
1. **Text Merging:**
   - Primary source selection (AI or OCR)
   - Compare word counts
   - Merge if significant difference (>20%)

2. **Amount Merging:**
   - Check if values are similar (within 5%)
   - Average if similar
   - Prefer AI if significantly different

3. **Item Merging:**
   - Use primary source
   - Add unique items from secondary source
   - Remove duplicates

**Usage Example:**
```javascript
const ResultsMerger = require('./backend/resultsMerger');

const merged = ResultsMerger.mergeStructuredData(
  ocrData,
  aiData,
  {
    preferAI: true,
    conflictResolution: 'ai_then_ocr'
  }
);
```

---

## Data Flow

### Complete Processing Flow

```
1. User uploads file
         ↓
2. File validation (type, size)
         ↓
3. File format conversion if needed (HEIC→PNG, PDF→text)
         ↓
4. Image preprocessing
   - Grayscale
   - Normalize
   - Sharpen
   - Enhance
   - Resize
         ↓
5. PARALLEL extraction:
   ├→ OCR (Tesseract.js)
   │  ├ Optimize settings
   │  ├ Extract text
   │  └ Calculate confidence
   │
   └→ AI Vision (GPT-4o)
      ├ Analyze image
      ├ Extract text
      └ Extract structure
         ↓
6. Results merging
   - Compare outputs
   - Resolve conflicts
   - Generate metadata
         ↓
7. Structured data extraction (GPT-4)
   - Parse merged text
   - Extract fields
   - Format JSON
         ↓
8. Format amounts
   - Ensure INR currency
   - Round to 2 decimals
   - Include all amounts
         ↓
9. Return to frontend
         ↓
10. Display results
    - Invoice summary
    - Vendor info
    - Line items
    - Export options
```

---

## Extraction Methods Comparison

| Aspect | Tesseract OCR | GPT-4o Vision |
|--------|--------------|---------------|
| **Speed** | Fast (10-15s) | Moderate (3-5s) |
| **Accuracy** | Good (95%+) | Excellent (99%+) |
| **Handwriting** | Moderate | Excellent |
| **Layout Understanding** | Good | Excellent |
| **Cost** | Free | API charge |
| **Offline** | Yes | No (requires API) |
| **Contextual Understanding** | Limited | Advanced |
| **Structured Data** | Requires parsing | Direct extraction |

**Recommendation:** Use both methods and merge results for maximum accuracy.

---

## Configuration Optimization

### For Printed Documents
```javascript
{
  brightness: 1.0,
  contrast: 1.3,
  sharpen: true,
  psm: 3  // Fully automatic segmentation
}
```

### For Handwritten Documents
```javascript
{
  brightness: 1.2,
  contrast: 1.1,
  sharpen: false,  // Less sharpening for handwriting
  psm: 1  // Auto with OSD
}
```

### For Low Quality Images
```javascript
{
  brightness: 1.2,
  contrast: 1.4,
  sharpen: true,
  denoise: true,
  psm: 1
}
```

---

## Error Handling

### Fallback Strategy

1. **OCR Failure**
   - Attempt AI Vision extraction
   - If both fail, return raw buffer
   - Allow manual inspection

2. **AI Vision Failure**
   - Fall back to OCR results
   - Provide quality assessment
   - Suggest image improvement

3. **Parsing Failure**
   - Return raw extracted text
   - Log error details
   - Provide troubleshooting info

### Error Recovery
```javascript
try {
  // Primary attempt
} catch (error) {
  // Log error
  // Try fallback method
  // Return partial results
  // Notify user
}
```

---

## Performance Optimization

### Parallel Processing
- OCR and AI Vision run simultaneously
- Results merged when both complete
- Faster overall processing

### Image Optimization
- Resize large images
- Compress without loss
- Use PNG format for OCR
- Limit preprocessing steps

### Caching (Future)
- Cache preprocessed images
- Store extraction results
- Reuse similar document templates

---

## Testing Strategy

### Unit Tests
- Test each module independently
- Mock API responses
- Validate transformations

### Integration Tests
- Test complete workflow
- Verify module interactions
- Validate output structure

### Quality Tests
- Compare extraction accuracy
- Test different image qualities
- Validate merge logic

---

## Future Enhancements

1. **Multi-language Support**
   - Detect and handle multiple languages
   - Train OCR on regional scripts

2. **Machine Learning**
   - Learn from corrections
   - Improve accuracy over time
   - Custom field extraction

3. **Cloud Processing**
   - Batch processing
   - Scheduled extractions
   - Result storage

4. **Advanced Features**
   - Document classification
   - Duplicate detection
   - Anomaly detection

---

## Deployment Considerations

### Docker Containerization
```dockerfile
FROM node:18-slim

# Install system dependencies
RUN apt-get update && apt-get install -y \
    libpng-dev \
    libjpeg-dev

WORKDIR /app
COPY package*.json ./
RUN npm install --production

COPY . .

EXPOSE 3000
CMD ["npm", "start"]
```

### Environment Variables
- Separate `.env` per environment
- Use secrets manager for production
- Never commit API keys

### Monitoring
- Log extraction metrics
- Monitor processing times
- Track API usage
- Alert on errors

---

## API Integration

### OpenAI Configuration
- Model: gpt-4o (Vision capable)
- Temperature: 0.1 (deterministic)
- Max tokens: 4000 (structured output)
- Detail level: high (better accuracy)

### Tesseract Configuration
- Engine mode: 1 (LSTM)
- PSM mode: 1 (recommended)
- Language: eng (customizable)
- Preserve spacing: enabled

---

## Resource Requirements

### Minimum
- 512MB RAM
- 2 CPU cores
- 500MB disk space

### Recommended
- 2GB RAM
- 4 CPU cores
- 2GB disk space

### Production
- 4GB+ RAM
- 8+ CPU cores
- SSD storage
- Load balancing
- Auto-scaling

---

## Troubleshooting Common Issues

### High Processing Time
- Reduce image size
- Lower preprocessing quality
- Use faster PSM mode

### Low Accuracy
- Improve image quality
- Enable denoise
- Use higher contrast

### Memory Issues
- Process smaller batches
- Clear cache regularly
- Monitor heap usage

### API Errors
- Check API key validity
- Verify rate limits
- Monitor quota usage

---

## Support & Documentation

- See `INSTALLATION.md` for setup
- See `README.md` for overview
- Check console logs for debugging
- Review module code for details
