const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const Tesseract = require('tesseract.js');
const sharp = require('sharp');
const { convert } = require('heic-convert');
const OpenAI = require('openai');

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || ''
});

/**
 * Convert HEIC to PNG
 */
async function convertHeicToPng(heicBuffer) {
  try {
    const outputBuffer = await convert({
      buffer: heicBuffer,
      format: 'PNG',
      quality: 0.92
    });
    return outputBuffer;
  } catch (error) {
    console.error('Error converting HEIC:', error);
    throw new Error('Failed to convert HEIC file');
  }
}

/**
 * Extract text from PDF
 */
async function extractTextFromPDF(filePath) {
  try {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text;
  } catch (error) {
    console.error('Error extracting text from PDF:', error);
    throw new Error('Failed to extract text from PDF');
  }
}

/**
 * Enhance image for better OCR results
 */
async function enhanceImageForOCR(imageBuffer) {
  try {
    // Apply image enhancements: grayscale, contrast, brightness, denoise
    const enhancedBuffer = await sharp(imageBuffer)
      .greyscale() // Convert to grayscale for better OCR
      .normalize() // Enhance contrast
      .sharpen() // Sharpen edges
      .modulate({
        brightness: 1.1, // Slightly increase brightness
        saturation: 0 // Remove color for better OCR
      })
      .png()
      .toBuffer();
    
    return enhancedBuffer;
  } catch (error) {
    console.error('Error enhancing image:', error);
    // Return original buffer if enhancement fails
    return imageBuffer;
  }
}

/**
 * Extract text from image using OCR
 */
async function extractTextFromImage(imageBuffer) {
  try {
    // Enhance image first for better OCR results
    const enhancedBuffer = await enhanceImageForOCR(imageBuffer);
    
    // Use optimized OCR settings for better accuracy
    const { data: { text } } = await Tesseract.recognize(enhancedBuffer, 'eng', {
      logger: m => {
        // Log progress for debugging
        if (m.status === 'recognizing text') {
          const progress = Math.round(m.progress * 100);
          if (progress % 25 === 0) { // Log every 25%
            console.log(`OCR Progress: ${progress}%`);
          }
        }
      },
      // Optimize for accuracy - preserve spacing and use automatic page segmentation
      preserve_interword_spaces: '1',
      tessedit_pageseg_mode: '1' // Automatic page segmentation with OSD (Orientation and Script Detection)
    });
    
    console.log(`OCR extracted ${text.length} characters`);
    return text;
  } catch (error) {
    console.error('Error extracting text from image:', error);
    throw new Error('Failed to extract text from image');
  }
}

/**
 * Extract text directly from image using OpenAI Vision API
 * This is especially good for handwritten text
 */
async function extractTextFromImageWithAI(imageBase64) {
  try {
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY.trim() === '') {
      return null;
    }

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
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            {
              type: "image_url",
              image_url: {
                url: `data:image/png;base64,${imageBase64}`,
                detail: "high"
              }
            }
          ]
        }
      ],
      max_tokens: 4000,
      temperature: 0.1
    });

    const extractedText = response.choices[0].message.content.trim();
    return extractedText;
  } catch (error) {
    console.error('Error extracting text with AI Vision:', error);
    return null;
  }
}

/**
 * Process image file and extract text using both OCR and AI Vision
 */
