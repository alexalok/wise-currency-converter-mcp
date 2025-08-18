export interface WiseRateResponse {
  rate: number;
  source: string;
  target: string;
  time: string;
}

export interface ConversionRequest {
  source_currency: string;
  amount: number;
  target_currency: string;
  date?: string;
}

export interface ConversionResponse {
  source_currency: string;
  source_amount: number;
  target_currency: string;
  target_amount: number;
  exchange_rate: number;
  date: string;
}

export interface CurrencyListResponse {
  currencies: string[];
}

export const SUPPORTED_CURRENCIES = [
  'USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY', 'SEK', 'NZD',
  'MXN', 'SGD', 'HKD', 'NOK', 'KRW', 'TRY', 'RUB', 'INR', 'BRL', 'ZAR',
  'DKK', 'PLN', 'TWD', 'THB', 'MYR', 'HUF', 'CZK', 'ILS', 'CLP', 'PHP',
  'AED', 'COP', 'SAR', 'RON', 'BGN', 'HRK', 'ARS', 'ISK', 'IDR', 'PEN'
];