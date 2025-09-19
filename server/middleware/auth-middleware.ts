/**
 * Authentication Middleware for RAH-YAB
 * Provides JWT token validation and user context injection
 */

import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth-service';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        username: string;
      };
    }
  }
}

export interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    username: string;
  };
}

/**
 * Middleware to authenticate requests using JWT tokens
 */
export const authenticateToken = async (
  req: Request, 
  res: Response, 
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      res.status(401).json({ 
        error: 'Authentication required',
        message: 'برای دسترسی به این بخش، ابتدا وارد شوید'
      });
      return;
    }

    const verification = await authService.verifyAccessToken(token);
    
    if (!verification.valid || !verification.user) {
      res.status(403).json({ 
        error: 'Invalid token',
        message: 'توکن احراز هویت نامعتبر است'
      });
      return;
    }

    // Inject user data into request
    req.user = {
      id: verification.user.id,
      username: verification.user.username
    };

    next();
  } catch (error) {
    console.error('Authentication middleware error:', error);
    res.status(500).json({ 
      error: 'Authentication error',
      message: 'خطا در بررسی احراز هویت'
    });
  }
};

/**
 * Optional authentication middleware - allows both authenticated and unauthenticated requests
 */
export const optionalAuth = async (
  req: Request, 
  res: Response, 
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const verification = await authService.verifyAccessToken(token);
      
      if (verification.valid && verification.user) {
        req.user = {
          id: verification.user.id,
          username: verification.user.username
        };
      }
    }

    // Continue regardless of authentication status
    next();
  } catch (error) {
    // Log error but don't block request
    console.error('Optional auth error:', error);
    next();
  }
};

/**
 * Middleware to check if user has required role/permission
 * For future expansion when role-based access control is needed
 */
export const requireRole = (role: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ 
        error: 'Authentication required',
        message: 'برای دسترسی به این بخش، ابتدا وارد شوید'
      });
      return;
    }

    // TODO: Implement role checking when user roles are added to schema
    // For now, all authenticated users have access
    next();
  };
};

/**
 * Rate limiting middleware for authentication endpoints
 */
export const authRateLimit = (maxAttempts: number, windowMs: number) => {
  const attempts = new Map<string, { count: number; resetTime: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const clientId = req.ip || 'unknown';
    const now = Date.now();
    
    // Clean up expired entries
    Array.from(attempts.entries()).forEach(([key, data]) => {
      if (now > data.resetTime) {
        attempts.delete(key);
      }
    });

    const clientAttempts = attempts.get(clientId);
    
    if (!clientAttempts) {
      // First attempt
      attempts.set(clientId, {
        count: 1,
        resetTime: now + windowMs
      });
      next();
      return;
    }

    if (clientAttempts.count >= maxAttempts) {
      const remainingTime = Math.ceil((clientAttempts.resetTime - now) / 1000);
      res.status(429).json({
        error: 'Too many attempts',
        message: `تعداد تلاش‌های شما بیش از حد مجاز است. ${remainingTime} ثانیه صبر کنید.`,
        retryAfter: remainingTime
      });
      return;
    }

    // Increment attempts
    clientAttempts.count++;
    next();
  };
};