# Hosting Guide: QRscanAI on Linux Server

This guide explains how to deploy QRscanAI on your Linux server at `185.188.127.28`, using `ai.hitechdata.net` and free SSL from Let’s Encrypt via Nginx.

## A. What the deployment does

- Backend: Django app on port `8001`
- Frontend: Vite build served as static files
- Reverse proxy: Nginx on ports `80/443`
- SSL: free Let’s Encrypt certificate for `ai.hitechdata.net`
- Media: Django serves `/media/` content for QR image access

---

## B. Required server setup

1. Ubuntu/Debian recommended.
2. `python3.12` or `python3.11` installed.
3. `node` and `npm` installed.
4. `git` installed if you clone from a repository.
5. `nginx` installed for reverse proxy.
6. `certbot` installed for Let’s Encrypt SSL.
7. DNS `ai.hitechdata.net` must point to `185.188.127.28`.

---

## C. Server-side file layout

Place the project on the server at a path such as:

- `/var/www/QRscanAI`
- Backend: `/var/www/QRscanAI/backend`
- Frontend: `/var/www/QRscanAI/frontend`

---

## D. Backend deployment steps

1. SSH into the server:
   ```bash
   ssh youruser@185.188.127.28
   ```
2. Install system packages:
   ```bash
   sudo apt update
   sudo apt install -y python3 python3-venv python3-pip git curl
   ```
3. Navigate to the backend folder:
   ```bash
   cd /var/www/QRscanAI/backend
   ```
4. Create and activate a Python virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```
5. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
6. Apply Django migrations:
   ```bash
   python manage.py migrate
   ```
7. Collect static files:
   ```bash
   python manage.py collectstatic --noinput
   ```
8. Verify backend works locally:
   ```bash
   python manage.py runserver 0.0.0.0:8001
   ```
   Then open `http://127.0.0.1:8001/api/product/1/` or similar to test.

---

## E. Frontend deployment steps

1. Go to the frontend folder:
   ```bash
   cd /var/www/QRscanAI/frontend
   ```
2. Install Node dependencies:
   ```bash
   npm install
   ```
3. Build the frontend for production:
   ```bash
   npm run build
   ```
4. Confirm output exists at:
   ```bash
   ls dist
   ```

---

## F. Nginx and Let’s Encrypt SSL

1. Install Nginx and Certbot:
   ```bash
   sudo apt update
   sudo apt install -y nginx certbot python3-certbot-nginx
   ```
2. Use the repo's `nginx_config` as your Nginx server block and ensure `server_name ai.hitechdata.net;` is set.
3. Place the frontend build at `/var/www/QRscanAI/frontend/dist` and ensure the backend is running on `127.0.0.1:8001`.
4. Enable the Nginx configuration and reload Nginx:
   ```bash
   sudo ln -sf /etc/nginx/sites-available/qrscanai /etc/nginx/sites-enabled/qrscanai
   sudo nginx -t
   sudo systemctl reload nginx
   ```
5. Request a Let’s Encrypt certificate with Certbot:
   ```bash
   sudo certbot --nginx -d ai.hitechdata.net
   ```
6. Verify SSL is active:
   ```bash
   curl -I https://ai.hitechdata.net
   ```

---

## G. Notes on the Nginx configuration

- `root /var/www/QRscanAI/frontend/dist;`
- `proxy_pass http://127.0.0.1:8001;`
- `location /media/ { alias /var/www/QRscanAI/backend/media/; }`

This is the recommended deployment path if you do not want Caddy.

---

## H. Services for production

Use a process manager so backend stays online.

Example using `gunicorn`:
```bash
source /var/www/QRscanAI/backend/venv/bin/activate
pip install gunicorn
cd /var/www/QRscanAI/backend
gunicorn config.wsgi:application --bind 127.0.0.1:8001
```

Example systemd service file `/etc/systemd/system/qrscanai.service`:
```ini
[Unit]
Description=QRscanAI Django application
After=network.target

[Service]
User=www-data
Group=www-data
WorkingDirectory=/var/www/QRscanAI/backend
Environment="PATH=/var/www/QRscanAI/backend/venv/bin"
ExecStart=/var/www/QRscanAI/backend/venv/bin/gunicorn config.wsgi:application --bind 127.0.0.1:8001
Restart=always

[Install]
WantedBy=multi-user.target
```

Enable it:
```bash
sudo systemctl daemon-reload
sudo systemctl enable qrscanai.service
sudo systemctl start qrscanai.service
```

---

## I. Final checks

1. DNS resolves:
   ```bash
   dig +short ai.hitechdata.net
   ```
2. Backend responds:
   ```bash
   curl -I http://127.0.0.1:8001/api/product/1/
   ```
3. Site loads securely:
   ```bash
   curl -I https://ai.hitechdata.net
   ```
4. Frontend can call API correctly from browser.

---

## J. Notes for correctness

- `frontend/.env` is now set to `https://ai.hitechdata.net`
- `backend/config/settings.py` is configured for production with `DEBUG=False` by default and `ai.hitechdata.net` in `ALLOWED_HOSTS`
- The `nginx_config` is updated for the new domain and can serve frontend static files and proxy API/admin/media to Django
- Caddy is not required for this deployment; Nginx + Certbot is the chosen setup
