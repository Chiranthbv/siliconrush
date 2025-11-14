/**
 * Results Merging Module
 * Intelligently combines OCR and AI Vision results for maximum accuracy
 */

class ResultsMerger {
  /**
   * Merge OCR and AI Vision text results
   * @param {string} ocrText - Text from OCR extraction
   * @param {string} aiText - Text from AI Vision extraction
   * @param {Object} options - Merge options
   * @returns {Object} Merged result with metadata
   */
  static mergeTextResults(ocrText, aiText, options = {}) {
    const {
      preferAI = true,
      minWordRatioForMerge = parseFloat(process.env.MIN_WORD_COUNT_RATIO_FOR_MERGE || 1.2)
    } = options;

    console.log('🔗 Merging OCR and AI Vision text results...');

    const ocrWords = (ocrText || '').trim().split(/\s+/).filter(w => w.length > 0);
    const aiWords = (aiText || '').trim().split(/\s+/).filter(w => w.length > 0);

    console.log(`  - OCR: ${ocrWords.length} words (${ocrText.length} chars)`);
    console.log(`  - AI: ${aiWords.length} words (${aiText.length} chars)`);

    let merged = '';
    let method = 'primary';

    // Determine which is primary source
    if (preferAI && aiText && aiText.trim().length > 0) {
      merged = aiText;
      method = 'AI Vision (primary)';
      console.log('  ✓ Using AI Vision as primary source');

      // Check if OCR found significantly more text
      if (ocrWords.length > aiWords.length * minWordRatioForMerge) {
        console.log(`  ✓ OCR found ${(ocrWords.length / aiWords.length).toFixed(1)}x more words`);
        console.log('  ✓ Adding OCR text for completeness');
        merged = `${aiText}\n\n--- Additional OCR Text ---\n${ocrText}`;
        method = 'AI Vision + OCR (merged)';
      }
    } else if (ocrText && ocrText.trim().length > 0) {
      merged = ocrText;
      method = 'OCR (primary)';
      console.log('  ✓ Using OCR as primary source');

      // Check if AI found significantly more text
      if (aiText && aiWords.length > ocrWords.length * minWordRatioForMerge) {
        console.log(`  ✓ AI found ${(aiWords.length / ocrWords.length).toFixed(1)}x more words`);
        console.log('  ✓ Adding AI text for completeness');
        merged = `${ocrText}\n\n--- Additional AI Vision Text ---\n${aiText}`;
        method = 'OCR + AI Vision (merged)';
      }
    } else {
      console.warn('  ⚠️  No text extracted from either source');
      merged = 'No text could be extracted';
      method = 'Failed';
    }

    console.log(`✅ Merge complete - Method: ${method}`);

    return {
      mergedText: merged,
      method: method,
      stats: {
        ocrWords: ocrWords.length,
        aiWords: aiWords.length,
        ocrChars: (ocrText || '').length,
        aiChars: (aiText || '').length,
        isMerged: method.includes('merged')
      }
    };
  }

  /**
   * Merge structured invoice data from multiple sources
   * @param {Object} ocrData - Structured data from OCR/text extraction
   * @param {Object} aiData - Structured data from AI Vision
   * @param {Object} options - Merge options
   * @returns {Object} Merged structured data
   */
  static mergeStructuredData(ocrData, aiData, options = {}) {
    const {
      preferAI = true,
      conflictResolution = 'ai_then_ocr' // 'ai_then_ocr' or 'ocr_then_ai' or 'both'
    } = options;

    console.log('🔗 Merging structured invoice data...');

    const merged = {
      vendor: null,
      invoiceNumber: null,
      date: null,
      items: [],
      subtotal: null,
      tax: null,
      taxRate: null,
      total: null,
      currency: 'INR',
      paymentMethod: null,
      dueDate: null,
      customerInfo: {},
      vendorInfo: {},
      extractionSources: {
        vendor: null,
        total: null,
        items: null
      }
    };

    // Helper function to pick best value
    const pickValue = (aiVal, ocrVal, fieldName) => {
      if (preferAI && aiVal !== null && aiVal !== undefined) {
        console.log(`  ✓ ${fieldName}: from AI (${aiVal})`);
        merged.extractionSources[fieldName] = 'AI Vision';
        return aiVal;
      }
      if (ocrVal !== null && ocrVal !== undefined) {
        console.log(`  ✓ ${fieldName}: from OCR (${ocrVal})`);
        merged.extractionSources[fieldName] = 'OCR';
        return ocrVal;
      }
      return null;
    };

    // Merge scalar fields
    merged.vendor = pickValue(
      aiData?.vendor,
      ocrData?.vendor,
      'Vendor'
    );

    merged.invoiceNumber = pickValue(
      aiData?.invoiceNumber,
      ocrData?.invoiceNumber,
      'Invoice Number'
    );

    merged.date = pickValue(
      aiData?.date,
      ocrData?.date,
      'Date'
    );

    merged.dueDate = pickValue(
      aiData?.dueDate,
      ocrData?.dueDate,
      'Due Date'
    );

    merged.paymentMethod = pickValue(
      aiData?.paymentMethod,
      ocrData?.paymentMethod,
      'Payment Method'
    );

    merged.currency = aiData?.currency || ocrData?.currency || 'INR';

    // Merge amounts
    merged.subtotal = this.mergeAmounts(
      aiData?.subtotal,
      ocrData?.subtotal,
      'Subtotal'
    );

    merged.tax = this.mergeAmounts(
      aiData?.tax,
      ocrData?.tax,
      'Tax'
    );

    merged.taxRate = pickValue(
      aiData?.taxRate,
      ocrData?.taxRate,
      'Tax Rate'
    );

    merged.total = this.mergeAmounts(
      aiData?.total,
      ocrData?.total,
      'Total'
    );

    // Merge customer info
    if (aiData?.customerInfo || ocrData?.customerInfo) {
      merged.customerInfo = {
        name: pickValue(
          aiData?.customerInfo?.name,
          ocrData?.customerInfo?.name,
          'Customer Name'
        ),
        address: pickValue(
          aiData?.customerInfo?.address,
          ocrData?.customerInfo?.address,
          'Customer Address'
        )
      };
    }

    // Merge vendor info
    if (aiData?.vendorInfo || ocrData?.vendorInfo) {
      merged.vendorInfo = {
        address: pickValue(
          aiData?.vendorInfo?.address,
          ocrData?.vendorInfo?.address,
          'Vendor Address'
        ),
        phone: pickValue(
          aiData?.vendorInfo?.phone,
          ocrData?.vendorInfo?.phone,
          'Vendor Phone'
        ),
        email: pickValue(
          aiData?.vendorInfo?.email,
          ocrData?.vendorInfo?.email,
          'Vendor Email'
        ),
        gstin: pickValue(
          aiData?.vendorInfo?.gstin,
          ocrData?.vendorInfo?.gstin,
          'GSTIN'
        )
      };
    }

    // Merge line items
    merged.items = this.mergeLineItems(
      aiData?.items || [],
      ocrData?.items || [],
      'Line Items'
    );

    console.log(`✅ Data merge complete`);
    console.log(`  - Items merged: ${merged.items.length}`);
    console.log(`  - Total: ₹${merged.total || 0}`);

    return merged;
  }

