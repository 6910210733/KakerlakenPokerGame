export type CreatureId =
    | 'cockroach'
    | 'bat'
    | 'fly'
    | 'toad'
    | 'rat'
    | 'scorpion'
    | 'stinkbug'
    | 'spider';

export interface CreatureInfo {
    id: CreatureId;
    nameTh: string;
    emoji: string;
    color: string;
    bg: string;
}

export const CREATURES: readonly CreatureInfo[] = [
    { id: 'cockroach', nameTh: 'แมลงสาบ', emoji: '🪳', color: '#f59e0b', bg: '#451a03' },
    { id: 'bat', nameTh: 'ค้างคาว', emoji: '🦇', color: '#a78bfa', bg: '#2e1065' },
    { id: 'fly', nameTh: 'แมลงวัน', emoji: '🪰', color: '#38bdf8', bg: '#082f49' },
    { id: 'toad', nameTh: 'คางคก', emoji: '🐸', color: '#4ade80', bg: '#052e16' },
    { id: 'rat', nameTh: 'หนู', emoji: '🐀', color: '#cbd5e1', bg: '#1e293b' },
    { id: 'scorpion', nameTh: 'แมงป่อง', emoji: '🦂', color: '#fb7185', bg: '#4c0519' },
    { id: 'stinkbug', nameTh: 'มวนเหม็น', emoji: '🪲', color: '#2dd4bf', bg: '#042f2e' },
    { id: 'spider', nameTh: 'แมงมุม', emoji: '🕷️', color: '#f472b6', bg: '#500724' },
];

export const CREATURE_MAP: Record<CreatureId, CreatureInfo> = {
    cockroach: { id: 'cockroach', nameTh: 'แมลงสาบ', emoji: '🪳', color: '#f59e0b', bg: '#451a03' },
    bat: { id: 'bat', nameTh: 'ค้างคาว', emoji: '🦇', color: '#a78bfa', bg: '#2e1065' },
    fly: { id: 'fly', nameTh: 'แมลงวัน', emoji: '🪰', color: '#38bdf8', bg: '#082f49' },
    toad: { id: 'toad', nameTh: 'คางคก', emoji: '🐸', color: '#4ade80', bg: '#052e16' },
    rat: { id: 'rat', nameTh: 'หนู', emoji: '🐀', color: '#cbd5e1', bg: '#1e293b' },
    scorpion: { id: 'scorpion', nameTh: 'แมงป่อง', emoji: '🦂', color: '#fb7185', bg: '#4c0519' },
    stinkbug: { id: 'stinkbug', nameTh: 'มวนเหม็น', emoji: '🪲', color: '#2dd4bf', bg: '#042f2e' },
    spider: { id: 'spider', nameTh: 'แมงมุม', emoji: '🕷️', color: '#f472b6', bg: '#500724' },
};

const BOT_NAMES = ['บอทก้อง', 'บอทมิน', 'บอทเต้', 'บอทแพรว', 'บอทนนท์'];

export interface Card {
    id: string;
    creature: CreatureId;
}

export interface Player {
    id: number;
    name: string;
    isHuman: boolean;
    hand: Card[];
    faceUp: CreatureId[];
}

export type GamePhase = 'lobby' | 'playing' | 'reveal' | 'gameover';
export type LoseReason = 'four_of_a_kind' | 'no_cards';

export interface ActivePass {
    card: Card;
    senderId: number;
    receiverId: number;
    claim: CreatureId;
    seenIds: number[];
    isPeekedByReceiver: boolean;
}

export interface RevealResult {
    card: Card;
    claim: CreatureId;
    senderId: number;
    receiverId: number;
    guess: 'believe' | 'doubt';
    wasTruth: boolean;
    guessedRight: boolean;
    loserId: number;
    nextPhase: 'playing' | 'gameover';
    loseReason: LoseReason | null;
}

export interface GameState {
    phase: GamePhase;
    players: Player[];
    playerCount: number;
    loseThreshold: number;
    removedCount: number;
    leaderId: number;
    activePass: ActivePass | null;
    lastReveal: RevealResult | null;
    loserId: number | null;
    loseReason: LoseReason | null;
    roundNumber: number;
    logs: string[];
}

