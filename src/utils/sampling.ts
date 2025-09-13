/**
 * Client-side error sampling service
 * Implements Sentry-like sampling strategies for the browser
 */

import { TelescopeConfig, LogLevel } from '../types';

export interface SamplingDecision {
  shouldSample: boolean;
  samplingRate: number;
  reason: string;
}

export class ClientSampler {
  private config: TelescopeConfig;
  private userErrorCount: number = 0;
  private minuteStart: number = Date.now();
  private eventsThisMinute: number = 0;

  constructor(config: TelescopeConfig) {
    this.config = config;
    this.loadUserErrorCount();
  }

  /**
   * Determine if an error should be sampled
   */
  shouldSample(
    level: LogLevel,
    error?: Error,
    user?: { id?: string }
  ): SamplingDecision {
    // If sampling is disabled, always sample
    if (!this.config.sampling?.enabled) {
      return {
        shouldSample: true,
        samplingRate: 1.0,
        reason: 'sampling_disabled'
      };
    }

    // Check rate limiting first
    if (this.isRateLimited()) {
      return {
        shouldSample: false,
        samplingRate: 0.0,
        reason: 'rate_limit'
      };
    }

    // Start with base rate
    let samplingRate = this.config.sampling.baseRate || this.config.sampleRate || 1.0;

    // Apply level-based sampling
    samplingRate = this.adjustRateByLevel(samplingRate, level);

    // Apply user-based sampling
    samplingRate = this.adjustRateByUser(samplingRate, user?.id);

    // Apply time-based sampling
    samplingRate = this.adjustRateByTime(samplingRate);

    // Make sampling decision
    const shouldSample = Math.random() < samplingRate;

    // Record user error if sampled
    if (shouldSample && user?.id) {
      this.recordUserError();
    }

    // Record event for rate limiting
    this.recordEvent();

    return {
      shouldSample,
      samplingRate,
      reason: shouldSample ? 'random_sample' : 'random_drop'
    };
  }

  /**
   * Adjust sampling rate based on error level
   */
  private adjustRateByLevel(baseRate: number, level: LogLevel): number {
    const levelRates = this.config.sampling?.levelRates;
    if (!levelRates) return baseRate;

    const levelMultipliers: Record<LogLevel, number> = {
      fatal: levelRates.fatal || 1.0,
      error: levelRates.error || 1.0,
      warning: levelRates.warning || 0.5,
      info: levelRates.info || 0.1,
      debug: levelRates.debug || 0.01
    };

    const multiplier = levelMultipliers[level] || 1.0;
    return Math.min(1.0, baseRate * multiplier);
  }

  /**
   * Adjust sampling rate based on user characteristics
   */
  private adjustRateByUser(baseRate: number, userId?: string): number {
    const userSampling = this.config.sampling?.userSampling;
    if (!userSampling?.enabled || !userId) return baseRate;

    const threshold = userSampling.newUserThreshold || 10;
    const boost = userSampling.newUserBoost || 1.5;

    if (this.userErrorCount < threshold) {
      return Math.min(1.0, baseRate * boost);
    }

    return baseRate;
  }

  /**
   * Adjust sampling rate based on time of day
   */
  private adjustRateByTime(baseRate: number): number {
    const timeSampling = this.config.sampling?.timeSampling;
    if (!timeSampling?.enabled) return baseRate;

    const now = new Date();
    const hour = now.getHours();
    const startHour = timeSampling.businessHoursStart || 9;
    const endHour = timeSampling.businessHoursEnd || 18;
    const multiplier = timeSampling.businessHoursMultiplier || 1.5;

    // Business hours get higher sampling
    if (hour >= startHour && hour <= endHour) {
      return Math.min(1.0, baseRate * multiplier);
    }

    // Night hours get lower sampling
    if (hour >= 22 || hour <= 6) {
      return baseRate * 0.5;
    }

    return baseRate;
  }

  /**
   * Check if we've hit the rate limit for this minute
   */
  private isRateLimited(): boolean {
    const rateLimiting = this.config.sampling?.rateLimiting;
    if (!rateLimiting?.enabled) return false;

    const maxEvents = rateLimiting.maxEventsPerMinute || 100;
    const now = Date.now();
    const minuteElapsed = now - this.minuteStart;

    // Reset counter every minute
    if (minuteElapsed >= 60000) {
      this.minuteStart = now;
      this.eventsThisMinute = 0;
    }

    return this.eventsThisMinute >= maxEvents;
  }

  /**
   * Record an event for rate limiting
   */
  private recordEvent(): void {
    this.eventsThisMinute++;
  }

  /**
   * Record that a user has generated an error
   */
  private recordUserError(): void {
    this.userErrorCount++;
    this.saveUserErrorCount();
  }

  /**
   * Load user error count from localStorage
   */
  private loadUserErrorCount(): void {
    try {
      const stored = localStorage.getItem('telescope_user_error_count');
      if (stored) {
        this.userErrorCount = parseInt(stored, 10) || 0;
      }
    } catch (e) {
      // Ignore localStorage errors
    }
  }

  /**
   * Save user error count to localStorage
   */
  private saveUserErrorCount(): void {
    try {
      localStorage.setItem('telescope_user_error_count', this.userErrorCount.toString());
    } catch (e) {
      // Ignore localStorage errors
    }
  }

  /**
   * Get current sampling statistics
   */
  getStats(): {
    userErrorCount: number;
    eventsThisMinute: number;
    isRateLimited: boolean;
  } {
    return {
      userErrorCount: this.userErrorCount,
      eventsThisMinute: this.eventsThisMinute,
      isRateLimited: this.isRateLimited()
    };
  }
}
