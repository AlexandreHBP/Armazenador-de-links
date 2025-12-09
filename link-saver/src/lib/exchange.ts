import { ExchangeRates, Currency } from '@/types';

const CACHE_DURATION = 60 * 60 * 1000; // 1 hour

interface CachedRates {
  rates: ExchangeRates;
  timestamp: number;
}

let cachedRates: CachedRates | null = null;

export async function getExchangeRates(): Promise<ExchangeRates> {
  // Check cache
  if (cachedRates && Date.now() - cachedRates.timestamp < CACHE_DURATION) {
    return cachedRates.rates;
  }

  try {
    // Using AwesomeAPI (free, no API key needed)
    const response = await fetch('https://economia.awesomeapi.com.br/last/CNY-BRL,USD-BRL');
    const data = await response.json();

    const rates: ExchangeRates = {
      CNY: parseFloat(data.CNYBRL?.bid || '0.70'),
      USD: parseFloat(data.USDBRL?.bid || '5.00'),
    };

    cachedRates = {
      rates,
      timestamp: Date.now(),
    };

    return rates;
  } catch (error) {
    console.error('Failed to fetch exchange rates:', error);

    // Fallback rates
    return {
      CNY: 0.70,
      USD: 5.00,
    };
  }
}

export async function convertToBRL(amount: number, currency: Currency): Promise<number> {
  const rates = await getExchangeRates();
  const rate = rates[currency];
  return Math.round(amount * rate * 100) / 100;
}
