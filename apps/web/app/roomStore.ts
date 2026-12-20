import { randomBytes } from 'node:crypto';
import {
    CREATURES,
    CreatureId,
    GameState,
    Player,
    advanceFromReveal,
    botChooseLead,
    botDecideResponse,
    createDeck,
    getPlayer,
    leadCard,
    passCard,
    resolveCall,
    startPeek,
} from './gameLogic';
import {
    BOT_AVATAR_IDS,
    ClientRoomSnapshot,
    HUMAN_AVATAR_IDS,
    RoomMemberSummary,
    RoomSessionResponse,
    ViewActivePass,
    ViewGameState,
    ViewPlayer,
    isHumanAvatarId,
} from './roomTypes';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LENGTH = 5;
const MAX_PLAYERS = 6;
const MIN_PLAYERS = 2;
const ROOM_TTL_MS = 3 * 60 * 60 * 1000;
const BOT_NAMES = ['บอทก้อง', 'บอทมิน', 'บอทเต้', 'บอทแพรว', 'บอทนนท์'];

interface RoomMember {
    seatId: number;
    name: string;
    avatarId: string;
    token: string;
    isHost: boolean;
    isBot: boolean;
    lastSeenAt: number;
}

interface RoomRecord {
    code: string;
    status: 'waiting' | 'playing';
    version: number;
    members: RoomMember[];
    game: GameState | null;
    lastActivityAt: number;
    botTimer: ReturnType<typeof setTimeout> | null;
}

export type StoreResult<T> =
    | { ok: true; data: T }
    | { ok: false; error: string; status: number };

const globalForRooms = globalThis as typeof globalThis & {
    __kakerlakenRooms?: Map<string, RoomRecord>;
};

function getRoomMap(): Map<string, RoomRecord> {
    if (!globalForRooms.__kakerlakenRooms) {
        globalForRooms.__kakerlakenRooms = new Map<string, RoomRecord>();
    }
    const map = globalForRooms.__kakerlakenRooms;
    const now = Date.now();
    for (const [code, room] of map.entries()) {
        if (now - room.lastActivityAt > ROOM_TTL_MS) {
            if (room.botTimer) clearTimeout(room.botTimer);
            map.delete(code);
        }
    }
    return map;
}

