'use client';

import { CSSProperties, useId } from 'react';
import { CREATURE_MAP, CreatureId } from './gameLogic';

export type CardSize = 'mini' | 'claim' | 'hand' | 'reveal' | 'showcase';

interface SizeSpec {
    width: number;
    height: number;
    pad: number;
    radius: number;
    innerRadius: number;
    labelSize: number;
    labelPadY: number;
    badgeSize: number;
    badgeOffset: number;
    borderWidth: number;
}

const SIZE_SPECS: Record<CardSize, SizeSpec> = {
    mini: {
        width: 52,
        height: 72,
        pad: 3,
        radius: 6,
        innerRadius: 3,
        labelSize: 8.5,
        labelPadY: 1.5,
        badgeSize: 9,
        badgeOffset: -6,
        borderWidth: 1,
    },
    claim: {
        width: 72,
        height: 98,
        pad: 4,
        radius: 8,
        innerRadius: 4,
        labelSize: 10,
        labelPadY: 2.5,
        badgeSize: 9,
        badgeOffset: -6,
        borderWidth: 1.2,
    },
    showcase: {
        width: 66,
        height: 92,
        pad: 4,
        radius: 8,
        innerRadius: 4,
        labelSize: 9.5,
        labelPadY: 2,
        badgeSize: 10,
        badgeOffset: -6,
        borderWidth: 1.2,
    },
    hand: {
        width: 108,
        height: 150,
        pad: 6,
        radius: 11,
        innerRadius: 6,
        labelSize: 12.5,
        labelPadY: 3.5,
        badgeSize: 11.5,
        badgeOffset: -7,
        borderWidth: 1.5,
    },
    reveal: {
        width: 152,
        height: 212,
        pad: 9,
        radius: 14,
        innerRadius: 8,
        labelSize: 16.5,
        labelPadY: 5,
        badgeSize: 13,
        badgeOffset: -8,
        borderWidth: 2,
    },
};

