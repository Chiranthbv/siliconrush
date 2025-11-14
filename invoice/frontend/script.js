// File input handling - Updated for new HTML structure
const fileInput = document.getElementById('file-input');
const uploadBox = document.querySelector('.upload-box');
const loadingIndicator = document.getElementById('loading-indicator');
const resultsContainer = document.getElementById('results-container');
const previewImage = document.getElementById('preview-image');
const cameraModal = document.getElementById('camera-modal');
const videoPreview = document.getElementById('video-preview');
const canvasCapture = document.getElementById('canvas-capture');
const captureBtn = document.getElementById('capture-btn');
const cancelCameraBtn = document.getElementById('cancel-camera-btn');
const cameraBtn = document.getElementById('camera-btn');

let currentInvoiceData = null;
let cameraStream = null;
let facingMode = 'environment'; // 'user' for front camera, 'environment' for back camera

// Drag and drop functionality
uploadBox.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadBox.style.borderColor = 'var(--block-rust)';
    uploadBox.style.backgroundColor = 'rgba(140, 90, 68, 0.1)';
});

uploadBox.addEventListener('dragleave', () => {
    uploadBox.style.borderColor = 'var(--block-rust)';
    uploadBox.style.backgroundColor = 'linear-gradient(135deg, var(--bg-beige) 0%, #fafaf5 100%)';
});

uploadBox.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadBox.style.borderColor = 'var(--block-rust)';
    uploadBox.style.backgroundColor = 'linear-gradient(135deg, var(--bg-beige) 0%, #fafaf5 100%)';
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFile(e.dataTransfer.files[0]);
    }
});

uploadBox.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFile(e.target.files[0]);
    }
});

// Camera functionality
async function openCamera() {
    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                facingMode: 'environment'
            } 
        });
        videoPreview.srcObject = cameraStream;
        cameraModal.style.display = 'flex';
    } catch (err) {
        alert('Unable to access camera. Please check permissions or use file upload instead.');
        console.error('Camera error:', err);
    }
}

function closeCamera() {
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }
    cameraModal.style.display = 'none';
    videoPreview.srcObject = null;
}

// Camera button event
if (cameraBtn) {
    cameraBtn.addEventListener('click', () => {
        openCamera();
    });
}

// Capture photo
if (captureBtn) {
    captureBtn.addEventListener('click', () => {
        const context = canvasCapture.getContext('2d');
        canvasCapture.width = videoPreview.videoWidth;
        canvasCapture.height = videoPreview.videoHeight;
        context.drawImage(videoPreview, 0, 0);
        
        canvasCapture.toBlob((blob) => {
            const file = new File([blob], 'camera-capture.jpg', { type: 'image/jpeg' });
            closeCamera();
            handleFile(file);
        }, 'image/jpeg', 0.95);
    });
}

// Cancel camera
if (cancelCameraBtn) {
    cancelCameraBtn.addEventListener('click', () => {
        closeCamera();
    });
}

// Handle file upload
function handleFile(file) {
    // Validate file type
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf', 'image/heic', 'image/heif'];
    const fileExtension = file.name.split('.').pop().toLowerCase();
    const allowedExtensions = ['png', 'jpg', 'jpeg', 'pdf', 'heic', 'heif'];
    
    if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(fileExtension)) {
        showError('Invalid file type. Please upload PNG, JPG, HEIC, or PDF files.');
        return;
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
        showError('File size exceeds 10MB limit.');
        return;
    }

    uploadFile(file);
}

