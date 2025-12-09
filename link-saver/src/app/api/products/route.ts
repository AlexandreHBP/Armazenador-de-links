import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET all products with filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const categoryId = searchParams.get('categoryId');
    const platform = searchParams.get('platform');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    const where: Record<string, unknown> = {};

    // Search filter
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { storeName: { contains: search } },
        { notes: { contains: search } }
      ];
    }

    // Category filter
    if (categoryId) {
      if (categoryId === 'uncategorized') {
        where.categoryId = null;
      } else {
        where.categoryId = categoryId;
      }
    }

    // Platform filter
    if (platform) {
      where.platform = platform;
    }

    // Price range filter (BRL)
    if (minPrice || maxPrice) {
      where.priceBRL = {};
      if (minPrice) {
        (where.priceBRL as Record<string, number>).gte = parseFloat(minPrice);
      }
      if (maxPrice) {
        (where.priceBRL as Record<string, number>).lte = parseFloat(maxPrice);
      }
    }

    const products = await prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: { [sortBy]: sortOrder }
    });

    return NextResponse.json(products);
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar produtos' },
      { status: 500 }
    );
  }
}

// POST create product
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      url,
      platform,
      image,
      title,
      priceOriginal,
      currencyOriginal,
      priceBRL,
      storeName,
      salesCount,
      categoryId,
      notes
    } = body;

    // Validate required fields
    if (!url || !platform || !title) {
      return NextResponse.json(
        { error: 'URL, plataforma e título são obrigatórios' },
        { status: 400 }
      );
    }

    // Check for duplicate URL
    const existing = await prisma.product.findUnique({ where: { url } });
    if (existing) {
      return NextResponse.json(
        { error: 'Este produto já foi salvo' },
        { status: 409 }
      );
    }

    const product = await prisma.product.create({
      data: {
        url,
        platform,
        image: image || '',
        title,
        priceOriginal: priceOriginal || 0,
        currencyOriginal: currencyOriginal || 'CNY',
        priceBRL: priceBRL || 0,
        storeName: storeName || '',
        salesCount: salesCount || 0,
        categoryId: categoryId || null,
        notes: notes || null
      },
      include: { category: true }
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json(
      { error: 'Erro ao salvar produto' },
      { status: 500 }
    );
  }
}
