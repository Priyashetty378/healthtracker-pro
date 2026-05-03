"""
HealthTracker Pro - Smart Personal Health Management System
Flask Backend | SQLite | REST API | JWT Auth
"""

from flask import Flask, request, jsonify, render_template, redirect, url_for, session
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, date
from functools import wraps
import os

# ─────────────────────────────────────────────
# App Configuration
# ─────────────────────────────────────────────
app = Flask(__name__)
app.config['SECRET_KEY'] = 'healthtracker-secret-2025'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///healthtracker.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)


# ─────────────────────────────────────────────
# Database Models
# ─────────────────────────────────────────────

class User(db.Model):
    """Stores user account information"""
    id       = db.Column(db.Integer, primary_key=True)
    name     = db.Column(db.String(100), nullable=False)
    email    = db.Column(db.String(150), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)
    age      = db.Column(db.Integer)
    gender   = db.Column(db.String(10))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    logs     = db.relationship('HealthLog', backref='user', lazy=True, cascade='all, delete-orphan')
    goals    = db.relationship('Goal', backref='user', lazy=True, cascade='all, delete-orphan')


class HealthLog(db.Model):
    """Daily health data entries per user"""
    id           = db.Column(db.Integer, primary_key=True)
    user_id      = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    log_date     = db.Column(db.Date, nullable=False, default=date.today)
    weight_kg    = db.Column(db.Float)
    calories     = db.Column(db.Integer)
    water_ml     = db.Column(db.Integer)
    steps        = db.Column(db.Integer)
    sleep_hours  = db.Column(db.Float)
    mood         = db.Column(db.String(20))   # happy, neutral, stressed, tired
    notes        = db.Column(db.Text)
    created_at   = db.Column(db.DateTime, default=datetime.utcnow)


class Goal(db.Model):
    """User-defined health goals"""
    id          = db.Column(db.Integer, primary_key=True)
    user_id     = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    title       = db.Column(db.String(150), nullable=False)
    target_type = db.Column(db.String(30))    # weight, steps, water, sleep, calories
    target_value= db.Column(db.Float)
    deadline    = db.Column(db.Date)
    achieved    = db.Column(db.Boolean, default=False)
    created_at  = db.Column(db.DateTime, default=datetime.utcnow)


# ─────────────────────────────────────────────
# Auth Helper — protects routes that need login
# ─────────────────────────────────────────────

def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({'error': 'Please log in first'}), 401
        return f(*args, **kwargs)
    return decorated


def get_current_user():
    return User.query.get(session['user_id'])


# ─────────────────────────────────────────────
# Page Routes (renders HTML pages)
# ─────────────────────────────────────────────

@app.route('/')
def index():
    """Landing page — redirect to dashboard if logged in"""
    if 'user_id' in session:
        return redirect(url_for('dashboard'))
    return render_template('index.html')


@app.route('/dashboard')
def dashboard():
    """Main app page (React-style SPA loaded here)"""
    if 'user_id' not in session:
        return redirect(url_for('index'))
    return render_template('dashboard.html')


# ─────────────────────────────────────────────
# AUTH API — /api/auth/...
# ─────────────────────────────────────────────

@app.route('/api/auth/signup', methods=['POST'])
def signup():
    """Register a new user"""
    data = request.get_json()

    # Validate required fields
    if not data.get('name') or not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Name, email, and password are required'}), 400

    # Check if email already exists
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already registered'}), 409

    # Hash password before storing (never store plain text!)
    hashed_pw = generate_password_hash(data['password'])

    user = User(
        name=data['name'],
        email=data['email'],
        password=hashed_pw,
        age=data.get('age'),
        gender=data.get('gender')
    )
    db.session.add(user)
    db.session.commit()

    # Auto-login after signup
    session['user_id'] = user.id
    return jsonify({'message': 'Account created!', 'user': {'name': user.name, 'email': user.email}}), 201


@app.route('/api/auth/login', methods=['POST'])
def login():
    """Log in an existing user"""
    data = request.get_json()

    user = User.query.filter_by(email=data.get('email')).first()
    if not user or not check_password_hash(user.password, data.get('password', '')):
        return jsonify({'error': 'Invalid email or password'}), 401

    session['user_id'] = user.id
    return jsonify({'message': 'Login successful', 'user': {'name': user.name, 'email': user.email}})


@app.route('/api/auth/logout', methods=['POST'])
def logout():
    """Clear session to log out"""
    session.clear()
    return jsonify({'message': 'Logged out successfully'})


@app.route('/api/auth/me', methods=['GET'])
@login_required
def me():
    """Get current logged-in user info"""
    user = get_current_user()
    return jsonify({
        'id': user.id,
        'name': user.name,
        'email': user.email,
        'age': user.age,
        'gender': user.gender
    })


# ─────────────────────────────────────────────
# HEALTH LOG API — CRUD
# ─────────────────────────────────────────────

@app.route('/api/logs', methods=['GET'])
@login_required
def get_logs():
    """Get all health logs for current user (last 30 days)"""
    logs = HealthLog.query.filter_by(user_id=session['user_id'])\
                          .order_by(HealthLog.log_date.desc())\
                          .limit(30).all()
    return jsonify([{
        'id': l.id,
        'log_date': l.log_date.isoformat(),
        'weight_kg': l.weight_kg,
        'calories': l.calories,
        'water_ml': l.water_ml,
        'steps': l.steps,
        'sleep_hours': l.sleep_hours,
        'mood': l.mood,
        'notes': l.notes
    } for l in logs])