// Upload file to server
async function uploadFile(file) {
    const formData = new FormData();
    formData.append('file', file);

    // Show preview for images
    if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            previewImage.src = e.target.result;
            previewImage.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }

    // Show loading, hide results
    loadingIndicator.style.display = 'flex';
    resultsContainer.style.display = 'none';

    try {
        const response = await fetch('/api/process-invoice', {
            method: 'POST',
            body: formData
        });

        // Check if response is ok
        if (!response.ok) {
            let errorMessage = `Server error: ${response.status} ${response.statusText}`;
            try {
                // Try to get error message from JSON response
                const contentType = response.headers.get('content-type');
                if (contentType && contentType.includes('application/json')) {
                    const errorData = await response.json();
                    errorMessage = errorData.error || errorMessage;
                } else {
                    const text = await response.text();
                    errorMessage = text || errorMessage;
                }
            } catch (e) {
                // Use default error message if parsing fails
                console.error('Error parsing error response:', e);
            }
            showError(errorMessage);
            return;
        }

        const data = await response.json();

        if (data.success) {
            currentInvoiceData = data.data;
            displayInvoiceData(data.data);
        } else {
            showError(data.error || 'Failed to process invoice');
        }
    } catch (error) {
        console.error('Error:', error);
        
        // Provide more specific error messages
        let errorMessage = 'Network error. ';
        if (error.message && error.message.includes('Failed to fetch')) {
            errorMessage += 'Cannot connect to server. Please make sure the server is running on http://localhost:3000';
        } else if (error.message && error.message.includes('JSON')) {
            errorMessage += 'Invalid response from server.';
        } else {
            errorMessage += error.message || 'Please check your connection and try again.';
        }
        
        showError(errorMessage);
    } finally {
        loadingIndicator.style.display = 'none';
    }
}

// Display invoice data - Updated for new HTML structure
function displayInvoiceData(data) {
    let html = '<h3 style="margin-bottom: 20px;">📊 Invoice Summary</h3>';
    
    // Summary section
    html += '<div class="summary-section">';
    
    if (data.vendor) {
        html += `<div class="summary-item"><strong>🏢 Vendor:</strong> ${escapeHtml(data.vendor)}</div>`;
    }
    if (data.invoiceNumber) {
        html += `<div class="summary-item"><strong>📋 Invoice #:</strong> ${escapeHtml(data.invoiceNumber)}</div>`;
    }
    if (data.date) {
        html += `<div class="summary-item"><strong>📅 Date:</strong> ${escapeHtml(formatDate(data.date))}</div>`;
    }
    if (data.dueDate) {
        html += `<div class="summary-item"><strong>📅 Due Date:</strong> ${escapeHtml(formatDate(data.dueDate))}</div>`;
    }
    if (data.paymentMethod) {
        html += `<div class="summary-item"><strong>💳 Payment Method:</strong> ${escapeHtml(data.paymentMethod)}</div>`;
    }
    if (data.subtotal !== null && data.subtotal !== undefined) {
        html += `<div class="summary-item"><strong>💰 Subtotal:</strong> ₹ ${formatNumber(data.subtotal)}</div>`;
    }
    if (data.tax !== null && data.tax !== undefined) {
        html += `<div class="summary-item"><strong>🧮 Tax ${data.taxRate ? `(${data.taxRate}%)` : ''}:</strong> ₹ ${formatNumber(data.tax)}</div>`;
    }
    if (data.total !== null && data.total !== undefined) {
        html += `<div class="summary-item" style="background-color: rgba(140, 90, 68, 0.3); font-size: 1.1em;"><strong>💵 Total:</strong> ₹ ${formatNumber(data.total)}</div>`;
    }
    
    // Vendor Info
    if (data.vendorInfo && Object.keys(data.vendorInfo).length > 0) {
        html += '<h4 style="margin-top: 20px; margin-bottom: 10px;">Vendor Information</h4>';
        if (data.vendorInfo.address) {
            html += `<div class="summary-item"><strong>📍 Address:</strong> ${escapeHtml(data.vendorInfo.address)}</div>`;
        }
        if (data.vendorInfo.phone) {
            html += `<div class="summary-item"><strong>📞 Phone:</strong> ${escapeHtml(data.vendorInfo.phone)}</div>`;
        }
        if (data.vendorInfo.email) {
            html += `<div class="summary-item"><strong>✉️ Email:</strong> ${escapeHtml(data.vendorInfo.email)}</div>`;
        }
        if (data.vendorInfo.gstin) {
            html += `<div class="summary-item"><strong>🏛️ GSTIN:</strong> ${escapeHtml(data.vendorInfo.gstin)}</div>`;
        }
    }
    
    // Customer Info
    if (data.customerInfo && Object.keys(data.customerInfo).length > 0) {
        html += '<h4 style="margin-top: 20px; margin-bottom: 10px;">Customer Information</h4>';
        if (data.customerInfo.name) {
            html += `<div class="summary-item"><strong>👤 Name:</strong> ${escapeHtml(data.customerInfo.name)}</div>`;
        }
        if (data.customerInfo.address) {
            html += `<div class="summary-item"><strong>📍 Address:</strong> ${escapeHtml(data.customerInfo.address)}</div>`;
        }
    }
    
    // Items
    if (data.items && data.items.length > 0) {
        html += '<h4 style="margin-top: 20px; margin-bottom: 10px;">📦 Line Items</h4>';
        html += '<ul style="margin: 10px 0; padding-left: 20px;">';
        data.items.forEach(item => {
            html += `<li>${escapeHtml(item.description || '-')} - Qty: ${item.quantity || '-'} - Unit Price: ₹ ${formatNumber(item.unitPrice || 0)} - Amount: ₹ ${formatNumber(item.amount || 0)}</li>`;
        });
        html += '</ul>';
    }
    
    html += '</div>';

    // Raw text section
    if (data.rawText) {
        const structuredText = structureRawTextAsHTML(data.rawText);
        const textId = `raw-text-${Date.now()}`;
        html += '<h4 style="margin-top: 30px;">Full Extracted Text</h4>';
        html += `<div class="raw-text-content invoice-structured" id="${textId}" style="background: rgba(0, 0, 0, 0.2); padding: 15px; border-radius: 5px; max-height: 400px; overflow-y: auto;">${structuredText}</div>`;
        html += '<button class="export-btn" onclick="copyRawText(\'' + textId + '\', event)" style="margin-top: 10px;">📋 Copy Text</button>';
    }
    
    // Export buttons
    html += '<div class="export-buttons">';
    html += '<button class="export-btn" onclick="exportToPDF()">📄 Export PDF</button>';
    html += '<button class="export-btn" onclick="exportToPNG()">🖼️ Export PNG</button>';
    html += '<button class="export-btn" onclick="exportToJPG()">📷 Export JPG</button>';
    html += '</div>';
    
    resultsContainer.innerHTML = html;
    resultsContainer.style.display = 'block';
    
    // Scroll to results
    resultsContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Format date
function formatDate(dateString) {
    if (!dateString) return '-';
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    } catch (e) {
        return dateString;
    }
}