export function normalizeCode(raw: string): string {
    return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function sanitizeName(raw: string, fallback: string): string {
    const trimmed = raw.trim().slice(0, 16);
    return trimmed || fallback;
}

function generateToken(): string {
    return randomBytes(16).toString('hex');
}

function generateUniqueCode(map: Map<string, RoomRecord>): string {
    for (let attempt = 0; attempt < 50; attempt += 1) {
        const bytes = randomBytes(ROOM_CODE_LENGTH);
        let code = '';
        for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
            const byte = bytes[i] ?? 0;
            const char = ROOM_CODE_ALPHABET[byte % ROOM_CODE_ALPHABET.length] ?? 'K';
            code += char;
        }
        if (!map.has(code)) return code;
    }
    return `K${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function clearBotTimer(room: RoomRecord): void {
    if (room.botTimer) {
        clearTimeout(room.botTimer);
        room.botTimer = null;
    }
}

function pickUnusedHumanAvatar(used: Set<string>): string {
    return HUMAN_AVATAR_IDS.find((id) => !used.has(id)) ?? 'ghost_pink';
}

function pickBotAvatar(botIndex: number): string {
    return BOT_AVATAR_IDS[botIndex % BOT_AVATAR_IDS.length] ?? 'bot_slate';
}

function createMultiplayerGame(members: readonly RoomMember[]): GameState {
    const playerCount = members.length;
    const loseThreshold = playerCount === 2 ? 5 : 4;
    const removedCount = playerCount === 2 ? 10 : 0;

    const players: Player[] = members.map((m, idx) => ({
        id: idx,
        name: m.name,
        isHuman: !m.isBot,
        hand: [],
        faceUp: [],
    }));

    const deck = createDeck().slice(removedCount);
    deck.forEach((card, idx) => {
        const target = players[idx % playerCount];
        if (target) target.hand.push(card);
    });

    const orderIndex = new Map<CreatureId, number>();
    CREATURES.forEach((c, idx) => orderIndex.set(c.id, idx));
    for (const p of players) {
        p.hand.sort((a, b) => (orderIndex.get(a.creature) ?? 0) - (orderIndex.get(b.creature) ?? 0));
    }

    const startLog =
        playerCount === 2
            ? `เริ่มเกม 2 คน (สุ่มเอาไพ่ออก ${removedCount} ใบ • ครบ ${loseThreshold} ใบชนิดเดียวกันแพ้)`
            : `เริ่มเกม ${playerCount} คน (ครบ ${loseThreshold} ใบชนิดเดียวกันแพ้)`;

    return {
        phase: 'playing',
        players,
        playerCount,
        loseThreshold,
        removedCount,
        leaderId: 0,
        activePass: null,
        lastReveal: null,
        loserId: null,
        loseReason: null,
        roundNumber: 1,
        logs: [startLog],
    };
}

function serializeGameForViewer(
    game: GameState,
    members: readonly RoomMember[],
    viewerId: number
): ViewGameState {
    const players: ViewPlayer[] = game.players.map((p) => {
        const member = members.find((m) => m.seatId === p.id);
        const fallbackAvatar = p.isHuman
            ? (HUMAN_AVATAR_IDS[p.id % HUMAN_AVATAR_IDS.length] ?? 'ghost_pink')
            : pickBotAvatar(p.id);

        return {
            id: p.id,
            name: p.name,
            isHuman: p.isHuman,
            avatarId: member?.avatarId ?? fallbackAvatar,
            handCount: p.hand.length,
            hand: p.id === viewerId ? p.hand : [],
            faceUp: p.faceUp,
        };
    });

    let activePass: ViewActivePass | null = null;
    if (game.activePass) {
        const canSeeCard =
            game.activePass.seenIds.includes(viewerId) ||
            (game.activePass.receiverId === viewerId && game.activePass.isPeekedByReceiver);

        activePass = {
            senderId: game.activePass.senderId,
            receiverId: game.activePass.receiverId,
            claim: game.activePass.claim,
            seenIds: game.activePass.seenIds,
            isPeekedByReceiver: game.activePass.isPeekedByReceiver,
            card: canSeeCard ? game.activePass.card : null,
        };
    }

    return {
        phase: game.phase,
        players,
        playerCount: game.playerCount,
        loseThreshold: game.loseThreshold,
        removedCount: game.removedCount,
        leaderId: game.leaderId,
        activePass,
        lastReveal: game.lastReveal,
        loserId: game.loserId,
        loseReason: game.loseReason,
        roundNumber: game.roundNumber,
        logs: game.logs,
    };
}

function serializeRoom(room: RoomRecord, viewer: RoomMember): ClientRoomSnapshot {
    const members: RoomMemberSummary[] = room.members.map((m) => ({
        seatId: m.seatId,
        name: m.name,
        avatarId: m.avatarId,
        isHost: m.isHost,
        isBot: m.isBot,
    }));

    return {
        code: room.code,
        status: room.status,
        version: room.version,
        mySeatId: viewer.seatId,
        isHost: viewer.isHost,
        members,
        game: room.game ? serializeGameForViewer(room.game, room.members, viewer.seatId) : null,
    };
}

function findMemberByToken(room: RoomRecord, token: string): RoomMember | undefined {
    if (!token) return undefined;
    return room.members.find((m) => !m.isBot && m.token === token);
}

function scheduleBotIfNeeded(room: RoomRecord): void {
    clearBotTimer(room);
    if (room.status !== 'playing' || !room.game || room.game.phase !== 'playing') return;

    const actorId = room.game.activePass ? room.game.activePass.receiverId : room.game.leaderId;
    const actor = getPlayer(room.game.players, actorId);
    if (!actor || actor.isHuman) return;

    const scheduledVersion = room.version;
    const delay = room.game.activePass ? 1250 : 1000;

    room.botTimer = setTimeout(() => {
        const map = getRoomMap();
        const liveRoom = map.get(room.code);
        if (!liveRoom || liveRoom.version !== scheduledVersion || !liveRoom.game) return;
        liveRoom.botTimer = null;

        if (liveRoom.game.phase !== 'playing') return;
        const currentActorId = liveRoom.game.activePass
            ? liveRoom.game.activePass.receiverId
            : liveRoom.game.leaderId;
        const currentActor = getPlayer(liveRoom.game.players, currentActorId);
        if (!currentActor || currentActor.isHuman) return;

        const prevGame = liveRoom.game;
        let nextGame = prevGame;

        if (!prevGame.activePass) {
            const decision = botChooseLead(prevGame);
            if (decision) {
                nextGame = leadCard(prevGame, decision.cardId, decision.targetId, decision.claim);
            }
        } else {
            const response = botDecideResponse(prevGame);
            if (response.type === 'pass') {
                nextGame = passCard(prevGame, response.targetId, response.claim);
            } else {
                nextGame = resolveCall(prevGame, response.guess);
            }
        }

        if (nextGame !== prevGame) {
            liveRoom.game = nextGame;
            liveRoom.version += 1;
            liveRoom.lastActivityAt = Date.now();
            scheduleBotIfNeeded(liveRoom);
        }
    }, delay);
}

function promoteNextHost(room: RoomRecord): void {
    if (room.members.some((m) => !m.isBot && m.isHost)) return;
    const nextHuman = room.members.find((m) => !m.isBot);
    if (nextHuman) {
        nextHuman.isHost = true;
    }
}

export function createRoom(rawHostName: string, rawAvatarId?: string): RoomSessionResponse {
    const map = getRoomMap();
    const code = generateUniqueCode(map);
    const token = generateToken();
    const host: RoomMember = {
        seatId: 0,
        name: sanitizeName(rawHostName, 'หัวหน้าห้อง'),
        avatarId: isHumanAvatarId(rawAvatarId) ? rawAvatarId : 'ghost_pink',
        token,
        isHost: true,
        isBot: false,
        lastSeenAt: Date.now(),
    };

    const room: RoomRecord = {
        code,
        status: 'waiting',
        version: 1,
        members: [host],
        game: null,
        lastActivityAt: Date.now(),
        botTimer: null,
    };

    map.set(code, room);
    return { code, token, room: serializeRoom(room, host) };
}

export function getRoomSnapshot(
    rawCode: string,
    token: string
): StoreResult<ClientRoomSnapshot> {
    const map = getRoomMap();
    const code = normalizeCode(rawCode);
    const room = map.get(code);
    if (!room) {
        return { ok: false, error: 'ไม่พบห้องรหัสนี้ (ห้องอาจปิดหรือหมดอายุแล้ว)', status: 404 };
    }
    const member = findMemberByToken(room, token);
    if (!member) {
        return { ok: false, error: 'คุณไม่ได้อยู่ในห้องนี้ กรุณากดเข้าร่วมใหม่', status: 403 };
    }
    member.lastSeenAt = Date.now();
    return { ok: true, data: serializeRoom(room, member) };
}

export function joinRoom(
    rawCode: string,
    rawName: string,
    existingToken?: string,
    rawAvatarId?: string
): StoreResult<RoomSessionResponse> {
    const map = getRoomMap();
    const code = normalizeCode(rawCode);
    const room = map.get(code);
    if (!room) {
        return { ok: false, error: 'ไม่พบห้องรหัสนี้ กรุณาตรวจสอบรหัสอีกครั้ง', status: 404 };
    }

    if (existingToken) {
        const existing = findMemberByToken(room, existingToken);
        if (existing) {
            existing.lastSeenAt = Date.now();
            return { ok: true, data: { code, token: existing.token, room: serializeRoom(room, existing) } };
        }
    }

    if (room.status !== 'waiting') {
        return { ok: false, error: 'เกมในห้องนี้เริ่มไปแล้ว', status: 409 };
    }
    if (room.members.length >= MAX_PLAYERS) {
        return { ok: false, error: `ห้องเต็มแล้ว (สูงสุด ${MAX_PLAYERS} คน)`, status: 409 };
    }

    const fallbackName = `เพื่อน ${room.members.length + 1}`;
    let chosenName = sanitizeName(rawName, fallbackName);
    if (room.members.some((m) => m.name === chosenName)) {
        chosenName = `${chosenName.slice(0, 13)} #${room.members.length + 1}`;
    }

    const usedAvatars = new Set(room.members.map((m) => m.avatarId));
    const chosenAvatar = isHumanAvatarId(rawAvatarId)
        ? rawAvatarId
        : pickUnusedHumanAvatar(usedAvatars);

    const token = generateToken();
    const newMember: RoomMember = {
        seatId: room.members.length,
        name: chosenName,
        avatarId: chosenAvatar,
        token,
        isHost: false,
        isBot: false,
        lastSeenAt: Date.now(),
    };

    room.members.push(newMember);
    room.version += 1;
    room.lastActivityAt = Date.now();

    return { ok: true, data: { code, token, room: serializeRoom(room, newMember) } };
}

