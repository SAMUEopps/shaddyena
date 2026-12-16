// shd-pages/(dashboard)/chama/api/route.ts   (or wherever your route lives)
import { GroupService } from '@/app/shd-pages/(dashboard)/chama/services/finance/GroupService';
import { verifyToken } from '@/shd-lib/lib/auth';
import { connectToDatabase } from '@/shd-lib/lib/mongodb';

import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const token = req.headers.get('authorization')?.split(' ')[1];
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // const groups = await GroupService.listGroups(
    //   decoded.organizationId,
    //   decoded.userId
    // );

    const groups = await GroupService.listGroups(
    '6a9ae426b93383bc2caacaef',
    decoded.userId
    );

    return NextResponse.json({ groups });
  } catch (error) {
    console.error('Groups fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch groups' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    const token = req.headers.get('authorization')?.split(' ')[1];
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const body = await req.json();

    // const group = await GroupService.createGroup({
    //   organizationId: decoded.organizationId,
    //   name: body.name,
    //   description: body.description,
    //   createdBy: decoded.userId,
    //   settings: body.settings,
    //   products: body.products,
    // });

    const group = await GroupService.createGroup({
  organizationId: '6a9ae426b93383bc2caacaef',
  name: body.name,
  description: body.description,
  createdBy: decoded.userId,
  settings: body.settings,
  products: body.products,
});

    return NextResponse.json({ group }, { status: 201 });
  } catch (error) {
    console.error('Group create error:', error);
    const message = error instanceof Error ? error.message : 'Failed to create group';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}