import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';

/**
 * POST /api/auth/register
 * Real user registration stored in MySQL
 */
export async function register(req, res) {
  try {
    const fullName = (req.body.fullName || req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';
    const confirmPassword = req.body.confirmPassword;
    const college = (req.body.college || req.body.institution || '').trim();
    const department = (req.body.department || '').trim();
    const studentId = (req.body.studentId || req.body.student_id || '').trim();

    // 1. Validation of required fields
    if (!fullName) {
      return res.status(400).json({
        success: false,
        field: 'fullName',
        error: 'Please enter your full name.',
      });
    }

    if (fullName.length > 100) {
      return res.status(400).json({
        success: false,
        field: 'fullName',
        error: 'Full name must not exceed 100 characters.',
      });
    }

    if (!email) {
      return res.status(400).json({
        success: false,
        field: 'email',
        error: 'Email address is required.',
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        field: 'email',
        error: 'Please enter a valid email address.',
      });
    }

    if (!college) {
      return res.status(400).json({
        success: false,
        field: 'college',
        error: 'Please enter your college or institution.',
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        field: 'password',
        error: 'Password is required.',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        field: 'password',
        error: 'Password must be at least 8 characters long.',
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        field: 'confirmPassword',
        error: 'Passwords do not match.',
      });
    }

    // 2. Case-insensitive duplicate email check
    const [existingUsers] = await pool.query(
      'SELECT user_id FROM users WHERE LOWER(email) = ?',
      [email]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        field: 'email',
        error: 'An account with this email address already exists. Please log in.',
      });
    }

    // 3. Secure password hashing with bcrypt
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 4. Insert user into MySQL with default role 'student' (users cannot choose role)
    await pool.query(
      `INSERT INTO users (full_name, email, password_hash, college, department, student_id, role)
       VALUES (?, ?, ?, ?, ?, ?, 'student')`,
      [fullName, email, passwordHash, college, department || null, studentId || null]
    );

    return res.status(201).json({
      success: true,
      message: 'Account created successfully. Please log in.',
    });
  } catch (err) {
    console.error('[Register Error]', err);
    return res.status(500).json({
      success: false,
      error: 'An unexpected server error occurred during registration. Please try again.',
    });
  }
}

/**
 * POST /api/auth/login
 * Real authentication against MySQL using bcrypt & session cookies
 */
export async function login(req, res) {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Please provide both email and password.',
      });
    }

    // 1. Find user in MySQL
    const [userRows] = await pool.query(
      `SELECT user_id, full_name, email, password_hash, college, department, role
       FROM users WHERE LOWER(email) = ?`,
      [email]
    );

    if (userRows.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email address or password.',
      });
    }

    const user = userRows[0];

    // 2. Compare password with stored bcrypt hash
    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email address or password.',
      });
    }

    // 3. Create server-side session with session regeneration
    req.session.regenerate((err) => {
      if (err) {
        console.error('[Session Regenerate Error]', err);
        return res.status(500).json({
          success: false,
          error: 'Could not establish secure session. Please try again.',
        });
      }

      const safeUser = {
        userId: user.user_id,
        fullName: user.full_name,
        name: user.full_name, // alias for frontend compatibility
        email: user.email,
        college: user.college,
        campus: user.college, // alias for frontend compatibility
        department: user.department,
        role: user.role,
      };

      req.session.user = safeUser;

      return res.status(200).json({
        success: true,
        message: 'Login successful',
        user: safeUser,
      });
    });
  } catch (err) {
    console.error('[Login Error]', err);
    return res.status(500).json({
      success: false,
      error: 'An unexpected server error occurred during login. Please try again.',
    });
  }
}

/**
 * GET /api/auth/me
 * Returns currently authenticated user safe profile
 */
export async function getMe(req, res) {
  if (!req.session?.user) {
    return res.status(401).json({
      success: false,
      error: 'Not authenticated. Please log in.',
    });
  }

  return res.status(200).json({
    success: true,
    user: req.session.user,
  });
}

/**
 * POST /api/auth/logout
 * Destroys session and clears cookie
 */
export async function logout(req, res) {
  if (!req.session) {
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  }

  req.session.destroy((err) => {
    if (err) {
      console.error('[Logout Error]', err);
      return res.status(500).json({
        success: false,
        error: 'Could not log out. Please try again.',
      });
    }

    res.clearCookie('ecotrack_session');
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  });
}

/**
 * GET /api/auth/leaderboard
 * Returns registered users from MySQL for real leaderboard calculation
 */
export async function getLeaderboard(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT
        u.user_id,
        u.student_id as student_id,
        u.full_name,
        u.email,
        u.college,
        u.department,
        u.role,
        COALESCE(pt.total_points, 0) as points,
        COALESCE(act.approved_count, 0) as approved_activities
      FROM users u
      LEFT JOIN (
        SELECT user_id, SUM(points_delta) as total_points
        FROM points_transactions
        GROUP BY user_id
      ) pt ON u.user_id = pt.user_id
      LEFT JOIN (
        SELECT user_id, COUNT(*) as approved_count
        FROM activities
        WHERE status = 'Approved'
        GROUP BY user_id
      ) act ON u.user_id = act.user_id
      WHERE u.role = 'student'
      ORDER BY points DESC, approved_activities DESC, u.user_id ASC
    `);
    return res.status(200).json({
      success: true,
      users: rows,
    });
  } catch (err) {
    console.error('[Leaderboard Error]', err);
    return res.status(500).json({
      success: false,
      error: 'Could not fetch leaderboard users.',
    });
  }
}
