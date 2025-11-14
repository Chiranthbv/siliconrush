# API Reference & Usage Guide

## REST API Endpoints

### Process Invoice
Extract data from an invoice image or PDF.

**Endpoint:**
```
POST /api/process-invoice
```

**Content Type:**
```
multipart/form-data
```

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| file | File | Yes | Image (PNG, JPG, HEIC) or PDF |

**Request Example (cURL):**
```bash
curl -X POST \
  -F "file=@invoice.jpg" \
  http://localhost:3000/api/process-invoice
```

**Request Example (JavaScript):**
```javascript
// Using Fetch API
const file = document.getElementById('file-input').files[0];
const formData = new FormData();
formData.append('file', file);

const response = await fetch('/api/process-invoice', {
  method: 'POST',
  body: formData
});

const result = await response.json();
console.log(result);
```

**Response (Success - 200):**
```json
{
  "success": true,
  "data": {
    "vendor": "Acme Corporation",
    "invoiceNumber": "INV-2024-001",
    "date": "2024-01-15",
    "dueDate": "2024-02-15",
    "items": [
      {
        "description": "Service Description",
        "quantity": 1,
        "unitPrice": 1000,
        "amount": 1000
      }
    ],
    "subtotal": 1000,
    "tax": 180,
    "taxRate": 18,
    "total": 1180,
    "currency": "INR",
    "paymentMethod": "Bank Transfer",
    "customerInfo": {
      "name": "Customer Name",
      "address": "Customer Address"
    },
    "vendorInfo": {
      "address": "Vendor Address",
      "phone": "+91-98765-43210",
      "email": "vendor@company.com",
      "gstin": "18AACCT1234H1Z0"
    },
    "rawText": "Full extracted text from document..."
  }
}
```

**Response (Error - 400/500):**
```json
{
  "success": false,
  "error": "Error description"
}
```

**Error Codes:**
| Code | Meaning |
|------|---------|
| 400 | Bad Request (no file, wrong format) |
| 413 | File too large (>10MB) |
| 500 | Server error during processing |

---

## Response Data Structure

### Root Object
```typescript
{
  success: boolean;
  data?: InvoiceData;
  error?: string;
}
```

### InvoiceData Object
```typescript
{
  // Document Information
  vendor: string | null;
  invoiceNumber: string | null;
  date: string | null;  // YYYY-MM-DD format
  dueDate: string | null;  // YYYY-MM-DD format
  
  // Line Items
  items: LineItem[];
  
  // Amounts
  subtotal: number | null;
  tax: number | null;
  taxRate: number | null;
  total: number | null;
  currency: string;  // "INR"
  
  // Additional Information
  paymentMethod: string | null;
  customerInfo: CustomerInfo;
  vendorInfo: VendorInfo;
  
  // Raw Data
  rawText: string;
}
```

### LineItem Object
```typescript
{
  description: string;
  quantity: number | null;
  unitPrice: number | null;
  amount: number | null;
}
```

### CustomerInfo Object
```typescript
{
  name: string | null;
  address: string | null;
}
```

### VendorInfo Object
```typescript
{
  address: string | null;
  phone: string | null;
  email: string | null;
  gstin: string | null;
}
```

---

## JavaScript Client Library Usage

### Basic Setup
```javascript
// Initialize the API client
const InvoiceAPI = {
  BASE_URL: 'http://localhost:3000',
  
  async processInvoice(file) {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch(`${this.BASE_URL}/api/process-invoice`, {
      method: 'POST',
      body: formData
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Processing failed');
    }
    
    return response.json();
  }
};
```

### File Upload Example
```javascript
// HTML
<input type="file" id="invoice-file" accept="image/*,.pdf">
<button id="upload-btn">Process Invoice</button>
<div id="results"></div>

// JavaScript
document.getElementById('upload-btn').addEventListener('click', async () => {
  const file = document.getElementById('invoice-file').files[0];
  
  if (!file) {
    alert('Please select a file');
    return;
  }
  
  try {
    const result = await InvoiceAPI.processInvoice(file);
    displayResults(result.data);
  } catch (error) {
    alert('Error: ' + error.message);
  }
});

// Display results
function displayResults(data) {
  const html = `
    <h2>Invoice Summary</h2>
    <p><strong>Vendor:</strong> ${data.vendor}</p>
    <p><strong>Invoice #:</strong> ${data.invoiceNumber}</p>
    <p><strong>Date:</strong> ${data.date}</p>
    <p><strong>Total:</strong> ₹${data.total}</p>
    
    <h3>Line Items</h3>
    <ul>
      ${data.items.map(item => `
        <li>${item.description} - ₹${item.amount}</li>
      `).join('')}
    </ul>
  `;
  
  document.getElementById('results').innerHTML = html;
}
```

