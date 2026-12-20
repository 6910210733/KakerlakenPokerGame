import { Card, CreatureId, GamePhase, LoseReason, RevealResult } from './gameLogic';

export const HUMAN_AVATAR_IDS = [
    'ghost_pink',
    'ghost_sky',
    'ghost_amber',
    'ghost_mint',
    'ghost_coral',
    'ghost_lavender',
    'ghost_sage',
    'ghost_peach',
] as const;

export const BOT_AVATAR_IDS = ['bot_slate', 'bot_olive'] as const;

export type HumanAvatarId = (typeof HUMAN_AVATAR_IDS)[number];
export type BotAvatarId = (typeof BOT_AVATAR_IDS)[number];
export type AvatarId = HumanAvatarId | BotAvatarId;

export function isHumanAvatarId(value: unknown): value is HumanAvatarId {
    return (
        typeof value === 'string' &&
        (HUMAN_AVATAR_IDS as readonly string[]).includes(value)
    );
}

export function isAvatarId(value: unknown): value is AvatarId {
    return (
        isHumanAvatarId(value) ||
        (typeof value === 'string' && (BOT_AVATAR_IDS as readonly string[]).includes(value))
    );
}

export interface ViewPlayer {
    id: number;
    name: string;
    isHuman: boolean;
    avatarId: string;
    handCount: number;
    hand: Card[];
    faceUp: CreatureId[];
}

export interface ViewActivePass {
    senderId: number;
    receiverId: number;
    claim: CreatureId;
    seenIds: number[];
    isPeekedByReceiver: boolean;
    card: Card | null;
}

export interface ViewGameState {
    phase: GamePhase;
    players: ViewPlayer[];
    playerCount: number;
    loseThreshold: number;
    removedCount: number;
    leaderId: number;
    activePass: ViewActivePass | null;
    lastReveal: RevealResult | null;
    loserId: number | null;
    loseReason: LoseReason | null;
    roundNumber: number;
    logs: string[];
}

export interface RoomMemberSummary {
    seatId: number;
    name: string;
    avatarId: string;
    isHost: boolean;
    isBot: boolean;
}

export interface ClientRoomSnapshot {
    code: string;
    status: 'waiting' | 'playing';
    version: number;
    mySeatId: number;
    isHost: boolean;
    members: RoomMemberSummary[];
    game: ViewGameState | null;
}

export interface RoomSessionResponse {
    code: string;
    token: string;
    room: ClientRoomSnapshot;
}
