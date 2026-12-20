'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CardBack, CreatureCard } from './CreatureCard';
import {
    CREATURE_MAP,
    CREATURES,
    Card,
    CreatureId,
    GameState,
    advanceFromReveal,
    botChooseLead,
    botDecideResponse,
    createInitialGame,
    createLobbyState,
    getPlayer,
    groupFaceUp,
    leadCard,
    passCard,
    resolveCall,
    startPeek,
} from './gameLogic';
import {
    BOT_AVATAR_IDS,
    ClientRoomSnapshot,
    RoomSessionResponse,
    ViewGameState,
    ViewPlayer,
    isHumanAvatarId,
} from './roomTypes';
import {
    CartoonAvatar,
    HUMAN_AVATAR_OPTIONS,
    IconArrowRight,
    IconBot,
    IconCheck,
    IconCopy,
    IconCrown,
    IconEye,
    IconHome,
    IconKey,
    IconLink,
    IconLogOut,
    IconMessage,
    IconPlus,
    IconRefresh,
    IconRoach,
    IconScroll,
    IconSkull,
    IconTrash,
    IconX,
} from './UiAssets';
import styles from './game.module.css';

type LobbyTab = 'solo' | 'create' | 'join';

interface HandGroup {
    creature: CreatureId;
    count: number;
    sampleCardId: string;
}

const DEFAULT_AVATAR_ID = 'ghost_pink';
const SESSION_STORAGE_KEY = 'kakerlaken_room_session_v1';

interface SavedSession {
    code: string;
    token: string;
    name: string;
    avatarId: string;
}

function readSavedSession(): SavedSession | null {
    try {
        const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
        if (!raw) return null;
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null) return null;
        const rec = parsed as Record<string, unknown>;
        if (
            typeof rec.code === 'string' &&
            typeof rec.token === 'string' &&
            typeof rec.name === 'string'
        ) {
            return {
                code: rec.code,
                token: rec.token,
                name: rec.name,
                avatarId: isHumanAvatarId(rec.avatarId) ? rec.avatarId : DEFAULT_AVATAR_ID,
            };
        }
        return null;
    } catch {
        return null;
    }
}

function writeSavedSession(session: SavedSession | null): void {
    try {
        if (!session) {
            window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
        } else {
            window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
        }
    } catch {
        // ignore storage errors
    }
}

function stripCreatureEmojis(text: string): string {
    let out = text;
    for (const c of CREATURES) {
        out = out.split(`${c.emoji} `).join('').split(c.emoji).join('');
    }
    return out;
}

async function copyTextSafe(text: string): Promise<boolean> {
    if (navigator.clipboard && window.isSecureContext) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            // fallback below
        }
    }
    try {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(area);
        return ok;
    } catch {
        return false;
    }
}

function toViewState(state: GameState, myAvatarId: string): ViewGameState {
    return {
        phase: state.phase,
        players: state.players.map((p) => ({
            id: p.id,
            name: p.name,
            isHuman: p.isHuman,
            avatarId:
                p.id === 0
                    ? myAvatarId
                    : (BOT_AVATAR_IDS[(p.id - 1) % BOT_AVATAR_IDS.length] ?? 'bot_slate'),
            handCount: p.hand.length,
            hand: p.id === 0 ? p.hand : [],
            faceUp: p.faceUp,
        })),
        playerCount: state.playerCount,
        loseThreshold: state.loseThreshold,
        removedCount: state.removedCount,
        leaderId: state.leaderId,
        activePass: state.activePass
            ? {
                senderId: state.activePass.senderId,
                receiverId: state.activePass.receiverId,
                claim: state.activePass.claim,
                seenIds: state.activePass.seenIds,
                isPeekedByReceiver: state.activePass.isPeekedByReceiver,
                card: state.activePass.card,
            }
            : null,
        lastReveal: state.lastReveal,
        loserId: state.loserId,
        loseReason: state.loseReason,
        roundNumber: state.roundNumber,
        logs: state.logs,
    };
}

function findViewPlayer(players: readonly ViewPlayer[], id: number): ViewPlayer | undefined {
    return players.find((p) => p.id === id);
}

function countViewFaceUp(player: ViewPlayer, creature: CreatureId): number {
    let count = 0;
    for (const c of player.faceUp) {
        if (c === creature) count += 1;
    }
    return count;
}

function getViewEligibleTargets(state: ViewGameState, fromId: number): ViewPlayer[] {
    if (!state.activePass) {
        return state.players.filter((p) => p.id !== fromId);
    }
    const seen = state.activePass.seenIds;
    return state.players.filter((p) => p.id !== fromId && !seen.includes(p.id));
}

function groupHand(hand: readonly Card[]): HandGroup[] {
    const map = new Map<CreatureId, { count: number; sampleCardId: string }>();
    for (const card of hand) {
        const existing = map.get(card.creature);
        if (existing) {
            existing.count += 1;
        } else {
            map.set(card.creature, { count: 1, sampleCardId: card.id });
        }
    }
    return CREATURES.flatMap((c) => {
        const entry = map.get(c.id);
        if (!entry) return [];
        return [{ creature: c.id, count: entry.count, sampleCardId: entry.sampleCardId }];
    });
}

function getSeatPositionClass(opponentIndex: number, totalOpponents: number): string {
    if (totalOpponents === 1) return styles.posTop ?? '';
    if (totalOpponents === 2) {
        return (opponentIndex === 0 ? styles.posTopLeft : styles.posTopRight) ?? '';
    }
    if (totalOpponents === 3) {
        if (opponentIndex === 0) return styles.posMidLeft ?? '';
        if (opponentIndex === 1) return styles.posTop ?? '';
        return styles.posMidRight ?? '';
    }
    if (totalOpponents === 4) {
        if (opponentIndex === 0) return styles.posMidLeft ?? '';
        if (opponentIndex === 1) return styles.posTopLeft ?? '';
        if (opponentIndex === 2) return styles.posTopRight ?? '';
        return styles.posMidRight ?? '';
    }
    if (opponentIndex === 0) return styles.posLowerLeft ?? '';
    if (opponentIndex === 1) return styles.posUpperLeft ?? '';
    if (opponentIndex === 2) return styles.posTop ?? '';
    if (opponentIndex === 3) return styles.posUpperRight ?? '';
    return styles.posLowerRight ?? '';
}

function OpponentDeckStack({ count }: { count: number }) {
    const layers = count === 0 ? 0 : Math.min(5, Math.max(1, Math.ceil(count / 4)));
    return (
        <div className={styles.deckWrap}>
            <div className={styles.deckStack}>
                {layers === 0 ? (
                    <div
                        style={{
                            width: 56,
                            height: 78,
                            borderRadius: 6,
                            border: '1.5px dashed rgba(247, 235, 209, 0.35)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'rgba(247, 235, 209, 0.5)',
                            fontSize: 11,
                            fontWeight: 700,
                        }}
                    >
                        หมด
                    </div>
                ) : (
                    Array.from({ length: layers }).map((_, i) => (
                        <CardBack
                            key={i}
                            width={56}
                            height={78}
                            className={styles.deckLayer}
                            style={{ bottom: i * 2.5, left: i * 1.2 }}
                        />
                    ))
                )}
                <span className={styles.deckCountChip}>{count}</span>
            </div>
        </div>
    );
}

async function parseErrorMessage(res: Response): Promise<string> {
    const raw: unknown = await res.json().catch(() => null);
    if (typeof raw === 'object' && raw !== null && 'error' in raw) {
        const err = (raw as Record<string, unknown>).error;
        if (typeof err === 'string' && err) return err;
    }
    return 'เกิดข้อผิดพลาดในการเชื่อมต่อห้อง';
}