---

## Python Client Example

```python
import requests
from pathlib import Path

class InvoiceProcessor:
    def __init__(self, base_url='http://localhost:3000'):
        self.base_url = base_url
    
    def process_invoice(self, file_path):
        """Process invoice from file path"""
        with open(file_path, 'rb') as f:
            files = {'file': f}
            response = requests.post(
                f'{self.base_url}/api/process-invoice',
                files=files
            )
        
        return response.json()
    
    def extract_vendor(self, file_path):
        """Extract vendor name from invoice"""
        result = self.process_invoice(file_path)
        return result['data']['vendor']
    
    def extract_total(self, file_path):
        """Extract total amount from invoice"""
        result = self.process_invoice(file_path)
        return result['data']['total']
    
    def extract_items(self, file_path):
        """Extract line items from invoice"""
        result = self.process_invoice(file_path)
        return result['data']['items']

# Usage
processor = InvoiceProcessor()

# Process single invoice
result = processor.process_invoice('invoice.jpg')
print(f"Vendor: {result['data']['vendor']}")
print(f"Total: ₹{result['data']['total']}")

# Batch processing
from pathlib import Path
invoice_dir = Path('./invoices')
for invoice_file in invoice_dir.glob('*.jpg'):
    result = processor.process_invoice(str(invoice_file))
    vendor = result['data']['vendor']
    total = result['data']['total']
    print(f"{invoice_file.name}: {vendor} - ₹{total}")
```

---

## Node.js Client Example

```javascript
const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');

class InvoiceProcessor {
  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
  }

  async processInvoice(filePath) {
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath));

    try {
      const response = await axios.post(
        `${this.baseUrl}/api/process-invoice`,
        form,
        { headers: form.getHeaders() }
      );
      return response.data;
    } catch (error) {
      console.error('Error processing invoice:', error.message);
      throw error;
    }
  }

  async extractVendor(filePath) {
    const result = await this.processInvoice(filePath);
    return result.data.vendor;
  }

  async extractTotal(filePath) {
    const result = await this.processInvoice(filePath);
    return result.data.total;
  }

  async extractItems(filePath) {
    const result = await this.processInvoice(filePath);
    return result.data.items;
  }
}

// Usage
(async () => {
  const processor = new InvoiceProcessor();
  
  const result = await processor.processInvoice('./invoice.jpg');
  console.log('Vendor:', result.data.vendor);
  console.log('Total:', result.data.total);
  
  // Process multiple invoices
  const path = require('path');
  const files = fs.readdirSync('./invoices');
  
  for (const file of files) {
    const result = await processor.processInvoice(`./invoices/${file}`);
    console.log(`${file}: ${result.data.vendor} - ₹${result.data.total}`);
  }
})();
```

---

## Integration Examples

### Excel/CSV Export
```javascript
// Convert results to CSV
function convertToCSV(invoiceData) {
  const headers = [
    'Vendor',
    'Invoice Number',
    'Date',
    'Subtotal',
    'Tax',
    'Total'
  ];
  
  const rows = [
    headers,
    [
      invoiceData.vendor,
      invoiceData.invoiceNumber,
      invoiceData.date,
      invoiceData.subtotal,
      invoiceData.tax,
      invoiceData.total
    ]
  ];
  
  // Add items
  invoiceData.items.forEach(item => {
    rows.push([
      '',
      '',
      '',
      item.description,
      item.quantity,
      item.unitPrice,
      item.amount
    ]);
  });
  
  return rows.map(row => row.join(',')).join('\n');
}
```