function CreatureArtwork({ creature }: { creature: CreatureId }) {
    const uid = useId().replace(/:/g, '');
    const bgId = `bg-${creature}-${uid}`;

    switch (creature) {
        case 'cockroach':
            return (
                <svg viewBox="0 0 120 126" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
                    <defs>
                        <radialGradient id={bgId} cx="50%" cy="46%" r="65%">
                            <stop offset="0%" stopColor="#d96b34" />
                            <stop offset="68%" stopColor="#a9431e" />
                            <stop offset="100%" stopColor="#5e210e" />
                        </radialGradient>
                    </defs>
                    <rect width="120" height="126" fill={`url(#${bgId})`} />
                    {/* ลายเส้นพื้นหลังแนวงานพิมพ์ */}
                    <g stroke="#441609" strokeOpacity="0.22" strokeWidth="1.5" strokeLinecap="round">
                        <line x1="12" y1="18" x2="26" y2="30" />
                        <line x1="108" y1="14" x2="94" y2="28" />
                        <line x1="8" y1="98" x2="22" y2="92" />
                        <line x1="112" y1="102" x2="96" y2="94" />
                        <line x1="20" y1="114" x2="32" y2="104" />
                        <line x1="100" y1="116" x2="88" y2="105" />
                    </g>
                    {/* หนวดโค้ง */}
                    <g fill="none" stroke="#24110b" strokeWidth="2.4" strokeLinecap="round">
                        <path d="M51 30 Q35 12 15 17" />
                        <path d="M60 28 Q68 8 92 12" />
                    </g>
                    {/* ขา 6 ข้าง */}
                    <g fill="none" stroke="#2b1209" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M44 48 L26 42 L18 54" />
                        <path d="M41 66 L21 67 L14 82" />
                        <path d="M45 84 L28 96 L22 112" />
                        <path d="M72 44 L89 35 L99 45" />
                        <path d="M77 62 L97 60 L105 74" />
                        <path d="M76 80 L95 90 L101 107" />
                    </g>
                    <g transform="rotate(-8 60 66)">
                        {/* ลำตัวและปีก */}
                        <ellipse cx="60" cy="70" rx="23" ry="34" fill="#9e3c1b" stroke="#23100a" strokeWidth="3" />
                        <path d="M60 44 C44 48 39 74 47 100 C55 104 65 104 73 100 C81 74 76 48 60 44 Z" fill="#b84b22" stroke="#23100a" strokeWidth="2.4" />
                        <line x1="60" y1="45" x2="60" y2="102" stroke="#3b150b" strokeWidth="2" />
                        <path d="M48 62 Q47 76 52 90" fill="none" stroke="#e48b53" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
                        <path d="M69 57 Q72 68 70 79" fill="none" stroke="#e48b53" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
                        {/* เกราะอก */}
                        <path d="M42 48 Q42 30 60 28 Q78 30 78 48 Q60 54 42 48 Z" fill="#7c2b14" stroke="#23100a" strokeWidth="2.8" />
                        {/* หัว */}
                        <ellipse cx="60" cy="27" rx="11" ry="8.5" fill="#4f1c0e" stroke="#23100a" strokeWidth="2.4" />
                        {/* ตา */}
                        <circle cx="54" cy="25" r="4.6" fill="#f7eed7" stroke="#23100a" strokeWidth="1.7" />
                        <circle cx="66" cy="25" r="4.6" fill="#f7eed7" stroke="#23100a" strokeWidth="1.7" />
                        <circle cx="53" cy="25.5" r="2.1" fill="#180d0a" />
                        <circle cx="65" cy="25.5" r="2.1" fill="#180d0a" />
                        <circle cx="52.2" cy="24.4" r="0.8" fill="#ffffff" />
                        <circle cx="64.2" cy="24.4" r="0.8" fill="#ffffff" />
                    </g>
                </svg>
            );

        case 'bat':
            return (
                <svg viewBox="0 0 120 126" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
                    <defs>
                        <radialGradient id={bgId} cx="50%" cy="44%" r="65%">
                            <stop offset="0%" stopColor="#9480a2" />
                            <stop offset="68%" stopColor="#655273" />
                            <stop offset="100%" stopColor="#352840" />
                        </radialGradient>
                    </defs>
                    <rect width="120" height="126" fill={`url(#${bgId})`} />
                    {/* ดวงจันทร์จางๆ ด้านหลัง */}
                    <circle cx="60" cy="48" r="36" fill="#e5d9ed" opacity="0.24" />
                    {/* ดาว */}
                    <g fill="#f3ebf8" opacity="0.65">
                        <circle cx="18" cy="22" r="1.6" />
                        <circle cx="102" cy="26" r="1.8" />
                        <circle cx="24" cy="100" r="1.2" />
                        <circle cx="96" cy="104" r="1.5" />
                    </g>
                    {/* ปีกซ้ายและขวา */}
                    <path
                        d="M46 62 C34 42 18 36 8 44 C12 58 8 76 16 86 C24 76 30 78 36 88 C42 78 46 80 48 86 Z"
                        fill="#4f3e5c"
                        stroke="#1f1626"
                        strokeWidth="2.8"
                        strokeLinejoin="round"
                    />
                    <path
                        d="M74 62 C86 42 102 36 112 44 C108 58 112 76 104 86 C96 76 90 78 84 88 C78 78 74 80 72 86 Z"
                        fill="#4f3e5c"
                        stroke="#1f1626"
                        strokeWidth="2.8"
                        strokeLinejoin="round"
                    />
                    {/* เส้นซี่โครงปีก */}
                    <g stroke="#2a1f33" strokeWidth="1.8" fill="none" strokeLinecap="round">
                        <path d="M18 44 L16 84" />
                        <path d="M29 48 L36 86" />
                        <path d="M102 44 L104 84" />
                        <path d="M91 48 L84 86" />
                    </g>
                    {/* เท้าเล็ก */}
                    <g stroke="#1f1626" strokeWidth="2.4" strokeLinecap="round">
                        <path d="M53 96 L50 104 M53 96 L55 104" />
                        <path d="M67 96 L65 104 M67 96 L70 104" />
                    </g>
                    {/* ลำตัว */}
                    <ellipse cx="60" cy="76" rx="18" ry="23" fill="#44354f" stroke="#1f1626" strokeWidth="3" />
                    <ellipse cx="60" cy="79" rx="11" ry="15" fill="#635070" opacity="0.55" />
                    {/* หู */}
                    <path d="M47 44 L44 22 L57 38 Z" fill="#44354f" stroke="#1f1626" strokeWidth="2.8" strokeLinejoin="round" />
                    <path d="M73 44 L76 22 L63 38 Z" fill="#44354f" stroke="#1f1626" strokeWidth="2.8" strokeLinejoin="round" />
                    <path d="M49 41 L47 28 L54 38 Z" fill="#b47e94" />
                    <path d="M71 41 L73 28 L66 38 Z" fill="#b47e94" />
                    {/* หัว */}
                    <ellipse cx="60" cy="51" rx="17" ry="15" fill="#4d3c59" stroke="#1f1626" strokeWidth="3" />
                    {/* ตา */}
                    <circle cx="53" cy="49" r="5" fill="#f7eed7" stroke="#1f1626" strokeWidth="1.8" />
                    <circle cx="67" cy="49" r="5" fill="#f7eed7" stroke="#1f1626" strokeWidth="1.8" />
                    <circle cx="53" cy="49.5" r="2.2" fill="#18101e" />
                    <circle cx="67" cy="49.5" r="2.2" fill="#18101e" />
                    <circle cx="51.8" cy="48.2" r="0.9" fill="#ffffff" />
                    <circle cx="65.8" cy="48.2" r="0.9" fill="#ffffff" />
                    {/* จมูกและเขี้ยว */}
                    <path d="M57 54 L63 54 L60 57 Z" fill="#d19aae" />
                    <path d="M51 59 Q60 64 69 59" fill="none" stroke="#1f1626" strokeWidth="2" strokeLinecap="round" />
                    <polygon points="54,60 56,65 58,60.5" fill="#f7eed7" />
                    <polygon points="62,60.5 64,65 66,60" fill="#f7eed7" />
                </svg>
            );

        case 'fly':
            return (
                <svg viewBox="0 0 120 126" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
                    <defs>
                        <radialGradient id={bgId} cx="50%" cy="46%" r="65%">
                            <stop offset="0%" stopColor="#6c8fa1" />
                            <stop offset="68%" stopColor="#3e5968" />
                            <stop offset="100%" stopColor="#1e2f38" />
                        </radialGradient>
                    </defs>
                    <rect width="120" height="126" fill={`url(#${bgId})`} />
                    {/* เส้นบิน */}
                    <g fill="none" stroke="#d9eef5" strokeOpacity="0.32" strokeWidth="1.6" strokeDasharray="4 4">
                        <path d="M12 36 Q18 20 34 18" />
                        <path d="M108 36 Q102 20 86 18" />
                    </g>
                    {/* ขา 6 ข้าง */}
                    <g fill="none" stroke="#172024" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M44 56 L26 48 L18 62" />
                        <path d="M42 70 L21 75 L15 92" />
                        <path d="M48 84 L32 98 L28 113" />
                        <path d="M76 56 L94 48 L102 62" />
                        <path d="M78 70 L99 75 L105 92" />
                        <path d="M72 84 L88 98 L92 113" />
                    </g>
                    {/* ปีกโปร่งแสง */}
                    <g transform="rotate(-24 44 62)">
                        <ellipse cx="32" cy="64" rx="26" ry="13" fill="#d9eef4" fillOpacity="0.7" stroke="#22333b" strokeWidth="2.2" />
                        <path d="M14 63 Q34 58 50 64 M20 69 Q34 65 46 66" fill="none" stroke="#425d69" strokeWidth="1.1" />
                    </g>
                    <g transform="rotate(24 76 62)">
                        <ellipse cx="88" cy="64" rx="26" ry="13" fill="#d9eef4" fillOpacity="0.7" stroke="#22333b" strokeWidth="2.2" />
                        <path d="M106 63 Q86 58 70 64 M100 69 Q86 65 74 66" fill="none" stroke="#425d69" strokeWidth="1.1" />
                    </g>
                    {/* ส่วนท้อง */}
                    <ellipse cx="60" cy="84" rx="18" ry="23" fill="#4f6d78" stroke="#182328" strokeWidth="3" />
                    <g stroke="#24353d" strokeWidth="2.4" opacity="0.8">
                        <path d="M44 77 Q60 82 76 77" fill="none" />
                        <path d="M43 86 Q60 91 77 86" fill="none" />
                        <path d="M46 95 Q60 100 74 95" fill="none" />
                    </g>
                    <ellipse cx="53" cy="78" rx="4" ry="11" fill="#89aebc" opacity="0.45" />
                    {/* อก */}
                    <ellipse cx="60" cy="56" rx="15" ry="13" fill="#3a4c54" stroke="#182328" strokeWidth="2.8" />
                    {/* งวง */}
                    <path d="M60 44 L60 51" stroke="#182328" strokeWidth="3.5" strokeLinecap="round" />
                    {/* ตารวมยักษ์ */}
                    <ellipse cx="47" cy="39" rx="13" ry="14" fill="#2c3e48" stroke="#141c20" strokeWidth="2.8" />
                    <ellipse cx="73" cy="39" rx="13" ry="14" fill="#2c3e48" stroke="#141c20" strokeWidth="2.8" />
                    <g stroke="#8fb3c4" strokeOpacity="0.45" strokeWidth="1">
                        <line x1="38" y1="34" x2="56" y2="34" />
                        <line x1="36" y1="40" x2="58" y2="40" />
                        <line x1="39" y1="46" x2="55" y2="46" />
                        <line x1="47" y1="26" x2="47" y2="52" />
                        <line x1="64" y1="34" x2="82" y2="34" />
                        <line x1="62" y1="40" x2="84" y2="40" />
                        <line x1="65" y1="46" x2="81" y2="46" />
                        <line x1="73" y1="26" x2="73" y2="52" />
                    </g>
                    <circle cx="43" cy="33" r="3.4" fill="#eef9fc" opacity="0.88" />
                    <circle cx="69" cy="33" r="3.4" fill="#eef9fc" opacity="0.88" />
                </svg>
            );

        case 'toad':
            return (
                <svg viewBox="0 0 120 126" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
                    <defs>
                        <radialGradient id={bgId} cx="50%" cy="42%" r="68%">
                            <stop offset="0%" stopColor="#a7b368" />
                            <stop offset="68%" stopColor="#6c7a3f" />
                            <stop offset="100%" stopColor="#354020" />
                        </radialGradient>
                    </defs>
                    <rect width="120" height="126" fill={`url(#${bgId})`} />
                    {/* เงาพื้น */}
                    <ellipse cx="60" cy="108" rx="44" ry="9" fill="#2c351a" opacity="0.48" />
                    {/* ขาหลัง */}
                    <path d="M35 80 C16 74 14 102 34 104 L42 96 Z" fill="#5e7a37" stroke="#202a14" strokeWidth="2.8" strokeLinejoin="round" />
                    <path d="M85 80 C104 74 106 102 86 104 L78 96 Z" fill="#5e7a37" stroke="#202a14" strokeWidth="2.8" strokeLinejoin="round" />
                    {/* ลำตัวอ้วน */}
                    <ellipse cx="60" cy="76" rx="34" ry="27" fill="#6f9142" stroke="#202a14" strokeWidth="3.2" />
                    <ellipse cx="60" cy="84" rx="22" ry="16" fill="#a8bd6e" opacity="0.82" />
                    {/* เบ้าตา */}
                    <circle cx="42" cy="43" r="14" fill="#6f9142" stroke="#202a14" strokeWidth="3" />
                    <circle cx="78" cy="43" r="14" fill="#6f9142" stroke="#202a14" strokeWidth="3" />
                    {/* ลูกตา */}
                    <circle cx="42" cy="43" r="9.5" fill="#f7f2d0" stroke="#202a14" strokeWidth="2.2" />
                    <circle cx="78" cy="43" r="9.5" fill="#f7f2d0" stroke="#202a14" strokeWidth="2.2" />
                    <circle cx="42" cy="44" r="4.2" fill="#181c10" />
                    <circle cx="78" cy="44" r="4.2" fill="#181c10" />
                    <circle cx="40.3" cy="42" r="1.6" fill="#ffffff" />
                    <circle cx="76.3" cy="42" r="1.6" fill="#ffffff" />
                    {/* ขาหน้า */}
                    <path d="M42 82 L39 104 M33 104 L45 104 M39 104 L35 109 M42 104 L46 109" fill="none" stroke="#202a14" strokeWidth="3" strokeLinecap="round" />
                    <path d="M78 82 L81 104 M75 104 L87 104 M78 104 L74 109 M81 104 L85 109" fill="none" stroke="#202a14" strokeWidth="3" strokeLinecap="round" />
                    <path d="M36 80 L48 82 L44 104 L35 104 Z" fill="#6f9142" stroke="#202a14" strokeWidth="2.6" strokeLinejoin="round" />
                    <path d="M84 80 L72 82 L76 104 L85 104 Z" fill="#6f9142" stroke="#202a14" strokeWidth="2.6" strokeLinejoin="round" />
                    {/* รูจมูกและปาก */}
                    <circle cx="55" cy="59" r="1.7" fill="#202a14" />
                    <circle cx="65" cy="59" r="1.7" fill="#202a14" />
                    <path d="M36 66 Q60 77 84 66" fill="none" stroke="#202a14" strokeWidth="2.8" strokeLinecap="round" />
                    {/* จุดตะปุ่มตะป่ำ */}
                    <g fill="#4c6428" opacity="0.65">
                        <circle cx="31" cy="72" r="2.6" />
                        <circle cx="89" cy="70" r="3" />
                        <circle cx="52" cy="50" r="2" />
                        <circle cx="69" cy="52" r="2.2" />
                    </g>
                </svg>
            );

        case 'rat':
            return (
                <svg viewBox="0 0 120 126" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
                    <defs>
                        <radialGradient id={bgId} cx="48%" cy="46%" r="68%">
                            <stop offset="0%" stopColor="#a78c77" />
                            <stop offset="68%" stopColor="#77604f" />
                            <stop offset="100%" stopColor="#3e3026" />
                        </radialGradient>
                    </defs>
                    <rect width="120" height="126" fill={`url(#${bgId})`} />
                    {/* เงาพื้น */}
                    <ellipse cx="56" cy="106" rx="34" ry="8" fill="#2b2019" opacity="0.45" />
                    {/* หางม้วนยาว */}
                    <path
                        d="M74 96 C98 100 109 78 100 54 C96 42 89 35 84 36"
                        fill="none"
                        stroke="#2a1d17"
                        strokeWidth="7.5"
                        strokeLinecap="round"
                    />
                    <path
                        d="M74 96 C98 100 109 78 100 54 C96 42 89 35 84 36"
                        fill="none"
                        stroke="#c6968e"
                        strokeWidth="4"
                        strokeLinecap="round"
                    />
                    {/* หูหลัง */}
                    <circle cx="63" cy="34" r="12" fill="#8f7866" stroke="#241913" strokeWidth="2.8" />
                    <circle cx="63" cy="34" r="6.5" fill="#cf9595" />
                    {/* ลำตัว */}
                    <path
                        d="M27 64 C32 42 54 38 71 50 C86 60 88 84 74 98 C62 104 40 104 34 94 C28 84 23 72 27 64 Z"
                        fill="#9b8471"
                        stroke="#241913"
                        strokeWidth="3"
                        strokeLinejoin="round"
                    />
                    <ellipse cx="53" cy="83" rx="16" ry="15" fill="#bca694" opacity="0.65" />
                    {/* หูหน้า */}
                    <circle cx="48" cy="39" r="12.5" fill="#9b8471" stroke="#241913" strokeWidth="2.8" />
                    <circle cx="48" cy="39" r="7" fill="#d49a9a" />
                    {/* จมูก */}
                    <circle cx="24" cy="64" r="4.8" fill="#d98e8e" stroke="#241913" strokeWidth="2" />
                    {/* ตา */}
                    <circle cx="42" cy="57" r="4.6" fill="#18120f" />
                    <circle cx="40.5" cy="55.3" r="1.7" fill="#ffffff" />
                    {/* หนวด */}
                    <g stroke="#241913" strokeWidth="1.5" strokeLinecap="round">
                        <path d="M23 68 L10 66" />
                        <path d="M24 71 L11 74" />
                        <path d="M26 74 L14 81" />
                    </g>
                    {/* อุ้งเท้า */}
                    <ellipse cx="39" cy="99" rx="7" ry="4.5" fill="#c99b94" stroke="#241913" strokeWidth="2.2" />
                    <ellipse cx="61" cy="101" rx="8.5" ry="4.8" fill="#c99b94" stroke="#241913" strokeWidth="2.2" />
                </svg>
            );

        case 'scorpion':
            return (
                <svg viewBox="0 0 120 126" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
                    <defs>
                        <radialGradient id={bgId} cx="48%" cy="46%" r="68%">
                            <stop offset="0%" stopColor="#9c454e" />
                            <stop offset="68%" stopColor="#69262e" />
                            <stop offset="100%" stopColor="#351117" />
                        </radialGradient>
                    </defs>
                    <rect width="120" height="126" fill={`url(#${bgId})`} />
                    {/* หางโค้งและเหล็กไน */}
                    <g stroke="#240c10" strokeWidth="2.6" strokeLinejoin="round">
                        <circle cx="66" cy="95" r="8" fill="#7d3838" />
                        <circle cx="80" cy="87" r="7.5" fill="#8c4140" />
                        <circle cx="91" cy="74" r="7" fill="#914544" />
                        <circle cx="96" cy="58" r="6.8" fill="#9c4d4a" />
                        <circle cx="93" cy="42" r="6.5" fill="#9c4d4a" />
                        <circle cx="83" cy="29" r="6.2" fill="#a85551" />
                        {/* เหล็กไน */}
                        <path d="M77 24 C66 15 56 22 57 32 C62 29 66 30 74 30 Z" fill="#c96b63" />
                    </g>
                    {/* ขา 8 ข้าง */}
                    <g fill="none" stroke="#240c10" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M40 62 L24 58 L16 68" />
                        <path d="M38 72 L21 73 L14 84" />
                        <path d="M40 82 L24 89 L19 101" />
                        <path d="M46 92 L34 103 L31 113" />
                        <path d="M68 62 L84 62 L90 72" />
                        <path d="M69 72 L83 78 L87 89" />
                    </g>
                    {/* ก้ามคู่หน้า */}
                    <path d="M42 54 L26 42 C18 32 22 18 31 20 C27 28 33 34 39 24 C45 30 42 42 36 44 Z" fill="#9c4d4a" stroke="#240c10" strokeWidth="2.8" strokeLinejoin="round" />
                    <path d="M60 50 L62 36 C56 26 60 14 70 17 C66 24 72 28 76 21 C82 29 77 41 69 43 Z" fill="#9c4d4a" stroke="#240c10" strokeWidth="2.8" strokeLinejoin="round" />
                    {/* ลำตัวปล้อง */}
                    <ellipse cx="54" cy="76" rx="18" ry="26" fill="#7a3535" stroke="#240c10" strokeWidth="3" />
                    <g stroke="#2c1012" strokeWidth="2.2" fill="none">
                        <path d="M38 66 Q54 72 70 66" />
                        <path d="M36 77 Q54 83 72 77" />
                        <path d="M39 88 Q54 93 69 88" />
                    </g>
                    <ellipse cx="47" cy="60" rx="4" ry="8" fill="#c97d76" opacity="0.45" />
                    {/* ตา */}
                    <circle cx="48" cy="57" r="3.4" fill="#f7eed7" stroke="#240c10" strokeWidth="1.5" />
                    <circle cx="60" cy="57" r="3.4" fill="#f7eed7" stroke="#240c10" strokeWidth="1.5" />
                    <circle cx="48" cy="57.4" r="1.5" fill="#1b0a0c" />
                    <circle cx="60" cy="57.4" r="1.5" fill="#1b0a0c" />
                </svg>
            );

        case 'stinkbug':
            return (
                <svg viewBox="0 0 120 126" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
                    <defs>
                        <radialGradient id={bgId} cx="50%" cy="46%" r="68%">
                            <stop offset="0%" stopColor="#b0b858" />
                            <stop offset="68%" stopColor="#778034" />
                            <stop offset="100%" stopColor="#3c4218" />
                        </radialGradient>
                    </defs>
                    <rect width="120" height="126" fill={`url(#${bgId})`} />
                    {/* ไอความเหม็น */}
                    <g fill="none" stroke="#e8efc2" strokeOpacity="0.48" strokeWidth="2.4" strokeLinecap="round">
                        <path d="M19 38 C14 30 24 24 18 15" />
                        <path d="M101 36 C106 28 96 22 102 14" />
                    </g>
                    {/* หนวด */}
                    <g fill="none" stroke="#21270e" strokeWidth="2.4" strokeLinecap="round">
                        <path d="M53 28 L42 15 L33 17" />
                        <path d="M67 28 L78 15 L87 17" />
                    </g>
                    {/* ขา 6 ข้าง */}
                    <g fill="none" stroke="#21270e" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M40 46 L23 39 L15 50" />
                        <path d="M35 66 L16 68 L11 82" />
                        <path d="M41 88 L26 98 L22 112" />
                        <path d="M80 46 L97 39 L105 50" />
                        <path d="M85 66 L104 68 L109 82" />
                        <path d="M79 88 L94 98 L98 112" />
                    </g>
                    {/* หัว */}
                    <path d="M50 38 Q60 22 70 38 Z" fill="#4f6322" stroke="#1e240d" strokeWidth="2.8" strokeLinejoin="round" />
                    {/* กระดองรูปโล่ */}
                    <path
                        d="M35 42 L60 35 L85 42 L91 66 L76 99 L60 110 L44 99 L29 66 Z"
                        fill="#6f8c31"
                        stroke="#1e240d"
                        strokeWidth="3.2"
                        strokeLinejoin="round"
                    />
                    {/* แนวปีกและสามเหลี่ยมกลางหลัง */}
                    <path d="M35 46 L60 77 L85 46 Z" fill="#89a841" stroke="#1e240d" strokeWidth="2.2" strokeLinejoin="round" />
                    <line x1="60" y1="77" x2="60" y2="108" stroke="#1e240d" strokeWidth="2.2" />
                    <path d="M42 54 L36 66 L44 90" fill="none" stroke="#c3d979" strokeWidth="2.6" strokeLinecap="round" opacity="0.55" />
                    {/* ตา */}
                    <circle cx="53" cy="34" r="3.6" fill="#f7eed7" stroke="#1e240d" strokeWidth="1.5" />
                    <circle cx="67" cy="34" r="3.6" fill="#f7eed7" stroke="#1e240d" strokeWidth="1.5" />
                    <circle cx="53.6" cy="34.2" r="1.6" fill="#181c0c" />
                    <circle cx="66.4" cy="34.2" r="1.6" fill="#181c0c" />
                </svg>
            );

        case 'spider':
            return (
                <svg viewBox="0 0 120 126" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
                    <defs>
                        <radialGradient id={bgId} cx="50%" cy="44%" r="68%">
                            <stop offset="0%" stopColor="#69527e" />
                            <stop offset="68%" stopColor="#3c2d4c" />
                            <stop offset="100%" stopColor="#1b1324" />
                        </radialGradient>
                    </defs>
                    <rect width="120" height="126" fill={`url(#${bgId})`} />
                    {/* ใยแมงมุม */}
                    <g stroke="#e3d8ee" strokeOpacity="0.34" strokeWidth="1.2" fill="none">
                        <line x1="60" y1="54" x2="0" y2="14" />
                        <line x1="60" y1="54" x2="22" y2="0" />
                        <line x1="60" y1="54" x2="98" y2="0" />
                        <line x1="60" y1="54" x2="120" y2="14" />
                        <line x1="60" y1="54" x2="120" y2="68" />
                        <line x1="60" y1="54" x2="112" y2="126" />
                        <line x1="60" y1="54" x2="8" y2="126" />
                        <line x1="60" y1="54" x2="0" y2="68" />
                        <circle cx="60" cy="54" r="24" />
                        <circle cx="60" cy="54" r="42" />
                        <circle cx="60" cy="54" r="60" />
                    </g>
                    {/* เส้นใยห้อยลงมาจากด้านบน */}
                    <line x1="60" y1="0" x2="60" y2="48" stroke="#f0e8fa" strokeWidth="1.8" opacity="0.82" />
                    {/* ขา 8 ข้าง */}
                    <g fill="none" stroke="#181220" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M46 66 L26 42 L14 60" />
                        <path d="M45 72 L18 58 L8 82" />
                        <path d="M46 78 L20 79 L12 106" />
                        <path d="M50 84 L32 98 L28 118" />
                        <path d="M74 66 L94 42 L106 60" />
                        <path d="M75 72 L102 58 L112 82" />
                        <path d="M74 78 L100 79 L108 106" />
                        <path d="M70 84 L88 98 L92 118" />
                    </g>
                    {/* ท้องแมงมุม */}
                    <circle cx="60" cy="56" r="21" fill="#463754" stroke="#181220" strokeWidth="3.2" />
                    <path d="M48 48 Q50 40 58 40" fill="none" stroke="#856e9c" strokeWidth="2.8" strokeLinecap="round" opacity="0.7" />
                    {/* หัว */}
                    <circle cx="60" cy="76" r="14" fill="#3a2d47" stroke="#181220" strokeWidth="3" />
                    {/* ตากลมโต */}
                    <circle cx="53.5" cy="75" r="5.6" fill="#f7eed7" stroke="#181220" strokeWidth="1.8" />
                    <circle cx="66.5" cy="75" r="5.6" fill="#f7eed7" stroke="#181220" strokeWidth="1.8" />
                    <circle cx="54.2" cy="75.5" r="2.2" fill="#130d19" />
                    <circle cx="65.8" cy="75.5" r="2.2" fill="#130d19" />
                    <circle cx="52.4" cy="73.6" r="0.9" fill="#ffffff" />
                    <circle cx="64.6" cy="73.6" r="0.9" fill="#ffffff" />
                </svg>
            );
    }
}

