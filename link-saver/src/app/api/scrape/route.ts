import { NextRequest, NextResponse } from 'next/server';
import { scrapeProduct, detectPlatform } from '@/lib/scraper';
import { convertToBRL } from '@/lib/exchange';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { url } = body;

    if (!url) {
      return NextResponse.json(
        { error: 'URL é obrigatória' },
        { status: 400 }
      );
    }

    const platform = detectPlatform(url);
    if (!platform) {
      return NextResponse.json(
        { error: 'Plataforma não suportada. Use links do 1688, Alibaba ou Taobao.' },
        { status: 400 }
      );
    }

    const scrapedData = await scrapeProduct(url);
    const priceBRL = await convertToBRL(scrapedData.priceOriginal, scrapedData.currencyOriginal);

    return NextResponse.json({
      ...scrapedData,
      priceBRL,
    });
  } catch (error) {
    console.error('Scrape error:', error);
    return NextResponse.json(
      { error: 'Erro ao extrair dados do produto' },
      { status: 500 }
    );
  }
}