export default function KakerlakenPokerGame() {
    const [soloState, setSoloState] = useState<GameState>(() => createLobbyState());
    const [selectedCount, setSelectedCount] = useState(2);

    const [lobbyTab, setLobbyTab] = useState<LobbyTab>('solo');
    const [humanName, setHumanName] = useState('คุณ');
    const [humanAvatarId, setHumanAvatarId] = useState<string>(DEFAULT_AVATAR_ID);
    const [joinCodeInput, setJoinCodeInput] = useState('');
    const [roomToken, setRoomToken] = useState<string | null>(null);
    const [room, setRoom] = useState<ClientRoomSnapshot | null>(null);
    const [busy, setBusy] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [copyNotice, setCopyNotice] = useState<string | null>(null);

    const [showLogs, setShowLogs] = useState(false);
    const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
    const [selectedTargetId, setSelectedTargetId] = useState<number | null>(null);
    const [selectedClaim, setSelectedClaim] = useState<CreatureId | null>(null);

    const latestVersionRef = useRef<number>(0);

    const resetSelection = useCallback(() => {
        setSelectedCardId(null);
        setSelectedTargetId(null);
        setSelectedClaim(null);
    }, []);

    const applyRoomSnapshot = useCallback((nextRoom: ClientRoomSnapshot) => {
        if (nextRoom.version < latestVersionRef.current) return;
        latestVersionRef.current = nextRoom.version;
        setRoom(nextRoom);
    }, []);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const urlRoom = params.get('room');
        const saved = readSavedSession();

        const restoreSession = (targetCode: string, session: SavedSession) => {
            setHumanName(session.name);
            setHumanAvatarId(session.avatarId);
            fetch(`/api/rooms/${targetCode}?token=${encodeURIComponent(session.token)}`, {
                cache: 'no-store',
            })
                .then(async (res) => {
                    if (!res.ok) {
                        writeSavedSession(null);
                        return;
                    }
                    const raw: unknown = await res.json();
                    if (typeof raw === 'object' && raw !== null && 'room' in raw) {
                        const snap = (raw as { room: ClientRoomSnapshot }).room;
                        latestVersionRef.current = snap.version;
                        const myMember = snap.members.find((m) => m.seatId === snap.mySeatId);
                        if (myMember && isHumanAvatarId(myMember.avatarId)) {
                            setHumanAvatarId(myMember.avatarId);
                        }
                        setRoomToken(session.token);
                        setRoom(snap);
                    }
                })
                .catch(() => undefined);
        };

        if (urlRoom) {
            const cleaned = urlRoom.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
            if (cleaned) {
                setJoinCodeInput(cleaned);
                setLobbyTab('join');
            }
            if (saved && saved.code === cleaned) {
                restoreSession(cleaned, saved);
            }
            return;
        }

        if (saved) {
            restoreSession(saved.code, saved);
        }
    }, []);

    useEffect(() => {
        if (!room || !roomToken) return;
        const code = room.code;
        const token = roomToken;
        let active = true;
        let timerId: number | null = null;

        const poll = async () => {
            if (!active) return;
            try {
                const res = await fetch(`/api/rooms/${code}?token=${encodeURIComponent(token)}`, {
                    cache: 'no-store',
                });
                if (!active) return;
                if (res.status === 404 || res.status === 403) {
                    const message = await parseErrorMessage(res);
                    writeSavedSession(null);
                    latestVersionRef.current = 0;
                    setRoom(null);
                    setRoomToken(null);
                    setErrorMsg(message);
                    return;
                }
                if (res.ok) {
                    const raw: unknown = await res.json();
                    if (typeof raw === 'object' && raw !== null && 'room' in raw) {
                        applyRoomSnapshot((raw as { room: ClientRoomSnapshot }).room);
                    }
                }
            } catch {
                // retry on next tick
            }
            if (active) {
                timerId = window.setTimeout(poll, 900);
            }
        };

        timerId = window.setTimeout(poll, 900);
        return () => {
            active = false;
            if (timerId !== null) window.clearTimeout(timerId);
        };
    }, [room?.code, roomToken, applyRoomSnapshot]);

    const onlineTurnKey = room?.game
        ? `${room.game.phase}-${room.game.roundNumber}-${room.game.leaderId}-${room.game.activePass?.receiverId ?? 'none'}-${room.game.activePass?.isPeekedByReceiver ? 'peek' : 'blind'}`
        : '';

    useEffect(() => {
        if (!room) return;
        resetSelection();
    }, [onlineTurnKey, room?.code, resetSelection]);

    useEffect(() => {
        if (room || soloState.phase !== 'playing') return;

        const actorId = soloState.activePass ? soloState.activePass.receiverId : soloState.leaderId;
        const actor = getPlayer(soloState.players, actorId);
        if (!actor || actor.isHuman) return;

        const delay = soloState.activePass ? 1300 : 1050;
        const timer = window.setTimeout(() => {
            setSoloState((prev) => {
                if (prev.phase !== 'playing') return prev;
                const currentActorId = prev.activePass ? prev.activePass.receiverId : prev.leaderId;
                if (currentActorId !== actorId) return prev;

                if (!prev.activePass) {
                    const decision = botChooseLead(prev);
                    if (!decision) return prev;
                    return leadCard(prev, decision.cardId, decision.targetId, decision.claim);
                }

                const response = botDecideResponse(prev);
                if (response.type === 'pass') {
                    return passCard(prev, response.targetId, response.claim);
                }
                return resolveCall(prev, response.guess);
            });
        }, delay);

        return () => window.clearTimeout(timer);
    }, [room, soloState.phase, soloState.activePass, soloState.leaderId, soloState.players]);

    const sendRoomAction = async (payload: Record<string, unknown>): Promise<boolean> => {
        if (!room || !roomToken) return false;
        setBusy(true);
        setErrorMsg(null);
        try {
            const res = await fetch(`/api/rooms/${room.code}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: JSON.stringify({ ...payload, token: roomToken }),
            });
            if (!res.ok) {
                setErrorMsg(await parseErrorMessage(res));
                return false;
            }
            const raw: unknown = await res.json();
            if (typeof raw === 'object' && raw !== null && 'room' in raw) {
                applyRoomSnapshot((raw as { room: ClientRoomSnapshot }).room);
            }
            return true;
        } catch {
            setErrorMsg('ไม่สามารถติดต่อเซิร์ฟเวอร์ได้');
            return false;
        } finally {
            setBusy(false);
        }
    };

    const handleSelectAvatar = (avatarId: string) => {
        setHumanAvatarId(avatarId);
        if (room && roomToken) {
            const saved = readSavedSession();
            if (saved) writeSavedSession({ ...saved, avatarId });
            void sendRoomAction({ type: 'set_avatar', avatarId });
        }
    };

    const handleCreateRoom = async () => {
        setBusy(true);
        setErrorMsg(null);
        try {
            const res = await fetch('/api/rooms', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: JSON.stringify({ name: humanName, avatarId: humanAvatarId }),
            });
            if (!res.ok) {
                setErrorMsg(await parseErrorMessage(res));
                return;
            }
            const data = (await res.json()) as RoomSessionResponse;
            const savedName = humanName.trim() || 'หัวหน้าห้อง';
            const myMember = data.room.members.find((m) => m.seatId === data.room.mySeatId);
            const resolvedAvatar =
                myMember && isHumanAvatarId(myMember.avatarId) ? myMember.avatarId : humanAvatarId;
            writeSavedSession({
                code: data.code,
                token: data.token,
                name: savedName,
                avatarId: resolvedAvatar,
            });
            window.history.replaceState(null, '', `/?room=${data.code}`);
            latestVersionRef.current = data.room.version;
            setHumanAvatarId(resolvedAvatar);
            setRoomToken(data.token);
            setRoom(data.room);
            setCopyNotice(null);
            resetSelection();
        } catch {
            setErrorMsg('ไม่สามารถสร้างห้องได้ กรุณาลองอีกครั้ง');
        } finally {
            setBusy(false);
        }
    };

    const handleJoinRoom = async () => {
        const cleaned = joinCodeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (cleaned.length < 4) {
            setErrorMsg('กรุณากรอกรหัสห้องให้ครบ');
            return;
        }
        setBusy(true);
        setErrorMsg(null);
        try {
            const saved = readSavedSession();
            const res = await fetch(`/api/rooms/${cleaned}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: JSON.stringify({
                    type: 'join',
                    name: humanName,
                    avatarId: humanAvatarId,
                    token: saved?.code === cleaned ? saved.token : undefined,
                }),
            });
            if (!res.ok) {
                setErrorMsg(await parseErrorMessage(res));
                return;
            }
            const data = (await res.json()) as RoomSessionResponse;
            const savedName = humanName.trim() || 'เพื่อน';
            const myMember = data.room.members.find((m) => m.seatId === data.room.mySeatId);
            const resolvedAvatar =
                myMember && isHumanAvatarId(myMember.avatarId) ? myMember.avatarId : humanAvatarId;
            writeSavedSession({
                code: data.code,
                token: data.token,
                name: savedName,
                avatarId: resolvedAvatar,
            });
            window.history.replaceState(null, '', `/?room=${data.code}`);
            latestVersionRef.current = data.room.version;
            setHumanAvatarId(resolvedAvatar);
            setRoomToken(data.token);
            setRoom(data.room);
            setCopyNotice(null);
            resetSelection();
        } catch {
            setErrorMsg('ไม่สามารถเข้าห้องได้ กรุณาลองอีกครั้ง');
        } finally {
            setBusy(false);
        }
    };

    const handleLeaveRoom = async () => {
        if (room && roomToken) {
            await fetch(`/api/rooms/${room.code}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: 'leave', token: roomToken }),
            }).catch(() => undefined);
        }
        writeSavedSession(null);
        window.history.replaceState(null, '', '/');
        latestVersionRef.current = 0;
        setRoom(null);
        setRoomToken(null);
        setShowLogs(false);
        setCopyNotice(null);
        setErrorMsg(null);
        resetSelection();
    };

    const handleCopy = async (text: string, label: string) => {
        const ok = await copyTextSafe(text);
        setCopyNotice(ok ? `คัดลอก${label}แล้ว: ${text}` : `คัดลอกไม่สำเร็จ (โค้ดคือ ${text})`);
        window.setTimeout(() => setCopyNotice(null), 2600);
    };

    const isOnline = room !== null;

    const handleStartSolo = () => {
        resetSelection();
        setShowLogs(false);
        setErrorMsg(null);
        setSoloState(createInitialGame(selectedCount, humanName));
    };

    const handleBackToMainLobby = () => {
        if (isOnline) {
            void handleLeaveRoom();
            return;
        }
        resetSelection();
        setShowLogs(false);
        setSoloState(createLobbyState());
    };

    const handleRestartMatch = () => {
        resetSelection();
        setShowLogs(false);
        if (isOnline) {
            void sendRoomAction({ type: 'restart' });
            return;
        }
        setSoloState(createInitialGame(selectedCount, humanName));
    };

    const handleLeadSubmit = () => {
        if (!selectedCardId || selectedTargetId === null || !selectedClaim) return;
        if (isOnline) {
            void sendRoomAction({
                type: 'lead',
                cardId: selectedCardId,
                targetId: selectedTargetId,
                claim: selectedClaim,
            });
            return;
        }
        setSoloState((prev) => leadCard(prev, selectedCardId, selectedTargetId, selectedClaim));
        resetSelection();
    };

    const handlePeek = () => {
        setSelectedTargetId(null);
        setSelectedClaim(null);
        if (isOnline) {
            void sendRoomAction({ type: 'peek' });
            return;
        }
        setSoloState((prev) => startPeek(prev));
    };

    const handlePassSubmit = () => {
        if (selectedTargetId === null || !selectedClaim) return;
        if (isOnline) {
            void sendRoomAction({
                type: 'pass',
                targetId: selectedTargetId,
                claim: selectedClaim,
            });
            return;
        }
        setSoloState((prev) => passCard(prev, selectedTargetId, selectedClaim));
        resetSelection();
    };

    const handleCall = (guess: 'believe' | 'doubt') => {
        resetSelection();
        if (isOnline) {
            void sendRoomAction({ type: 'call', guess });
            return;
        }
        setSoloState((prev) => resolveCall(prev, guess));
    };

    const handleNextRound = () => {
        resetSelection();
        if (isOnline) {
            void sendRoomAction({ type: 'next_round' });
            return;
        }
        setSoloState((prev) => advanceFromReveal(prev));
    };

    const renderAvatarPicker = (labelText: string) => (
        <div className={styles.formGroup}>
            <span className={styles.label}>{labelText}</span>
            <div className={styles.avatarGrid}>
                {HUMAN_AVATAR_OPTIONS.map((opt) => (
                    <button
                        key={opt.id}
                        type="button"
                        className={`${styles.avatarOption} ${humanAvatarId === opt.id ? styles.avatarOptionActive : ''
                            }`}
                        onClick={() => handleSelectAvatar(opt.id)}
                    >
                        <CartoonAvatar avatarId={opt.id} size={44} />
                        <span>{opt.label}</span>
                    </button>
                ))}
            </div>
        </div>
    );

    // ---------- หน้าแรก (Lobby) ----------
    if (!room && soloState.phase === 'lobby') {
        return (
            <div className={styles.root}>
                <div className={styles.lobbyCard}>
                    <div>
                        <h1 className={styles.title}>แมลงสาบโป๊กเกอร์</h1>
                        <p className={styles.subtitle}>Kakerlaken Poker • บลัฟให้เนียน จับโกหกให้ทัน</p>
                    </div>

                    <div className={styles.lobbyFan}>
                        {CREATURES.map((c, idx) => {
                            const mid = (CREATURES.length - 1) / 2;
                            const norm = (idx - mid) / mid;
                            return (
                                <div
                                    key={c.id}
                                    className={styles.lobbyFanCard}
                                    style={{
                                        transform: `rotate(${norm * 10}deg) translateY(${Math.abs(norm) * 10}px)`,
                                    }}
                                >
                                    <CreatureCard creature={c.id} size="showcase" />
                                </div>
                            );
                        })}
                    </div>

                    <div className={styles.modeTabs}>
                        <button
                            type="button"
                            className={`${styles.modeTab} ${lobbyTab === 'solo' ? styles.modeTabActive : ''}`}
                            onClick={() => {
                                setLobbyTab('solo');
                                setErrorMsg(null);
                            }}
                        >
                            <IconBot size={15} />
                            <span>เล่นกับบอท</span>
                        </button>
                        <button
                            type="button"
                            className={`${styles.modeTab} ${lobbyTab === 'create' ? styles.modeTabActive : ''}`}
                            onClick={() => {
                                setLobbyTab('create');
                                setErrorMsg(null);
                            }}
                        >
                            <IconHome size={15} />
                            <span>สร้างห้องเล่นกับเพื่อน</span>
                        </button>
                        <button
                            type="button"
                            className={`${styles.modeTab} ${lobbyTab === 'join' ? styles.modeTabActive : ''}`}
                            onClick={() => {
                                setLobbyTab('join');
                                setErrorMsg(null);
                            }}
                        >
                            <IconKey size={15} />
                            <span>เข้าห้องด้วยโค้ด</span>
                        </button>
                    </div>

                    <div className={styles.formGroup}>
                        <label className={styles.label} htmlFor="player-name">
                            ชื่อของคุณ
                        </label>
                        <input
                            id="player-name"
                            className={styles.input}
                            value={humanName}
                            maxLength={16}
                            onChange={(e) => setHumanName(e.target.value)}
                            placeholder="กรอกชื่อผู้เล่น"
                        />
                    </div>

                    {renderAvatarPicker('เลือกตัวละครโปรไฟล์')}

                    {errorMsg && <div className={styles.errorBanner}>{errorMsg}</div>}

                    {lobbyTab === 'solo' && (
                        <>
                            <div className={styles.formGroup}>
                                <span className={styles.label}>จำนวนผู้เล่นรอบโต๊ะ (คุณ + บอท)</span>
                                <div className={styles.countRow}>
                                    {[2, 3, 4, 5, 6].map((count) => (
                                        <button
                                            key={count}
                                            type="button"
                                            className={`${styles.countBtn} ${selectedCount === count ? styles.countBtnActive : ''
                                                }`}
                                            onClick={() => setSelectedCount(count)}
                                        >
                                            {count} คน
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <button type="button" className={styles.primaryBtn} onClick={handleStartSolo}>
                                <span>นั่งโต๊ะเริ่มเกม ({selectedCount} คน)</span>
                                <IconArrowRight size={16} />
                            </button>
                        </>
                    )}

                    {lobbyTab === 'create' && (
                        <>
                            <div className={styles.rulesBox}>
                                <h2 className={styles.rulesTitle}>วิธีชวนเพื่อนเข้าห้อง</h2>
                                <ul className={styles.rulesList}>
                                    <li>
                                        กดสร้างห้องเพื่อรับ <strong>รหัสห้อง 5 ตัว</strong> และลิงก์เชิญ
                                    </li>
                                    <li>รองรับ 2–6 คน สามารถกดเพิ่มบอทมาเติมโต๊ะให้ครบได้</li>
                                    <li>เพื่อนในวง Wi-Fi เดียวกันเข้าผ่าน IP เครื่องโฮสต์พอร์ต 3000 ได้ทันที</li>
                                </ul>
                            </div>
                            <button
                                type="button"
                                disabled={busy}
                                className={styles.primaryBtn}
                                onClick={() => void handleCreateRoom()}
                            >
                                <IconHome size={16} />
                                <span>{busy ? 'กำลังสร้างห้อง...' : 'สร้างห้องใหม่'}</span>
                            </button>
                        </>
                    )}

                    {lobbyTab === 'join' && (
                        <>
                            <div className={styles.formGroup}>
                                <label className={styles.label} htmlFor="room-code">
                                    รหัสห้อง 5 ตัว
                                </label>
                                <input
                                    id="room-code"
                                    className={styles.codeInput}
                                    value={joinCodeInput}
                                    maxLength={6}
                                    onChange={(e) =>
                                        setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                                    }
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') void handleJoinRoom();
                                    }}
                                    placeholder="เช่น K7M9P"
                                />
                            </div>
                            <button
                                type="button"
                                disabled={busy}
                                className={styles.primaryBtn}
                                onClick={() => void handleJoinRoom()}
                            >
                                <IconKey size={16} />
                                <span>{busy ? 'กำลังเข้าห้อง...' : 'เข้าห้องด้วยโค้ด'}</span>
                            </button>
                        </>
                    )}
                </div>
            </div>
        );
    }

    // ---------- ห้องรอผู้เล่น (Waiting Room) ----------
    if (room && room.status === 'waiting') {
        const inviteUrl =
            typeof window !== 'undefined' ? `${window.location.origin}/?room=${room.code}` : '';
        const canStart = room.isHost && room.members.length >= 2;

        return (
            <div className={styles.root}>
                <div className={styles.lobbyCard}>
                    <div>
                        <h1 className={styles.title}>ห้องรอผู้เล่น</h1>
                        <p className={styles.subtitle}>ส่งรหัสหรือลิงก์นี้ให้เพื่อนเข้ามานั่งโต๊ะเดียวกัน</p>
                    </div>

                    <div className={styles.roomCodePanel}>
                        <span className={styles.roomCodeLabel}>รหัสห้อง</span>
                        <div className={styles.roomCodeValue}>{room.code}</div>
                        <div className={styles.copyRow}>
                            <button
                                type="button"
                                className={styles.topBtn}
                                onClick={() => void handleCopy(room.code, 'รหัสห้อง')}
                            >
                                <IconCopy size={14} />
                                <span>คัดลอกรหัส</span>
                            </button>
                            <button
                                type="button"
                                className={styles.topBtn}
                                onClick={() => void handleCopy(inviteUrl, 'ลิงก์เชิญ')}
                            >
                                <IconLink size={14} />
                                <span>คัดลอกลิงก์เชิญ</span>
                            </button>
                        </div>
                    </div>

                    {copyNotice && <div className={styles.infoBanner}>{copyNotice}</div>}
                    {errorMsg && <div className={styles.errorBanner}>{errorMsg}</div>}

                    <div className={styles.formGroup}>
                        <span className={styles.label}>ผู้เล่นในห้อง ({room.members.length}/6 คน)</span>
                        <div className={styles.memberList}>
                            {room.members.map((m) => (
                                <div key={`${m.seatId}-${m.name}`} className={styles.memberRow}>
                                    <div className={styles.memberNameWrap}>
                                        <CartoonAvatar avatarId={m.avatarId} size={40} />
                                        <span>{m.name}</span>
                                        {m.isHost && (
                                            <span className={styles.memberBadgeHost}>
                                                <IconCrown size={11} />
                                                <span>หัวหน้าห้อง</span>
                                            </span>
                                        )}
                                        {m.isBot && (
                                            <span className={styles.memberBadgeBot}>
                                                <IconBot size={11} />
                                                <span>บอท</span>
                                            </span>
                                        )}
                                        {m.seatId === room.mySeatId && (
                                            <span className={styles.memberBadgeYou}>คุณ</span>
                                        )}
                                    </div>
                                    {room.isHost && m.seatId !== room.mySeatId && (
                                        <button
                                            type="button"
                                            disabled={busy}
                                            className={styles.kickBtn}
                                            onClick={() =>
                                                void sendRoomAction({ type: 'remove_member', seatId: m.seatId })
                                            }
                                        >
                                            <IconTrash size={13} />
                                            <span>ลบ</span>
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {renderAvatarPicker('เปลี่ยนตัวละครโปรไฟล์ของคุณ')}

                    {room.isHost ? (
                        <div className={styles.buttonRow}>
                            <button
                                type="button"
                                disabled={busy || room.members.length >= 6}
                                className={styles.secondaryBtn}
                                onClick={() => void sendRoomAction({ type: 'add_bot' })}
                            >
                                <IconPlus size={15} />
                                <span>เพิ่มบอท</span>
                            </button>
                            <button
                                type="button"
                                disabled={busy || !canStart}
                                className={styles.primaryBtn}
                                onClick={() => void sendRoomAction({ type: 'start' })}
                            >
                                <span>
                                    {room.members.length < 2
                                        ? 'รอผู้เล่นอย่างน้อย 2 คน'
                                        : `เริ่มเกม (${room.members.length} คน)`}
                                </span>
                                {room.members.length >= 2 && <IconArrowRight size={16} />}
                            </button>
                        </div>
                    ) : (
                        <p className={styles.waitingHint}>กำลังรอหัวหน้าห้องกดเริ่มเกม...</p>
                    )}

                    <div className={styles.buttonRow}>
                        <button type="button" className={styles.topBtn} onClick={handleBackToMainLobby}>
                            <IconLogOut size={14} />
                            <span>ออกจากห้อง</span>
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ---------- แปลงข้อมูลเกม ----------
    const viewState: ViewGameState | null =
        room?.game ?? (!room ? toViewState(soloState, humanAvatarId) : null);
    if (!viewState) return null;

    const mySeatId = room ? room.mySeatId : 0;
    const canRestartMatch = !isOnline || Boolean(room?.isHost) || viewState.phase === 'gameover';
    const canBackToRoomLobby = isOnline && Boolean(room?.isHost);

    // ---------- หน้าจบเกม ----------
    if (viewState.phase === 'gameover') {
        const loser =
            viewState.loserId !== null ? findViewPlayer(viewState.players, viewState.loserId) : undefined;
        const reasonText =
            viewState.loseReason === 'no_cards'
                ? 'ไพ่บนมือหมดตอนถึงตาต้องเริ่มรอบ'
                : `สะสมสัตว์ชนิดเดียวกันครบ ${viewState.loseThreshold} ใบ`;

        return (
            <div className={styles.root}>
                <div className={styles.gameoverCard}>
                    <h1 className={styles.gameoverTitle}>จบเกม!</h1>
                    <p className={styles.centerPrompt}>
                        {loser?.id === mySeatId
                            ? `คุณแพ้รอบนี้ (${reasonText})`
                            : `ผู้แพ้คือ ${loser?.name ?? '-'} (${reasonText}) • คุณรอด!`}
                    </p>

                    <div className={styles.summaryGrid}>
                        {viewState.players.map((p) => {
                            const groups = groupFaceUp(p.faceUp);
                            const isLoser = p.id === viewState.loserId;
                            return (
                                <div
                                    key={p.id}
                                    className={`${styles.summaryRow} ${isLoser ? styles.summaryLoser : ''}`}
                                >
                                    <div className={styles.summaryHeader}>
                                        <div className={styles.summaryNameRow}>
                                            <CartoonAvatar avatarId={p.avatarId} size={40} />
                                            <span className={styles.plaqueName}>
                                                {p.name}
                                                {p.id === mySeatId ? ' (คุณ)' : ''}
                                            </span>
                                            <span className={isLoser ? styles.resultTagLoser : styles.resultTagSafe}>
                                                {isLoser ? <IconSkull size={12} /> : <IconCrown size={12} />}
                                                <span>{isLoser ? 'แพ้' : 'รอด'}</span>
                                            </span>
                                        </div>
                                        <span className={styles.pill}>มือเหลือ {p.handCount} ใบ</span>
                                    </div>
                                    <div className={styles.summaryCards}>
                                        {groups.length === 0 ? (
                                            <span className={styles.emptyText}>ไม่มีไพ่หน้าตัก</span>
                                        ) : (
                                            groups.map(({ creature, count }) => (
                                                <CreatureCard
                                                    key={creature}
                                                    creature={creature}
                                                    size="mini"
                                                    badgeText={`${count}/${viewState.loseThreshold}`}
                                                    danger={count >= viewState.loseThreshold}
                                                />
                                            ))
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {errorMsg && <div className={styles.errorBanner}>{errorMsg}</div>}

                    <div className={styles.buttonRow}>
                        {canRestartMatch && (
                            <button type="button" className={styles.primaryBtn} onClick={handleRestartMatch}>
                                <IconRefresh size={15} />
                                <span>เล่นอีกครั้ง</span>
                            </button>
                        )}
                        {canBackToRoomLobby && (
                            <button
                                type="button"
                                className={styles.secondaryBtn}
                                onClick={() => void sendRoomAction({ type: 'back_to_lobby' })}
                            >
                                <IconHome size={15} />
                                <span>กลับห้องรอ</span>
                            </button>
                        )}
                        <button type="button" className={styles.secondaryBtn} onClick={handleBackToMainLobby}>
                            <IconLogOut size={15} />
                            <span>{isOnline ? 'ออกจากห้อง' : 'กลับหน้าแรก'}</span>
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ---------- หน้าโต๊ะเกม ----------
    const me = findViewPlayer(viewState.players, mySeatId);
    const opponents: ViewPlayer[] = [];
    for (let offset = 1; offset < viewState.players.length; offset += 1) {
        const seatId = (mySeatId + offset) % viewState.players.length;
        const opp = findViewPlayer(viewState.players, seatId);
        if (opp) opponents.push(opp);
    }

    const activePass = viewState.activePass;
    const sender = activePass ? findViewPlayer(viewState.players, activePass.senderId) : undefined;
    const receiver = activePass ? findViewPlayer(viewState.players, activePass.receiverId) : undefined;
    const leader = findViewPlayer(viewState.players, viewState.leaderId);

    const isMyLeadTurn =
        viewState.phase === 'playing' && !activePass && viewState.leaderId === mySeatId;
    const isMyRespondTurn =
        viewState.phase === 'playing' && activePass !== null && activePass.receiverId === mySeatId;
    const isMyTurn = isMyLeadTurn || isMyRespondTurn;
    const isMyPassing = isMyRespondTurn && Boolean(activePass?.isPeekedByReceiver);

    const selectedCard = me?.hand.find((c) => c.id === selectedCardId);
    const selectedTarget =
        selectedTargetId !== null ? findViewPlayer(viewState.players, selectedTargetId) : undefined;

    const leadTargets = isMyLeadTurn ? getViewEligibleTargets(viewState, mySeatId) : [];
    const passTargets =
        isMyRespondTurn && activePass ? getViewEligibleTargets(viewState, mySeatId) : [];
    const canPeekAndPass = isMyRespondTurn && passTargets.length > 0;

    const activeTargetList = isMyLeadTurn ? leadTargets : isMyPassing ? passTargets : [];
    const isPickingTargetOnTable = isMyLeadTurn || isMyPassing;

    const myGroups = me ? groupFaceUp(me.faceUp) : [];
    const groupedHand = me ? groupHand(me.hand) : [];
    const hasSideSeats = opponents.length >= 3;
    const isSixPlayers = viewState.playerCount >= 6;

    const leadReady = Boolean(selectedCardId && selectedTargetId !== null && selectedClaim);
    const leadBtnLabel = !selectedCardId
        ? '1) เลือกไพ่จากมือก่อน'
        : selectedTargetId === null
            ? '2) คลิกผู้เล่นบนโต๊ะก่อน'
            : !selectedClaim
                ? '3) เลือกคำอ้างก่อน'
                : `ส่งให้ ${selectedTarget?.name ?? ''}`;

    const passReady = Boolean(selectedTargetId !== null && selectedClaim);
    const passBtnLabel =
        selectedTargetId === null
            ? '1) คลิกผู้เล่นที่จะส่งต่อ'
            : !selectedClaim
                ? '2) เลือกคำอ้างก่อน'
                : `ส่งต่อให้ ${selectedTarget?.name ?? ''}`;

    const latestLog = stripCreatureEmojis(viewState.logs[0] ?? 'เริ่มเกมแล้ว');
    const revealedPeekCard = activePass?.card ?? null;

    return (
        <div className={styles.root}>
            <div className={styles.container}>
                {/* แถบบน */}
                <header className={styles.topBar}>
                    <div className={styles.topBarGroup}>
                        <span className={styles.gameLogo}>
                            <IconRoach size={18} />
                            <span>แมลงสาบโป๊กเกอร์</span>
                        </span>
                        {room && (
                            <button
                                type="button"
                                className={styles.roomCodeBadge}
                                title="คลิกเพื่อคัดลอกรหัสห้อง"
                                onClick={() => void handleCopy(room.code, 'รหัสห้อง')}
                            >
                                <span>ห้อง {room.code}</span>
                                <IconCopy size={12} />
                            </button>
                        )}
                        <span className={styles.pill}>รอบที่ {viewState.roundNumber}</span>
                        <span className={`${styles.pill} ${styles.pillWarn}`}>
                            ครบ {viewState.loseThreshold} ใบแพ้
                        </span>
                        {viewState.removedCount > 0 && (
                            <span className={styles.pill}>เอาออก {viewState.removedCount} ใบ</span>
                        )}
                    </div>
                    <div className={styles.topBarGroup}>
                        <button type="button" className={styles.topBtn} onClick={() => setShowLogs(true)}>
                            <IconScroll size={14} />
                            <span>ประวัติ ({viewState.logs.length})</span>
                        </button>
                        {canRestartMatch && (
                            <button type="button" className={styles.topBtn} onClick={handleRestartMatch}>
                                <IconRefresh size={14} />
                                <span>เริ่มใหม่</span>
                            </button>
                        )}
                        {canBackToRoomLobby && (
                            <button
                                type="button"
                                className={styles.topBtn}
                                onClick={() => void sendRoomAction({ type: 'back_to_lobby' })}
                            >
                                <IconHome size={14} />
                                <span>ห้องรอ</span>
                            </button>
                        )}
                        <button type="button" className={styles.topBtn} onClick={handleBackToMainLobby}>
                            <IconLogOut size={14} />
                            <span>{isOnline ? 'ออกจากห้อง' : 'หน้าแรก'}</span>
                        </button>
                    </div>
                </header>

                {copyNotice && <div className={styles.infoBanner}>{copyNotice}</div>}
                {errorMsg && <div className={styles.errorBanner}>{errorMsg}</div>}

                <div className={styles.ticker}>
                    <span className={styles.tickerText}>
                        <IconMessage size={14} />
                        <span>{latestLog}</span>
                    </span>
                </div>

                {/* โต๊ะสักหลาดวงรีขอบไม้ */}
                <div className={styles.tableStage}>
                    <section className={`${styles.tableFelt} ${isSixPlayers ? styles.tableFeltSix : ''}`}>
                        <div className={styles.opponentsLayer}>
                            {opponents.map((opp, idx) => {
                                const groups = groupFaceUp(opp.faceUp);
                                const posClass = getSeatPositionClass(idx, opponents.length);

                                const isActor =
                                    viewState.phase === 'playing' &&
                                    (activePass ? activePass.receiverId === opp.id : viewState.leaderId === opp.id);
                                const isSender = activePass?.senderId === opp.id;
                                const hasDanger = groups.some((g) => g.count >= viewState.loseThreshold - 1);

                                const isEligibleTarget = activeTargetList.some((t) => t.id === opp.id);
                                const isSelectedTarget = isPickingTargetOnTable && selectedTargetId === opp.id;
                                const isExcludedOnPass = isMyPassing && !isEligibleTarget;

                                const seatClasses = [
                                    styles.seat,
                                    posClass,
                                    isActor ? styles.seatTurn : '',
                                    isSender && !isActor ? styles.seatSender : '',
                                    hasDanger && !isPickingTargetOnTable ? styles.seatDanger : '',
                                    isPickingTargetOnTable && isEligibleTarget && !isSelectedTarget
                                        ? styles.seatSelectable
                                        : '',
                                    isSelectedTarget ? styles.seatSelected : '',
                                    isExcludedOnPass ? styles.seatExcluded : '',
                                ]
                                    .filter(Boolean)
                                    .join(' ');

                                return (
                                    <button
                                        key={opp.id}
                                        type="button"
                                        disabled={!(isPickingTargetOnTable && isEligibleTarget)}
                                        className={seatClasses}
                                        onClick={() => {
                                            if (isPickingTargetOnTable && isEligibleTarget) {
                                                setSelectedTargetId(opp.id);
                                            }
                                        }}
                                    >
                                        <div className={styles.seatTopRow}>
                                            <CartoonAvatar avatarId={opp.avatarId} size={36} isTurn={isActor} />
                                            <div className={styles.namePlaque}>
                                                <span className={styles.plaqueName}>
                                                    {!opp.isHuman && <IconBot size={13} />}
                                                    <span>{opp.name}</span>
                                                </span>
                                                {isSelectedTarget ? (
                                                    <span className={`${styles.plaqueTag} ${styles.tagTarget}`}>เลือกแล้ว</span>
                                                ) : isPickingTargetOnTable && isEligibleTarget ? (
                                                    <span className={`${styles.plaqueTag} ${styles.tagTarget}`}>คลิกส่ง</span>
                                                ) : isExcludedOnPass ? (
                                                    <span className={`${styles.plaqueTag} ${styles.tagSeen}`}>เห็นแล้ว</span>
                                                ) : isActor ? (
                                                    <span className={`${styles.plaqueTag} ${styles.tagTurn}`}>
                                                        {activePass ? 'กำลังตอบ' : 'กำลังส่ง'}
                                                    </span>
                                                ) : isSender ? (
                                                    <span className={`${styles.plaqueTag} ${styles.tagSender}`}>ผู้ส่ง</span>
                                                ) : null}
                                            </div>
                                        </div>

                                        <div className={styles.opponentCardsRow}>
                                            <OpponentDeckStack count={opp.handCount} />

                                            {groups.length > 0 && (
                                                <div className={styles.oppFaceUpFan}>
                                                    {groups.map(({ creature, count }, cIdx) => {
                                                        const tilt = cIdx % 2 === 0 ? -5 : 4;
                                                        const isCrit = count >= viewState.loseThreshold - 1;
                                                        return (
                                                            <div
                                                                key={creature}
                                                                className={styles.oppFaceUpCard}
                                                                style={{ transform: `rotate(${tilt}deg)` }}
                                                            >
                                                                <CreatureCard
                                                                    creature={creature}
                                                                    size="mini"
                                                                    badgeText={`${count}/${viewState.loseThreshold}`}
                                                                    danger={isCrit}
                                                                />
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {/* พื้นที่กลางโต๊ะ */}
                        <div
                            className={`${styles.tableCenterSlot} ${hasSideSeats ? styles.tableCenterWithSides : ''
                                }`}
                        >
                            {viewState.phase === 'reveal' && viewState.lastReveal ? (
                                (() => {
                                    const r = viewState.lastReveal;
                                    const claimed = CREATURE_MAP[r.claim];
                                    const rSender = findViewPlayer(viewState.players, r.senderId);
                                    const rReceiver = findViewPlayer(viewState.players, r.receiverId);
                                    const rLoser = findViewPlayer(viewState.players, r.loserId);

                                    return (
                                        <div className={styles.revealLayout}>
                                            <div className={styles.revealCardWrap}>
                                                <CreatureCard creature={r.card.creature} size="reveal" />
                                            </div>

                                            <div className={styles.revealPlaques}>
                                                <div
                                                    className={`${styles.woodPlaque} ${r.guessedRight ? styles.revealWin : styles.revealLose
                                                        }`}
                                                >
                                                    {rReceiver?.name} ทาย{r.guessedRight ? 'ถูก!' : 'ผิด!'}
                                                </div>

                                                <div className={styles.notePlaque}>
                                                    <p className={styles.notePlaqueText}>
                                                        <strong>{rSender?.name}</strong> อ้างว่าเป็น{' '}
                                                        <strong>{claimed.nameTh}</strong> ({r.wasTruth ? 'พูดจริง' : 'โกหก!'})
                                                        <br />
                                                        <strong>{rReceiver?.name}</strong> เลือก{' '}
                                                        <strong>{r.guess === 'believe' ? 'เชื่อ' : 'ไม่เชื่อ'}</strong>
                                                        <br />
                                                        <strong>{rLoser?.name}</strong> ต้องเก็บไพ่ใบนี้หน้าตัก
                                                    </p>
                                                </div>

                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    className={styles.woodBtn}
                                                    onClick={handleNextRound}
                                                >
                                                    <span>{r.nextPhase === 'gameover' ? 'ดูสรุปผลเกม' : 'รอบถัดไป'}</span>
                                                    <IconArrowRight size={15} />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })()
                            ) : activePass ? (
                                <>
                                    <div className={styles.passFlowRow}>
                                        <span>{sender?.name}</span>
                                        <IconArrowRight size={15} className={styles.flowArrow} />
                                        <span>{receiver?.name}</span>
                                    </div>

                                    <div className={styles.cardStage}>
                                        {isMyRespondTurn && activePass.isPeekedByReceiver && revealedPeekCard ? (
                                            <div className={styles.revealCardWrap}>
                                                <CreatureCard
                                                    creature={revealedPeekCard.creature}
                                                    size="reveal"
                                                    badgeText="แอบดูแล้ว"
                                                />
                                            </div>
                                        ) : (
                                            <div className={styles.tableBackWrap}>
                                                <CardBack width={104} height={144} />
                                            </div>
                                        )}

                                        {!isMyPassing && (
                                            <div className={styles.revealPlaques}>
                                                <div className={styles.notePlaque}>
                                                    <p className={styles.notePlaqueText}>
                                                        อ้างว่าเป็น:{' '}
                                                        <strong style={{ fontSize: '1.15rem' }}>
                                                            {CREATURE_MAP[activePass.claim].nameTh}
                                                        </strong>
                                                        {!isMyRespondTurn &&
                                                            activePass.seenIds.includes(mySeatId) &&
                                                            revealedPeekCard && (
                                                                <>
                                                                    <br />
                                                                    <span style={{ fontSize: '0.8rem', opacity: 0.85 }}>
                                                                        (ไพ่จริงที่คุณส่ง: {CREATURE_MAP[revealedPeekCard.creature].nameTh})
                                                                    </span>
                                                                </>
                                                            )}
                                                    </p>
                                                </div>
                                                <p className={styles.seenLine}>
                                                    ผ่านมือแล้ว:{' '}
                                                    {activePass.seenIds
                                                        .map((id) => findViewPlayer(viewState.players, id)?.name ?? '')
                                                        .filter(Boolean)
                                                        .join(' > ')}
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {isMyRespondTurn ? (
                                        !activePass.isPeekedByReceiver ? (
                                            <div className={styles.buttonRow}>
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    className={`${styles.decisionBtn} ${styles.btnBelieve}`}
                                                    onClick={() => handleCall('believe')}
                                                >
                                                    <span className={styles.decisionTitle}>
                                                        <IconCheck size={16} />
                                                        <span>เชื่อ</span>
                                                    </span>
                                                    <span className={styles.decisionSub}>คิดว่าพูดจริง</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    className={`${styles.decisionBtn} ${styles.btnDoubt}`}
                                                    onClick={() => handleCall('doubt')}
                                                >
                                                    <span className={styles.decisionTitle}>
                                                        <IconX size={16} />
                                                        <span>ไม่เชื่อ</span>
                                                    </span>
                                                    <span className={styles.decisionSub}>จับผิดว่าโกหก</span>
                                                </button>
                                                {canPeekAndPass && (
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        className={`${styles.decisionBtn} ${styles.btnPeek}`}
                                                        onClick={handlePeek}
                                                    >
                                                        <span className={styles.decisionTitle}>
                                                            <IconEye size={16} />
                                                            <span>แอบดูแล้วส่งต่อ</span>
                                                        </span>
                                                        <span className={styles.decisionSub}>
                                                            เหลืออีก {passTargets.length} คน
                                                        </span>
                                                    </button>
                                                )}
                                            </div>
                                        ) : (
                                            <div className={styles.claimPanel}>
                                                <div className={styles.quickTargets}>
                                                    <span className={styles.centerSub}>ส่งต่อให้:</span>
                                                    {passTargets.map((t) => (
                                                        <button
                                                            key={t.id}
                                                            type="button"
                                                            className={`${styles.quickTargetBtn} ${selectedTargetId === t.id ? styles.quickTargetBtnActive : ''
                                                                }`}
                                                            onClick={() => setSelectedTargetId(t.id)}
                                                        >
                                                            {t.name}
                                                        </button>
                                                    ))}
                                                </div>

                                                <div className={styles.claimGrid}>
                                                    {CREATURES.map((c) => {
                                                        const isTruth = revealedPeekCard
                                                            ? c.id === revealedPeekCard.creature
                                                            : false;
                                                        const isChosen = selectedClaim === c.id;
                                                        const targetCount = selectedTarget
                                                            ? countViewFaceUp(selectedTarget, c.id)
                                                            : 0;
                                                        return (
                                                            <button
                                                                key={c.id}
                                                                type="button"
                                                                className={`${styles.claimCardBtn} ${isChosen ? styles.claimCardBtnActive : ''
                                                                    }`}
                                                                onClick={() => setSelectedClaim(c.id)}
                                                            >
                                                                <CreatureCard creature={c.id} size="claim" selected={isChosen} />
                                                                <span className={styles.claimMetaRow}>
                                                                    {revealedPeekCard && (
                                                                        <span className={isTruth ? styles.truthTag : styles.bluffTag}>
                                                                            {isTruth ? 'จริง' : 'บลัฟ'}
                                                                        </span>
                                                                    )}
                                                                    {targetCount > 0 && (
                                                                        <span className={styles.targetHintTag}>
                                                                            {targetCount}/{viewState.loseThreshold}
                                                                        </span>
                                                                    )}
                                                                </span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>

                                                <div className={styles.buttonRow}>
                                                    <button
                                                        type="button"
                                                        className={`${styles.woodBtn} ${busy || !passReady ? styles.woodBtnDisabled : ''
                                                            }`}
                                                        disabled={busy || !passReady}
                                                        onClick={handlePassSubmit}
                                                    >
                                                        <span>{passBtnLabel}</span>
                                                        {passReady && <IconArrowRight size={15} />}
                                                    </button>
                                                </div>
                                            </div>
                                        )
                                    ) : (
                                        <p className={styles.centerSub}>กำลังรอ {receiver?.name} ตัดสินใจ...</p>
                                    )}
                                </>
                            ) : isMyLeadTurn ? (
                                <>
                                    <div className={styles.stepper}>
                                        <span
                                            className={`${styles.stepItem} ${selectedCardId ? styles.stepDone : styles.stepActive
                                                }`}
                                        >
                                            {selectedCardId && <IconCheck size={12} />}
                                            <span>{selectedCardId ? 'ไพ่พร้อม' : '1 เลือกไพ่'}</span>
                                        </span>
                                        <span className={styles.stepArrow}>›</span>
                                        <span
                                            className={`${styles.stepItem} ${selectedTargetId !== null
                                                ? styles.stepDone
                                                : selectedCardId
                                                    ? styles.stepActive
                                                    : ''
                                                }`}
                                        >
                                            {selectedTargetId !== null && <IconCheck size={12} />}
                                            <span>
                                                {selectedTargetId !== null ? selectedTarget?.name : '2 เลือกคนรับ'}
                                            </span>
                                        </span>
                                        <span className={styles.stepArrow}>›</span>
                                        <span
                                            className={`${styles.stepItem} ${selectedClaim
                                                ? styles.stepDone
                                                : selectedCardId && selectedTargetId !== null
                                                    ? styles.stepActive
                                                    : ''
                                                }`}
                                        >
                                            {selectedClaim && <IconCheck size={12} />}
                                            <span>
                                                {selectedClaim
                                                    ? `อ้าง ${CREATURE_MAP[selectedClaim].nameTh}`
                                                    : '3 เลือกคำอ้าง'}
                                            </span>
                                        </span>
                                    </div>

                                    {!selectedCard ? (
                                        <>
                                            <p className={styles.centerPrompt}>ตาของคุณเริ่มรอบ!</p>
                                            <p className={styles.centerSub}>
                                                เลือกไพ่ 1 ใบจากมือด้านล่าง แล้วคลิกผู้เล่นบนโต๊ะเพื่อส่ง
                                            </p>
                                        </>
                                    ) : (
                                        <div className={styles.claimPanel}>
                                            <div className={styles.quickTargets}>
                                                <span className={styles.centerSub}>
                                                    ไพ่จริง:{' '}
                                                    <strong style={{ color: '#f7dba0' }}>
                                                        {CREATURE_MAP[selectedCard.creature].nameTh}
                                                    </strong>{' '}
                                                    • ส่งให้:
                                                </span>
                                                {leadTargets.map((t) => (
                                                    <button
                                                        key={t.id}
                                                        type="button"
                                                        className={`${styles.quickTargetBtn} ${selectedTargetId === t.id ? styles.quickTargetBtnActive : ''
                                                            }`}
                                                        onClick={() => setSelectedTargetId(t.id)}
                                                    >
                                                        {t.name}
                                                    </button>
                                                ))}
                                            </div>

                                            <div className={styles.claimGrid}>
                                                {CREATURES.map((c) => {
                                                    const isTruth = selectedCard.creature === c.id;
                                                    const isChosen = selectedClaim === c.id;
                                                    const targetCount = selectedTarget
                                                        ? countViewFaceUp(selectedTarget, c.id)
                                                        : 0;
                                                    return (
                                                        <button
                                                            key={c.id}
                                                            type="button"
                                                            className={`${styles.claimCardBtn} ${isChosen ? styles.claimCardBtnActive : ''
                                                                }`}
                                                            onClick={() => setSelectedClaim(c.id)}
                                                        >
                                                            <CreatureCard creature={c.id} size="claim" selected={isChosen} />
                                                            <span className={styles.claimMetaRow}>
                                                                <span className={isTruth ? styles.truthTag : styles.bluffTag}>
                                                                    {isTruth ? 'จริง' : 'บลัฟ'}
                                                                </span>
                                                                {targetCount > 0 && (
                                                                    <span className={styles.targetHintTag}>
                                                                        {targetCount}/{viewState.loseThreshold}
                                                                    </span>
                                                                )}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            <div className={styles.buttonRow}>
                                                <button
                                                    type="button"
                                                    className={`${styles.woodBtn} ${busy || !leadReady ? styles.woodBtnDisabled : ''
                                                        }`}
                                                    disabled={busy || !leadReady}
                                                    onClick={handleLeadSubmit}
                                                >
                                                    <span>{leadBtnLabel}</span>
                                                    {leadReady && <IconArrowRight size={15} />}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <>
                                    <p className={styles.centerPrompt}>กำลังรอ {leader?.name} เลือกไพ่...</p>
                                    <p className={styles.centerSub}>เตรียมจับโกหกให้ดี!</p>
                                </>
                            )}
                        </div>

                        {/* พื้นที่ของคุณด้านล่างโต๊ะ */}
                        {me && (
                            <div className={styles.myZone}>
                                <div className={styles.myTopRow}>
                                    <div className={styles.myIdentityWrap}>
                                        <CartoonAvatar avatarId={me.avatarId} size={40} isTurn={isMyTurn} />
                                        <span
                                            className={`${styles.myInfoPlaque} ${isMyTurn ? styles.myInfoPlaqueTurn : ''
                                                }`}
                                        >
                                            <span>{me.name}</span>
                                            {isMyTurn && <span className={styles.myTurnTag}>ตาของคุณ!</span>}
                                            <span>• บนมือ {me.handCount} ใบ</span>
                                        </span>
                                    </div>

                                    <div className={styles.myFaceUpArea}>
                                        <span className={styles.emptyText}>หน้าตักของคุณ:</span>
                                        {myGroups.length === 0 ? (
                                            <span className={styles.emptyText}>ยังไม่มี</span>
                                        ) : (
                                            <div className={styles.myFaceUpFan}>
                                                {myGroups.map(({ creature, count }, idx) => (
                                                    <div
                                                        key={creature}
                                                        className={styles.oppFaceUpCard}
                                                        style={{ transform: `rotate(${idx % 2 === 0 ? -4 : 4}deg)` }}
                                                    >
                                                        <CreatureCard
                                                            creature={creature}
                                                            size="mini"
                                                            badgeText={`${count}/${viewState.loseThreshold}`}
                                                            danger={count >= viewState.loseThreshold - 1}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className={styles.handArc}>
                                    {groupedHand.length === 0 ? (
                                        <span className={styles.emptyText}>ไพ่บนมือหมดแล้ว</span>
                                    ) : (
                                        groupedHand.map(({ creature, count, sampleCardId }, idx) => {
                                            const total = groupedHand.length;
                                            const mid = (total - 1) / 2;
                                            const norm = total > 1 ? (idx - mid) / mid : 0;
                                            const rotateDeg = norm * Math.min(10, total * 1.35);
                                            const dropPx = norm * norm * (total > 2 ? 18 : 0);
                                            const isSelected = selectedCard?.creature === creature;

                                            return (
                                                <div
                                                    key={creature}
                                                    className={`${styles.handCardSlot} ${isSelected ? styles.handCardSlotActive : ''
                                                        }`}
                                                    style={{
                                                        transform: `rotate(${rotateDeg}deg) translateY(${dropPx}px)`,
                                                    }}
                                                >
                                                    <button
                                                        type="button"
                                                        disabled={!isMyLeadTurn}
                                                        className={`${styles.handCardBtn} ${isSelected ? styles.handCardBtnSelected : ''
                                                            } ${!isMyLeadTurn ? styles.handCardBtnDisabled : ''}`}
                                                        onClick={() => setSelectedCardId(sampleCardId)}
                                                    >
                                                        <CreatureCard
                                                            creature={creature}
                                                            size="hand"
                                                            badgeText={`×${count}`}
                                                            selected={isSelected}
                                                        />
                                                    </button>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        )}
                    </section>
                </div>

                {/* ลิ้นชักประวัติการเล่น */}
                {showLogs && (
                    <div className={styles.drawerBackdrop} onClick={() => setShowLogs(false)}>
                        <aside className={styles.logDrawer} onClick={(e) => e.stopPropagation()}>
                            <div className={styles.drawerHeader}>
                                <h3 className={styles.drawerTitle}>ประวัติการเล่น</h3>
                                <button
                                    type="button"
                                    className={styles.topBtn}
                                    onClick={() => setShowLogs(false)}
                                >
                                    <IconX size={14} />
                                    <span>ปิด</span>
                                </button>
                            </div>
                            <ul className={styles.logList}>
                                {viewState.logs.map((entry, idx) => (
                                    <li key={`${idx}-${entry.slice(0, 10)}`} className={styles.logItem}>
                                        {stripCreatureEmojis(entry)}
                                    </li>
                                ))}
                            </ul>
                        </aside>
                    </div>
                )}
            </div>
        </div>
    );
}
