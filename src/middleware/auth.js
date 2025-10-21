import { verifyAccessToken } from '../config/jwt.js';
import { logger } from '../config/logger.js';

export const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);
    
    const decoded = verifyAccessToken(token);
    
    // Attach user info to request
    req.user = {
      userId: decoded.sub,
      email: decoded.email,
      tier: decoded.tier
    };
    
    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// Check if user has premium subscription
export const requirePremium = (req, res, next) => {
  if (req.user.tier === 'free') {
    return res.status(403).json({ 
      error: 'Premium subscription required',
      message: 'This feature is only available for premium users'
    });
  }
  next();
};
