const OpenAI = require('openai');

/**
 * AI Vision Extraction Module
 * Uses OpenAI's GPT-4o Vision for advanced image analysis
 */

class AIVisionExtractor {
  static initializeClient() {
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY.trim() === '') {
      console.warn('⚠️  Warning: OPENAI_API_KEY not configured. AI Vision features will be unavailable.');
      return null;
    }

    return new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  /**
   * Extract raw text from image using GPT-4o Vision
   * @param {string} imageBase64 - Base64 encoded image
   * @param {Object} options - Extraction options
   * @returns {Promise<string>} Extracted text
   */
  static async extractText(imageBase64, options = {}) {
    const openai = this.initializeClient();
    if (!openai) {
      throw new Error('OpenAI API key not configured');
    }

    const {
      detailLevel = process.env.AI_VISION_DETAIL_LEVEL || 'high',
      temperature = parseFloat(process.env.AI_EXTRACTION_TEMPERATURE || 0.1),
      maxTokens = parseInt(process.env.AI_EXTRACTION_MAX_TOKENS || 4000)
    } = options;

    try {
      console.log('🤖 Starting AI Vision text extraction...');
      console.log(`  - Model: GPT-4o`);
      console.log(`  - Detail level: ${detailLevel}`);

      const startTime = Date.now();

      const prompt = `You are an expert text extraction system. Extract ALL text from this image with maximum accuracy.

CRITICAL REQUIREMENTS:
1. Extract EVERY piece of text visible in the image - no text should be missed
2. Preserve exact structure: line breaks, spacing, indentation, and layout
3. Include ALL numbers, calculations, mathematical expressions, and formulas exactly as written
4. For handwritten text: transcribe with maximum accuracy, preserving the original intent
5. For printed text: extract character-by-character accurately
6. Maintain table structures if present - preserve columns and rows
7. Include headers, footers, dates, invoice numbers, amounts, and all metadata
8. Do not summarize or paraphrase - extract the EXACT text as it appears

FORMATTING:
- Preserve line breaks exactly as they appear
- Keep spacing and indentation
- Maintain alignment where visible
- Include all punctuation and special characters
- Preserve currency symbols and formatting

Return the complete extracted text in a clear, readable format that maintains the original document structure.`;

      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/png;base64,${imageBase64}`,
                  detail: detailLevel
                }
              }
            ]
          }
        ],
        max_tokens: maxTokens,
        temperature: temperature
      });

      const extractedText = response.choices[0].message.content.trim();
      const elapsedTime = ((Date.now() - startTime) / 1000).toFixed(2);

      console.log(`✅ AI Vision extraction complete`);
      console.log(`  - Extracted: ${extractedText.length} characters`);
      console.log(`  - Time: ${elapsedTime}s`);
      console.log(`  - Input tokens: ${response.usage.prompt_tokens}`);
      console.log(`  - Output tokens: ${response.usage.completion_tokens}`);

      return extractedText;
    } catch (error) {
      console.error('❌ Error during AI Vision text extraction:', error);
      throw new Error(`AI Vision text extraction failed: ${error.message}`);
    }
  }

  /**
   * Extract structured invoice data directly from image
   * @param {string} imageBase64 - Base64 encoded image
   * @param {Object} options - Extraction options
   * @returns {Promise<Object>} Structured invoice data
   */
  static async extractStructuredData(imageBase64, options = {}) {
    const openai = this.initializeClient();
    if (!openai) {
      throw new Error('OpenAI API key not configured');
    }

    const {
      detailLevel = process.env.AI_VISION_DETAIL_LEVEL || 'high',
      temperature = parseFloat(process.env.AI_EXTRACTION_TEMPERATURE || 0.1),
      maxTokens = parseInt(process.env.AI_EXTRACTION_MAX_TOKENS || 3000)
    } = options;

    try {
      console.log('🤖 Extracting structured invoice data with AI Vision...');

      const startTime = Date.now();

      const jsonPrompt = `You are an expert invoice and bill data extraction system. Extract structured data from invoices and bills with MAXIMUM ACCURACY, converting all amounts to Indian Rupees (INR).

CRITICAL: Extract ALL information accurately. Do not miss any details. Pay special attention to:
- All line items with quantities, prices, and amounts
- Tax calculations and rates
- Discounts and adjustments
- Payment terms and due dates
- Vendor and customer information
- Invoice numbers, dates, and reference numbers

ANALYZE THE IMAGE DIRECTLY:
- Extract ALL visible text, numbers, and data from the image
- Pay special attention to:
  * Handwritten text - transcribe with maximum accuracy
  * Printed text - extract character-by-character
  * Numbers and calculations - preserve exact values
  * Line items - extract EVERY item with quantities, prices, and amounts
  * Totals and subtotals - calculate and verify accuracy
  * Dates, invoice numbers, and reference numbers
  * Vendor and customer information
  * Tax rates and amounts
  * Payment terms and methods
- Do NOT rely solely on any provided text - use the image for maximum accuracy
- If there's any detail visible in the image, INCLUDE IT
- Extract ALL line items - do not skip any items
- Verify calculations and totals match what's shown in the image
- For handwritten invoices, be especially careful with numbers and amounts

Extract invoice/bill information and return a JSON object with this exact structure:
{
  "vendor": "company or vendor name or null",
  "invoiceNumber": "invoice number or bill number or null",
  "date": "invoice date in YYYY-MM-DD format or null",
  "items": [
    {
      "description": "item description",
      "quantity": number or null,
      "unitPrice": number or null,
      "amount": number or null
    }
  ],
  "subtotal": number or null,
  "tax": number or null,
  "taxRate": number or null,
  "total": number or null,
  "currency": "INR",
  "paymentMethod": "payment method if mentioned or null",
  "dueDate": "due date if mentioned or null",
  "customerInfo": {
    "name": "customer name if mentioned or null",
    "address": "customer address if mentioned or null"
  },
  "vendorInfo": {
    "address": "vendor address if mentioned or null",
    "phone": "vendor phone if mentioned or null",
    "email": "vendor email if mentioned or null",
    "gstin": "GSTIN if mentioned or null"
  }
}

CRITICAL RULES:
- All amounts must be numbers only (no currency symbols)
- Convert all amounts to Indian Rupees (INR) if different currency is mentioned
- Use approximate conversion rates if needed (e.g., 1 USD = 83 INR, 1 EUR = 90 INR)
- Return ONLY valid JSON, no additional text or markdown
- Use null for missing fields
- Extract GST details if present
- Be precise with numbers and dates
- Extract ALL line items - do not skip any items
- Calculate totals accurately
- Preserve all vendor and customer information
- Include all dates (invoice date, due date, etc.)
- Extract payment methods and terms if mentioned`;

      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: jsonPrompt },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/png;base64,${imageBase64}`,
                  detail: detailLevel
                }
              }
            ]
          }
        ],
        max_tokens: maxTokens,
        temperature: temperature
      });

      const content = response.choices[0].message.content.trim();
      const elapsedTime = ((Date.now() - startTime) / 1000).toFixed(2);

      // Parse JSON response
      let structuredData;
      try {
        // Remove markdown code blocks if present
        const cleanedContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        structuredData = JSON.parse(cleanedContent);
      } catch (parseError) {
        // Try to extract JSON from response
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          throw new Error('Invalid JSON in response');
        }
        structuredData = JSON.parse(jsonMatch[0]);
      }

      console.log(`✅ Structured data extraction complete`);
      console.log(`  - Vendor: ${structuredData.vendor || 'Not found'}`);
      console.log(`  - Invoice #: ${structuredData.invoiceNumber || 'Not found'}`);
      console.log(`  - Total: ${structuredData.total ? '₹' + structuredData.total : 'Not found'}`);
      console.log(`  - Line items: ${structuredData.items ? structuredData.items.length : 0}`);
      console.log(`  - Time: ${elapsedTime}s`);

      return structuredData;
    } catch (error) {
      console.error('❌ Error during structured data extraction:', error);
      throw new Error(`Structured data extraction failed: ${error.message}`);
    }
  }

  /**
   * Extract specific fields from invoice image
   * @param {string} imageBase64 - Base64 encoded image
   * @param {Array<string>} fields - Fields to extract (vendor, total, date, etc)
   * @returns {Promise<Object>} Extracted field values
   */
  static async extractFields(imageBase64, fields = ['vendor', 'total', 'date', 'invoiceNumber']) {
    const openai = this.initializeClient();
    if (!openai) {
      throw new Error('OpenAI API key not configured');
    }

    try {
      console.log('🤖 Extracting specific fields from invoice...');
      console.log(`  - Fields: ${fields.join(', ')}`);

      const fieldDescriptions = {
        vendor: 'Company/vendor name',
        total: 'Total amount (in numbers)',
        date: 'Invoice date in YYYY-MM-DD format',
        invoiceNumber: 'Invoice or bill number',
        subtotal: 'Subtotal amount (in numbers)',
        tax: 'Tax amount (in numbers)',
        items: 'List of line items with descriptions and amounts'
      };

      const fieldsText = fields
        .map(f => `- ${fieldDescriptions[f] || f}`)
        .join('\n');

      const prompt = `Extract the following fields from this invoice image. Return ONLY valid JSON with the requested fields.

Fields to extract:
${fieldsText}

Return format: { "vendor": "...", "total": number, ... }
Return null for missing fields.
Return ONLY valid JSON, no additional text.`;

      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/png;base64,${imageBase64}`,
                  detail: process.env.AI_VISION_DETAIL_LEVEL || 'high'
                }
              }
            ]
          }
        ],
        max_tokens: 1000,
        temperature: 0.1
      });

      const content = response.choices[0].message.content.trim();
      const cleanedContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const extractedFields = JSON.parse(cleanedContent);

      console.log(`✅ Field extraction complete`);
      return extractedFields;
    } catch (error) {
      console.error('❌ Error during field extraction:', error);
      throw new Error(`Field extraction failed: ${error.message}`);
    }
  }

  /**
   * Analyze image quality for OCR suitability
   * @param {string} imageBase64 - Base64 encoded image
   * @returns {Promise<Object>} Quality analysis
   */
  static async analyzeImageQuality(imageBase64) {
    const openai = this.initializeClient();
    if (!openai) {
      throw new Error('OpenAI API key not configured');
    }

    try {
      console.log('🔎 Analyzing image quality...');

      const prompt = `Analyze this invoice/document image for OCR suitability. Return a JSON object with:
{
  "quality_score": number (0-100),
  "text_clarity": "clear" | "moderate" | "poor",
  "overall_readability": "excellent" | "good" | "fair" | "poor",
  "issues": ["array of identified issues"],
  "recommendations": ["array of improvement suggestions"]
}

Return ONLY valid JSON.`;

      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/png;base64,${imageBase64}`,
                  detail: 'low'
                }
              }
            ]
          }
        ],
        max_tokens: 500,
        temperature: 0.1
      });

      const content = response.choices[0].message.content.trim();
      const cleanedContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const analysis = JSON.parse(cleanedContent);

      console.log(`  - Quality Score: ${analysis.quality_score}/100`);
      console.log(`  - Text Clarity: ${analysis.text_clarity}`);
      console.log(`  - Overall Readability: ${analysis.overall_readability}`);

      if (analysis.issues && analysis.issues.length > 0) {
        console.log(`  - Issues: ${analysis.issues.join(', ')}`);
      }

      return analysis;
    } catch (error) {
      console.error('❌ Error analyzing image quality:', error);
      return null;
    }
  }
}

module.exports = AIVisionExtractor;