export function leaveRoom(rawCode: string, token: string): StoreResult<{ left: true }> {
    const map = getRoomMap();
    const code = normalizeCode(rawCode);
    const room = map.get(code);
    if (!room) return { ok: true, data: { left: true } };

    const memberIdx = room.members.findIndex((m) => !m.isBot && m.token === token);
    if (memberIdx === -1) return { ok: true, data: { left: true } };
    const member = room.members[memberIdx];
    if (!member) return { ok: true, data: { left: true } };

    if (room.status === 'waiting') {
        room.members.splice(memberIdx, 1);
        room.members.forEach((m, idx) => {
            m.seatId = idx;
        });
        promoteNextHost(room);

        if (!room.members.some((m) => !m.isBot)) {
            clearBotTimer(room);
            map.delete(code);
        } else {
            room.version += 1;
            room.lastActivityAt = Date.now();
        }
        return { ok: true, data: { left: true } };
    }

    // ถ้าออกกลางเกม ให้บอทเล่นแทนที่นั่งนั้น
    member.isBot = true;
    member.isHost = false;
    member.token = '';
    member.avatarId = pickBotAvatar(member.seatId);
    promoteNextHost(room);

    if (room.game) {
        const updatedPlayers = room.game.players.map((p) =>
            p.id === member.seatId ? { ...p, isHuman: false } : p
        );
        room.game = {
            ...room.game,
            players: updatedPlayers,
            logs: [`${member.name} ออกจากห้อง (ให้บอทเล่นแทน)`, ...room.game.logs].slice(0, 25),
        };
    }

    if (!room.members.some((m) => !m.isBot)) {
        clearBotTimer(room);
        map.delete(code);
    } else {
        room.version += 1;
        room.lastActivityAt = Date.now();
        scheduleBotIfNeeded(room);
    }

    return { ok: true, data: { left: true } };
}