async function processImageFile(filePath, fileType) {
  let imageBuffer;

  if (fileType === '.heic' || fileType === '.heif') {
    // Convert HEIC to PNG first
    const heicBuffer = fs.readFileSync(filePath);
    imageBuffer = await convertHeicToPng(heicBuffer);
  } else {
    // For other image formats, read directly
    const originalBuffer = fs.readFileSync(filePath);
    
    // Convert to PNG format for better OCR results
    imageBuffer = await sharp(originalBuffer)
      .png()
      .toBuffer();
  }

  // Convert to base64 for AI Vision API
  const imageBase64 = imageBuffer.toString('base64');
  
  // Extract text using both OCR and AI Vision (parallel processing)
  const [ocrText, aiText] = await Promise.allSettled([
    extractTextFromImage(imageBuffer),
    extractTextFromImageWithAI(imageBase64)
  ]);

  // Combine results intelligently - use both OCR and AI for maximum accuracy
  let extractedText = '';
  let extractionMethod = '';
  
  const aiTextResult = aiText.status === 'fulfilled' ? aiText.value : null;
  const ocrTextResult = ocrText.status === 'fulfilled' ? ocrText.value : null;
  
  // Check if we have OpenAI API key
  const hasOpenAI = process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim() !== '';
  
  if (aiTextResult && aiTextResult.trim().length > 0 && hasOpenAI) {
    extractedText = aiTextResult;
    extractionMethod = 'AI Vision';
    console.log('✓ AI Vision extracted text successfully');
    
    // If OCR also succeeded, intelligently merge for better accuracy
    if (ocrTextResult && ocrTextResult.trim().length > 0) {
      const ocrWords = ocrTextResult.split(/\s+/).filter(w => w.length > 0);
      const aiWords = extractedText.split(/\s+/).filter(w => w.length > 0);
      
      console.log(`  - AI Vision: ${aiWords.length} words`);
      console.log(`  - OCR: ${ocrWords.length} words`);
      
      // If OCR found significantly more text (20% more), merge them
      if (ocrWords.length > aiWords.length * 1.2) {
        console.log('  - Merging OCR text for completeness');
        // Merge intelligently - add OCR text that might be missing
        extractedText = `${extractedText}\n\n--- Additional OCR Text ---\n${ocrTextResult}`;
        extractionMethod = 'AI Vision + OCR (merged)';
      } else {
        console.log('  - AI Vision text is comprehensive, using as primary');
      }
    }
  } else if (ocrTextResult && ocrTextResult.trim().length > 0) {
    extractedText = ocrTextResult;
    extractionMethod = 'OCR';
    console.log('✓ OCR extracted text successfully');
    if (!hasOpenAI) {
      console.log('  - OpenAI API key not configured, using OCR only');
    } else if (!aiTextResult) {
      console.log('  - AI Vision failed, using OCR as fallback');
    }
  } else {
    const errorMsg = hasOpenAI 
      ? 'Failed to extract text using both OCR and AI Vision. Please check image quality.'
      : 'Failed to extract text using OCR. Please configure OpenAI API key for better accuracy.';
    throw new Error(errorMsg);
  }
  
  console.log(`Final extraction method: ${extractionMethod}`);
  console.log(`Extracted text length: ${extractedText.length} characters`);

  return { extractedText, imageBuffer };
}

/**
 * Use AI to extract structured invoice data
 */
async function extractInvoiceDataWithAI(text, imageBase64 = null) {
  try {
    const jsonPrompt = `You are an expert invoice and bill data extraction system. Extract structured data from invoices and bills with MAXIMUM ACCURACY, converting all amounts to Indian Rupees (INR).

CRITICAL: Extract ALL information accurately. Do not miss any details. Pay special attention to:
- All line items with quantities, prices, and amounts
- Tax calculations and rates
- Discounts and adjustments
- Payment terms and due dates
- Vendor and customer information
- Invoice numbers, dates, and reference numbers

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
  },
  "rawText": "original extracted text"
}

Important rules:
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

    const textContent = text.length > 4000 ? text.substring(0, 4000) : text;
    
    let messages = [
      {
        role: "system",
        content: "You are an expert invoice and bill data extraction system. Always return valid JSON only."
      },
      {
        role: "user",
        content: `${jsonPrompt}\n\nExtract data from this :\n\n${textContent}`
      }
    ];

    // If image is provided, try to use vision model (best for structured data extraction)
    if (imageBase64 && process.env.OPENAI_API_KEY) {
      try {
        // Use GPT-4 Vision model for better understanding of document structure
        const visionPrompt = `${jsonPrompt}

CRITICAL INSTRUCTIONS FOR IMAGE ANALYSIS:
- Analyze the image DIRECTLY - you have access to the original image for maximum accuracy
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
- Do NOT rely solely on the provided text - use the image for verification
- If there's any discrepancy between text and image, trust the image
- Extract ALL line items - do not skip any items
- Verify calculations and totals match what's shown in the image
- For handwritten invoices, be especially careful with numbers and amounts`;

        const response = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: visionPrompt },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:image/png;base64,${imageBase64}`,
                    detail: "high" // High detail for better text recognition
                  }
                }
              ]
            }
          ],
          max_tokens: 3000,
          temperature: 0.1 // Lower temperature for more accurate extraction
        });
        
        const content = response.choices[0].message.content.trim();
        // Try to parse as JSON directly first
        try {
          // Remove markdown code blocks if present
          const cleanedContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
          const parsed = JSON.parse(cleanedContent);
          // Ensure rawText is included
          if (!parsed.rawText && text) {
            parsed.rawText = text;
          }
          return parsed;
        } catch (e) {
          // If not valid JSON, extract JSON from response
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            // Ensure rawText is included
            if (!parsed.rawText && text) {
              parsed.rawText = text;
            }
            return parsed;
          }
          throw new Error('No valid JSON found in response');
        }
      } catch (visionError) {
        console.log('Vision model failed, falling back to text model:', visionError.message);
        // Fall through to text-only model
      }
    }
    
    // Use text-only model
    if (process.env.OPENAI_API_KEY) {
      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: messages,
        temperature: 0.3,
        max_tokens: 2000
      });

      const content = response.choices[0].message.content.trim();
      try {
        // Remove markdown code blocks if present
        const cleanedContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        return JSON.parse(cleanedContent);
      } catch (e) {
        // Extract JSON from response if not valid JSON
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
        throw new Error('No valid JSON found in response');
      }
    }

    throw new Error('Failed to extract structured data from AI response');
  } catch (error) {
    console.error('Error extracting data with AI:', error);
    
    // Fallback: return basic structure with raw text
    return {
      vendor: null,
      invoiceNumber: null,
      date: null,
      items: [],
      subtotal: null,
      tax: null,
      taxRate: null,
      total: null,
      currency: "INR",
      paymentMethod: null,
      dueDate: null,
      customerInfo: {},
      vendorInfo: {},
      rawText: text
    };
  }
}