### Database Storage
```javascript
// Store extracted data in database
async function saveToDatabase(invoiceData) {
  // Example using MongoDB
  const db = require('mongodb').MongoClient;
  
  const invoice = {
    vendor: invoiceData.vendor,
    invoiceNumber: invoiceData.invoiceNumber,
    date: new Date(invoiceData.date),
    total: invoiceData.total,
    items: invoiceData.items,
    rawText: invoiceData.rawText,
    processedAt: new Date()
  };
  
  await db.collection('invoices').insertOne(invoice);
}
```

### REST API Wrapper
```javascript
// Express middleware to handle invoice processing
const express = require('express');
const multer = require('multer');
const { processInvoice } = require('./backend/invoiceProcessor');

const router = express.Router();
const upload = multer({ dest: 'uploads/' });

// GET invoice details by ID
router.get('/invoices/:id', async (req, res) => {
  const invoice = await db.collection('invoices').findOne({ _id: req.params.id });
  res.json(invoice);
});

// POST to reprocess invoice
router.post('/invoices/:id/reprocess', async (req, res) => {
  const invoice = await db.collection('invoices').findOne({ _id: req.params.id });
  const updatedData = await processInvoice(invoice.filePath, '.jpg');
  
  await db.collection('invoices').updateOne(
    { _id: req.params.id },
    { $set: updatedData }
  );
  
  res.json({ success: true });
});

module.exports = router;
```

---

## Error Handling

### Common Errors

**Error: No file uploaded**
```json
{
  "success": false,
  "error": "No file uploaded"
}
```
*Solution: Ensure file is attached in request*

**Error: Invalid file type**
```json
{
  "success": false,
  "error": "Invalid file type. Only PNG, JPG, HEIC, and PDF files are allowed."
}
```
*Solution: Convert to supported format (PNG, JPG, HEIC, or PDF)*

**Error: File size exceeds limit**
```json
{
  "success": false,
  "error": "File size exceeds 10MB limit."
}
```
*Solution: Compress image or reduce file size*

**Error: No text could be extracted**
```json
{
  "success": false,
  "error": "No text could be extracted from the document."
}
```
*Solution: Improve image quality, ensure text is legible*

### Error Handling Example
```javascript
async function processInvoiceWithErrorHandling(file) {
  try {
    const response = await fetch('/api/process-invoice', {
      method: 'POST',
      body: createFormData(file)
    });

    if (!response.ok) {
      const error = await response.json();
      
      switch (response.status) {
        case 400:
          alert('Invalid file: ' + error.error);
          break;
        case 413:
          alert('File too large. Maximum 10MB.');
          break;
        case 500:
          alert('Server error. Please try again.');
          break;
        default:
          alert('Error: ' + error.error);
      }
      return null;
    }

    return response.json();
  } catch (error) {
    console.error('Network error:', error);
    alert('Network error. Please check your connection.');
    return null;
  }
}
```

---

## Rate Limiting

*Not currently implemented, but planned for production*

Future rate limits:
- **Free tier**: 10 requests/minute
- **Pro tier**: 100 requests/minute
- **Enterprise**: Custom limits

---

## Performance Tips

### Optimize Upload
```javascript
// Compress image before upload
async function compressImage(file) {
  const canvas = await html2canvas(file);
  return new Promise(resolve => {
    canvas.toBlob(resolve, 'image/jpeg', 0.8);
  });
}
```

### Batch Processing
```javascript
// Process multiple invoices efficiently
async function batchProcess(files) {
  const results = [];
  
  // Process 3 at a time to avoid overload
  for (let i = 0; i < files.length; i += 3) {
    const batch = files.slice(i, i + 3);
    const batchResults = await Promise.all(
      batch.map(file => processInvoice(file))
    );
    results.push(...batchResults);
  }
  
  return results;
}
```

### Caching
```javascript
// Cache results to avoid reprocessing
const cache = new Map();

async function processInvoiceWithCache(file) {
  const fileHash = await calculateHash(file);
  
  if (cache.has(fileHash)) {
    return cache.get(fileHash);
  }
  
  const result = await processInvoice(file);
  cache.set(fileHash, result);
  return result;
}
```

---

## API Status

- **Base URL**: `http://localhost:3000`
- **Status**: Active
- **Version**: 1.0.0
- **Response Format**: JSON

## Support

For API issues or questions:
1. Check the [Troubleshooting Guide](./INSTALLATION.md#troubleshooting)
2. Review [Architecture Documentation](./ARCHITECTURE.md)
3. Check server logs for detailed errors