// Format number with Indian number system
function formatNumber(num) {
    if (num === null || num === undefined) return '0.00';
    return parseFloat(num).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Format raw text for better readability with invoice structure
function formatRawText(text) {
    if (!text) return '';
    
    // Split text into lines
    let lines = text.split('\n');
    
    // Clean up lines: remove excessive whitespace, preserve structure
    let formattedLines = [];
    let previousEmpty = false;
    
    for (let i = 0; i < lines.length; i++) {
        let line = lines[i];
        
        // Remove leading/trailing whitespace
        let cleaned = line.trim();
        
        // Handle empty lines - keep max 1 empty line between content
        if (cleaned === '') {
            if (!previousEmpty && formattedLines.length > 0) {
                formattedLines.push('');
                previousEmpty = true;
            }
            continue;
        }
        
        previousEmpty = false;
        
        // Add spacing after colons if not already present
        cleaned = cleaned.replace(/:([^\s])/g, ': $1');
        
        // Add spacing around currency symbols if not already spaced
        cleaned = cleaned.replace(/([^\s])₹/g, '$1 ₹');
        cleaned = cleaned.replace(/₹([^\s])/g, '₹ $1');
        cleaned = cleaned.replace(/([^\s])\$/g, '$1 $');
        cleaned = cleaned.replace(/\$([^\s])/g, '$ $1');
        cleaned = cleaned.replace(/([^\s])€/g, '$1 €');
        cleaned = cleaned.replace(/€([^\s])/g, '€ $1');
        
        // Add spacing around common separators
        cleaned = cleaned.replace(/\|/g, ' | ');
        
        // Replace multiple dashes with em dash
        cleaned = cleaned.replace(/-{3,}/g, ' — ');
        
        // Clean up multiple spaces (but preserve single spaces)
        cleaned = cleaned.replace(/\s{2,}/g, ' ');
        
        // Add line if it has content
        if (cleaned.length > 0) {
            formattedLines.push(cleaned);
        }
    }
    
    // Join lines back together
    let formatted = formattedLines.join('\n');
    
    // Clean up the final text - remove leading/trailing whitespace
    formatted = formatted.trim();
    
    return formatted;
}

// Structure raw text into HTML tables format
function structureRawTextAsHTML(text) {
    if (!text) return '';
    
    const formatted = formatRawText(text);
    const lines = formatted.split('\n');
    
    // Create structured sections
    let structured = {
        header: [],
        billTo: [],
        shipTo: [],
        items: [],
        totals: [],
        footer: []
    };
    
    let currentSection = 'header';
    let foundInvoice = false;
    let foundBillTo = false;
    let foundShipTo = false;
    let foundItems = false;
    let foundTotals = false;
    
    // Keywords to identify sections
    const invoiceKeywords = ['invoice', 'bill', 'receipt', 'tax invoice'];
    const billToKeywords = ['bill to', 'billed to', 'customer', 'client'];
    const shipToKeywords = ['ship to', 'shipped to', 'delivery', 'deliver to'];
    const itemsKeywords = ['item', 'description', 'qty', 'quantity', 'unit price', 'amount', 'total'];
    const totalsKeywords = ['subtotal', 'sub total', 'tax', 'gst', 'grand total', 'total amount', 'balance due'];
    const footerKeywords = ['thank', 'thanks', 'appreciate', 'note'];
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].toLowerCase();
        const originalLine = lines[i];
        
        // Check for section transitions (order matters)
        if (footerKeywords.some(keyword => line.includes(keyword)) && foundTotals) {
            currentSection = 'footer';
        } else if (totalsKeywords.some(keyword => line.includes(keyword))) {
            if (!foundTotals) {
                foundTotals = true;
                currentSection = 'totals';
            }
        } else if (itemsKeywords.some(keyword => line.includes(keyword))) {
            if (!foundItems) {
                foundItems = true;
                currentSection = 'items';
            }
        } else if (shipToKeywords.some(keyword => line.includes(keyword))) {
            if (!foundShipTo) {
                foundShipTo = true;
                currentSection = 'shipTo';
            }
        } else if (billToKeywords.some(keyword => line.includes(keyword))) {
            if (!foundBillTo) {
                foundBillTo = true;
                currentSection = 'billTo';
            }
        } else if (invoiceKeywords.some(keyword => line.includes(keyword))) {
            if (!foundInvoice) {
                foundInvoice = true;
                currentSection = 'header';
            }
        }
        
        // Add line to current section
        if (currentSection === 'header') {
            structured.header.push(originalLine);
        } else if (currentSection === 'billTo') {
            structured.billTo.push(originalLine);
        } else if (currentSection === 'shipTo') {
            structured.shipTo.push(originalLine);
        } else if (currentSection === 'items') {
            structured.items.push(originalLine);
        } else if (currentSection === 'totals') {
            structured.totals.push(originalLine);
        } else if (currentSection === 'footer') {
            structured.footer.push(originalLine);
        } else {
            structured.header.push(originalLine);
        }
    }
    
    // Build HTML output
    let html = '';
    
    // Header section
    if (structured.header.length > 0) {
        html += '<div class="invoice-text-header">';
        html += '<h3>INVOICE</h3>';
        html += '<div class="invoice-text-content">';
        structured.header.forEach(line => {
            if (line.trim()) html += '<p>' + escapeHtml(line) + '</p>';
        });
        html += '</div></div>';
    }
    
    // Bill To section
    if (structured.billTo.length > 0) {
        html += '<table class="invoice-text-table">';
        html += '<thead><tr><th colspan="2">BILL TO</th></tr></thead>';
        html += '<tbody>';
        structured.billTo.forEach(line => {
            if (line.trim()) {
                const parts = line.split(':').map(p => p.trim());
                if (parts.length === 2) {
                    html += `<tr><td class="label">${escapeHtml(parts[0])}:</td><td>${escapeHtml(parts[1])}</td></tr>`;
                } else {
                    html += `<tr><td colspan="2">${escapeHtml(line)}</td></tr>`;
                }
            }
        });
        html += '</tbody></table>';
    }
    
    // Ship To section
    if (structured.shipTo.length > 0) {
        html += '<table class="invoice-text-table">';
        html += '<thead><tr><th colspan="2">SHIP TO</th></tr></thead>';
        html += '<tbody>';
        structured.shipTo.forEach(line => {
            if (line.trim()) {
                const parts = line.split(':').map(p => p.trim());
                if (parts.length === 2) {
                    html += `<tr><td class="label">${escapeHtml(parts[0])}:</td><td>${escapeHtml(parts[1])}</td></tr>`;
                } else {
                    html += `<tr><td colspan="2">${escapeHtml(line)}</td></tr>`;
                }
            }
        });
        html += '</tbody></table>';
    }
    
    // Items section
    if (structured.items.length > 0) {
        html += '<table class="invoice-text-table items-table-text">';
        html += '<thead><tr><th>QTY</th><th>DESCRIPTION</th><th>UNIT PRICE</th><th>TOTAL</th></tr></thead>';
        html += '<tbody>';
        structured.items.forEach(line => {
            if (line.trim()) {
                const parts = line.split(/\s{2,}|\t|\|/).map(p => p.trim()).filter(p => p);
                if (parts.length >= 3) {
                    html += `<tr><td>${escapeHtml(parts[0] || '')}</td><td>${escapeHtml(parts[1] || '')}</td><td>${escapeHtml(parts[2] || '')}</td><td>${escapeHtml(parts[3] || parts[2] || '')}</td></tr>`;
                } else {
                    html += `<tr><td colspan="4">${escapeHtml(line)}</td></tr>`;
                }
            }
        });
        html += '</tbody></table>';
    }
    
    // Totals section
    if (structured.totals.length > 0) {
        html += '<table class="invoice-text-table totals-table-text">';
        html += '<thead><tr><th colspan="2">SUMMARY</th></tr></thead>';
        html += '<tbody>';
        structured.totals.forEach(line => {
            if (line.trim()) {
                const parts = line.split(':').map(p => p.trim());
                if (parts.length === 2) {
                    html += `<tr><td class="label">${escapeHtml(parts[0])}:</td><td class="value">${escapeHtml(parts[1])}</td></tr>`;
                } else {
                    html += `<tr><td colspan="2">${escapeHtml(line)}</td></tr>`;
                }
            }
        });
        html += '</tbody></table>';
    }
    
    // Footer section
    if (structured.footer.length > 0) {
        html += '<div class="invoice-text-footer">';
        structured.footer.forEach(line => {
            if (line.trim()) html += '<p>' + escapeHtml(line) + '</p>';
        });
        html += '</div>';
    }
    
    // If no structure found, return original formatted text
    if (html === '') {
        html = '<div class="invoice-text-content">';
        formatted.split('\n').forEach(line => {
            if (line.trim()) html += '<p>' + escapeHtml(line) + '</p>';
        });
        html += '</div>';
    }
    
    return html;
}

