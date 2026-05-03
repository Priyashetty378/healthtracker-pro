# 🩺 HealthTracker Pro
### Smart Personal Health Management System
**Full-Stack Web App | Flask + SQLite + Vanilla JS | REST API | Auth | CRUD**

---

## 📌 Project Description

HealthTracker Pro is a modern full-stack web application that lets users track their daily health data — weight, calories, water intake, steps, sleep, and mood — in one beautiful dashboard. Users can set personal health goals, view interactive charts showing weekly trends, and monitor their wellness journey over time.

**Why it's impressive for a college demo:**
- Real-world use case everyone relates to
- Beautiful dark-mode UI that looks professional
- Interactive Chart.js visualizations
- Full REST API with session-based auth
- Clean code structure with comments throughout

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔐 User Auth | Signup, Login, Logout with hashed passwords |
| 📝 Daily Logs | Log weight, calories, water, steps, sleep, mood |
| 🎯 Goal Setting | Create goals with targets and deadlines |
| ✅ Mark Goals Done | Track which goals are achieved |
| 📊 Analytics | Interactive Chart.js bar, line, doughnut charts |
| 📱 Responsive | Works on desktop and mobile |
| 🌙 Dark Mode | Modern dark UI with colour-coded cards |
| ✔️ Validation | Both frontend and backend validation |
| 🔔 Toast Alerts | Smooth success/error notifications |

---

## 📁 Folder Structure

```
healthtracker/
│
├── app.py                    ← Main Flask app + all API routes
├── requirements.txt          ← Python dependencies
├── README.md
│
├── instance/
│   └── healthtracker.db      ← SQLite database (auto-created on first run)
│
├── templates/
│   ├── index.html            ← Landing page (login/signup)
│   └── dashboard.html        ← Main dashboard (all tabs)
│
└── static/
    ├── css/
    │   └── style.css         ← All styles (dark theme, layout, components)
    └── js/
        ├── auth.js           ← Login/Signup logic (landing page)
        └── app.js            ← Dashboard logic (logs, goals, charts)
```

---

## 🗃️ Database Schema

```sql
-- Users table
CREATE TABLE user (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    email      TEXT UNIQUE NOT NULL,
    password   TEXT NOT NULL,          -- bcrypt hashed
    age        INTEGER,
    gender     TEXT,
    created_at DATETIME DEFAULT NOW
);

-- Health Logs table
CREATE TABLE health_log (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER REFERENCES user(id),
    log_date     DATE NOT NULL,
    weight_kg    REAL,
    calories     INTEGER,
    water_ml     INTEGER,
    steps        INTEGER,
    sleep_hours  REAL,
    mood         TEXT,                 -- happy/neutral/stressed/tired
    notes        TEXT,
    created_at   DATETIME DEFAULT NOW
);

-- Goals table
CREATE TABLE goal (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER REFERENCES user(id),
    title        TEXT NOT NULL,
    target_type  TEXT,                 -- steps/weight/water/sleep/calories
    target_value REAL,
    deadline     DATE,
    achieved     BOOLEAN DEFAULT 0,
    created_at   DATETIME DEFAULT NOW
);
```

---

## 🌐 REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login user |
| POST | `/api/auth/logout` | Logout |
| GET  | `/api/auth/me` | Get current user |
| GET  | `/api/logs` | Get all logs (last 30 days) |
| POST | `/api/logs` | Create new daily log |
| PUT  | `/api/logs/<id>` | Update a log |
| DELETE | `/api/logs/<id>` | Delete a log |
| GET  | `/api/goals` | Get all goals |
| POST | `/api/goals` | Create a goal |
| PUT  | `/api/goals/<id>` | Update/mark goal done |
| DELETE | `/api/goals/<id>` | Delete a goal |
| GET  | `/api/analytics/summary` | 7-day stats for charts |

---

## ⚙️ Setup Instructions (Run Locally)

### Step 1 — Clone / Download
```bash
# If using git:
git clone <your-repo-url>
cd healthtracker

# Or just extract the downloaded ZIP and cd into it
```

### Step 2 — Create Virtual Environment
```bash
python -m venv venv

# Activate it:
# On Windows:
venv\Scripts\activate

# On Mac/Linux:
source venv/bin/activate
```

### Step 3 — Install Dependencies
```bash
pip install -r requirements.txt
```

### Step 4 — Run the App
```bash
python app.py
```

You'll see:
```
✅ Database tables created.
 * Running on http://127.0.0.1:5000
```

### Step 5 — Open in Browser
Navigate to: **http://localhost:5000**

That's it! The SQLite database is auto-created on first run.

---

## 🖥️ What the Output Looks Like

### Landing Page
- Dark hero section with animated preview cards
- "HealthTracker Pro" branding with gradient text
- Login and Signup modals with form validation

### Dashboard — Overview Tab
- Personalized greeting: "Good morning, Priya! 👋"
- 4 stat cards: Total Steps, Avg Weight, Avg Sleep, Avg Water
- Steps bar chart (7-day trend)
- Mood doughnut chart (distribution of moods)

### Health Logs Tab
- Table with all entries: date, weight, calories, water, steps, sleep, mood
- Edit (pencil icon) and Delete (trash icon) buttons per row
- Mood shown as coloured badges (green = happy, orange = stressed, etc.)

### Goals Tab
- Cards for each goal with target and deadline
- "Done ✅" button marks goal as achieved (turns green)
- Achieved goals shown with strikethrough/muted style

### Analytics Tab
- Weight over time (line chart)
- Sleep hours (bar chart)
- Water intake (bar chart)

---

## 🎓 Viva Explanation (How Each Part Works)

### Q: How does authentication work?
**A:** When a user signs up, the password is hashed using `werkzeug.security.generate_password_hash()` — this means the plain password is never stored. On login, `check_password_hash()` compares the stored hash. Flask's `session` dictionary stores the `user_id` as a secure cookie. The `@login_required` decorator checks this session before allowing API access.

### Q: How does the frontend communicate with the backend?
**A:** Using the browser's `fetch()` API (JavaScript). The frontend sends HTTP requests (GET, POST, PUT, DELETE) to REST API endpoints like `/api/logs`. The backend returns JSON responses. This is the same pattern used by all modern web apps (React, Angular, Vue).

### Q: How are CRUD operations structured?
**A:** Each resource (logs, goals) has four endpoints:
- **Create** → POST /api/logs
- **Read** → GET /api/logs
- **Update** → PUT /api/logs/<id>
- **Delete** → DELETE /api/logs/<id>

Flask routes handle each with SQLAlchemy ORM to interact with SQLite.

### Q: What is SQLAlchemy?
**A:** An ORM (Object-Relational Mapper). Instead of writing raw SQL, we define Python classes (`User`, `HealthLog`, `Goal`) that map to database tables. SQLAlchemy handles creating tables, inserting rows, and querying — translating Python code to SQL automatically.

### Q: How do the charts work?
**A:** The `/api/analytics/summary` endpoint returns 7-day trend data as JSON. The frontend receives this and passes it to Chart.js — a JavaScript library that renders canvas-based charts. Charts are destroyed and recreated whenever new data loads.

---

## 🚀 Deployment Steps (Optional)

### Deploy to Render (Free)

1. Push code to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect your GitHub repo
4. Set:
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `gunicorn app:app`
5. Add `gunicorn` to requirements.txt
6. Click Deploy!

### Environment Variables for Production
```
SECRET_KEY=your-strong-random-secret-key
```

### For GitHub Pages (frontend only)
Not applicable — this is a full-stack app. Use Render, Railway, or PythonAnywhere for free hosting.