export function addBotToRoom(rawCode: string, token: string): StoreResult<ClientRoomSnapshot> {
    const map = getRoomMap();
    const room = map.get(normalizeCode(rawCode));
    if (!room) return { ok: false, error: 'ไม่พบห้องรหัสนี้', status: 404 };

    const actor = findMemberByToken(room, token);
    if (!actor) return { ok: false, error: 'คุณไม่ได้อยู่ในห้องนี้', status: 403 };
    if (!actor.isHost) return { ok: false, error: 'เฉพาะหัวหน้าห้องเท่านั้นที่เพิ่มบอทได้', status: 403 };
    if (room.status !== 'waiting') return { ok: false, error: 'เพิ่มบอทได้เฉพาะก่อนเริ่มเกม', status: 409 };
    if (room.members.length >= MAX_PLAYERS) {
        return { ok: false, error: `ห้องเต็มแล้ว (สูงสุด ${MAX_PLAYERS} คน)`, status: 409 };
    }

    const usedNames = new Set(room.members.map((m) => m.name));
    const botName = BOT_NAMES.find((n) => !usedNames.has(n)) ?? `บอท ${room.members.length + 1}`;
    const botCount = room.members.filter((m) => m.isBot).length;
    const botAvatar =
        BOT_AVATAR_IDS.find((id) => !room.members.some((m) => m.avatarId === id)) ??
        pickBotAvatar(botCount);

    room.members.push({
        seatId: room.members.length,
        name: botName,
        avatarId: botAvatar,
        token: '',
        isHost: false,
        isBot: true,
        lastSeenAt: Date.now(),
    });
    room.version += 1;
    room.lastActivityAt = Date.now();

    return { ok: true, data: serializeRoom(room, actor) };
}