// Structure raw text into invoice-like format (for text export)
function structureRawText(text) {
    if (!text) return '';
    
    const formatted = formatRawText(text);
    const lines = formatted.split('\n');
    
    // Create structured sections
    let structured = {
        header: [],
        billTo: [],
        shipTo: [],
        items: [],
        totals: [],
        footer: []
    };
    
    let currentSection = 'header';
    let foundInvoice = false;
    let foundBillTo = false;
    let foundShipTo = false;
    let foundItems = false;
    let foundTotals = false;
    
    // Keywords to identify sections
    const invoiceKeywords = ['invoice', 'bill', 'receipt', 'tax invoice'];
    const billToKeywords = ['bill to', 'billed to', 'customer', 'client'];
    const shipToKeywords = ['ship to', 'shipped to', 'delivery', 'deliver to'];
    const itemsKeywords = ['item', 'description', 'qty', 'quantity', 'unit price', 'amount', 'total'];
    const totalsKeywords = ['subtotal', 'sub total', 'tax', 'gst', 'grand total', 'total amount', 'balance due'];
    const footerKeywords = ['thank', 'thanks', 'appreciate', 'note'];
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].toLowerCase();
        const originalLine = lines[i];
        let sectionChanged = false;
        
        // Check for section transitions (order matters)
        if (footerKeywords.some(keyword => line.includes(keyword)) && foundTotals) {
            currentSection = 'footer';
            sectionChanged = true;
        } else if (totalsKeywords.some(keyword => line.includes(keyword))) {
            if (!foundTotals) {
                foundTotals = true;
                currentSection = 'totals';
                sectionChanged = true;
            }
        } else if (itemsKeywords.some(keyword => line.includes(keyword))) {
            if (!foundItems) {
                foundItems = true;
                currentSection = 'items';
                sectionChanged = true;
            }
        } else if (shipToKeywords.some(keyword => line.includes(keyword))) {
            if (!foundShipTo) {
                foundShipTo = true;
                currentSection = 'shipTo';
                sectionChanged = true;
            }
        } else if (billToKeywords.some(keyword => line.includes(keyword))) {
            if (!foundBillTo) {
                foundBillTo = true;
                currentSection = 'billTo';
                sectionChanged = true;
            }
        } else if (invoiceKeywords.some(keyword => line.includes(keyword))) {
            if (!foundInvoice) {
                foundInvoice = true;
                currentSection = 'header';
                sectionChanged = true;
            }
        }
        
        // Add line to current section
        if (currentSection === 'header') {
            structured.header.push(originalLine);
        } else if (currentSection === 'billTo') {
            structured.billTo.push(originalLine);
        } else if (currentSection === 'shipTo') {
            structured.shipTo.push(originalLine);
        } else if (currentSection === 'items') {
            structured.items.push(originalLine);
        } else if (currentSection === 'totals') {
            structured.totals.push(originalLine);
        } else if (currentSection === 'footer') {
            structured.footer.push(originalLine);
        } else {
            // Default to header if no section identified
            structured.header.push(originalLine);
        }
    }
    
    // Build formatted output with clean invoice structure
    let output = [];
    
    // Helper function to pad strings safely
    function padString(str, length, char = ' ') {
        str = String(str || '');
        if (str.length > length) return str.substring(0, length);
        return str + char.repeat(Math.max(0, length - str.length));
    }
    
    // Header section
    if (structured.header.length > 0) {
        output.push('='.repeat(60));
        output.push('                          INVOICE                          ');
        output.push('='.repeat(60));
        output.push('');
        structured.header.forEach(line => {
            if (line.trim()) output.push(line);
        });
        output.push('');
    }
    
    // Bill To section
    if (structured.billTo.length > 0) {
        output.push('+------------------------------------------------------------+');
        output.push('|                      BILL TO                              |');
        output.push('+------------------------------------------------------------+');
        structured.billTo.forEach(line => {
            if (line.trim()) {
                const padded = padString(line.trim(), 58);
                output.push('| ' + padded + ' |');
            }
        });
        output.push('+------------------------------------------------------------+');
        output.push('');
    }
    
    // Ship To section
    if (structured.shipTo.length > 0) {
        output.push('+------------------------------------------------------------+');
        output.push('|                      SHIP TO                              |');
        output.push('+------------------------------------------------------------+');
        structured.shipTo.forEach(line => {
            if (line.trim()) {
                const padded = padString(line.trim(), 58);
                output.push('| ' + padded + ' |');
            }
        });
        output.push('+------------------------------------------------------------+');
        output.push('');
    }
    
    // Items section
    if (structured.items.length > 0) {
        output.push('+----------+------------------------------+-----------+----------+');
        output.push('|   QTY    |        DESCRIPTION           |UNIT PRICE |  TOTAL   |');
        output.push('+----------+------------------------------+-----------+----------+');
        structured.items.forEach(line => {
            if (line.trim()) {
                // Try to format as table row if it looks like tabular data
                const parts = line.split(/\s{2,}|\t|\|/).map(p => p.trim()).filter(p => p);
                if (parts.length >= 3) {
                    const qty = padString(parts[0] || '', 8);
                    const desc = padString(parts[1] || '', 28);
                    const price = padString(parts[2] || '', 9);
                    const total = padString(parts[3] || parts[2] || '', 8);
                    output.push(`| ${qty} | ${desc} | ${price} | ${total} |`);
                } else {
                    const padded = padString(line.trim(), 56);
                    output.push('| ' + padded + ' |');
                }
            }
        });
        output.push('+----------+------------------------------+-----------+----------+');
        output.push('');
    }
    
    // Totals section
    if (structured.totals.length > 0) {
        output.push('+------------------------------------------------------------+');
        output.push('|                         SUMMARY                           |');
        output.push('+------------------------------------------------------------+');
        structured.totals.forEach(line => {
            if (line.trim()) {
                const parts = line.split(':');
                if (parts.length === 2) {
                    const label = padString(parts[0].trim(), 30);
                    const value = padString(parts[1].trim(), 26);
                    output.push('| ' + label + ' : ' + value + ' |');
                } else {
                    const padded = padString(line.trim(), 58);
                    output.push('| ' + padded + ' |');
                }
            }
        });
        output.push('+------------------------------------------------------------+');
        output.push('');
    }
    
    // Footer section
    if (structured.footer.length > 0) {
        output.push('');
        structured.footer.forEach(line => {
            if (line.trim()) output.push('    ' + line);
        });
        output.push('');
    }
    
    // If no structure found, return original formatted text with header
    if (output.length <= 5) {
        output = [];
        output.push('='.repeat(60));
        output.push('                     EXTRACTED TEXT                        ');
        output.push('='.repeat(60));
        output.push('');
        output.push(formatted);
        output.push('');
    }
    
    return output.join('\n');
}

