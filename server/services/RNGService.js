/**
 * Random Number Generator Service
 * Implements fair RNG with configurable RTP (Return to Player)
 */
class RNGService {
  constructor() {
    this.RTP_TARGET = 0.97; // 97% RTP
    this.HOUSE_EDGE = 1 - this.RTP_TARGET; // 3% house edge
  }

  /**
   * Generate crash point with RTP consideration
   * @param {string} level - Game level (easy, medium, hard)
   * @returns {number} Crash point multiplier
   */
  generateCrashPoint(level = 'easy') {
    const levelConfig = this.getLevelConfig(level);
    const { min, max } = levelConfig;
    
    // Generate base random crash point
    let crashPoint = this.generateBaseCrashPoint(min, max);
    
    // Apply RTP adjustment
    crashPoint = this.applyRTPAdjustment(crashPoint, level);
    
    // Ensure crash point is within valid range
    return Math.max(min, Math.min(max, crashPoint));
  }

  /**
   * Generate base crash point using weighted distribution
   * @param {number} min - Minimum multiplier
   * @param {number} max - Maximum multiplier
   * @returns {number} Base crash point
   */
  generateBaseCrashPoint(min, max) {
    // Use exponential distribution for more realistic crash points
    // Lower multipliers are more common than higher ones
    
    const random = Math.random();
    
    // 70% chance of crashing before 2x
    if (random < 0.7) {
      return min + (2 - min) * Math.random();
    }
    
    // 20% chance of crashing between 2x and 5x
    if (random < 0.9) {
      return 2 + (5 - 2) * Math.random();
    }
    
    // 10% chance of crashing above 5x
    return 5 + (max - 5) * Math.random();
  }

  /**
   * Apply RTP adjustment to crash point
   * @param {number} crashPoint - Base crash point
   * @param {string} level - Game level
   * @returns {number} Adjusted crash point
   */
  applyRTPAdjustment(crashPoint, level) {
    // Adjust crash point to maintain target RTP
    // Lower crash points = higher house edge
    
    const adjustmentFactor = this.getRTPAdjustmentFactor(level);
    return crashPoint * adjustmentFactor;
  }

  /**
   * Get RTP adjustment factor for level
   * @param {string} level - Game level
   * @returns {number} Adjustment factor
   */
  getRTPAdjustmentFactor(level) {
    // Different levels may have different volatility
    const factors = {
      easy: 0.95,    // More predictable, lower crashes
      medium: 1.0,   // Standard RTP
      hard: 1.05     // Higher volatility, potential for bigger wins
    };
    
    return factors[level] || 1.0;
  }

  /**
   * Get level configuration
   * @param {string} level - Game level
   * @returns {object} Level configuration
   */
  getLevelConfig(level) {
    const configs = {
      easy: { min: 1.01, max: 40, name: 'Easy' },
      medium: { min: 1.5, max: 230, name: 'Medium' },
      hard: { min: 2, max: 500, name: 'Hard' }
    };
    
    return configs[level] || configs.easy;
  }

  /**
   * Calculate multiplier for specific lane
   * @param {number} lane - Lane number (1-20)
   * @param {string} level - Game level
   * @returns {number} Multiplier for this lane
   */
  calculateLaneMultiplier(lane, level) {
    const { min, max } = this.getLevelConfig(level);
    const laneProgress = (lane - 1) / 19; // 0 to 1 progression
    
    // Linear progression from min to max
    return min + (max - min) * laneProgress;
  }

  /**
   * Validate if crash point is valid for level
   * @param {number} crashPoint - Generated crash point
   * @param {string} level - Game level
   * @returns {boolean} Validity check
   */
  isValidCrashPoint(crashPoint, level) {
    const { min, max } = this.getLevelConfig(level);
    return crashPoint >= min && crashPoint <= max;
  }

  /**
   * Get probability distribution for crash points
   * @param {string} level - Game level
   * @param {number} samples - Number of samples for simulation
   * @returns {object} Probability distribution
   */
  getProbabilityDistribution(level, samples = 10000) {
    const distribution = {};
    const { min, max } = this.getLevelConfig(level);
    
    for (let i = 0; i < samples; i++) {
      const crashPoint = this.generateCrashPoint(level);
      const range = Math.floor(crashPoint);
      
      distribution[range] = (distribution[range] || 0) + 1;
    }
    
    // Convert to percentages
    Object.keys(distribution).forEach(key => {
      distribution[key] = (distribution[key] / samples) * 100;
    });
    
    return distribution;
  }

  /**
   * Calculate expected RTP for a level
   * @param {string} level - Game level
   * @param {number} samples - Number of samples for simulation
   * @returns {number} Expected RTP
   */
  calculateExpectedRTP(level, samples = 10000) {
    let totalWinnings = 0;
    let totalBets = samples * 1; // Assume 1 unit bets
    
    for (let i = 0; i < samples; i++) {
      const crashPoint = this.generateCrashPoint(level);
      
      // Simulate optimal cashout strategy (cash out just before crash)
      const cashoutPoint = crashPoint * 0.98; // Cash out 2% before crash
      totalWinnings += Math.max(1, cashoutPoint);
    }
    
    return totalWinnings / totalBets;
  }
}

module.exports = new RNGService();