export function removeMemberFromRoom(
    rawCode: string,
    token: string,
    targetSeatId: number
): StoreResult<ClientRoomSnapshot> {
    const map = getRoomMap();
    const room = map.get(normalizeCode(rawCode));
    if (!room) return { ok: false, error: 'ไม่พบห้องรหัสนี้', status: 404 };

    const actor = findMemberByToken(room, token);
    if (!actor) return { ok: false, error: 'คุณไม่ได้อยู่ในห้องนี้', status: 403 };
    if (!actor.isHost) return { ok: false, error: 'เฉพาะหัวหน้าห้องเท่านั้นที่ลบผู้เล่นได้', status: 403 };
    if (room.status !== 'waiting') return { ok: false, error: 'ลบผู้เล่นได้เฉพาะก่อนเริ่มเกม', status: 409 };
    if (targetSeatId === actor.seatId) {
        return { ok: false, error: 'ไม่สามารถลบตัวเองออกได้', status: 400 };
    }

    const idx = room.members.findIndex((m) => m.seatId === targetSeatId);
    if (idx === -1) return { ok: false, error: 'ไม่พบผู้เล่นนี้ในห้อง', status: 404 };

    room.members.splice(idx, 1);
    room.members.forEach((m, i) => {
        m.seatId = i;
    });
    room.version += 1;
    room.lastActivityAt = Date.now();

    return { ok: true, data: serializeRoom(room, actor) };
}

export function setMemberAvatar(
    rawCode: string,
    token: string,
    rawAvatarId: string
): StoreResult<ClientRoomSnapshot> {
    const map = getRoomMap();
    const room = map.get(normalizeCode(rawCode));
    if (!room) return { ok: false, error: 'ไม่พบห้องรหัสนี้', status: 404 };

    const actor = findMemberByToken(room, token);
    if (!actor) return { ok: false, error: 'คุณไม่ได้อยู่ในห้องนี้', status: 403 };
    if (!isHumanAvatarId(rawAvatarId)) {
        return { ok: false, error: 'รูปโปรไฟล์ไม่ถูกต้อง', status: 400 };
    }

    if (actor.avatarId !== rawAvatarId) {
        actor.avatarId = rawAvatarId;
        room.version += 1;
        room.lastActivityAt = Date.now();
    }

    return { ok: true, data: serializeRoom(room, actor) };
}

export function startRoomGame(rawCode: string, token: string): StoreResult<ClientRoomSnapshot> {
    const map = getRoomMap();
    const room = map.get(normalizeCode(rawCode));
    if (!room) return { ok: false, error: 'ไม่พบห้องรหัสนี้', status: 404 };

    const actor = findMemberByToken(room, token);
    if (!actor) return { ok: false, error: 'คุณไม่ได้อยู่ในห้องนี้', status: 403 };
    if (!actor.isHost) return { ok: false, error: 'เฉพาะหัวหน้าห้องเท่านั้นที่กดเริ่มได้', status: 403 };
    if (room.members.length < MIN_PLAYERS) {
        return { ok: false, error: `ต้องมีผู้เล่นอย่างน้อย ${MIN_PLAYERS} คน (เพิ่มเพื่อนหรือบอทก่อน)`, status: 400 };
    }

    clearBotTimer(room);
    room.status = 'playing';
    room.game = createMultiplayerGame(room.members);
    room.version += 1;
    room.lastActivityAt = Date.now();
    scheduleBotIfNeeded(room);

    return { ok: true, data: serializeRoom(room, actor) };
}

export function restartRoomGame(rawCode: string, token: string): StoreResult<ClientRoomSnapshot> {
    const map = getRoomMap();
    const room = map.get(normalizeCode(rawCode));
    if (!room) return { ok: false, error: 'ไม่พบห้องรหัสนี้', status: 404 };

    const actor = findMemberByToken(room, token);
    if (!actor) return { ok: false, error: 'คุณไม่ได้อยู่ในห้องนี้', status: 403 };
    const isGameOver = room.game?.phase === 'gameover';
    if (!actor.isHost && !isGameOver) {
        return { ok: false, error: 'เฉพาะหัวหน้าห้องเท่านั้นที่เริ่มใหม่กลางเกมได้', status: 403 };
    }

    clearBotTimer(room);
    room.status = 'playing';
    room.game = createMultiplayerGame(room.members);
    room.version += 1;
    room.lastActivityAt = Date.now();
    scheduleBotIfNeeded(room);

    return { ok: true, data: serializeRoom(room, actor) };
}

