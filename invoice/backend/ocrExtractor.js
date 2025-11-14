const Tesseract = require('tesseract.js');

/**
 * OCR Extraction Module
 * Uses Tesseract.js with optimized settings for invoice text extraction
 */

class OCRExtractor {
  /**
   * Extract text from image using Tesseract.js with optimized settings
   * @param {Buffer} imageBuffer - Enhanced image buffer
   * @param {Object} options - OCR options
   * @returns {Promise<string>} Extracted text
   */
  static async extract(imageBuffer, options = {}) {
    const {
      language = process.env.OCR_LANG || 'eng',
      preserveInterwordSpaces = process.env.OCR_PRESERVE_INTERWORD_SPACES === 'true',
      psm = parseInt(process.env.OCR_PSM_MODE || 1) // Auto page segmentation with OSD
    } = options;

    try {
      console.log('🔍 Starting OCR extraction with Tesseract.js...');
      console.log(`  - Language: ${language}`);
      console.log(`  - PSM Mode: ${psm} (Auto page segmentation)`);
      console.log(`  - Preserve spacing: ${preserveInterwordSpaces}`);

      const startTime = Date.now();

      const { data: { text, confidence } } = await Tesseract.recognize(
        imageBuffer,
        language,
        {
          logger: (m) => {
            // Log progress for debugging
            if (m.status === 'recognizing text') {
              const progress = Math.round(m.progress * 100);
              if (progress % 25 === 0 && progress > 0) {
                console.log(`  OCR Progress: ${progress}%`);
              }
            }
          },
          // Optimization settings for invoice documents
          tessedit_ocr_engine_mode: 1, // LSTM engine (faster and more accurate)
          tessedit_pageseg_mode: psm,  // Auto page segmentation with OSD
          preserve_interword_spaces: preserveInterwordSpaces ? 1 : 0,
          user_words_suffix: 'invoice,vendor,total,amount,date,item,quantity,price,subtotal,tax,gst,amount',
          // Confidence thresholds
          tessedit_create_txt: 1,
          tessedit_create_pdf: 0,
          tessedit_create_hocr: 0,
          verbose: 0
        }
      );

      const elapsedTime = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log(`✅ OCR extraction complete`);
      console.log(`  - Extracted: ${text.length} characters`);
      console.log(`  - Average confidence: ${(confidence).toFixed(1)}%`);
      console.log(`  - Time: ${elapsedTime}s`);

      return text;
    } catch (error) {
      console.error('❌ Error during OCR extraction:', error);
      throw new Error(`OCR extraction failed: ${error.message}`);
    }
  }

  /**
   * Extract text with line confidence scores
   * Useful for identifying low-confidence areas
   * @param {Buffer} imageBuffer - Enhanced image buffer
   * @returns {Promise<Object>} Text with confidence data
   */
  static async extractWithConfidence(imageBuffer, options = {}) {
    try {
      const language = options.language || process.env.OCR_LANG || 'eng';

      const { data } = await Tesseract.recognize(imageBuffer, language, {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            const progress = Math.round(m.progress * 100);
            if (progress % 25 === 0 && progress > 0) {
              console.log(`  OCR confidence analysis: ${progress}%`);
            }
          }
        }
      });

      return {
        text: data.text,
        confidence: data.confidence,
        lines: data.lines || [],
        words: data.words || []
      };
    } catch (error) {
      console.error('Error extracting text with confidence:', error);
      throw error;
    }
  }

  /**
   * Extract specific regions from image (ROI - Region of Interest)
   * Useful for extracting headers, totals, line items separately
   * @param {Buffer} imageBuffer - Enhanced image buffer
   * @param {Array<Object>} regions - Regions to extract [{x, y, width, height}]
   * @returns {Promise<Array<string>>} Extracted text from each region
   */
  static async extractRegions(imageBuffer, regions = []) {
    try {
      if (!regions || regions.length === 0) {
        console.log('  ⚠️  No regions specified, extracting full image');
        return [await this.extract(imageBuffer)];
      }

      console.log(`🔍 Extracting text from ${regions.length} regions...`);
      const sharp = require('sharp');
      const results = [];

      for (let i = 0; i < regions.length; i++) {
        const region = regions[i];
        console.log(`  - Region ${i + 1}: ${region.width}x${region.height} at (${region.x}, ${region.y})`);

        // Crop region from image
        const regionBuffer = await sharp(imageBuffer)
          .extract(region)
          .png()
          .toBuffer();

        // Extract text from region
        const text = await this.extract(regionBuffer, {
          language: process.env.OCR_LANG || 'eng'
        });

        results.push(text);
      }

      return results;
    } catch (error) {
      console.error('Error extracting regions:', error);
      throw error;
    }
  }

  /**
   * Detect language of extracted text
   * @param {string} text - Text to analyze
   * @returns {string} Detected language code
   */
  static async detectLanguage(text) {
    try {
      console.log('  🌍 Detecting text language...');

      const { data } = await Tesseract.recognize(text.substring(0, 200), 'eng+hin', {
        tessedit_create_txt: 0,
        tessedit_create_pdf: 0
      });

      return data.detected_script || 'eng';
    } catch (error) {
      console.error('Error detecting language:', error);
      return 'eng'; // Default to English
    }
  }

  /**
   * Validate and clean extracted text
   * @param {string} text - Raw extracted text
   * @returns {string} Cleaned text
   */
  static cleanText(text) {
    if (!text) return '';

    // Remove excessive whitespace
    let cleaned = text.replace(/\s+/g, ' ').trim();

    // Fix common OCR errors
    cleaned = cleaned.replace(/([0-9])\s+([0-9])/g, '$1$2'); // Remove spaces between numbers
    cleaned = cleaned.replace(/\s+([,.])/g, '$1'); // Remove space before punctuation
    cleaned = cleaned.replace(/([!?])\s+([a-z])/g, '$1 $2'); // Fix spacing after punctuation

    // Preserve line breaks for structure
    cleaned = cleaned.split('\n').map(line => line.trim()).join('\n');

    return cleaned;
  }

  /**
   * Compare OCR results with different PSM modes
   * Useful for finding the best extraction method
   * @param {Buffer} imageBuffer - Enhanced image buffer
   * @returns {Promise<Object>} Results from different PSM modes
   */
  static async compareExtractionMethods(imageBuffer) {
    try {
      console.log('📊 Comparing OCR extraction methods...');

      const psmModes = [
        { mode: 1, name: 'Auto page segmentation with OSD' },
        { mode: 3, name: 'Fully automatic page segmentation' },
        { mode: 6, name: 'Uniform block of text' }
      ];

      const results = {};

      for (const { mode, name } of psmModes) {
        console.log(`  Testing PSM ${mode}: ${name}`);

        try {
          const { data: { text, confidence } } = await Tesseract.recognize(
            imageBuffer,
            'eng',
            {
              tessedit_pageseg_mode: mode,
              logger: () => { } // Suppress logger
            }
          );

          results[mode] = {
            name: name,
            textLength: text.length,
            confidence: confidence,
            preview: text.substring(0, 100)
          };
        } catch (err) {
          results[mode] = { name, error: err.message };
        }
      }

      return results;
    } catch (error) {
      console.error('Error comparing extraction methods:', error);
      throw error;
    }
  }
}

module.exports = OCRExtractor;
