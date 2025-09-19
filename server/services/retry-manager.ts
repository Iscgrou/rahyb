/**
 * Advanced Retry Manager with Exponential Backoff
 * Optimized for anti-censorship operations with circuit breaker pattern
 */

export interface RetryOptions {
  maxAttempts: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
  jitter: boolean;
  retryCondition?: (error: any) => boolean;
}

export interface CircuitBreakerState {
  failures: number;
  lastFailure: number;
  state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
}

export class RetryManager {
  private circuitBreakers: Map<string, CircuitBreakerState> = new Map();
  private readonly circuitBreakerThreshold = 5;
  private readonly circuitBreakerTimeout = 60000; // 1 minute

  async executeWithRetry<T>(
    operation: () => Promise<T>,
    options: RetryOptions,
    operationId?: string
  ): Promise<T> {
    const {
      maxAttempts,
      baseDelay,
      maxDelay,
      backoffMultiplier,
      jitter,
      retryCondition = () => true
    } = options;

    // Check circuit breaker if operationId provided
    if (operationId && this.isCircuitOpen(operationId)) {
      throw new Error(`Circuit breaker OPEN for operation: ${operationId}`);
    }

    let lastError: any;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = await operation();
        
        // Reset circuit breaker on success
        if (operationId) {
          this.resetCircuitBreaker(operationId);
        }
        
        return result;
        
      } catch (error) {
        lastError = error;
        
        // Update circuit breaker
        if (operationId) {
          this.recordFailure(operationId);
        }

        // Check if we should retry this error
        if (!retryCondition(error)) {
          throw error;
        }

        // Don't delay on the last attempt
        if (attempt === maxAttempts) {
          break;
        }

        // Calculate delay with exponential backoff and jitter
        const delay = this.calculateDelay(attempt, baseDelay, maxDelay, backoffMultiplier, jitter);
        
        console.warn(`Attempt ${attempt}/${maxAttempts} failed. Retrying in ${delay}ms...`, {
          error: (error as Error)?.message || 'Unknown error',
          operationId,
          attempt
        });

        await this.sleep(delay);
      }
    }

    throw new Error(`Operation failed after ${maxAttempts} attempts. Last error: ${lastError?.message || 'Unknown error'}`);
  }

  private calculateDelay(
    attempt: number,
    baseDelay: number,
    maxDelay: number,
    backoffMultiplier: number,
    jitter: boolean
  ): number {
    // Exponential backoff: baseDelay * (backoffMultiplier ^ (attempt - 1))
    let delay = baseDelay * Math.pow(backoffMultiplier, attempt - 1);
    
    // Cap at maxDelay
    delay = Math.min(delay, maxDelay);
    
    // Add jitter to prevent thundering herd
    if (jitter) {
      delay = delay * (0.5 + Math.random() * 0.5);
    }
    
    return Math.floor(delay);
  }

  private isCircuitOpen(operationId: string): boolean {
    const breaker = this.circuitBreakers.get(operationId);
    if (!breaker) return false;

    const now = Date.now();
    
    if (breaker.state === 'OPEN') {
      // Check if timeout has passed
      if (now - breaker.lastFailure > this.circuitBreakerTimeout) {
        breaker.state = 'HALF_OPEN';
        return false;
      }
      return true;
    }
    
    return false;
  }

  private recordFailure(operationId: string): void {
    const breaker = this.circuitBreakers.get(operationId) || {
      failures: 0,
      lastFailure: 0,
      state: 'CLOSED' as const
    };

    breaker.failures++;
    breaker.lastFailure = Date.now();

    if (breaker.failures >= this.circuitBreakerThreshold) {
      breaker.state = 'OPEN';
      console.warn(`Circuit breaker OPENED for operation: ${operationId}`);
    }

    this.circuitBreakers.set(operationId, breaker);
  }

  private resetCircuitBreaker(operationId: string): void {
    const breaker = this.circuitBreakers.get(operationId);
    if (breaker) {
      breaker.failures = 0;
      breaker.state = 'CLOSED';
      this.circuitBreakers.set(operationId, breaker);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Utility method for common retry patterns
  static createWebScrapingRetry(): RetryOptions {
    return {
      maxAttempts: 3,
      baseDelay: 1000,
      maxDelay: 10000,
      backoffMultiplier: 2,
      jitter: true,
      retryCondition: (error: any) => {
        // Retry on network errors, timeouts, but not on authentication errors
        const retryableErrors = ['TIMEOUT', 'NETWORK', 'ECONNRESET', 'ENOTFOUND'];
        return retryableErrors.some(pattern => 
          error.message?.toUpperCase().includes(pattern) ||
          error.code?.includes(pattern)
        );
      }
    };
  }

  static createAIProcessingRetry(): RetryOptions {
    return {
      maxAttempts: 5,
      baseDelay: 2000,
      maxDelay: 30000,
      backoffMultiplier: 1.5,
      jitter: true,
      retryCondition: (error: any) => {
        // Retry on rate limits and temporary AI service errors
        const retryablePatterns = ['RATE_LIMIT', 'QUOTA_EXCEEDED', 'TEMPORARY', '429', '503'];
        return retryablePatterns.some(pattern => 
          error.message?.toUpperCase().includes(pattern) ||
          error.status?.toString().includes(pattern)
        );
      }
    };
  }

  static createDatabaseRetry(): RetryOptions {
    return {
      maxAttempts: 3,
      baseDelay: 500,
      maxDelay: 5000,
      backoffMultiplier: 2,
      jitter: false,
      retryCondition: (error: any) => {
        // Retry on connection errors, but not on constraint violations
        const retryableErrors = ['ECONNRESET', 'ETIMEDOUT', 'CONNECTION'];
        return retryableErrors.some(pattern => 
          error.message?.toUpperCase().includes(pattern)
        );
      }
    };
  }
}

export const retryManager = new RetryManager();