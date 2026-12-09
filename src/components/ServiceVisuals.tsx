import { motion, useReducedMotion } from 'motion/react';
import type { ServiceId } from '../data/siteContent';

interface HeroSchematicProps {
  activeStage: number;
  onSelectStage: (idx: number) => void;
}

const STAGE_NODES = [
  { label: 'Prototype', x: 64, y: 74, w: 152, h: 52 },
  { label: 'Documentation', x: 264, y: 74, w: 162, h: 52 },
  { label: 'Feasibility', x: 64, y: 178, w: 152, h: 52 },
  { label: 'IP Support', x: 264, y: 178, w: 162, h: 52 },
  { label: 'Web Build', x: 64, y: 282, w: 152, h: 52 },
  { label: 'Growth', x: 264, y: 282, w: 162, h: 52 },
];

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

export function HeroSchematic({ activeStage, onSelectStage }: HeroSchematicProps) {
  const activeNode = STAGE_NODES[activeStage] ?? STAGE_NODES[0];
  const activeCy = activeNode.y + activeNode.h / 2;

  return (
    <div className="relative w-full bg-transparent">
      <svg
        viewBox="0 0 490 388"
        className="h-auto w-full select-none"
        role="img"
        aria-label="Architectural diagram connecting prototyping, documentation, feasibility, IP support, web development, and digital marketing"
      >
        {/* Central Spine Bus */}
        <motion.line
          x1="240"
          y1="40"
          x2="240"
          y2="348"
          stroke="rgba(255,255,255,0.24)"
          strokeWidth="1.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.65, ease: EXPO_OUT }}
        />

        {/* Animated Active Spine Segment */}
        <motion.line
          x1="240"
          y1="40"
          x2="240"
          stroke="#E15F09"
          strokeWidth="2"
          animate={{ y2: activeCy }}
          transition={{ type: 'spring', stiffness: 280, damping: 28 }}
        />

        <circle cx="240" cy="40" r="3.5" fill="#C45308" />
        <circle cx="240" cy="348" r="3.5" fill="#C45308" />

        {/* Connector Traces */}
        {STAGE_NODES.map((node, index) => {
          const isLeft = index % 2 === 0;
          const cy = node.y + node.h / 2;
          const traceX1 = isLeft ? node.x + node.w : node.x;
          const isActive = activeStage === index;

          return (
            <g key={node.label}>
              <motion.line
                x1={traceX1}
                y1={cy}
                x2="240"
                y2={cy}
                stroke={isActive ? '#E15F09' : 'rgba(255,255,255,0.2)'}
                strokeWidth={isActive ? 2 : 1}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45, delay: 0.1 + index * 0.05, ease: EXPO_OUT }}
              />
              <motion.circle
                cx="240"
                cy={cy}
                fill={isActive ? '#E15F09' : '#707070'}
                animate={{ r: isActive ? 5 : 3 }}
                transition={{ duration: 0.2 }}
              />
            </g>
          );
        })}

        {/* Discipline Nodes */}
        {STAGE_NODES.map((node, index) => {
          const isActive = activeStage === index;
          return (
            <motion.g
              key={node.label}
              className="cursor-pointer"
              onClick={() => onSelectStage(index)}
              onMouseEnter={() => onSelectStage(index)}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.12 + index * 0.05, ease: EXPO_OUT }}
              whileHover={{ scale: 1.02 }}
            >
              <rect
                x={node.x}
                y={node.y}
                width={node.w}
                height={node.h}
                rx="2"
                fill={isActive ? '#1C1612' : '#0B0B0D'}
                stroke={isActive ? '#E15F09' : 'rgba(255,255,255,0.22)'}
                strokeWidth={isActive ? '1.5' : '1'}
                style={{ transition: 'fill 180ms ease, stroke 180ms ease' }}
              />
              <rect
                x={node.x}
                y={node.y}
                width="4"
                height={node.h}
                fill={isActive ? '#C45308' : 'rgba(255,255,255,0.14)'}
                style={{ transition: 'fill 180ms ease' }}
              />
              <text
                x={node.x + 18}
                y={node.y + 31}
                fill={isActive ? '#FFFFFF' : '#D4D4D4'}
                fontSize="13.5"
                fontFamily="Montserrat, sans-serif"
                fontWeight="600"
              >
                {node.label}
              </text>
            </motion.g>
          );
        })}

        {/* Output Terminal Label */}
        <motion.g
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.45, ease: EXPO_OUT }}
        >
          <rect x="148" y="354" width="184" height="24" rx="2" fill="#C45308" />
          <text
            x="240"
            y="370"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="500"
          >
            Ready for Review &amp; Launch
          </text>
        </motion.g>
      </svg>
    </div>
  );
}