export interface CreatureCardProps {
    creature: CreatureId;
    size?: CardSize;
    badgeText?: string;
    danger?: boolean;
    selected?: boolean;
    style?: CSSProperties;
    className?: string;
}

export function CreatureCard({
    creature,
    size = 'hand',
    badgeText,
    danger = false,
    selected = false,
    style,
    className,
}: CreatureCardProps) {
    const info = CREATURE_MAP[creature];
    const spec = SIZE_SPECS[size];

    return (
        <div
            className={className}
            aria-label={info.nameTh}
            style={{
                position: 'relative',
                width: spec.width,
                height: spec.height,
                padding: spec.pad,
                borderRadius: spec.radius,
                background: 'linear-gradient(155deg, #f5ead2 0%, #e7d6b3 58%, #d2bc93 100%)',
                border: `${spec.borderWidth}px solid ${selected ? '#fbbf24' : danger ? '#fb7185' : '#6c5a44'
                    }`,
                boxShadow: selected
                    ? '0 0 0 3px rgba(251, 191, 36, 0.72), 0 18px 34px rgba(0, 0, 0, 0.62)'
                    : danger
                        ? '0 0 0 2px rgba(244, 63, 94, 0.8), 0 10px 22px rgba(0, 0, 0, 0.5)'
                        : '0 8px 18px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.7)',
                display: 'flex',
                flexDirection: 'column',
                flexShrink: 0,
                userSelect: 'none',
                boxSizing: 'border-box',
                ...style,
            }}
        >
            <div
                style={{
                    flex: 1,
                    borderRadius: spec.innerRadius,
                    overflow: 'hidden',
                    border: '1.5px solid #2b211a',
                    background: '#1e1916',
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', lineHeight: 0 }}>
                    <CreatureArtwork creature={creature} />
                </div>
                <div
                    style={{
                        background: 'linear-gradient(180deg, #271e1a 0%, #17110e 100%)',
                        color: '#f7ebd1',
                        fontSize: spec.labelSize,
                        fontWeight: 800,
                        lineHeight: 1.15,
                        padding: `${spec.labelPadY}px 2px`,
                        textAlign: 'center',
                        letterSpacing: '0.1px',
                        borderTop: '1px solid #4d3e31',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                    }}
                >
                    {info.nameTh}
                </div>
            </div>

            {badgeText && (
                <span
                    style={{
                        position: 'absolute',
                        top: spec.badgeOffset,
                        right: spec.badgeOffset,
                        background: danger
                            ? 'linear-gradient(180deg, #f43f5e 0%, #be123c 100%)'
                            : 'linear-gradient(180deg, #2e241d 0%, #17110e 100%)',
                        color: danger ? '#fff1f2' : '#fcecc7',
                        border: danger ? '1.5px solid #fecdd3' : '1.5px solid #d4af6a',
                        fontSize: spec.badgeSize,
                        fontWeight: 900,
                        lineHeight: 1,
                        padding: '3px 6px',
                        borderRadius: 999,
                        boxShadow: '0 3px 8px rgba(0, 0, 0, 0.5)',
                        whiteSpace: 'nowrap',
                    }}
                >
                    {badgeText}
                </span>
            )}
        </div>
    );
}

export interface CardBackProps {
    width?: number;
    height?: number;
    style?: CSSProperties;
    className?: string;
}

export function CardBack({ width = 56, height = 78, style, className }: CardBackProps) {
    const uid = useId().replace(/:/g, '');
    const patId = `back-pat-${uid}`;
    const pad = Math.max(3, Math.round(width * 0.065));
    const radius = Math.max(5, Math.round(width * 0.1));

    return (
        <div
            className={className}
            aria-hidden="true"
            style={{
                width,
                height,
                padding: pad,
                borderRadius: radius,
                background: 'linear-gradient(155deg, #f5ead2 0%, #e4d2ad 60%, #cbb489 100%)',
                border: '1px solid #6b5842',
                boxShadow: '0 6px 14px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.65)',
                boxSizing: 'border-box',
                flexShrink: 0,
                ...style,
            }}
        >
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: Math.max(2, radius - 3),
                    overflow: 'hidden',
                    border: '1.5px solid #352b23',
                }}
            >
                <svg viewBox="0 0 60 84" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
                    <defs>
                        <pattern id={patId} width="10" height="10" patternUnits="userSpaceOnUse">
                            <rect width="10" height="10" fill="#3a332e" />
                            <path d="M5 0 L10 5 L5 10 L0 5 Z" fill="none" stroke="#a69884" strokeWidth="1" />
                            <path d="M0 0 L10 10 M10 0 L0 10" stroke="#5b5149" strokeWidth="0.6" />
                            <circle cx="5" cy="5" r="1" fill="#cbbca6" />
                        </pattern>
                    </defs>
                    <rect width="60" height="84" fill={`url(#${patId})`} />
                    <rect x="4" y="4" width="52" height="76" rx="3" fill="none" stroke="#e4d6bb" strokeWidth="1.2" opacity="0.7" />
                </svg>
            </div>
        </div>
    );
}
