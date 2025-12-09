import axios from 'axios';
import * as cheerio from 'cheerio';
import { Platform, Currency, ScrapedProduct } from '@/types';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
  'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
  'Accept-Encoding': 'gzip, deflate, br',
  'Cache-Control': 'no-cache',
  'Referer': 'https://www.1688.com/',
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

// Extract JSON data embedded in script tags
function extractJsonFromHtml(html: string, patterns: RegExp[]): Record<string, unknown> | null {
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match && match[1]) {
      try {
        return JSON.parse(match[1]);
      } catch {
        continue;
      }
    }
  }
  return null;
}

// Extract number from text (handles Chinese numerals like "1万+")
function extractNumber(text: string): number {
  if (!text) return 0;

  // Handle Chinese "万" (10,000)
  const wanMatch = text.match(/([\d.]+)\s*万/);
  if (wanMatch) {
    return Math.floor(parseFloat(wanMatch[1]) * 10000);
  }

  // Handle "+" suffix like "1000+"
  const numMatch = text.replace(/[+,\s]/g, '').match(/[\d.]+/);
  return numMatch ? parseFloat(numMatch[0]) : 0;
}

async function scrape1688(url: string): Promise<ScrapedProduct> {
  const response = await axios.get(url, { headers: HEADERS, timeout: 15000 });
  const html = response.data;
  const $ = cheerio.load(html);

  let title = '';
  let image = '';
  let priceOriginal = 0;
  let storeName = '';
  let salesCount = 0;

  // Try to extract from embedded JSON data (window.__INIT_DATA__ or similar)
  const jsonPatterns = [
    /window\.__INIT_DATA__\s*=\s*({[\s\S]*?});?\s*<\/script>/,
    /window\.detailData\s*=\s*({[\s\S]*?});?\s*<\/script>/,
    /window\.__detail_data__\s*=\s*({[\s\S]*?});?\s*<\/script>/,
    /"offerDetail"\s*:\s*({[\s\S]*?})\s*,\s*"offerExtend"/,
  ];

  const jsonData = extractJsonFromHtml(html, jsonPatterns);

  if (jsonData) {
    // Navigate through the JSON structure to find data
    const data = jsonData as Record<string, unknown>;

    // Try different paths for title
    title = (data.offerTitle as string) ||
            (data.subject as string) ||
            ((data.data as Record<string, unknown>)?.offerTitle as string) ||
            ((data.offerDetail as Record<string, unknown>)?.subject as string) ||
            '';

    // Try different paths for image
    const imageList = (data.imageList as string[]) ||
                     ((data.data as Record<string, unknown>)?.imageList as string[]) ||
                     [];
    if (imageList.length > 0) {
      image = imageList[0];
    }

    // Try different paths for price
    const priceInfo = (data.priceInfo as Record<string, unknown>) ||
                     ((data.data as Record<string, unknown>)?.priceInfo as Record<string, unknown>) ||
                     {};
    const priceRange = (priceInfo.price as string) ||
                      (priceInfo.priceRange as string) ||
                      ((priceInfo.priceRangeOriginal as Record<string, unknown>)?.price as string) ||
                      '';
    if (priceRange) {
      const prices = priceRange.match(/[\d.]+/g);
      if (prices && prices.length > 0) {
        priceOriginal = parseFloat(prices[0]);
      }
    }

    // Try different paths for store name
    const companyInfo = (data.companyInfo as Record<string, unknown>) ||
                       ((data.data as Record<string, unknown>)?.companyInfo as Record<string, unknown>) ||
                       {};
    storeName = (companyInfo.companyName as string) ||
               (companyInfo.name as string) ||
               '';

    // Try different paths for sales count
    const tradeInfo = (data.tradeInfo as Record<string, unknown>) ||
                     ((data.data as Record<string, unknown>)?.tradeInfo as Record<string, unknown>) ||
                     {};
    const salesText = (tradeInfo.gmvDetail as string) ||
                     (tradeInfo.saleCount as string) ||
                     (tradeInfo.soldOut as string) ||
                     '';
    salesCount = extractNumber(salesText);
  }

  // Fallback to cheerio selectors if JSON extraction failed
  if (!title) {
    title = $('h1.title-text').text().trim() ||
            $('div.title-content').text().trim() ||
            $('[class*="title"]').first().text().trim() ||
            $('meta[name="keywords"]').attr('content')?.split(',')[0]?.trim() ||
            'Produto 1688';
  }

  if (!image) {
    image = $('img.detail-gallery-img').attr('src') ||
            $('div.detail-gallery img').first().attr('src') ||
            $('img[class*="main"]').first().attr('src') ||
            $('meta[property="og:image"]').attr('content') || '';
  }

  if (image.startsWith('//')) image = 'https:' + image;

  if (priceOriginal === 0) {
    const priceText = $('span.price-text').text() ||
                     $('div.price-value').text() ||
                     $('[class*="price"]').first().text() ||
                     '0';
    const priceMatch = priceText.match(/[\d.]+/);
    priceOriginal = priceMatch ? parseFloat(priceMatch[0]) : 0;
  }

  if (!storeName) {
    storeName = $('a.company-name').text().trim() ||
               $('div.shop-name').text().trim() ||
               $('[class*="company"]').first().text().trim() ||
               'Loja 1688';
  }

  if (salesCount === 0) {
    const salesText = $('span.sale-count').text() ||
                     $('[class*="sale"]').text() ||
                     $('[class*="sold"]').text() ||
                     '';
    salesCount = extractNumber(salesText);
  }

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
  const response = await axios.get(url, {
    headers: { ...HEADERS, 'Referer': 'https://www.alibaba.com/' },
    timeout: 15000
  });
  const html = response.data;
  const $ = cheerio.load(html);

  let title = '';
  let image = '';
  let priceOriginal = 0;
  let storeName = '';
  let salesCount = 0;
  let currencyOriginal: Currency = 'USD';

  // Try to extract from embedded JSON data
  const jsonPatterns = [
    /window\.__INIT_DATA__\s*=\s*({[\s\S]*?});?\s*<\/script>/,
    /window\.detailData\s*=\s*({[\s\S]*?});?\s*<\/script>/,
    /"productInfo"\s*:\s*({[\s\S]*?})\s*,/,
  ];

  const jsonData = extractJsonFromHtml(html, jsonPatterns);

  if (jsonData) {
    const data = jsonData as Record<string, unknown>;

    title = (data.title as string) ||
            (data.subject as string) ||
            ((data.productInfo as Record<string, unknown>)?.title as string) ||
            '';

    const imageList = (data.imageList as string[]) ||
                     ((data.productInfo as Record<string, unknown>)?.imageList as string[]) ||
                     [];
    if (imageList.length > 0) {
      image = imageList[0];
    }

    const priceInfo = (data.priceInfo as Record<string, unknown>) ||
                     ((data.productInfo as Record<string, unknown>)?.priceInfo as Record<string, unknown>) ||
                     {};
    const priceRange = (priceInfo.price as string) ||
                      (priceInfo.priceRange as string) ||
                      '';
    if (priceRange) {
      const prices = priceRange.match(/[\d.]+/g);
      if (prices && prices.length > 0) {
        priceOriginal = parseFloat(prices[0]);
      }
      if (priceRange.includes('¥') || priceRange.includes('CNY')) {
        currencyOriginal = 'CNY';
      }
    }

    const companyInfo = (data.companyInfo as Record<string, unknown>) ||
                       ((data.productInfo as Record<string, unknown>)?.companyInfo as Record<string, unknown>) ||
                       {};
    storeName = (companyInfo.companyName as string) ||
               (companyInfo.name as string) ||
               '';

    const tradeInfo = (data.tradeInfo as Record<string, unknown>) ||
                     ((data.productInfo as Record<string, unknown>)?.tradeInfo as Record<string, unknown>) ||
                     {};
    const salesText = (tradeInfo.soldOut as string) ||
                     (tradeInfo.saleCount as string) ||
                     '';
    salesCount = extractNumber(salesText);
  }

  // Fallback to cheerio selectors
  if (!title) {
    title = $('h1.product-title').text().trim() ||
            $('[class*="product-title"]').first().text().trim() ||
            $('meta[property="og:title"]').attr('content') ||
            'Produto Alibaba';
  }

  if (!image) {
    image = $('img.main-image').attr('src') ||
            $('[class*="main-image"] img').first().attr('src') ||
            $('meta[property="og:image"]').attr('content') || '';
  }

  if (image.startsWith('//')) image = 'https:' + image;

  if (priceOriginal === 0) {
    const priceText = $('span.price').first().text() ||
                     $('[class*="price"]').first().text() ||
                     '$0';
    const priceMatch = priceText.match(/[\d.]+/);
    priceOriginal = priceMatch ? parseFloat(priceMatch[0]) : 0;
    if (priceText.includes('¥') || priceText.includes('CNY')) {
      currencyOriginal = 'CNY';
    }
  }

  if (!storeName) {
    storeName = $('a.company-name').text().trim() ||
               $('[class*="company"]').first().text().trim() ||
               $('[class*="seller"]').first().text().trim() ||
               'Loja Alibaba';
  }

  if (salesCount === 0) {
    const salesText = $('[class*="sold"]').text() ||
                     $('[class*="sale"]').text() ||
                     '';
    salesCount = extractNumber(salesText);
  }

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
  const response = await axios.get(url, {
    headers: { ...HEADERS, 'Referer': 'https://www.taobao.com/' },
    timeout: 15000
  });
  const html = response.data;
  const $ = cheerio.load(html);

  let title = '';
  let image = '';
  let priceOriginal = 0;
  let storeName = '';
  let salesCount = 0;

  // Try to extract from embedded JSON data
  const jsonPatterns = [
    /window\.__INIT_DATA__\s*=\s*({[\s\S]*?});?\s*<\/script>/,
    /window\.g_config\s*=\s*({[\s\S]*?});?\s*<\/script>/,
    /TShop\.Setup\s*\(\s*({[\s\S]*?})\s*\)/,
    /"itemInfoModel"\s*:\s*({[\s\S]*?})\s*,/,
  ];

  const jsonData = extractJsonFromHtml(html, jsonPatterns);

  if (jsonData) {
    const data = jsonData as Record<string, unknown>;

    title = (data.title as string) ||
            ((data.itemInfoModel as Record<string, unknown>)?.title as string) ||
            '';

    const imageList = (data.images as string[]) ||
                     ((data.itemInfoModel as Record<string, unknown>)?.images as string[]) ||
                     [];
    if (imageList.length > 0) {
      image = imageList[0];
    }

    const priceInfo = (data.priceInfo as Record<string, unknown>) ||
                     ((data.itemInfoModel as Record<string, unknown>)?.priceInfo as Record<string, unknown>) ||
                     {};
    const priceRange = (priceInfo.price as string) ||
                      (data.price as string) ||
                      '';
    if (priceRange) {
      const prices = priceRange.match(/[\d.]+/g);
      if (prices && prices.length > 0) {
        priceOriginal = parseFloat(prices[0]);
      }
    }

    const shopInfo = (data.shopInfo as Record<string, unknown>) ||
                    ((data.itemInfoModel as Record<string, unknown>)?.shopInfo as Record<string, unknown>) ||
                    {};
    storeName = (shopInfo.shopName as string) ||
               (shopInfo.name as string) ||
               '';

    const salesText = (data.soldCount as string) ||
                     (data.sellCount as string) ||
                     ((data.itemInfoModel as Record<string, unknown>)?.sellCount as string) ||
                     '';
    salesCount = extractNumber(salesText);
  }

  // Fallback to cheerio selectors
  if (!title) {
    title = $('h1.tb-main-title').text().trim() ||
            $('[class*="ItemTitle"]').first().text().trim() ||
            $('meta[property="og:title"]').attr('content') ||
            'Produto Taobao';
  }

  if (!image) {
    image = $('img#J_ImgBooth').attr('src') ||
            $('[class*="PicGallery"] img').first().attr('src') ||
            $('meta[property="og:image"]').attr('content') || '';
  }

  if (image.startsWith('//')) image = 'https:' + image;

  if (priceOriginal === 0) {
    const priceText = $('span.tb-rmb-num').text() ||
                     $('[class*="Price"]').first().text() ||
                     '0';
    const priceMatch = priceText.match(/[\d.]+/);
    priceOriginal = priceMatch ? parseFloat(priceMatch[0]) : 0;
  }

  if (!storeName) {
    storeName = $('a.tb-seller-name').text().trim() ||
               $('[class*="ShopHeader"]').first().text().trim() ||
               'Loja Taobao';
  }

  if (salesCount === 0) {
    const salesText = $('span.tm-count').text() ||
                     $('[class*="SoldCount"]').text() ||
                     $('[class*="sold"]').text() ||
                     '';
    salesCount = extractNumber(salesText);
  }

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
