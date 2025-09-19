/**
 * Advanced Authentication Service for RAH-YAB
 * Enterprise-grade security with JWT tokens and bcrypt hashing
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { storage } from '../storage';
import { insertUserSchema, type User, type InsertUser } from '@shared/schema';
import { retryManager, RetryManager } from './retry-manager';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: Omit<User, 'password'>;
}

export interface AuthResult {
  success: boolean;
  user?: Omit<User, 'password'>;
  tokens?: AuthTokens;
  error?: string;
}

export class AuthService {
  private readonly jwtSecret: string;
  private readonly jwtRefreshSecret: string;
  private readonly accessTokenExpiry = '24h';
  private readonly refreshTokenExpiry = '7d';
  private readonly saltRounds = 12;

  constructor() {
    this.jwtSecret = process.env.JWT_SECRET || 'rahyab-dev-secret-key';
    this.jwtRefreshSecret = process.env.JWT_REFRESH_SECRET || 'rahyab-dev-refresh-key';
    
    if (process.env.NODE_ENV === 'production' && (this.jwtSecret.includes('dev') || this.jwtRefreshSecret.includes('dev'))) {
      throw new Error('Production environment requires proper JWT secrets');
    }
  }

  /**
   * Register new user with enhanced security
   */
  async register(userData: InsertUser): Promise<AuthResult> {
    try {
      // Validate input data
      const validatedData = insertUserSchema.parse(userData);
      
      return await retryManager.executeWithRetry(async () => {
        // Check if user already exists
        const existingUser = await storage.getUserByUsername(validatedData.username);
        if (existingUser) {
          return {
            success: false,
            error: 'کاربری با این نام کاربری قبلاً ثبت شده است'
          };
        }

        // Hash password with enhanced security
        const hashedPassword = await this.hashPassword(validatedData.password);
        
        // Create user
        const newUser = await storage.createUser({
          username: validatedData.username,
          password: hashedPassword
        });

        // Generate tokens
        const tokens = await this.generateTokens(newUser);
        
        return {
          success: true,
          user: this.sanitizeUser(newUser),
          tokens
        };
      }, RetryManager.createDatabaseRetry(), 'user-registration');

    } catch (error) {
      console.error('Registration error:', error);
      return {
        success: false,
        error: 'خطا در ثبت‌نام. لطفاً دوباره تلاش کنید.'
      };
    }
  }

  /**
   * Authenticate user login
   */
  async login(username: string, password: string): Promise<AuthResult> {
    try {
      return await retryManager.executeWithRetry(async () => {
        // Find user
        const user = await storage.getUserByUsername(username);
        if (!user) {
          return {
            success: false,
            error: 'نام کاربری یا رمز عبور اشتباه است'
          };
        }

        // Verify password
        const isValidPassword = await this.verifyPassword(password, user.password);
        if (!isValidPassword) {
          return {
            success: false,
            error: 'نام کاربری یا رمز عبور اشتباه است'
          };
        }

        // Generate tokens
        const tokens = await this.generateTokens(user);
        
        return {
          success: true,
          user: this.sanitizeUser(user),
          tokens
        };
      }, RetryManager.createDatabaseRetry(), 'user-login');

    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        error: 'خطا در ورود. لطفاً دوباره تلاش کنید.'
      };
    }
  }

  /**
   * Verify JWT access token
   */
  async verifyAccessToken(token: string): Promise<{ valid: boolean; user?: Omit<User, 'password'>; error?: string }> {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as { userId: string; username: string; type: string };
      
      if (decoded.type !== 'access') {
        return { valid: false, error: 'Invalid token type' };
      }

      const user = await storage.getUserById(decoded.userId);
      if (!user) {
        return { valid: false, error: 'User not found' };
      }

      return {
        valid: true,
        user: this.sanitizeUser(user)
      };
    } catch (error) {
      return {
        valid: false,
        error: error instanceof Error ? error.message : 'Token verification failed'
      };
    }
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshTokens(refreshToken: string): Promise<AuthResult> {
    try {
      const decoded = jwt.verify(refreshToken, this.jwtRefreshSecret) as { userId: string; type: string };
      
      if (decoded.type !== 'refresh') {
        return {
          success: false,
          error: 'Invalid refresh token'
        };
      }

      const user = await storage.getUserById(decoded.userId);
      if (!user) {
        return {
          success: false,
          error: 'User not found'
        };
      }

      const tokens = await this.generateTokens(user);
      
      return {
        success: true,
        user: this.sanitizeUser(user),
        tokens
      };
    } catch (error) {
      return {
        success: false,
        error: 'Invalid refresh token'
      };
    }
  }

  /**
   * Generate JWT tokens pair
   */
  private async generateTokens(user: User): Promise<AuthTokens> {
    const payload = {
      userId: user.id,
      username: user.username
    };

    const accessToken = jwt.sign(
      { ...payload, type: 'access' },
      this.jwtSecret,
      { expiresIn: this.accessTokenExpiry }
    );

    const refreshToken = jwt.sign(
      { ...payload, type: 'refresh' },
      this.jwtRefreshSecret,
      { expiresIn: this.refreshTokenExpiry }
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
      user: this.sanitizeUser(user)
    };
  }

  /**
   * Hash password with salt
   */
  private async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, this.saltRounds);
  }

  /**
   * Verify password against hash
   */
  private async verifyPassword(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash);
  }

  /**
   * Remove sensitive data from user object
   */
  private sanitizeUser(user: User): Omit<User, 'password'> {
    const { password, ...sanitizedUser } = user;
    return sanitizedUser;
  }

  /**
   * Validate password strength (Client-side validation should also be implemented)
   */
  static validatePassword(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (password.length < 8) {
      errors.push('رمز عبور باید حداقل ۸ کاراکتر باشد');
    }
    
    if (!/[A-Z]/.test(password)) {
      errors.push('رمز عبور باید شامل حداقل یک حرف بزرگ انگلیسی باشد');
    }
    
    if (!/[a-z]/.test(password)) {
      errors.push('رمز عبور باید شامل حداقل یک حرف کوچک انگلیسی باشد');
    }
    
    if (!/\d/.test(password)) {
      errors.push('رمز عبور باید شامل حداقل یک عدد باشد');
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate username format
   */
  static validateUsername(username: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (username.length < 3) {
      errors.push('نام کاربری باید حداقل ۳ کاراکتر باشد');
    }
    
    if (username.length > 50) {
      errors.push('نام کاربری نباید بیش از ۵۰ کاراکتر باشد');
    }
    
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      errors.push('نام کاربری فقط می‌تواند شامل حروف انگلیسی، اعداد و خط زیر باشد');
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
}

export const authService = new AuthService();