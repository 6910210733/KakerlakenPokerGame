'use client';

import type { CSSProperties, ReactNode } from 'react';
import { AvatarId, HumanAvatarId, isAvatarId } from './roomTypes';
import styles from './game.module.css';

export const HUMAN_AVATAR_OPTIONS: readonly { id: HumanAvatarId; label: string }[] = [
    { id: 'ghost_pink', label: 'ตาหมุน' },
    { id: 'ghost_sky', label: 'ขยิบตา' },
    { id: 'ghost_amber', label: 'ยิ้มแฉ่ง' },
    { id: 'ghost_mint', label: 'ง่วงนอน' },
    { id: 'ghost_coral', label: 'จอมกวน' },
    { id: 'ghost_lavender', label: 'ตกใจ' },
    { id: 'ghost_sage', label: 'แว่นเท่' },
    { id: 'ghost_peach', label: 'ตาวิ้ง' },
];

const GHOST_BODY = 'M 11 64 L 11 31 A 21 21 0 0 1 53 31 L 53 64 Z';
const BODY_COLOR = '#f5f3ef';
const INK = '#151515';

const TURN_BURST_POINTS = [
    '11,11',
    '26,19',
    '34,5',
    '42,19',
    '50,3',
    '58,19',
    '66,5',
    '74,19',
    '89,11',
    '81,26',
    '95,34',
    '81,42',
    '97,50',
    '81,58',
    '95,66',
    '81,74',
    '89,89',
    '74,81',
    '66,95',
    '58,81',
    '50,97',
    '42,81',
    '34,95',
    '26,81',
    '11,89',
    '19,74',
    '5,66',
    '19,58',
    '3,50',
    '19,42',
    '5,34',
    '19,26',
].join(' ');

