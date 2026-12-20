import { NextResponse } from 'next/server';
import { CREATURES, CreatureId } from '../../../gameLogic';
import {
    addBotToRoom,
    getRoomSnapshot,
    joinRoom,
    leaveRoom,
    performGameAction,
    removeMemberFromRoom,
    restartRoomGame,
    returnRoomToLobby,
    startRoomGame,
} from '../../../roomStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

function isCreatureId(value: unknown): value is CreatureId {
    return typeof value === 'string' && CREATURES.some((c) => c.id === value);
}

export async function GET(
    request: Request,
    context: { params: { code: string } }
) {
    const url = new URL(request.url);
    const token = url.searchParams.get('token') ?? '';
    const result = getRoomSnapshot(context.params.code, token);

    if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
    }
    return NextResponse.json({ room: result.data }, { headers: NO_STORE });
}

export async function POST(
    request: Request,
    context: { params: { code: string } }
) {
    const raw: unknown = await request.json().catch(() => null);
    const body = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
    const type = typeof body.type === 'string' ? body.type : '';
    const token = typeof body.token === 'string' ? body.token : '';
    const code = context.params.code;

    if (type === 'join') {
        const name = typeof body.name === 'string' ? body.name : '';
        const result = joinRoom(code, name, token || undefined);
        if (!result.ok) {
            return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
        }
        return NextResponse.json(result.data, { headers: NO_STORE });
    }

    if (type === 'leave') {
        const result = leaveRoom(code, token);
        if (!result.ok) {
            return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
        }
        return NextResponse.json(result.data, { headers: NO_STORE });
    }

    if (type === 'add_bot') {
        const result = addBotToRoom(code, token);
        if (!result.ok) {
            return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
        }
        return NextResponse.json({ room: result.data }, { headers: NO_STORE });
    }

    if (type === 'remove_member') {
        const seatId = typeof body.seatId === 'number' ? body.seatId : -1;
        const result = removeMemberFromRoom(code, token, seatId);
        if (!result.ok) {
            return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
        }
        return NextResponse.json({ room: result.data }, { headers: NO_STORE });
    }

    if (type === 'start') {
        const result = startRoomGame(code, token);
        if (!result.ok) {
            return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
        }
        return NextResponse.json({ room: result.data }, { headers: NO_STORE });
    }

    if (type === 'restart') {
        const result = restartRoomGame(code, token);
        if (!result.ok) {
            return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
        }
        return NextResponse.json({ room: result.data }, { headers: NO_STORE });
    }

    if (type === 'back_to_lobby') {
        const result = returnRoomToLobby(code, token);
        if (!result.ok) {
            return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
        }
        return NextResponse.json({ room: result.data }, { headers: NO_STORE });
    }

    if (type === 'lead') {
        if (
            typeof body.cardId !== 'string' ||
            typeof body.targetId !== 'number' ||
            !isCreatureId(body.claim)
        ) {
            return NextResponse.json({ error: 'ข้อมูลการส่งไพ่ไม่ครบ' }, { status: 400, headers: NO_STORE });
        }
        const result = performGameAction(code, token, {
            type: 'lead',
            cardId: body.cardId,
            targetId: body.targetId,
            claim: body.claim,
        });
        if (!result.ok) {
            return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
        }
        return NextResponse.json({ room: result.data }, { headers: NO_STORE });
    }

    if (type === 'peek') {
        const result = performGameAction(code, token, { type: 'peek' });
        if (!result.ok) {
            return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
        }
        return NextResponse.json({ room: result.data }, { headers: NO_STORE });
    }

    if (type === 'pass') {
        if (typeof body.targetId !== 'number' || !isCreatureId(body.claim)) {
            return NextResponse.json({ error: 'ข้อมูลการส่งต่อไม่ครบ' }, { status: 400, headers: NO_STORE });
        }
        const result = performGameAction(code, token, {
            type: 'pass',
            targetId: body.targetId,
            claim: body.claim,
        });
        if (!result.ok) {
            return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
        }
        return NextResponse.json({ room: result.data }, { headers: NO_STORE });
    }

    if (type === 'call') {
        if (body.guess !== 'believe' && body.guess !== 'doubt') {
            return NextResponse.json({ error: 'ข้อมูลการทายไม่ถูกต้อง' }, { status: 400, headers: NO_STORE });
        }
        const result = performGameAction(code, token, { type: 'call', guess: body.guess });
        if (!result.ok) {
            return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
        }
        return NextResponse.json({ room: result.data }, { headers: NO_STORE });
    }

    if (type === 'next_round') {
        const result = performGameAction(code, token, { type: 'next_round' });
        if (!result.ok) {
            return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
        }
        return NextResponse.json({ room: result.data }, { headers: NO_STORE });
    }

    return NextResponse.json({ error: 'ไม่รู้จักคำสั่งนี้' }, { status: 400, headers: NO_STORE });
}
