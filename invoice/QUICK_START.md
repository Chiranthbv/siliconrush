# Quick Start Guide - How to Run

## 🚀 Step-by-Step Instructions

### 1. Open Terminal in VS Code
- Press `Ctrl + ~` (or `` Ctrl + ` ``)
- Or go to: **Terminal → New Terminal**

### 2. Navigate to Project Folder (if not already there)
```bash
cd c:\Users\karth\OneDrive\Desktop\pes-hackathon\invoice
```

### 3. Install Dependencies
```bash
npm install
```
Wait for all packages to install (this may take 1-2 minutes)

### 4. Create .env File
Create a file named `.env` in the root directory with:
```
OPENAI_API_KEY=your_openai_api_key_here
PORT=3000
```

**To get OpenAI API Key:**
1. Go to https://platform.openai.com/api-keys
2. Sign up or log in
3. Create a new API key
4. Copy and paste it in the `.env` file

### 5. Start the Server
```bash
npm start
```

You should see:
```
Server running on http://localhost:3000
```

### 6. Open in Browser
Open your web browser and go to:
```
http://localhost:3000
```

### 7. Use the Application
1. Click "Choose File" or drag and drop an invoice/bill
2. Wait for AI processing (10-30 seconds)
3. View the processed invoice data
4. Export as PDF, PNG, or JPG

## 📍 Where to Run Commands

### Option 1: VS Code Integrated Terminal (Recommended)
- Open VS Code
- Open the project folder
- Press `Ctrl + ~` to open terminal
- Run commands in the terminal

### Option 2: Windows Command Prompt
1. Open Command Prompt (cmd)
2. Navigate to project folder:
   ```bash
   cd c:\Users\karth\OneDrive\Desktop\pes-hackathon\invoice
   ```
3. Run commands

### Option 3: Windows PowerShell
1. Open PowerShell
2. Navigate to project folder:
   ```bash
   cd c:\Users\karth\OneDrive\Desktop\pes-hackathon\invoice
   ```
3. Run commands

## 🔧 Troubleshooting

### If `npm install` fails:
- Make sure Node.js is installed: `node --version`
- Should be v14 or higher
- Download from: https://nodejs.org/

### If server doesn't start:
- Check if port 3000 is already in use
- Change PORT in `.env` file to another number (e.g., 3001)
- Make sure `.env` file exists in root directory

### If API key error:
- Make sure `.env` file has correct API key
- Check API key is valid at OpenAI platform
- Ensure you have API credits

## 📝 Quick Command Reference

```bash
# Install dependencies
npm install

# Start server
npm start

# Start server with auto-reload (development)
npm run dev

# Check nodejs version
nodejs --version
```

## 🌐 Access the Application

Once server is running:
- **Local URL**: http://localhost:3000
- **Network URL**: http://localhost:3000 (same machine)
- Open in any modern browser (Chrome, Firefox, Edge, Safari)

## ✅ Success Indicators

You'll know it's working when:
1. Terminal shows: `Server running on http://localhost:3000`
2. Browser opens and shows the upload interface
3. You can upload files and see processing

## 🆘 Need Help?

- Check `SETUP.md` for detailed setup instructions
- Check `README.md` for full documentation
- Check terminal for error messages
- Make sure all dependencies are installed

