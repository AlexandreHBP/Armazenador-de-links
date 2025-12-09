import { NextResponse } from 'next/server';
import { getExchangeRates } from '@/lib/exchange';

export async function GET() {
  try {
    const rates = await getExchangeRates();
    return NextResponse.json(rates);
  } catch (error) {
    console.error('Exchange rate error:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar taxas de câmbio' },
      { status: 500 }
    );
  }
}