  /**
   * Intelligently merge numeric amounts
   * @param {number} aiAmount - Amount from AI
   * @param {number} ocrAmount - Amount from OCR
   * @param {string} fieldName - Field name for logging
   * @returns {number} Merged amount
   */
  static mergeAmounts(aiAmount, ocrAmount, fieldName) {
    // If both are null/undefined, return null
    if (aiAmount === null && ocrAmount === null) {
      return null;
    }

    // If only one is available, use it
    if (aiAmount === null || aiAmount === undefined) {
      console.log(`  ✓ ${fieldName}: ₹${ocrAmount} (from OCR)`);
      return ocrAmount;
    }

    if (ocrAmount === null || ocrAmount === undefined) {
      console.log(`  ✓ ${fieldName}: ₹${aiAmount} (from AI Vision)`);
      return aiAmount;
    }

    // If both are available, check if they're similar (within 5%)
    const ratio = Math.max(aiAmount, ocrAmount) / Math.min(aiAmount, ocrAmount);

    if (ratio < 1.05) {
      // Values are similar, average them
      const average = (aiAmount + ocrAmount) / 2;
      console.log(`  ✓ ${fieldName}: ₹${average} (averaged from AI: ₹${aiAmount}, OCR: ₹${ocrAmount})`);
      return average;
    } else {
      // Values differ significantly, prefer AI
      console.log(`  ⚠️  ${fieldName} mismatch: AI ₹${aiAmount} vs OCR ₹${ocrAmount}, using AI`);
      return aiAmount;
    }
  }

  /**
   * Merge line items from multiple sources
   * @param {Array<Object>} aiItems - Items from AI
   * @param {Array<Object>} ocrItems - Items from OCR
   * @param {string} fieldName - Field name for logging
   * @returns {Array<Object>} Merged items
   */
  static mergeLineItems(aiItems = [], ocrItems = [], fieldName) {
    console.log(`  Merging ${fieldName}:`);
    console.log(`    - AI items: ${aiItems.length}`);
    console.log(`    - OCR items: ${ocrItems.length}`);

    // If AI has items, prefer them
    if (aiItems && aiItems.length > 0) {
      console.log(`    ✓ Using AI items as primary (${aiItems.length} items)`);

      // If OCR has significantly more items, try to add them
      if (ocrItems && ocrItems.length > aiItems.length * 1.2) {
        console.log(`    ✓ OCR has ${((ocrItems.length / aiItems.length).toFixed(1))}x more items, merging`);
        // Merge unique items from OCR
        const aiDescriptions = aiItems.map(i => (i.description || '').toLowerCase());
        const uniqueOcrItems = ocrItems.filter(
          item => !aiDescriptions.includes((item.description || '').toLowerCase())
        );
        return [...aiItems, ...uniqueOcrItems];
      }

      return aiItems;
    }

    // If AI has no items, use OCR items
    if (ocrItems && ocrItems.length > 0) {
      console.log(`    ✓ Using OCR items (${ocrItems.length} items)`);
      return ocrItems;
    }

    // No items from either source
    console.log(`    ⚠️  No items found from either source`);
    return [];
  }

  /**
   * Generate merge report
   * @param {Object} mergeResult - Result from merge operation
   * @returns {string} Human-readable report
   */
  static generateReport(mergeResult) {
    let report = '📊 EXTRACTION MERGE REPORT\n';
    report += '=' .repeat(50) + '\n\n';

    if (mergeResult.stats) {
      report += 'TEXT EXTRACTION:\n';
      report += `  OCR: ${mergeResult.stats.ocrWords} words\n`;
      report += `  AI Vision: ${mergeResult.stats.aiWords} words\n`;
      report += `  Method: ${mergeResult.method}\n`;
      report += `  Merged: ${mergeResult.stats.isMerged ? 'Yes' : 'No'}\n\n`;
    }

    if (mergeResult.extractionSources) {
      report += 'EXTRACTION SOURCES:\n';
      for (const [field, source] of Object.entries(mergeResult.extractionSources)) {
        if (source) {
          report += `  ${field}: ${source}\n`;
        }
      }
    }

    return report;
  }
}

module.exports = ResultsMerger;
