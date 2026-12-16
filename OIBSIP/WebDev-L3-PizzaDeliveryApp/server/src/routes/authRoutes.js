const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendMail } = require('../utils/mailer');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 6) {
      return res.status(400).json({ message: 'Name, valid email, and password (min 6 chars) are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(24).toString('hex');

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'user',
      isVerified: false,
      verificationToken,
    });

    const clientBase = process.env.CLIENT_URL || 'http://localhost:5173';
    const verifyUrl = `${clientBase}/verify-email?token=${verificationToken}`;

    await sendMail({
      to: user.email,
      subject: 'Verify your CrustCraft account',
      text: `Hi ${user.name},\n\nVerify your email address using this link:\n${verifyUrl}\n\nVerification token: ${verificationToken}`,
    });

    return res.status(201).json({
      message: 'Registration successful. Please verify your email before logging in.',
      devVerificationToken: verificationToken,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Registration failed', error: err.message });
  }
});

router.post('/verify-email', async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ message: 'Verification token is required' });
    }

    const user = await User.findOne({ verificationToken: token.trim() });
    if (!user) {
      return res.status(400).json({ message: 'Invalid or already used verification token' });
    }

    user.isVerified = true;
    user.verificationToken = null;
    await user.save();

    return res.json({ message: 'Email verified successfully. You can now log in.' });
  } catch (err) {
    return res.status(500).json({ message: 'Verification failed', error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password, expectedRole } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (expectedRole && user.role !== expectedRole) {
      return res.status(403).json({ message: 'Role mismatch for this login portal' });
    }

    const passwordOk = await bcrypt.compare(password, user.passwordHash);
    if (!passwordOk) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isVerified) {
      return res.status(403).json({ message: 'Please verify your email address first' });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Login failed', error: err.message });
  }
});

router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.json({ message: 'If an account exists for that email, a reset link has been sent.' });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    user.resetPasswordToken = rawToken;
    user.resetPasswordExpires = new Date(Date.now() + 1000 * 60 * 60);
    await user.save();

    const clientBase = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientBase}/reset-password?token=${rawToken}`;

    await sendMail({
      to: user.email,
      subject: 'CrustCraft Password Reset',
      text: `Use this link to reset your password (valid for 1 hour):\n${resetUrl}\n\nReset token: ${rawToken}`,
    });

    return res.json({
      message: 'Password reset instructions dispatched.',
      devResetToken: rawToken,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Could not process reset request', error: err.message });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'Valid token and new password (min 6 chars) are required' });
    }

    const user = await User.findOne({
      resetPasswordToken: token.trim(),
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Reset token is invalid or has expired' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    return res.status(500).json({ message: 'Password reset failed', error: err.message });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;