function renderAvatarArtwork(avatarId: AvatarId) {
    switch (avatarId) {
        case 'ghost_pink':
            return (
                <>
                    <rect width="64" height="64" fill="#d482a1" />
                    <path d={GHOST_BODY} fill={BODY_COLOR} />
                    {/* ตาหมุนคู่ */}
                    <path
                        transform="translate(24 30.5)"
                        d="M 0 0 a 1 1 0 0 1 2 0 a 2 2 0 0 1 -4 0 a 3 3 0 0 1 6 0 a 4 4 0 0 1 -8 0 a 5 5 0 0 1 10 0 a 6 6 0 0 1 -12 0"
                        fill="none"
                        stroke={INK}
                        strokeWidth="1.25"
                        strokeLinecap="round"
                    />
                    <path
                        transform="translate(40 30.5) scale(-1 1)"
                        d="M 0 0 a 1 1 0 0 1 2 0 a 2 2 0 0 1 -4 0 a 3 3 0 0 1 6 0 a 4 4 0 0 1 -8 0 a 5 5 0 0 1 10 0 a 6 6 0 0 1 -12 0"
                        fill="none"
                        stroke={INK}
                        strokeWidth="1.25"
                        strokeLinecap="round"
                    />
                    {/* ปากยิ้มกว้าง */}
                    <path d="M 20.5 41 L 43.5 41 A 11.5 10.5 0 0 1 20.5 41 Z" fill={INK} />
                </>
            );

        case 'ghost_sky':
            return (
                <>
                    <rect width="64" height="64" fill="#6ea7d1" />
                    <path d={GHOST_BODY} fill={BODY_COLOR} />
                    <circle cx="23.5" cy="31" r="4.3" fill={INK} />
                    <path
                        d="M 35 32 Q 40 26.5 45 32"
                        fill="none"
                        stroke={INK}
                        strokeWidth="3.6"
                        strokeLinecap="round"
                    />
                    <path
                        d="M 23 41.5 Q 32 50 41 40"
                        fill="none"
                        stroke={INK}
                        strokeWidth="3.4"
                        strokeLinecap="round"
                    />
                </>
            );

        case 'ghost_amber':
            return (
                <>
                    <rect width="64" height="64" fill="#e6aa48" />
                    <path d={GHOST_BODY} fill={BODY_COLOR} />
                    <path
                        d="M 19 33 Q 24 25.5 29 33"
                        fill="none"
                        stroke={INK}
                        strokeWidth="3.6"
                        strokeLinecap="round"
                    />
                    <path
                        d="M 35 33 Q 40 25.5 45 33"
                        fill="none"
                        stroke={INK}
                        strokeWidth="3.6"
                        strokeLinecap="round"
                    />
                    <path d="M 19.5 40.5 L 44.5 40.5 A 12.5 11 0 0 1 19.5 40.5 Z" fill={INK} />
                </>
            );

        case 'ghost_mint':
            return (
                <>
                    <rect width="64" height="64" fill="#63b8a2" />
                    <path d={GHOST_BODY} fill={BODY_COLOR} />
                    <line x1="18.5" y1="30" x2="29.5" y2="30" stroke={INK} strokeWidth="3" strokeLinecap="round" />
                    <path d="M 20 30 A 4 4.2 0 0 0 28 30 Z" fill={INK} />
                    <line x1="34.5" y1="30" x2="45.5" y2="30" stroke={INK} strokeWidth="3" strokeLinecap="round" />
                    <path d="M 36 30 A 4 4.2 0 0 0 44 30 Z" fill={INK} />
                    <line x1="26" y1="43.5" x2="38" y2="43.5" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
                </>
            );

        case 'ghost_coral':
            return (
                <>
                    <rect width="64" height="64" fill="#dc745e" />
                    <path d={GHOST_BODY} fill={BODY_COLOR} />
                    <path d="M 18 24.5 L 28.5 28" stroke={INK} strokeWidth="3" strokeLinecap="round" />
                    <path d="M 46 24.5 L 35.5 28" stroke={INK} strokeWidth="3" strokeLinecap="round" />
                    <circle cx="24" cy="33" r="3.5" fill={INK} />
                    <circle cx="40" cy="33" r="3.5" fill={INK} />
                    <path
                        d="M 22 44.5 Q 32 45.5 42 40"
                        fill="none"
                        stroke={INK}
                        strokeWidth="3.3"
                        strokeLinecap="round"
                    />
                </>
            );

        case 'ghost_lavender':
            return (
                <>
                    <rect width="64" height="64" fill="#9b82ce" />
                    <path d={GHOST_BODY} fill={BODY_COLOR} />
                    <circle cx="23.5" cy="31" r="5.5" fill="none" stroke={INK} strokeWidth="2.8" />
                    <circle cx="23.5" cy="31" r="2.1" fill={INK} />
                    <circle cx="40.5" cy="31" r="5.5" fill="none" stroke={INK} strokeWidth="2.8" />
                    <circle cx="40.5" cy="31" r="2.1" fill={INK} />
                    <ellipse cx="32" cy="45.5" rx="4.6" ry="5.5" fill={INK} />
                </>
            );

        case 'ghost_sage':
            return (
                <>
                    <rect width="64" height="64" fill="#7c9e76" />
                    <path d={GHOST_BODY} fill={BODY_COLOR} />
                    {/* แว่นกันแดด */}
                    <rect x="14.5" y="25.5" width="15" height="10.5" rx="3" fill={INK} />
                    <rect x="34.5" y="25.5" width="15" height="10.5" rx="3" fill={INK} />
                    <line x1="28.5" y1="29" x2="35.5" y2="29" stroke={INK} strokeWidth="3" />
                    <line x1="11" y1="28.5" x2="15" y2="28.5" stroke={INK} strokeWidth="2.4" />
                    <line x1="49" y1="28.5" x2="53" y2="28.5" stroke={INK} strokeWidth="2.4" />
                    <path d="M 18 33 L 22 28" stroke={BODY_COLOR} strokeWidth="1.6" strokeLinecap="round" />
                    <path d="M 38 33 L 42 28" stroke={BODY_COLOR} strokeWidth="1.6" strokeLinecap="round" />
                    <path
                        d="M 24 44.5 Q 33 48.5 40.5 42.5"
                        fill="none"
                        stroke={INK}
                        strokeWidth="3.2"
                        strokeLinecap="round"
                    />
                </>
            );

        case 'ghost_peach':
            return (
                <>
                    <rect width="64" height="64" fill="#e59973" />
                    <path d={GHOST_BODY} fill={BODY_COLOR} />
                    <polygon
                        points="23.5,24 25.5,29 30.5,31 25.5,33 23.5,38 21.5,33 16.5,31 21.5,29"
                        fill={INK}
                    />
                    <polygon
                        points="40.5,24 42.5,29 47.5,31 42.5,33 40.5,38 38.5,33 33.5,31 38.5,29"
                        fill={INK}
                    />
                    <path d="M 21.5 42 L 42.5 42 A 10.5 9.5 0 0 1 21.5 42 Z" fill={INK} />
                </>
            );

        case 'bot_slate':
            return (
                <>
                    <rect width="64" height="64" fill="#5f7585" />
                    <path
                        d="M 12 64 L 12 24 A 11 11 0 0 1 23 13 L 41 13 A 11 11 0 0 1 52 24 L 52 64 Z"
                        fill={BODY_COLOR}
                    />
                    <rect x="17" y="25" width="30" height="11.5" rx="5.5" fill={INK} />
                    <rect x="22" y="28.2" width="6" height="5" rx="2.5" fill={BODY_COLOR} />
                    <rect x="36" y="28.2" width="6" height="5" rx="2.5" fill={BODY_COLOR} />
                    <path
                        d="M 23 44 H 41"
                        stroke={INK}
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray="3.5 3.8"
                    />
                </>
            );

        case 'bot_olive':
            return (
                <>
                    <rect width="64" height="64" fill="#75895d" />
                    <line x1="32" y1="8" x2="32" y2="16" stroke={INK} strokeWidth="3" strokeLinecap="round" />
                    <circle cx="32" cy="7.5" r="3.5" fill={INK} />
                    <path d="M 12 64 L 12 31 A 20 18 0 0 1 52 31 L 52 64 Z" fill={BODY_COLOR} />
                    <rect x="20" y="28" width="7.5" height="7.5" rx="1.5" fill={INK} />
                    <rect x="36.5" y="28" width="7.5" height="7.5" rx="1.5" fill={INK} />
                    <path
                        d="M 21 44 L 26 40.5 L 32 45 L 38 40.5 L 43 44"
                        fill="none"
                        stroke={INK}
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </>
            );
    }
}