// Show error
function showError(message) {
    loadingIndicator.style.display = 'none';
    resultsContainer.innerHTML = `
        <h3>Error</h3>
        <p>${escapeHtml(message)}</p>
        <button class="export-btn" onclick="location.reload()" style="margin-top: 15px;">Try Again</button>
    `;
    resultsContainer.style.display = 'block';
}

// Reset upload
function resetUpload() {
    fileInput.value = '';
    previewImage.style.display = 'none';
    loadingIndicator.style.display = 'none';
    resultsContainer.style.display = 'none';
    currentInvoiceData = null;
}

// Export functions
async function exportToPDF() {
    if (!currentInvoiceData) {
        alert('No invoice data to export');
        return;
    }
    
    try {
        // Get the extracted text HTML element from results container
        const rawTextElement = resultsContainer.querySelector('.raw-text-content.invoice-structured');
        
        if (!rawTextElement) {
            alert('No extracted text available to export. Please process an invoice first.');
            return;
        }
        
        // Create a temporary container for better PDF rendering
        const tempContainer = document.createElement('div');
        tempContainer.style.position = 'absolute';
        tempContainer.style.left = '-9999px';
        tempContainer.style.width = '800px'; // Fixed width for consistent rendering
        tempContainer.style.maxWidth = '800px';
        tempContainer.style.padding = '40px';
        tempContainer.style.backgroundColor = '#fefefe';
        tempContainer.style.fontFamily = "'Times New Roman', Times, serif";
        tempContainer.style.boxSizing = 'border-box';
        tempContainer.style.overflow = 'hidden';
        
        // Clone the content
        const clonedContent = rawTextElement.cloneNode(true);
        tempContainer.appendChild(clonedContent);
        document.body.appendChild(tempContainer);
        
        // Use html2canvas to capture the HTML table content
        const canvas = await html2canvas(tempContainer, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#fefefe',
            logging: false,
            width: tempContainer.offsetWidth,
            height: tempContainer.offsetHeight
        });
        
        // Remove temporary container
        document.body.removeChild(tempContainer);
        
        const imgData = canvas.toDataURL('image/png');
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        
        const imgWidth = 210; // A4 width in mm
        const pageHeight = 297; // A4 height in mm
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        let heightLeft = imgHeight;
        let position = 0;
        
        // Add first page
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
        
        // Add additional pages if needed
        while (heightLeft > 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;
        }
        
        const fileName = `invoice_${currentInvoiceData.invoiceNumber || 'export'}_${Date.now()}.pdf`;
        pdf.save(fileName);
    } catch (error) {
        console.error('Error exporting PDF:', error);
        alert('Error exporting PDF. Please try again.');
    }
}

