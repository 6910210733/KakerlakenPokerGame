import { NextResponse } from 'next/server';
import { createRoom } from '../../roomStore';
import { isHumanAvatarId } from '../../roomTypes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
    const raw: unknown = await request.json().catch(() => null);
    const body = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
    const name = typeof body.name === 'string' ? body.name : 'หัวหน้าห้อง';
    const avatarId = isHumanAvatarId(body.avatarId) ? body.avatarId : undefined;

    const created = createRoom(name, avatarId);
    return NextResponse.json(created, {
        status: 201,
        headers: { 'Cache-Control': 'no-store' },
    });
}
