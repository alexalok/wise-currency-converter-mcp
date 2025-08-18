import { WiseRateResponse } from './types.js';

export class WiseClient {
  private cache: Map<string, { rate: number; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 60000; // 1 minute cache
  private readonly apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.WISE_API_KEY || '';
    if (!this.apiKey) {
      console.warn('Warning: WISE_API_KEY not set. API calls may fail.');
    }
  }

  async getExchangeRate(
    sourceCurrency: string,
    targetCurrency: string,
    date?: string
  ): Promise<number> {
    const cacheKey = `${sourceCurrency}-${targetCurrency}-${date || 'latest'}`;
    
    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.rate;
    }

    try {
      // Use current date if not provided
      const targetDate = date || new Date().toISOString().split('T')[0];
      
      // Wise API endpoint for historical rates
      const url = `https://api.wise.com/v1/rates?source=${sourceCurrency}&target=${targetCurrency}&time=${targetDate}`;
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json() as WiseRateResponse[];
      
      if (!data || data.length === 0) {
        throw new Error('Empty response from Wise API');
      }
      
      const rate = data[0].rate;
      
      // Cache the result
      this.cache.set(cacheKey, { rate, timestamp: Date.now() });
      
      return rate;
    } catch (error) {
      // Log error without exposing sensitive details
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('Failed to get exchange rate from Wise:', errorMessage);
      
      // Fallback: try to get USD rates and calculate cross rate
      if (sourceCurrency !== 'USD' && targetCurrency !== 'USD') {
        try {
          const sourceToUsd = await this.getExchangeRate(sourceCurrency, 'USD', date);
          const usdToTarget = await this.getExchangeRate('USD', targetCurrency, date);
          return sourceToUsd * usdToTarget;
        } catch (fallbackError) {
          const fallbackErrorMessage = fallbackError instanceof Error ? fallbackError.message : 'Unknown error';
          console.error('Fallback calculation failed:', fallbackErrorMessage);
        }
      }
      
      throw new Error(`Failed to get exchange rate: ${errorMessage}`);
    }
  }

  async convertCurrency(
    sourceCurrency: string,
    amount: number,
    targetCurrency: string,
    date?: string
  ): Promise<{ convertedAmount: number; exchangeRate: number }> {
    const exchangeRate = await this.getExchangeRate(sourceCurrency, targetCurrency, date);
    const convertedAmount = amount * exchangeRate;
    
    return {
      convertedAmount: Math.round(convertedAmount * 100) / 100, // Round to 2 decimal places
      exchangeRate
    };
  }
}