export interface CartoonAvatarProps {
    avatarId: string;
    size?: number;
    isTurn?: boolean;
    className?: string;
    style?: CSSProperties;
}

export function CartoonAvatar({
    avatarId,
    size = 40,
    isTurn = false,
    className,
    style,
}: CartoonAvatarProps) {
    const resolved: AvatarId = isAvatarId(avatarId) ? avatarId : 'ghost_pink';

    return (
        <span
            className={`${styles.avatarWrap} ${isTurn ? styles.avatarWrapTurn : ''} ${className ?? ''}`}
            style={{ width: size, height: size, ...style }}
            aria-hidden="true"
        >
            {isTurn && (
                <svg viewBox="0 0 100 100" className={styles.turnBurstSvg}>
                    <polygon points={TURN_BURST_POINTS} fill="#f0c43c" />
                </svg>
            )}
            <svg viewBox="0 0 64 64" className={styles.avatarSquare}>
                {renderAvatarArtwork(resolved)}
            </svg>
        </span>
    );
}

/* ---------- Crisp SVG UI Icons ---------- */
interface IconProps {
    size?: number;
    className?: string;
    style?: CSSProperties;
}

function SvgIcon({
    size = 16,
    className,
    style,
    children,
}: IconProps & { children: ReactNode }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={className}
            style={{ display: 'inline-block', flexShrink: 0, verticalAlign: 'middle', ...style }}
        >
            {children}
        </svg>
    );
}

export function IconRoach(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <ellipse cx="12" cy="14" rx="5" ry="6.5" />
            <path d="M9 8.5 Q7 4.5 4 4" />
            <path d="M15 8.5 Q17 4.5 20 4" />
            <path d="M7.5 11.5 L3.5 10" />
            <path d="M7 14.5 L3 15.5" />
            <path d="M8.2 18 L4.5 20.5" />
            <path d="M16.5 11.5 L20.5 10" />
            <path d="M17 14.5 L21 15.5" />
            <path d="M15.8 18 L19.5 20.5" />
        </SvgIcon>
    );
}

export function IconBot(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <rect x="4" y="8" width="16" height="12" rx="3" />
            <path d="M12 4v4" />
            <circle cx="9.5" cy="13.5" r="1" fill="currentColor" />
            <circle cx="14.5" cy="13.5" r="1" fill="currentColor" />
            <path d="M9.5 17h5" />
        </SvgIcon>
    );
}

export function IconHome(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5.5 9.5V20h13V9.5" />
            <path d="M9.5 20v-6h5v6" />
        </SvgIcon>
    );
}

export function IconKey(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <circle cx="8" cy="15" r="4" />
            <path d="m11 12 9-9" />
            <path d="m16 7 3 3" />
            <path d="m18.5 4.5 2 2" />
        </SvgIcon>
    );
}

export function IconCopy(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </SvgIcon>
    );
}

export function IconLink(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 4.93" />
            <path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07L13 19.07" />
        </SvgIcon>
    );
}

export function IconCheck(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <path d="M4.5 12.5 9.5 17.5 19.5 6.5" />
        </SvgIcon>
    );
}

export function IconX(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
        </SvgIcon>
    );
}

export function IconEye(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7Z" />
            <circle cx="12" cy="12" r="3" />
        </SvgIcon>
    );
}

export function IconScroll(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <path d="M7 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
            <path d="M9 9h7" />
            <path d="M9 13h7" />
            <path d="M9 17h4" />
        </SvgIcon>
    );
}

export function IconRefresh(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <path d="M20 11a8 8 0 1 0 2 5.3" />
            <path d="M20 5v6h-6" />
        </SvgIcon>
    );
}

export function IconLogOut(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <path d="m16 17 5-5-5-5" />
            <path d="M21 12H9" />
        </SvgIcon>
    );
}

export function IconArrowRight(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
        </SvgIcon>
    );
}

export function IconMessage(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 21l1.8-5.2A8.5 8.5 0 1 1 21 11.5Z" />
        </SvgIcon>
    );
}

export function IconCrown(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <path d="m3 18 2-11 5 4 2-6 2 6 5-4 2 11H3Z" />
        </SvgIcon>
    );
}

export function IconSkull(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <circle cx="12" cy="10" r="7" />
            <path d="M9 17v3h6v-3" />
            <circle cx="9.5" cy="10.5" r="1.1" fill="currentColor" />
            <circle cx="14.5" cy="10.5" r="1.1" fill="currentColor" />
        </SvgIcon>
    );
}

export function IconPlus(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <path d="M12 5v14" />
            <path d="M5 12h14" />
        </SvgIcon>
    );
}

export function IconTrash(props: IconProps) {
    return (
        <SvgIcon {...props}>
            <path d="M4 7h16" />
            <path d="M9 7V4h6v3" />
            <path d="M6 7l1 13h10l1-13" />
        </SvgIcon>
    );
}