@app.route('/api/logs', methods=['POST'])
@login_required
def create_log():
    """Create a new daily health log"""
    data = request.get_json()

    # Parse date string to Python date object
    log_date = datetime.strptime(data.get('log_date', date.today().isoformat()), '%Y-%m-%d').date()

    # Prevent duplicate entries for same day
    existing = HealthLog.query.filter_by(user_id=session['user_id'], log_date=log_date).first()
    if existing:
        return jsonify({'error': 'Log already exists for this date. Use update instead.'}), 409

    log = HealthLog(
        user_id=session['user_id'],
        log_date=log_date,
        weight_kg=data.get('weight_kg'),
        calories=data.get('calories'),
        water_ml=data.get('water_ml'),
        steps=data.get('steps'),
        sleep_hours=data.get('sleep_hours'),
        mood=data.get('mood'),
        notes=data.get('notes')
    )
    db.session.add(log)
    db.session.commit()
    return jsonify({'message': 'Health log added!', 'id': log.id}), 201


@app.route('/api/logs/<int:log_id>', methods=['PUT'])
@login_required
def update_log(log_id):
    """Update an existing health log"""
    log = HealthLog.query.filter_by(id=log_id, user_id=session['user_id']).first()
    if not log:
        return jsonify({'error': 'Log not found'}), 404

    data = request.get_json()
    # Update only fields that were sent
    for field in ['weight_kg', 'calories', 'water_ml', 'steps', 'sleep_hours', 'mood', 'notes']:
        if field in data:
            setattr(log, field, data[field])

    db.session.commit()
    return jsonify({'message': 'Log updated successfully'})


@app.route('/api/logs/<int:log_id>', methods=['DELETE'])
@login_required
def delete_log(log_id):
    """Delete a health log"""
    log = HealthLog.query.filter_by(id=log_id, user_id=session['user_id']).first()
    if not log:
        return jsonify({'error': 'Log not found'}), 404

    db.session.delete(log)
    db.session.commit()
    return jsonify({'message': 'Log deleted'})


# ─────────────────────────────────────────────
# GOALS API — CRUD
# ─────────────────────────────────────────────

@app.route('/api/goals', methods=['GET'])
@login_required
def get_goals():
    goals = Goal.query.filter_by(user_id=session['user_id']).all()
    return jsonify([{
        'id': g.id,
        'title': g.title,
        'target_type': g.target_type,
        'target_value': g.target_value,
        'deadline': g.deadline.isoformat() if g.deadline else None,
        'achieved': g.achieved
    } for g in goals])


@app.route('/api/goals', methods=['POST'])
@login_required
def create_goal():
    data = request.get_json()
    if not data.get('title'):
        return jsonify({'error': 'Goal title is required'}), 400

    goal = Goal(
        user_id=session['user_id'],
        title=data['title'],
        target_type=data.get('target_type'),
        target_value=data.get('target_value'),
        deadline=datetime.strptime(data['deadline'], '%Y-%m-%d').date() if data.get('deadline') else None
    )
    db.session.add(goal)
    db.session.commit()
    return jsonify({'message': 'Goal created!', 'id': goal.id}), 201


@app.route('/api/goals/<int:goal_id>', methods=['PUT'])
@login_required
def update_goal(goal_id):
    goal = Goal.query.filter_by(id=goal_id, user_id=session['user_id']).first()
    if not goal:
        return jsonify({'error': 'Goal not found'}), 404

    data = request.get_json()
    if 'achieved' in data:
        goal.achieved = data['achieved']
    if 'title' in data:
        goal.title = data['title']
    db.session.commit()
    return jsonify({'message': 'Goal updated'})


@app.route('/api/goals/<int:goal_id>', methods=['DELETE'])
@login_required
def delete_goal(goal_id):
    goal = Goal.query.filter_by(id=goal_id, user_id=session['user_id']).first()
    if not goal:
        return jsonify({'error': 'Goal not found'}), 404

    db.session.delete(goal)
    db.session.commit()
    return jsonify({'message': 'Goal deleted'})


# ─────────────────────────────────────────────
# ANALYTICS API — Summary stats for charts
# ─────────────────────────────────────────────

@app.route('/api/analytics/summary', methods=['GET'])
@login_required
def analytics_summary():
    """Returns weekly averages and totals for dashboard charts"""
    logs = HealthLog.query.filter_by(user_id=session['user_id'])\
                          .order_by(HealthLog.log_date.desc()).limit(7).all()

    if not logs:
        return jsonify({'message': 'No data yet'})

    # Calculate averages
    count = len(logs)
    avg_weight  = round(sum(l.weight_kg or 0 for l in logs) / count, 1)
    avg_sleep   = round(sum(l.sleep_hours or 0 for l in logs) / count, 1)
    total_steps = sum(l.steps or 0 for l in logs)
    avg_water   = round(sum(l.water_ml or 0 for l in logs) / count)
    avg_calories= round(sum(l.calories or 0 for l in logs) / count)

    # Trend data for charts
    trend = [{
        'date': l.log_date.isoformat(),
        'weight': l.weight_kg,
        'steps': l.steps,
        'sleep': l.sleep_hours,
        'water': l.water_ml,
        'mood': l.mood
    } for l in reversed(logs)]

    return jsonify({
        'avg_weight': avg_weight,
        'avg_sleep': avg_sleep,
        'total_steps': total_steps,
        'avg_water': avg_water,
        'avg_calories': avg_calories,
        'trend': trend
    })


# ─────────────────────────────────────────────
# App Entry Point
# ─────────────────────────────────────────────

if __name__ == '__main__':
    with app.app_context():
        db.create_all()   # Creates all tables if they don't exist
        print("✅ Database tables created.")
    app.run(debug=True, port=5000)
