# How to Run the AI Invoice Processor

## 📋 Prerequisites

1. **Node.js installed** (v14 or higher)
   - Check if installed: `node --version`
   - Download from: https://nodejs.org/

2. **OpenAI API Key**
   - Get from: https://platform.openai.com/api-keys

---

## 🚀 Step-by-Step Instructions

### Step 1: Open Terminal in VS Code

**In VS Code:**
- Press `Ctrl + ~` (Control + Tilde) to open terminal
- Or go to: **Terminal → New Terminal**

**OR**

**In Windows:**
- Open Command Prompt or PowerShell
- Navigate to project folder:
  ```bash
  cd c:\Users\karth\OneDrive\Desktop\pes-hackathon\invoice
  ```

---

### Step 2: Install Dependencies

**Run this command:**
```bash
npm install
```

**What it does:**
- Installs all required packages (Express, OpenAI, Tesseract, etc.)
- Takes 1-2 minutes
- You'll see a lot of output as packages are installed

**Expected output:**
```
added 250 packages in 2m
```

---

### Step 3: Create .env File

**Create a file named `.env` in the root directory:**

**Location:** `c:\Users\karth\OneDrive\Desktop\pes-hackathon\invoice\.env`

**Content:**
```
OPENAI_API_KEY=sk-your-api-key-here
PORT=3000
```

**How to create:**
1. In VS Code, right-click in the folder
2. Select "New File"
3. Name it `.env` (with the dot at the beginning)
4. Add the content above
5. Replace `sk-your-api-key-here` with your actual OpenAI API key

**To get OpenAI API Key:**
1. Go to https://platform.openai.com/api-keys
2. Sign up or log in
3. Click "Create new secret key"
4. Copy the key (starts with `sk-`)
5. Paste it in the `.env` file

---

### Step 4: Start the Server

**Run this command:**
```bash
npm start
```

**What you'll see:**
```
Server running on http://localhost:3000
```

**If you see an error:**
- Check if `.env` file exists
- Check if OpenAI API key is correct
- Check if port 3000 is already in use

---

### Step 5: Open in Browser

**Open your web browser and go to:**
```
http://localhost:3000
```

**Or:**
```
http://127.0.0.1:3000
```

**What you'll see:**
- A beautiful interface with "AI Invoice Processor" title
- An upload area to drag and drop files
- A "Choose File" button

---

### Step 6: Use the Application

1. **Upload an invoice/bill:**
   - Click "Choose File" button
   - Select a PNG, JPG, HEIC, or PDF file
   - Or drag and drop the file into the upload area

2. **Wait for processing:**
   - You'll see a loading spinner
   - Processing takes 10-30 seconds
   - AI extracts data from the invoice

3. **View results:**
   - Invoice data will be displayed
   - All amounts in Indian Rupees (₹)
   - Vendor info, items, taxes, totals

4. **Export:**
   - Click "Export PDF" to download as PDF
   - Click "Export PNG" to download as PNG
   - Click "Export JPG" to download as JPG

---

## 🔄 Development Mode (Auto-reload)

**For development with auto-reload:**
```bash
npm run dev
```

**What it does:**
- Starts server with nodemon
- Automatically restarts when you change code
- Useful for development

---

## 🛑 Stop the Server

**To stop the server:**
- Press `Ctrl + C` in the terminal
- Or close the terminal window

---

## 📝 Quick Command Reference

```bash
# Check nodejs version
nodejs --version

# Install dependencies
npm install

# Start server
npm start

# Start server with auto-reload
npm run dev

# Stop server
Ctrl + C
```

---

## ⚠️ Troubleshooting

### Error: "Cannot find module"
**Solution:**
```bash
npm install
```

### Error: "Port 3000 is already in use"
**Solution:**
- Change PORT in `.env` file to another number (e.g., 3001)
- Or stop the process using port 3000

### Error: "OPENAI_API_KEY is required"
**Solution:**
- Make sure `.env` file exists in root directory
- Make sure API key is correct
- Restart the server

### Error: "Cannot read property 'text'"
**Solution:**
- Make sure all dependencies are installed
- Run `npm install` again

### Server starts but browser shows error
**Solution:**
- Check if server is running (look at terminal)
- Check if URL is correct: `http://localhost:3000`
- Try refreshing the page

---

## ✅ Success Checklist

- [ ] Node.js installed
- [ ] Dependencies installed (`npm install`)
- [ ] `.env` file created with API key
- [ ] Server running (`npm start`)
- [ ] Browser opens `http://localhost:3000`
- [ ] Can upload files
- [ ] Can see processed invoice data

---

## 🎯 Quick Start (TL;DR)

```bash
# 1. Install dependencies
npm install

# 2. Create .env file with OpenAI API key
# OPENAI_API_KEY=sk-your-key-here
# PORT=3000

# 3. Start server
npm start

# 4. Open browser
# http://localhost:3000
```

---

## 📞 Need Help?

- Check `README.md` for full documentation
- Check `SETUP.md` for detailed setup
- Check terminal for error messages
- Make sure all prerequisites are met

---

## 🎉 You're All Set!

Once the server is running, you can:
- Upload invoices and bills
- Extract data using AI
- View processed data
- Export as PDF, PNG, or JPG

Happy coding! 🚀