export function returnRoomToLobby(rawCode: string, token: string): StoreResult<ClientRoomSnapshot> {
    const map = getRoomMap();
    const room = map.get(normalizeCode(rawCode));
    if (!room) return { ok: false, error: 'ไม่พบห้องรหัสนี้', status: 404 };

    const actor = findMemberByToken(room, token);
    if (!actor) return { ok: false, error: 'คุณไม่ได้อยู่ในห้องนี้', status: 403 };
    if (!actor.isHost) {
        return { ok: false, error: 'เฉพาะหัวหน้าห้องเท่านั้นที่กลับหน้าห้องรอได้', status: 403 };
    }

    clearBotTimer(room);
    room.status = 'waiting';
    room.game = null;
    room.version += 1;
    room.lastActivityAt = Date.now();

    return { ok: true, data: serializeRoom(room, actor) };
}

export type GameActionInput =
    | { type: 'lead'; cardId: string; targetId: number; claim: CreatureId }
    | { type: 'peek' }
    | { type: 'pass'; targetId: number; claim: CreatureId }
    | { type: 'call'; guess: 'believe' | 'doubt' }
    | { type: 'next_round' };

export function performGameAction(
    rawCode: string,
    token: string,
    action: GameActionInput
): StoreResult<ClientRoomSnapshot> {
    const map = getRoomMap();
    const room = map.get(normalizeCode(rawCode));
    if (!room) return { ok: false, error: 'ไม่พบห้องรหัสนี้', status: 404 };

    const actor = findMemberByToken(room, token);
    if (!actor) return { ok: false, error: 'คุณไม่ได้อยู่ในห้องนี้', status: 403 };
    if (room.status !== 'playing' || !room.game) {
        return { ok: false, error: 'เกมยังไม่เริ่ม', status: 409 };
    }

    const prev = room.game;
    let next = prev;

    switch (action.type) {
        case 'lead': {
            if (prev.phase !== 'playing' || prev.activePass !== null || prev.leaderId !== actor.seatId) {
                return { ok: false, error: 'ยังไม่ถึงตาของคุณเริ่มส่งไพ่', status: 409 };
            }
            next = leadCard(prev, action.cardId, action.targetId, action.claim);
            break;
        }
        case 'peek': {
            if (
                prev.phase !== 'playing' ||
                !prev.activePass ||
                prev.activePass.receiverId !== actor.seatId
            ) {
                return { ok: false, error: 'ยังไม่ถึงตาของคุณตอบ', status: 409 };
            }
            next = startPeek(prev);
            break;
        }
        case 'pass': {
            if (
                prev.phase !== 'playing' ||
                !prev.activePass ||
                prev.activePass.receiverId !== actor.seatId ||
                !prev.activePass.isPeekedByReceiver
            ) {
                return { ok: false, error: 'ต้องกดแอบดูก่อนส่งต่อไพ่', status: 409 };
            }
            next = passCard(prev, action.targetId, action.claim);
            break;
        }
        case 'call': {
            if (
                prev.phase !== 'playing' ||
                !prev.activePass ||
                prev.activePass.receiverId !== actor.seatId
            ) {
                return { ok: false, error: 'ยังไม่ถึงตาของคุณตอบ', status: 409 };
            }
            next = resolveCall(prev, action.guess);
            break;
        }
        case 'next_round': {
            if (prev.phase !== 'reveal') {
                return { ok: true, data: serializeRoom(room, actor) };
            }
            next = advanceFromReveal(prev);
            break;
        }
    }

    if (next === prev) {
        return { ok: false, error: 'คำสั่งไม่ถูกต้องในสถานะปัจจุบัน', status: 400 };
    }

    room.game = next;
    room.version += 1;
    room.lastActivityAt = Date.now();
    scheduleBotIfNeeded(room);

    return { ok: true, data: serializeRoom(room, actor) };
}
