import axios from 'axios';
import * as cheerio from 'cheerio';
import { Platform, Currency, ScrapedProduct } from '@/types';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
  'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
};

export function detectPlatform(url: string): Platform | null {
  if (url.includes('1688.com')) return '1688';
  if (url.includes('alibaba.com')) return 'alibaba';
  if (url.includes('taobao.com') || url.includes('tmall.com')) return 'taobao';
  return null;
}

export function extractProductId(url: string, platform: Platform): string | null {
  try {
    const urlObj = new URL(url);

    switch (platform) {
      case '1688': {
        // https://detail.1688.com/offer/123456789.html
        const match = url.match(/offer\/(\d+)/);
        return match ? match[1] : null;
      }
      case 'alibaba': {
        // https://www.alibaba.com/product-detail/Product-Name_123456789.html
        const match = url.match(/_(\d+)\.html/);
        return match ? match[1] : null;
      }
      case 'taobao': {
        // https://item.taobao.com/item.htm?id=123456789
        return urlObj.searchParams.get('id');
      }
      default:
        return null;
    }
  } catch {
    return null;
  }
}

async function scrape1688(url: string): Promise<ScrapedProduct> {
  const response = await axios.get(url, { headers: HEADERS, timeout: 15000 });
  const $ = cheerio.load(response.data);

  // Try different selectors for 1688
  let title = $('h1.title-text').text().trim() ||
              $('div.title-content').text().trim() ||
              $('meta[name="keywords"]').attr('content')?.split(',')[0] ||
              'Produto 1688';

  let image = $('img.detail-gallery-img').attr('src') ||
              $('div.detail-gallery img').first().attr('src') ||
              $('meta[property="og:image"]').attr('content') || '';

  // Clean image URL
  if (image.startsWith('//')) image = 'https:' + image;

  let priceText = $('span.price-text').text() ||
                  $('div.price-value').text() ||
                  $('span.value').first().text() || '0';

  const priceMatch = priceText.match(/[\d.]+/);
  const priceOriginal = priceMatch ? parseFloat(priceMatch[0]) : 0;

  let storeName = $('a.company-name').text().trim() ||
                  $('div.shop-name').text().trim() ||
                  'Loja 1688';

  let salesText = $('span.sale-count').text() || '0';
  const salesMatch = salesText.match(/\d+/);
  const salesCount = salesMatch ? parseInt(salesMatch[0]) : 0;

  return {
    url,
    platform: '1688',
    image,
    title,
    priceOriginal,
    currencyOriginal: 'CNY',
    storeName,
    salesCount,
  };
}

async function scrapeAlibaba(url: string): Promise<ScrapedProduct> {
  const response = await axios.get(url, { headers: HEADERS, timeout: 15000 });
  const $ = cheerio.load(response.data);

  let title = $('h1.product-title').text().trim() ||
              $('meta[property="og:title"]').attr('content') ||
              'Produto Alibaba';

  let image = $('img.main-image').attr('src') ||
              $('meta[property="og:image"]').attr('content') || '';

  if (image.startsWith('//')) image = 'https:' + image;

  let priceText = $('span.price').first().text() ||
                  $('div.price-value').text() || '$0';

  const priceMatch = priceText.match(/[\d.]+/);
  const priceOriginal = priceMatch ? parseFloat(priceMatch[0]) : 0;

  // Alibaba prices are in USD
  const currencyOriginal: Currency = priceText.includes('¥') ? 'CNY' : 'USD';

  let storeName = $('a.company-name').text().trim() ||
                  $('div.seller-name').text().trim() ||
                  'Loja Alibaba';

  let salesText = $('span.sold-count').text() || '0';
  const salesMatch = salesText.match(/\d+/);
  const salesCount = salesMatch ? parseInt(salesMatch[0]) : 0;

  return {
    url,
    platform: 'alibaba',
    image,
    title,
    priceOriginal,
    currencyOriginal,
    storeName,
    salesCount,
  };
}

async function scrapeTaobao(url: string): Promise<ScrapedProduct> {
  const response = await axios.get(url, { headers: HEADERS, timeout: 15000 });
  const $ = cheerio.load(response.data);

  let title = $('h1.tb-main-title').text().trim() ||
              $('meta[property="og:title"]').attr('content') ||
              'Produto Taobao';

  let image = $('img#J_ImgBooth').attr('src') ||
              $('meta[property="og:image"]').attr('content') || '';

  if (image.startsWith('//')) image = 'https:' + image;

  let priceText = $('span.tb-rmb-num').text() ||
                  $('em.tb-rmb-num').text() || '0';

  const priceMatch = priceText.match(/[\d.]+/);
  const priceOriginal = priceMatch ? parseFloat(priceMatch[0]) : 0;

  let storeName = $('a.tb-seller-name').text().trim() ||
                  $('div.shop-name').text().trim() ||
                  'Loja Taobao';

  let salesText = $('span.tm-count').text() || '0';
  const salesMatch = salesText.match(/\d+/);
  const salesCount = salesMatch ? parseInt(salesMatch[0]) : 0;

  return {
    url,
    platform: 'taobao',
    image,
    title,
    priceOriginal,
    currencyOriginal: 'CNY',
    storeName,
    salesCount,
  };
}

export async function scrapeProduct(url: string): Promise<ScrapedProduct> {
  const platform = detectPlatform(url);

  if (!platform) {
    throw new Error('Plataforma não suportada. Use links do 1688, Alibaba ou Taobao.');
  }

  try {
    switch (platform) {
      case '1688':
        return await scrape1688(url);
      case 'alibaba':
        return await scrapeAlibaba(url);
      case 'taobao':
        return await scrapeTaobao(url);
    }
  } catch (error) {
    // If scraping fails, return a placeholder with manual entry needed
    console.error('Scraping failed:', error);

    // Return a basic structure for manual completion
    return {
      url,
      platform,
      image: '',
      title: 'Produto não carregado - preencha manualmente',
      priceOriginal: 0,
      currencyOriginal: platform === 'alibaba' ? 'USD' : 'CNY',
      storeName: 'Desconhecido',
      salesCount: 0,
    };
  }
}
