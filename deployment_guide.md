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

## Step 6: Ngrok Tunneling for HTTPS and External Access

To enable microphone access (which requires HTTPS) and allow external access, use ngrok for tunneling.

1. **Download and Install ngrok**:
   - Go to [ngrok.com](https://ngrok.com) and download the Windows version.
   - Extract and place `ngrok.exe` in a folder (e.g., `C:\ngrok`).

2. **Authenticate ngrok** (one-time setup):
   ```powershell
   cd C:\path\to\ngrok
   .\ngrok authtoken YOUR_AUTH_TOKEN
   ```
   Get your auth token from ngrok dashboard.

3. **Tunnel the Backend**:
   ```powershell
   .\ngrok http 8001
   ```
   Note the HTTPS URL (e.g., `https://abc123.ngrok.io`).

4. **Tunnel the Frontend** (choose one option):
   - **Development Mode**:
     ```powershell
     .\ngrok http 5173
     ```
   - **Production Mode** (after building):
     - First build: `npm run build`
     - Serve: `npx serve -s dist -l 3000` (or any port)
     - Tunnel: `.\ngrok http 3000`

5. **Set Environment Variables**:
   Create a `.env` file in the backend folder or set system environment variables:
   ```
   FRONTEND_URL=https://your-frontend-ngrok-url.ngrok.io
   ALLOWED_HOSTS=185.188.127.13,localhost,127.0.0.1,your-backend-ngrok-domain.ngrok.io
   ```
   For the frontend, create a `.env` file in the frontend folder:
   ```
   VITE_API_BASE_URL=https://your-backend-ngrok-url.ngrok.io
   ```

6. **Update ALLOWED_HOSTS** (if needed):
   In `backend/config/settings.py`, ALLOWED_HOSTS is now configurable via env var. If not set, it defaults to the original values. Include your ngrok domains in the ALLOWED_HOSTS env var as shown above.

7. **Restart Services**:
   - Restart backend and frontend after setting env vars.
   - If FRONTEND_URL changed, regenerate QR codes: In Django shell, run `python manage.py shell` and execute:
     ```python
     from products.models import Product
     for p in Product.objects.all():
         p.save()  # This regenerates QR with new URL
     ```
   - Or reseed data: `python manage.py shell < seed_data.py`

---

## Step 7: Hosting properly as Services (Advanced)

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