function shuffle<T>(items: readonly T[]): T[] {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const current = arr[i];
        const swap = arr[j];
        if (current !== undefined && swap !== undefined) {
            arr[i] = swap;
            arr[j] = current;
        }
    }
    return arr;
}

export function createDeck(): Card[] {
    const deck: Card[] = [];
    for (const creature of CREATURES) {
        for (let n = 1; n <= 8; n += 1) {
            deck.push({ id: `${creature.id}-${n}`, creature: creature.id });
        }
    }
    return shuffle(deck);
}

export function countFaceUp(player: Player, creature: CreatureId): number {
    let count = 0;
    for (const c of player.faceUp) {
        if (c === creature) count += 1;
    }
    return count;
}

export function countAllFaceUp(players: readonly Player[], creature: CreatureId): number {
    let total = 0;
    for (const p of players) {
        total += countFaceUp(p, creature);
    }
    return total;
}

export function groupFaceUp(faceUp: readonly CreatureId[]): { creature: CreatureId; count: number }[] {
    const counts = new Map<CreatureId, number>();
    for (const c of faceUp) {
        counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    return Array.from(counts.entries())
        .map(([creature, count]) => ({ creature, count }))
        .sort((a, b) => b.count - a.count);
}

export function getPlayer(players: readonly Player[], id: number): Player | undefined {
    return players.find((p) => p.id === id);
}

export function createLobbyState(): GameState {
    return {
        phase: 'lobby',
        players: [],
        playerCount: 4,
        loseThreshold: 4,
        removedCount: 0,
        leaderId: 0,
        activePass: null,
        lastReveal: null,
        loserId: null,
        loseReason: null,
        roundNumber: 1,
        logs: [],
    };
}

export function createInitialGame(rawPlayerCount: number, humanName: string): GameState {
    const playerCount = Math.max(2, Math.min(6, Math.floor(rawPlayerCount)));
    const loseThreshold = playerCount === 2 ? 5 : 4;
    const removedCount = playerCount === 2 ? 10 : 0;

    const trimmedName = humanName.trim() || 'คุณ';
    const players: Player[] = [];
    for (let i = 0; i < playerCount; i += 1) {
        players.push({
            id: i,
            name: i === 0 ? trimmedName : (BOT_NAMES[i - 1] ?? `บอท ${i}`),
            isHuman: i === 0,
            hand: [],
            faceUp: [],
        });
    }

    const deck = createDeck().slice(removedCount);
    deck.forEach((card, idx) => {
        const target = players[idx % playerCount];
        if (target) target.hand.push(card);
    });

    // เรียงไพ่บนมือให้ดูง่าย
    const orderIndex = new Map<CreatureId, number>();
    CREATURES.forEach((c, idx) => orderIndex.set(c.id, idx));
    for (const p of players) {
        p.hand.sort((a, b) => (orderIndex.get(a.creature) ?? 0) - (orderIndex.get(b.creature) ?? 0));
    }

    const startLog =
        playerCount === 2
            ? `เริ่มเกม 2 คน (สุ่มเอาไพ่ออก ${removedCount} ใบ • ใครครบ ${loseThreshold} ใบชนิดเดียวกันแพ้)`
            : `เริ่มเกม ${playerCount} คน (ใครครบ ${loseThreshold} ใบชนิดเดียวกันแพ้)`;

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

export function getEligibleTargets(state: GameState, fromId: number): Player[] {
    if (!state.activePass) {
        return state.players.filter((p) => p.id !== fromId);
    }
    const seen = state.activePass.seenIds;
    return state.players.filter((p) => p.id !== fromId && !seen.includes(p.id));
}

function prependLog(logs: readonly string[], entry: string): string[] {
    return [entry, ...logs].slice(0, 25);
}

export function leadCard(
    state: GameState,
    cardId: string,
    targetId: number,
    claim: CreatureId
): GameState {
    if (state.phase !== 'playing' || state.activePass !== null) return state;

    const leader = getPlayer(state.players, state.leaderId);
    const target = getPlayer(state.players, targetId);
    if (!leader || !target || leader.id === target.id) return state;

    const cardIndex = leader.hand.findIndex((c) => c.id === cardId);
    const card = leader.hand[cardIndex];
    if (cardIndex === -1 || !card) return state;

    const updatedPlayers = state.players.map((p) =>
        p.id === leader.id
            ? { ...p, hand: p.hand.filter((c) => c.id !== card.id) }
            : p
    );

    const info = CREATURE_MAP[claim];
    return {
        ...state,
        players: updatedPlayers,
        activePass: {
            card,
            senderId: leader.id,
            receiverId: target.id,
            claim,
            seenIds: [leader.id],
            isPeekedByReceiver: false,
        },
        logs: prependLog(
            state.logs,
            `${leader.name} ส่งไพ่ให้ ${target.name} โดยอ้างว่าเป็น "${info.emoji} ${info.nameTh}"`
        ),
    };
}

export function startPeek(state: GameState): GameState {
    if (state.phase !== 'playing' || !state.activePass) return state;
    if (state.activePass.isPeekedByReceiver) return state;
    if (getEligibleTargets(state, state.activePass.receiverId).length === 0) return state;

    return {
        ...state,
        activePass: {
            ...state.activePass,
            isPeekedByReceiver: true,
        },
    };
}

export function passCard(
    state: GameState,
    targetId: number,
    claim: CreatureId
): GameState {
    if (state.phase !== 'playing' || !state.activePass) return state;

    const { card, receiverId, seenIds } = state.activePass;
    const eligible = getEligibleTargets(state, receiverId);
    const target = eligible.find((p) => p.id === targetId);
    const passer = getPlayer(state.players, receiverId);
    if (!target || !passer) return state;

    const info = CREATURE_MAP[claim];
    return {
        ...state,
        activePass: {
            card,
            senderId: receiverId,
            receiverId: target.id,
            claim,
            seenIds: [...seenIds, receiverId],
            isPeekedByReceiver: false,
        },
        logs: prependLog(
            state.logs,
            `${passer.name} แอบดูแล้วส่งต่อให้ ${target.name} อ้างว่าเป็น "${info.emoji} ${info.nameTh}"`
        ),
    };
}

export function resolveCall(state: GameState, guess: 'believe' | 'doubt'): GameState {
    if (state.phase !== 'playing' || !state.activePass) return state;

    const { card, senderId, receiverId, claim } = state.activePass;
    const sender = getPlayer(state.players, senderId);
    const receiver = getPlayer(state.players, receiverId);
    if (!sender || !receiver) return state;

    const wasTruth = card.creature === claim;
    const guessedRight = (guess === 'believe' && wasTruth) || (guess === 'doubt' && !wasTruth);
    const loserId = guessedRight ? senderId : receiverId;

    const updatedPlayers = state.players.map((p) =>
        p.id === loserId ? { ...p, faceUp: [...p.faceUp, card.creature] } : p
    );

    const loserAfter = getPlayer(updatedPlayers, loserId);
    let nextPhase: 'playing' | 'gameover' = 'playing';
    let loseReason: LoseReason | null = null;

    if (loserAfter) {
        if (countFaceUp(loserAfter, card.creature) >= state.loseThreshold) {
            nextPhase = 'gameover';
            loseReason = 'four_of_a_kind';
        } else if (loserAfter.hand.length === 0) {
            nextPhase = 'gameover';
            loseReason = 'no_cards';
        }
    }

    const guessText = guess === 'believe' ? 'เชื่อ' : 'ไม่เชื่อ';
    const actualInfo = CREATURE_MAP[card.creature];
    const loserName = loserAfter?.name ?? '';

    return {
        ...state,
        phase: 'reveal',
        players: updatedPlayers,
        leaderId: loserId,
        activePass: null,
        loserId: nextPhase === 'gameover' ? loserId : null,
        loseReason,
        lastReveal: {
            card,
            claim,
            senderId,
            receiverId,
            guess,
            wasTruth,
            guessedRight,
            loserId,
            nextPhase,
            loseReason,
        },
        logs: prependLog(
            state.logs,
            `${receiver.name} เลือก"${guessText}" → เฉลยคือ ${actualInfo.emoji} ${actualInfo.nameTh} (${guessedRight ? 'ทายถูก!' : 'ทายผิด!'}) ${loserName} เก็บไพ่ใบนี้`
        ),
    };
}

export function advanceFromReveal(state: GameState): GameState {
    if (state.phase !== 'reveal' || !state.lastReveal) return state;
    if (state.lastReveal.nextPhase === 'gameover') {
        return { ...state, phase: 'gameover' };
    }
    return {
        ...state,
        phase: 'playing',
        lastReveal: null,
        roundNumber: state.roundNumber + 1,
    };
}

// ---------- Bot AI ----------

function pickRandom<T>(items: readonly T[]): T | undefined {
    if (items.length === 0) return undefined;
    return items[Math.floor(Math.random() * items.length)];
}

export function botChooseLead(
    state: GameState
): { cardId: string; targetId: number; claim: CreatureId } | null {
    const bot = getPlayer(state.players, state.leaderId);
    if (!bot || bot.hand.length === 0) return null;

    const targets = getEligibleTargets(state, bot.id);
    if (targets.length === 0) return null;

    // เลือกเป้าหมายที่เริ่มมีไพ่ซ้ำเยอะก่อนเพื่อกดดัน (มีโอกาสสุ่มด้วย)
    const riskyTargets = [...targets].sort((a, b) => {
        const maxA = Math.max(0, ...groupFaceUp(a.faceUp).map((g) => g.count));
        const maxB = Math.max(0, ...groupFaceUp(b.faceUp).map((g) => g.count));
        return maxB - maxA;
    });
    const target =
        (Math.random() < 0.65 ? riskyTargets[0] : pickRandom(targets)) ?? targets[0];
    if (!target) return null;

    // พยายามเลือกไพ่ที่ตรงกับชนิดที่เป้าหมายมีอยู่แล้ว
    const matchingCards = bot.hand.filter((c) => countFaceUp(target, c.creature) > 0);
    const chosenCard =
        (matchingCards.length > 0 && Math.random() < 0.6
            ? pickRandom(matchingCards)
            : pickRandom(bot.hand)) ?? bot.hand[0];
    if (!chosenCard) return null;

    // พูดจริง ~55% บลัฟ ~45%
    let claim: CreatureId = chosenCard.creature;
    if (Math.random() < 0.45) {
        const otherCreatures = CREATURES.map((c) => c.id).filter((id) => id !== chosenCard.creature);
        const targetFav = groupFaceUp(target.faceUp)
            .map((g) => g.creature)
            .filter((id) => id !== chosenCard.creature);
        claim =
            (targetFav.length > 0 && Math.random() < 0.65
                ? pickRandom(targetFav)
                : pickRandom(otherCreatures)) ?? chosenCard.creature;
    }

    return { cardId: chosenCard.id, targetId: target.id, claim };
}

export type BotResponse =
    | { type: 'call'; guess: 'believe' | 'doubt' }
    | { type: 'pass'; targetId: number; claim: CreatureId };

export function botDecideResponse(state: GameState): BotResponse {
    if (!state.activePass) return { type: 'call', guess: 'believe' };

    const { card, receiverId, claim } = state.activePass;
    const bot = getPlayer(state.players, receiverId);
    if (!bot) return { type: 'call', guess: 'believe' };

    const knownClaimCount =
        countAllFaceUp(state.players, claim) +
        bot.hand.filter((c) => c.creature === claim).length;

    // ถ้ารู้แน่นอนว่าครบ 8 ใบแล้ว โกหกชัวร์
    if (knownClaimCount >= 8) {
        return { type: 'call', guess: 'doubt' };
    }

    const eligibleTargets = getEligibleTargets(state, bot.id);
    const botHasDanger = countFaceUp(bot, claim) >= state.loseThreshold - 1;
    const shouldPass =
        eligibleTargets.length > 0 &&
        (botHasDanger ? Math.random() < 0.65 : Math.random() < 0.3);

    if (shouldPass) {
        const target = pickRandom(eligibleTargets) ?? eligibleTargets[0];
        if (target) {
            let nextClaim: CreatureId = card.creature;
            if (Math.random() < 0.45) {
                const alternatives = CREATURES.map((c) => c.id).filter((id) => id !== card.creature);
                nextClaim = pickRandom(alternatives) ?? card.creature;
            }
            return { type: 'pass', targetId: target.id, claim: nextClaim };
        }
    }

    // ประเมินความน่าสงสัยจากจำนวนไพ่ชนิดนั้นที่เห็นไปแล้ว
    const doubtChance = Math.min(0.92, 0.28 + knownClaimCount * 0.1);
    return {
        type: 'call',
        guess: Math.random() < doubtChance ? 'doubt' : 'believe',
    };
}
