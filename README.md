# 🌐 Skillsathi– A Hyperlocal P2P Skill Exchange Platform  


## ✨ Features  

### 🔑 User Authentication & Role-Based Access  
- Role-based system: **Guru** (teacher) / **Shishya** (learner).  
- Secure authentication using **JWT**.  
- Passwords encrypted with **bcrypt.js**.  
- Middleware ensures protected & authorized routes.  

### 🎓 Guru-Centric Skill & Course Management  
- Full **CRUD** on skills.  
- Create structured workshops with title, duration, rate, seats, and mode (Online/Offline).  
- Upload **images & videos** with **Cloudinary**.  
- Location-aware listings with geospatial search support.  

### 🔍 Advanced Search & Discovery  
- **Keyword-based search** for skills.  
- **Geospatial “Nearby” search** using MongoDB `$geoWithin` and `$centerSphere`.  

### 📅 Booking & Review System  
- Direct session booking (hackathon version bypassed payments).  
- Prevents duplicate bookings.  
- Ratings (⭐1–5) + written reviews with live average rating updates.  

### 💬 Real-Time Communication  
- **Socket.IO-powered chat** between Gurus and Shishyas.  
- Auto-generated contact lists with role-based filtering.  

### 📊 Guru Dashboard & Analytics  
- Track KPIs: ⭐ Average Rating, 📖 Total Bookings, 💰 Earnings, 👩‍🎓 Students.  
- Realtime activity list & skill management.  
- Monthly earnings graph via **Recharts**.  

---

## 🛠️ Tech Stack  

**Frontend:**  
- ⚛️ React.js (Vite)  
- 🎨 Tailwind CSS + shadcn/ui  
- 🗂 Zustand (state management)  
- 🎬 Framer Motion (animations)  
- 🔗 Axios (API handling)  

**Backend:**  
- 🟢 Node.js + Express.js  
- 📦 Mongoose (ODM for MongoDB)  
- 🔐 JWT + bcrypt.js (Auth & Security)  
- 🌐 Socket.IO (Realtime chat)  
- 🖼 Multer + Cloudinary (Media handling)  

**Database:**  
- 🍃 MongoDB Atlas (with geospatial indexing)  

**Cross-Cutting Concerns:**  
- 🛡 Helmet + CORS (Security)  

---

## 🚀 Getting Started  

## 🚢 Deploy on a VPS (production)

1. Clone the repo and install deps:
   ```bash
   git clone https://github.com/its-m4gn3t/skillsathi.git
   cd skillsathi/backend && npm install
   cd ../frontend && npm install
   ```
2. Configure env:
   - Copy `backend/.env.production` values into `backend/.env` (or set real secrets).
   - Copy `frontend/.env.production` into `frontend/.env`.
   - Set `NODE_ENV=production`, a strong `JWT_SECRET`, and a real `MONGODB_URI`.
3. Build the frontend:
   ```bash
   cd frontend && npm run build
   ```
   Serve `frontend/dist` with nginx (or copy into the backend public folder).
4. Seed the database (idempotent):
   ```bash
   cd backend && node scripts/seedV2.js
   ```
5. Start the backend:
   ```bash
   cd backend && NODE_ENV=production node server.js
   ```
   Or use PM2: `pm2 start backend/server.js --name skillsathi`.
6. Nginx sample (reverse proxy + static):
   ```
   server {
     listen 80;
     server_name your-domain.com;
     root /var/www/skillsathi/frontend/dist;
     location / { try_files $uri $uri/ /index.html; }
     location /api/ { proxy_pass http://127.0.0.1:5000; }
     location /socket.io/ { proxy_pass http://127.0.0.1:5000; proxy_http_version 1.1; proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade"; }
   }
   ```
7. Enable HTTPS with certbot and set `CLIENT_URL` to your domain.

### Admin access
- Create the first admin with `ADMIN_EMAIL`/`ADMIN_PASSWORD` env vars, then run `node backend/create-admin-cli.js` or seed.
- Admin console: `/admin` (requires `admin:stats.read` permission).