async function exportToPNG() {
    if (!currentInvoiceData) {
        alert('No invoice data to export');
        return;
    }
    
    try {
        // Get the extracted text HTML element from results container
        const rawTextElement = resultsContainer.querySelector('.raw-text-content.invoice-structured');
        
        if (!rawTextElement) {
            alert('No extracted text available to export. Please process an invoice first.');
            return;
        }
        
        // Create a temporary container for better rendering
        const tempContainer = document.createElement('div');
        tempContainer.style.position = 'absolute';
        tempContainer.style.left = '-9999px';
        tempContainer.style.width = '800px';
        tempContainer.style.maxWidth = '800px';
        tempContainer.style.padding = '40px';
        tempContainer.style.backgroundColor = '#fefefe';
        tempContainer.style.fontFamily = "'Times New Roman', Times, serif";
        tempContainer.style.boxSizing = 'border-box';
        tempContainer.style.overflow = 'hidden';
        
        // Clone the content
        const clonedContent = rawTextElement.cloneNode(true);
        tempContainer.appendChild(clonedContent);
        document.body.appendChild(tempContainer);
        
        // Use html2canvas to capture the HTML table content
        const canvas = await html2canvas(tempContainer, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#fefefe',
            logging: false,
            width: tempContainer.offsetWidth,
            height: tempContainer.offsetHeight
        });
        
        // Remove temporary container
        document.body.removeChild(tempContainer);
        
        // Convert canvas to blob and download
        canvas.toBlob((blob) => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `invoice_${currentInvoiceData.invoiceNumber || 'export'}_${Date.now()}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 'image/png');
    } catch (error) {
        console.error('Error exporting PNG:', error);
        alert('Error exporting PNG. Please try again.');
    }
}

async function exportToJPG() {
    if (!currentInvoiceData) {
        alert('No invoice data to export');
        return;
    }
    
    try {
        // Get the extracted text HTML element
        const rawTextElement = document.querySelector('.raw-text-content.invoice-structured');
        
        if (!rawTextElement) {
            alert('No extracted text available to export');
            return;
        }
        
        // Create a temporary container for better rendering
        const tempContainer = document.createElement('div');
        tempContainer.style.position = 'absolute';
        tempContainer.style.left = '-9999px';
        tempContainer.style.width = '800px';
        tempContainer.style.padding = '40px';
        tempContainer.style.backgroundColor = '#ffffff';
        tempContainer.style.fontFamily = "'Times New Roman', Times, serif";
        
        // Clone the content
        const clonedContent = rawTextElement.cloneNode(true);
        tempContainer.appendChild(clonedContent);
        document.body.appendChild(tempContainer);
        
        // Use html2canvas to capture the HTML table content
        const canvas = await html2canvas(tempContainer, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            logging: false,
            width: tempContainer.offsetWidth,
            height: tempContainer.offsetHeight
        });
        
        // Remove temporary container
        document.body.removeChild(tempContainer);
        
        // Convert canvas to blob and download
        canvas.toBlob((blob) => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `invoice_${currentInvoiceData.invoiceNumber || 'export'}_${Date.now()}.jpg`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 'image/jpeg', 0.95);
    } catch (error) {
        console.error('Error exporting JPG:', error);
        alert('Error exporting JPG. Please try again.');
    }
}

// Copy raw text to clipboard
function copyRawText(textId, event) {
    try {
        // Get the raw text (without HTML formatting)
        const rawText = currentInvoiceData?.rawText || '';
        // Use the text version (not HTML) for clipboard
        const formattedText = structureRawText(rawText);
        
        // Copy to clipboard
        navigator.clipboard.writeText(formattedText).then(() => {
            // Show success message
            const button = event ? event.target : document.querySelector('.btn-copy');
            if (button) {
                const originalText = button.textContent;
                button.textContent = '✓ Copied!';
                button.style.background = '#10b981';
                button.style.color = 'white';
                
                setTimeout(() => {
                    button.textContent = originalText;
                    button.style.background = '';
                    button.style.color = '';
                }, 2000);
            }
        }).catch(err => {
            console.error('Failed to copy text:', err);
            // Fallback for browsers that don't support clipboard API
            const textArea = document.createElement('textarea');
            textArea.value = formattedText;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            document.body.appendChild(textArea);
            textArea.select();
            try {
                document.execCommand('copy');
                alert('Text copied to clipboard!');
            } catch (e) {
                alert('Failed to copy text. Please select and copy manually.');
            }
            document.body.removeChild(textArea);
        });
    } catch (error) {
        console.error('Error copying text:', error);
        alert('Error copying text. Please try again.');
    }
}

