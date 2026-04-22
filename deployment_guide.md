# Hosting Guide: QRscanAI on Windows Server

This guide provides step-by-step instructions to host your QRscanAI application on your Windows Server (`185.188.127.13`).

## Prerequisites

1. **Python**: Download and install [Python 3.10+](https://www.python.org/downloads/windows/).
2. **Node.js**: Download and install [Node.js LTSC](https://nodejs.org/).
3. **Firewall**: Open port **8001** (Backend) and **5173** (Frontend - if running in dev mode) or **80** (if serving build).

---

## Step 1: Transport Code via RDP

1. Copy the `QRscanAI` folder from your local machine.
2. In your RDP session, paste it into a directory like `C:\inetpub\wwwroot\QRscanAI` or `C:\Apps\QRscanAI`.

---

## Step 2: Backend Setup

1. Open **Command Prompt** or **PowerShell** and navigate to the backend folder:
   ```powershell
   cd C:\path\to\QRscanAI\backend
   ```
2. Create and activate a Virtual Environment:
   ```powershell
   python -m venv venv
   .\venv\Scripts\activate
   ```
3. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
4. Run Migrations (if any):
   ```powershell
   python manage.py migrate
   ```
5. Start the Backend:
   ```powershell
   python manage.py runserver 0.0.0.0:8001
   ```
   > [!TIP]
   > For production, use a production-ready server like `waitress`:
   > `pip install waitress`
   > `waitress-serve --port=8001 config.wsgi:application`

---

## Step 3: Frontend Setup

1. Open another terminal and navigate to the frontend folder:
   ```powershell
   cd C:\path\to\QRscanAI\frontend
   ```
2. Install dependencies:
   ```powershell
   npm install
   ```
3. **Option A: Production Build (Recommended)**
   - Build the project:
     ```powershell
     npm run build
     ```
   - Serve the resulting `dist` folder using **IIS** or a simple server like `serve`:
     ```powershell
     npm install -g serve
     serve -s dist -l 5173
     ```
4. **Option B: Development Mode (Quick Start)**
   ```powershell
   npm run dev -- --host 0.0.0.0
   ```

---

## Step 4: Windows Firewall Configuration (CRITICAL)

1. Open **Windows Defender Firewall with Advanced Security**.
2. Click **Inbound Rules** -> **New Rule...**
3. Select **Port** -> **TCP**.
4. Specific local ports: `8001, 5173`.
5. Allow the connection.
6. Name it "QRscanAI Ports".

---

## Step 5: Hosting properly as Services (Advanced)

To keep the apps running after you close the RDP window, use **PM2**:
1. Install PM2: `npm install -g pm2`
2. Start Backend:
   ```powershell
   pm2 start "waitress-serve --port=8001 config.wsgi:application" --name "qr-backend"
   ```
3. Start Frontend:
   ```powershell
   pm2 serve dist 5173 --name "qr-frontend" --spa
   ```
4. Save the process list: `pm2 save`