/**
 * Main function to process invoice
 */
async function processInvoice(filePath, fileType) {
  let extractedText = '';
  let imageBase64 = null;

  try {
    if (fileType === '.pdf') {
      // Extract text from PDF
      extractedText = await extractTextFromPDF(filePath);
    } else {
      // Process image file - returns both text and image buffer
      const result = await processImageFile(filePath, fileType);
      extractedText = result.extractedText;
      
      // Convert image buffer to base64 for vision API
      imageBase64 = result.imageBuffer.toString('base64');
      
      // If text extraction failed but we have image, try AI Vision as fallback
      if ((!extractedText || extractedText.trim().length === 0) && imageBase64 && process.env.OPENAI_API_KEY) {
        console.log('OCR failed, trying AI Vision as fallback...');
        const aiText = await extractTextFromImageWithAI(imageBase64);
        if (aiText && aiText.trim().length > 0) {
          extractedText = aiText;
          console.log('AI Vision fallback succeeded');
        }
      }
    }

    if (!extractedText || extractedText.trim().length === 0) {
      throw new Error('No text could be extracted from the document. Please ensure the image is clear and contains readable text.');
    }

    // Use AI to extract structured data
    let invoiceData;
    if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim() !== '') {
      try {
        invoiceData = await extractInvoiceDataWithAI(extractedText, imageBase64);
      } catch (aiError) {
        console.error('AI processing failed, using fallback:', aiError.message);
        // Fallback to basic extraction if AI fails
        invoiceData = {
          vendor: null,
          invoiceNumber: null,
          date: null,
          items: [],
          subtotal: null,
          tax: null,
          taxRate: null,
          total: null,
          currency: "INR",
          paymentMethod: null,
          dueDate: null,
          customerInfo: {},
          vendorInfo: {},
          rawText: extractedText
        };
      }
    } else {
      // Fallback: basic extraction without AI
      console.log('OpenAI API key not provided, using OCR text only');
      invoiceData = {
        vendor: null,
        invoiceNumber: null,
        date: null,
        items: [],
        subtotal: null,
        tax: null,
        taxRate: null,
        total: null,
        currency: "INR",
        paymentMethod: null,
        dueDate: null,
        customerInfo: {},
        vendorInfo: {},
        rawText: extractedText
      };
    }

    // Ensure currency is INR and format amounts
    invoiceData.currency = 'INR';
    
    // Format amounts to 2 decimal places
    if (invoiceData.subtotal !== null && invoiceData.subtotal !== undefined) {
      invoiceData.subtotal = parseFloat(parseFloat(invoiceData.subtotal).toFixed(2));
    }
    if (invoiceData.tax !== null && invoiceData.tax !== undefined) {
      invoiceData.tax = parseFloat(parseFloat(invoiceData.tax).toFixed(2));
    }
    if (invoiceData.total !== null && invoiceData.total !== undefined) {
      invoiceData.total = parseFloat(parseFloat(invoiceData.total).toFixed(2));
    }
    if (invoiceData.items && Array.isArray(invoiceData.items)) {
      invoiceData.items = invoiceData.items.map(item => ({
        ...item,
        unitPrice: item.unitPrice ? parseFloat(parseFloat(item.unitPrice).toFixed(2)) : 0,
        amount: item.amount ? parseFloat(parseFloat(item.amount).toFixed(2)) : 0
      }));
    } else {
      invoiceData.items = [];
    }

    return invoiceData;
  } catch (error) {
    console.error('Error in processInvoice:', error);
    throw error;
  }
}

module.exports = { processInvoice };