export function ServiceDiagram({ serviceId }: { serviceId: ServiceId }) {
  const prefersReducedMotion = useReducedMotion();

  switch (serviceId) {
    case 'prototyping':
      return (
        <motion.svg
          viewBox="0 0 460 300"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Three-stage prototype build flow from circuit hardware and software code to tested working demo"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          <rect x="0" y="0" width="460" height="300" fill="transparent" />

          {/* Connecting Pipeline Flow Traces */}
          <motion.path
            d="M150 132 H174 M286 132 H310"
            stroke="#C45308"
            strokeWidth="2"
            strokeDasharray="4 3"
            initial={{ pathLength: 0 }}
            animate={
              prefersReducedMotion
                ? { pathLength: 1 }
                : { pathLength: 1, strokeDashoffset: [0, -14] }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.5, delay: 0.12, ease: EXPO_OUT }
                : {
                    pathLength: { duration: 0.5, delay: 0.12, ease: EXPO_OUT },
                    strokeDashoffset: { duration: 1.1, repeat: Infinity, ease: 'linear' },
                  }
            }
          />
          <polygon points="174,127 182,132 174,137" fill="#E15F09" />
          <polygon points="310,127 318,132 310,137" fill="#E15F09" />

          {/* Stage 1: Hardware & Circuit Assembly */}
          <motion.g
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.35, ease: EXPO_OUT }}
          >
            <rect x="24" y="48" width="126" height="172" fill="#141416" stroke="rgba(255,255,255,0.22)" />
            <rect x="24" y="48" width="126" height="3" fill="#C45308" />

            {/* Detailed IC Chip with Pin Legs */}
            <g stroke="#EFA573" strokeWidth="1.4">
              <line x1="69" y1="84" x2="69" y2="94" />
              <line x1="81" y1="84" x2="81" y2="94" />
              <line x1="93" y1="84" x2="93" y2="94" />
              <line x1="105" y1="84" x2="105" y2="94" />
              <line x1="69" y1="134" x2="69" y2="144" />
              <line x1="81" y1="134" x2="81" y2="144" />
              <line x1="93" y1="134" x2="93" y2="144" />
              <line x1="105" y1="134" x2="105" y2="144" />
              <line x1="53" y1="104" x2="63" y2="104" />
              <line x1="53" y1="114" x2="63" y2="114" />
              <line x1="53" y1="124" x2="63" y2="124" />
              <line x1="111" y1="104" x2="121" y2="104" />
              <line x1="111" y1="114" x2="121" y2="114" />
              <line x1="111" y1="124" x2="121" y2="124" />
            </g>
            <motion.rect
              x="63"
              y="94"
              width="48"
              height="40"
              fill="#0A0A0C"
              stroke="#E15F09"
              strokeWidth="1.4"
              animate={
                prefersReducedMotion
                  ? undefined
                  : { strokeOpacity: [0.65, 1, 0.65] }
              }
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            />
            <text x="87" y="118" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              MCU
            </text>

            <text x="87" y="184" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontFamily="Montserrat, sans-serif" fontWeight="600">
              Hardware Build
            </text>
          </motion.g>

          {/* Stage 2: Firmware & Software Logic */}
          <motion.g
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.35, delay: 0.08, ease: EXPO_OUT }}
          >
            <rect x="182" y="48" width="104" height="172" fill="#141416" stroke="rgba(255,255,255,0.22)" />
            <rect x="182" y="48" width="104" height="3" fill="#C45308" />

            {/* Code Logic Lines */}
            <rect x="196" y="76" width="76" height="70" fill="#0A0A0C" stroke="rgba(255,255,255,0.14)" />
            <motion.rect
              x="204"
              y="88"
              width="38"
              height="4"
              fill="#E15F09"
              animate={prefersReducedMotion ? undefined : { opacity: [0.55, 1, 0.55] }}
              transition={{ duration: 1.8, repeat: Infinity, delay: 0 }}
            />
            <motion.rect
              x="204"
              y="100"
              width="58"
              height="4"
              fill="rgba(255,255,255,0.55)"
              animate={prefersReducedMotion ? undefined : { opacity: [0.35, 0.85, 0.35] }}
              transition={{ duration: 1.8, repeat: Infinity, delay: 0.25 }}
            />
            <motion.rect
              x="212"
              y="112"
              width="46"
              height="4"
              fill="rgba(255,255,255,0.38)"
              animate={prefersReducedMotion ? undefined : { opacity: [0.28, 0.75, 0.28] }}
              transition={{ duration: 1.8, repeat: Infinity, delay: 0.5 }}
            />
            <motion.rect
              x="212"
              y="124"
              width="34"
              height="4"
              fill="#EFA573"
              animate={prefersReducedMotion ? undefined : { opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.8, repeat: Infinity, delay: 0.75 }}
            />
            <motion.rect
              x="204"
              y="136"
              width="50"
              height="4"
              fill="rgba(255,255,255,0.3)"
              animate={prefersReducedMotion ? undefined : { opacity: [0.25, 0.7, 0.25] }}
              transition={{ duration: 1.8, repeat: Infinity, delay: 1 }}
            />

            <text x="234" y="184" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontFamily="Montserrat, sans-serif" fontWeight="600">
              Code &amp; Logic
            </text>
          </motion.g>

          {/* Stage 3: Tested Bench Output & Viva Demo */}
          <motion.g
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.35, delay: 0.16, ease: EXPO_OUT }}
          >
            <rect x="318" y="48" width="118" height="172" fill="#141416" stroke="#C45308" strokeWidth="1.2" />

            {/* Live Oscilloscope / Test Signal Trace */}
            <rect x="330" y="76" width="94" height="70" fill="#080808" stroke="rgba(255,255,255,0.16)" />
            <line x1="330" y1="111" x2="424" y2="111" stroke="rgba(255,255,255,0.1)" strokeDasharray="3 3" />
            <motion.path
              d="M336 124 L350 124 L358 92 L370 130 L382 96 L394 118 L406 90 L418 111"
              fill="none"
              stroke="rgba(196,83,8,0.42)"
              strokeWidth="2"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.65, delay: 0.25, ease: EXPO_OUT }}
            />
            {!prefersReducedMotion && (
              <motion.path
                d="M336 124 L350 124 L358 92 L370 130 L382 96 L394 118 L406 90 L418 111"
                fill="none"
                stroke="#EFA573"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeDasharray="28 140"
                animate={{ strokeDashoffset: [168, 0] }}
                transition={{ duration: 2.1, repeat: Infinity, ease: 'linear', delay: 0.6 }}
              />
            )}

            <text x="377" y="184" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontFamily="Montserrat, sans-serif" fontWeight="600">
              Working Demo
            </text>
          </motion.g>

          <text x="230" y="264" textAnchor="middle" fill="#B4B4B4" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
            School · Diploma · Engineering Custom &amp; Ready-Made Builds
          </text>
        </motion.svg>
      );

    case 'documentation':
      return (
        <motion.svg
          viewBox="0 0 460 300"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Structured technical report and thesis layout grid"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          <rect x="0" y="0" width="460" height="300" fill="transparent" />
          <motion.g
            initial={{ x: 14, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.1, ease: EXPO_OUT }}
          >
            <rect x="210" y="54" width="198" height="190" fill="#141416" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
            <rect x="228" y="74" width="90" height="8" fill="#C45308" />
            <rect x="228" y="94" width="156" height="4" fill="rgba(255,255,255,0.25)" />
            <rect x="228" y="106" width="136" height="4" fill="rgba(255,255,255,0.18)" />
            <rect x="228" y="132" width="156" height="86" fill="#0B0B0D" stroke="rgba(255,255,255,0.16)" />
            <motion.path
              d="M244 200 L276 172 L308 184 L362 150"
              fill="none"
              stroke="#E15F09"
              strokeWidth="2"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.55, delay: 0.2, ease: EXPO_OUT }}
            />
            {!prefersReducedMotion && (
              <motion.path
                d="M244 200 L276 172 L308 184 L362 150"
                fill="none"
                stroke="#EFA573"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="24 120"
                animate={{ strokeDashoffset: [144, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'linear', delay: 0.5 }}
              />
            )}
          </motion.g>

          <motion.g
            initial={{ x: -12, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.4, ease: EXPO_OUT }}
          >
            <rect x="52" y="34" width="192" height="232" fill="#18181B" stroke="#FFFFFF" strokeWidth="1.2" />
            <rect x="70" y="54" width="44" height="5" fill="#E15F09" />
            <text x="70" y="78" fill="#FFFFFF" fontSize="12" fontFamily="Montserrat, sans-serif" fontWeight="600">
              Technical Report
            </text>
            <text x="70" y="94" fill="#B4B4B4" fontSize="9.5" fontFamily="DM Sans, sans-serif">
              Methodology &amp; Results
            </text>
            <line x1="70" y1="108" x2="226" y2="108" stroke="rgba(255,255,255,0.15)" />
            <rect x="70" y="122" width="156" height="4" fill="rgba(255,255,255,0.5)" />
            <rect x="70" y="133" width="144" height="4" fill="rgba(255,255,255,0.3)" />
            <rect x="70" y="144" width="150" height="4" fill="rgba(255,255,255,0.3)" />
            <rect x="70" y="164" width="156" height="44" fill="#0E0E10" stroke="rgba(255,255,255,0.2)" />
            <line x1="122" y1="164" x2="122" y2="208" stroke="rgba(255,255,255,0.12)" />
            <line x1="174" y1="164" x2="174" y2="208" stroke="rgba(255,255,255,0.12)" />
            <rect x="70" y="224" width="128" height="4" fill="rgba(255,255,255,0.3)" />
            <rect x="70" y="235" width="96" height="4" fill="rgba(255,255,255,0.22)" />

            {/* Subtle drafting scan hairline */}
            {!prefersReducedMotion && (
              <motion.line
                x1="60"
                y1="118"
                x2="236"
                y2="118"
                stroke="#EFA573"
                strokeOpacity="0.32"
                strokeWidth="1"
                animate={{ y: [0, 128, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
          </motion.g>
          <text x="230" y="284" textAnchor="middle" fill="#B4B4B4" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
            Institutional Formatting · Diagrams · Review Decks
          </text>
        </motion.svg>
      );

    case 'feasibility':
      return (
        <motion.svg
          viewBox="0 0 460 300"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Market feasibility and practicality evaluation quadrant"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          <rect x="0" y="0" width="460" height="300" fill="transparent" />
          <motion.line
            x1="80"
            y1="230"
            x2="400"
            y2="230"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="1.2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.4, ease: EXPO_OUT }}
          />
          <motion.line
            x1="80"
            y1="230"
            x2="80"
            y2="42"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="1.2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.4, ease: EXPO_OUT }}
          />
          <line x1="240" y1="42" x2="240" y2="230" stroke="rgba(255,255,255,0.14)" strokeDasharray="4 4" />
          <line x1="80" y1="136" x2="400" y2="136" stroke="rgba(255,255,255,0.14)" strokeDasharray="4 4" />

          <motion.rect
            x="240"
            y="42"
            width="160"
            height="94"
            fill="rgba(196,83,8,0.16)"
            stroke="#C45308"
            strokeWidth="1.2"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={
              prefersReducedMotion
                ? { opacity: 1, scale: 1 }
                : { opacity: [0.85, 1, 0.85], scale: 1 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.35, delay: 0.15, ease: EXPO_OUT }
                : {
                    scale: { duration: 0.35, delay: 0.15, ease: EXPO_OUT },
                    opacity: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
                  }
            }
          />
          <text x="320" y="72" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontFamily="Montserrat, sans-serif" fontWeight="600">
            Viable Launch Zone
          </text>
          <text x="320" y="90" textAnchor="middle" fill="#EFA573" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            Clear Need + Build Fit
          </text>
          <motion.circle
            cx="332"
            cy="112"
            r="5"
            fill="#E15F09"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.3, delay: 0.25, ease: EXPO_OUT }}
          />
          <motion.circle
            cx="332"
            cy="112"
            r="12"
            fill="none"
            stroke="#E15F09"
            strokeOpacity="0.55"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={
              prefersReducedMotion
                ? { scale: 1, opacity: 1 }
                : { scale: [0.7, 1.9], opacity: [0.75, 0] }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.4, delay: 0.3, ease: EXPO_OUT }
                : { duration: 2.2, repeat: Infinity, ease: EXPO_OUT }
            }
          />

          <text x="240" y="252" textAnchor="middle" fill="#B4B4B4" fontSize="10" fontFamily="JetBrains Mono, monospace">
            Technical Practicality &rarr;
          </text>
          <text
            x="48"
            y="136"
            textAnchor="middle"
            fill="#B4B4B4"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
            transform="rotate(-90 48 136)"
          >
            Market Demand &rarr;
          </text>
          <text x="230" y="280" textAnchor="middle" fill="#B4B4B4" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
            Problem Clarity · User Segment · Cost &amp; Risk Check
          </text>
        </motion.svg>
      );

    case 'ip-support':
      return (
        <motion.svg
          viewBox="0 0 460 300"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Intellectual property protection tracks for patent filing, trademark registration, and copyright registration"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          <rect x="0" y="0" width="460" height="300" fill="transparent" />
          {[
            { y: 48, title: 'PATENT FILING', sub: 'Prior-art check · Specification drafting · Filing support' },
            { y: 118, title: 'TRADEMARK REGISTRATION', sub: 'Brand clearance · Class mapping · Registration filing' },
            { y: 188, title: 'COPYRIGHT REGISTRATION', sub: 'Software, docs, and creative work registration filing' },
          ].map((track, idx) => (
            <motion.g
              key={track.title}
              initial={{ x: -16, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.36, delay: idx * 0.08, ease: EXPO_OUT }}
            >
              <motion.rect
                x="52"
                y={track.y}
                width="356"
                height="54"
                fill="#141416"
                stroke="rgba(255,255,255,0.22)"
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { strokeOpacity: [0.22, 0.55, 0.22] }
                }
                transition={{
                  duration: 3.2,
                  repeat: Infinity,
                  delay: idx * 0.9,
                  ease: 'easeInOut',
                }}
              />
              <motion.rect
                x="52"
                y={track.y}
                width="5"
                height="54"
                fill="#C45308"
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { fill: ['#C45308', '#EFA573', '#C45308'] }
                }
                transition={{
                  duration: 3.2,
                  repeat: Infinity,
                  delay: idx * 0.9,
                  ease: 'easeInOut',
                }}
              />
              <text x="74" y={track.y + 22} fill="#FFFFFF" fontSize="11.5" fontFamily="Montserrat, sans-serif" fontWeight="600">
                {track.title}
              </text>
              <text x="74" y={track.y + 40} fill="#B4B4B4" fontSize="10" fontFamily="DM Sans, sans-serif">
                {track.sub}
              </text>
            </motion.g>
          ))}
          <text x="230" y="274" textAnchor="middle" fill="#EFA573" fontSize="10" fontFamily="JetBrains Mono, monospace">
            Filing &amp; registration support · Official review applies
          </text>
        </motion.svg>
      );

    case 'web-dev':
      return (
        <motion.svg
          viewBox="0 0 460 300"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Desktop and mobile responsive web engineering layout wireframe"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          <rect x="0" y="0" width="460" height="300" fill="transparent" />
          <motion.g
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.38, ease: EXPO_OUT }}
          >
            <rect x="44" y="40" width="278" height="196" rx="3" fill="#141416" stroke="rgba(255,255,255,0.3)" />
            <rect x="44" y="40" width="278" height="22" fill="#1E1E22" />
            <rect x="58" y="48" width="42" height="5" fill="#FFFFFF" />
            <rect x="260" y="47" width="48" height="8" fill="#C45308" />
            <rect x="64" y="82" width="128" height="10" fill="#FFFFFF" />
            <rect x="64" y="99" width="104" height="5" fill="#707070" />
            <motion.rect
              x="64"
              y="114"
              width="66"
              height="18"
              fill="#C45308"
              animate={prefersReducedMotion ? undefined : { opacity: [0.82, 1, 0.82] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            />
            <rect x="206" y="78" width="96" height="72" fill="#0B0B0D" stroke="rgba(255,255,255,0.18)" />
            <rect x="64" y="168" width="74" height="48" fill="#0B0B0D" stroke="rgba(255,255,255,0.14)" />
            <rect x="146" y="168" width="74" height="48" fill="#0B0B0D" stroke="rgba(255,255,255,0.14)" />
            <rect x="228" y="168" width="74" height="48" fill="#0B0B0D" stroke="rgba(255,255,255,0.14)" />
          </motion.g>

          {/* Sync trace between desktop & mobile viewports */}
          <motion.line
            x1="322"
            y1="146"
            x2="344"
            y2="146"
            stroke="#E15F09"
            strokeWidth="1.6"
            strokeDasharray="3 3"
            animate={prefersReducedMotion ? undefined : { strokeDashoffset: [0, -12] }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          />

          <motion.g
            initial={{ x: 14, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.12, ease: EXPO_OUT }}
          >
            <rect x="344" y="68" width="72" height="168" rx="6" fill="#18181B" stroke="#E15F09" strokeWidth="1.4" />
            <rect x="356" y="84" width="48" height="6" fill="#FFFFFF" />
            <rect x="356" y="98" width="38" height="4" fill="#707070" />
            <motion.rect
              x="356"
              y="112"
              width="48"
              height="14"
              fill="#C45308"
              animate={prefersReducedMotion ? undefined : { opacity: [0.82, 1, 0.82] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
            />
            <rect x="356" y="138" width="48" height="40" fill="#0B0B0D" stroke="rgba(255,255,255,0.18)" />
            <rect x="356" y="186" width="48" height="32" fill="#0B0B0D" stroke="rgba(255,255,255,0.18)" />
          </motion.g>

          <text x="230" y="274" textAnchor="middle" fill="#B4B4B4" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
            Semantic HTML · Responsive Layout · Enquiry Integration
          </text>
        </motion.svg>
      );

    case 'digital-marketing':
      return (
        <motion.svg
          viewBox="0 0 460 300"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Digital campaign reach and creator tie-up conversion diagram"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          <rect x="0" y="0" width="460" height="300" fill="transparent" />
          <motion.g
            initial={{ y: -8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.34, delay: 0.04, ease: EXPO_OUT }}
          >
            <motion.polygon
              points="84,56 376,56 346,104 114,104"
              fill="#18181B"
              stroke="rgba(255,255,255,0.28)"
              animate={prefersReducedMotion ? undefined : { strokeOpacity: [0.25, 0.65, 0.25] }}
              transition={{ duration: 2.8, repeat: Infinity, delay: 0 }}
            />
            <text x="230" y="84" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontFamily="Montserrat, sans-serif" fontWeight="600">
              Content Creator Tie-Ups &amp; Brand Creative
            </text>
          </motion.g>

          <motion.g
            initial={{ y: -8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.34, delay: 0.12, ease: EXPO_OUT }}
          >
            <motion.polygon
              points="122,120 338,120 310,168 150,168"
              fill="#141416"
              stroke="rgba(255,255,255,0.28)"
              animate={prefersReducedMotion ? undefined : { strokeOpacity: [0.25, 0.7, 0.25] }}
              transition={{ duration: 2.8, repeat: Infinity, delay: 0.7 }}
            />
            <text x="230" y="148" textAnchor="middle" fill="#E8E6E6" fontSize="11.5" fontFamily="Montserrat, sans-serif" fontWeight="600">
              Targeted Social &amp; Digital Campaigns
            </text>
          </motion.g>

          <motion.g
            initial={{ y: -8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.34, delay: 0.2, ease: EXPO_OUT }}
          >
            <motion.polygon
              points="158,184 302,184 282,232 178,232"
              fill="#C45308"
              animate={prefersReducedMotion ? undefined : { opacity: [0.88, 1, 0.88] }}
              transition={{ duration: 2.8, repeat: Infinity, delay: 1.4 }}
            />
            <text x="230" y="212" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontFamily="Montserrat, sans-serif" fontWeight="600">
              Qualified Enquiries
            </text>
          </motion.g>

          <text x="230" y="274" textAnchor="middle" fill="#B4B4B4" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
            Creator Collaborations · Social Assets · Campaign Funnel
          </text>
        </motion.svg>
      );
  }
}
