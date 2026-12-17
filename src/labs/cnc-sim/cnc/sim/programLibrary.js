// The built-in example programs, by machine type.

// ─── PROGRAM LIBRARY ────────────────────────────────────────────────────────
export const PROG_LIB = {
  mill: [
    {
      id: "O0001",
      name: "Square Pocket",
      desc: "G01 linear, G43 TLO, 3-axis",
      code: `O0001 (SQUARE POCKET)
G21 G90 G17 G40 G49 G80
T1 M06
G43 H1
S1500 M03
M08
G00 X0 Y0 Z5.
G01 Z-2. F100
G01 X50. F200
G01 Y50.
G01 X0.
G01 Y0.
G00 Z50.
M09 M05 M30`,
    },
    {
      id: "O0002",
      name: "Bolt Circle — WHILE",
      desc: "#vars WHILE DO SIN COS, 8 holes Ø80",
      code: `O0002 (BOLT CIRCLE)
G21 G90 G17 G40 G49 G80
T2 M06 G43 H2
S2000 M03 M08
#100 = 0
#101 = 8
#102 = 40.
WHILE [#100 LT #101] DO1
  N100 #103 = #100 * 360. / #101
  #104 = #102 * COS[#103]
  #105 = #102 * SIN[#103]
  G00 X#104 Y#105
  G81 Z-10. R3. F80
  #100 = #100 + 1
END1
G80
G00 Z50.
M05 M30`,
    },
    {
      id: "O0003",
      name: "Circular Pocket",
      desc: "G02 spiral arc pocket",
      code: `O0003 (CIRCULAR POCKET)
G21 G90 G17
T1 M06 G43 H1
S1800 M03 M08
G00 X0 Y0 Z5.
G01 Z-3. F80
G01 X15. F150
G02 I-15. J0. F200
G01 X25.
G02 I-25. J0. F200
G00 Z50.
M09 M05 M30`,
    },
    {
      id: "O0004",
      name: "Subroutine Demo",
      desc: "M98/M99 drill sub at 4 corners",
      code: `O0004 (SUBROUTINE DEMO)
G21 G90
T2 M06 G43 H2
S2000 M03
G00 X10. Y10.
M98 P9001
G00 X60. Y10.
M98 P9001
G00 X60. Y60.
M98 P9001
G00 X10. Y60.
M98 P9001
G00 Z50. M05 M30
N9001 (DRILL SUB)
G00 Z5.
G01 Z-10. F60
G00 Z5.
M99`,
    },
    {
      id: "O0005",
      name: "5-Axis Tilted Wall",
      desc: "B-axis tilt 30°, side-wall milling pass",
      code: `O0005 (5-AXIS TILTED WALL)
(--- TOOL 1: 10mm END MILL ---)
G21 G90 G17 G40 G49
T1 M06
G43 H1
S3000 M03
M08
(--- RAPID TO HOME CLEARANCE ---)
G28 G91 Z0.
G90
(--- TILT B-AXIS TO 30 DEG ---)
G00 B30.
G00 X-30. Y0.
G00 Z10.
(--- PLUNGE AND SIDE-WALL PASS ---)
G01 Z-5. F100
G01 X-30. Y-40. F200
G01 X30. Y-40.
G01 X30. Y0.
G00 Z10.
(--- SECOND DEPTH PASS ---)
G01 Z-12. F100
G01 X-30. F200
G01 Y40.
G01 X30.
G00 Z10.
(--- RETURN B TO 0, GO HOME ---)
G00 B0.
G28 G91 Z0.
G90
M09 M05 M30`,
    },
  ],
  lathe: [
    {
      id: "O1001",
      name: "OD Turning",
      desc: "Roughing + finish, G96 CSS, facing",
      code: `O1001 (OD TURNING)
G21 G90 G18 G40
T0303 (OD TURNING INSERT)
G96 S200 M03
G50 S3000
M08
G00 X85. Z2.
N10 G01 X80. Z0. F0.3 (FACE)
N20 G01 Z-100. F0.2 (ROUGH OD)
G01 X85.
G00 X85. Z2.
N30 G01 X76. Z0. F0.1 (FINISH FACE)
G01 Z-100. F0.15
G01 X85.
G00 X100. Z50.
M09 M05 M30`,
    },
    {
      id: "O1002",
      name: "Taper + Shoulder",
      desc: "Face, OD taper, shoulder, undercut",
      code: `O1002 (TAPER AND SHOULDER)
G21 G90 G18 G40
T0404 (FACING INSERT)
G96 S180 M03
G50 S4000
M08
G00 X85. Z0.5
N10 G01 X-1. F0.2 (FACE TO CENTER)
G00 X85. Z2.
N20 G01 X0. Z0. F0.3
G01 X40. Z-30. F0.15 (TAPER)
G01 Z-60. F0.15 (SHOULDER)
G01 X85.
G00 Z50.
M09 M05 M30`,
    },
    {
      id: "O1003",
      name: "OD Groove + Part-Off",
      desc: "Multiple grooves then parting",
      code: `O1003 (GROOVE AND PART)
G21 G90 G18 G40
T0505 (3mm GROOVING)
G97 S800 M03
M08
G00 X82. Z-50.
N10 G01 X60. F0.05
G04 P500
G01 X82. F0.1
G00 Z-55.
N20 G01 X60. F0.05
G04 P500
G01 X82. F0.1
G00 X82. Z-90.
N30 G01 X-1. F0.05 (PART OFF)
G00 X100. Z100.
M09 M05 M30`,
    },
    {
      id: "O1004",
      name: "Threading G76",
      desc: "M40×1.5 two-pass threading cycle",
      code: `O1004 (THREADING M40x1.5)
G21 G90 G18 G40
T0606 (THREADING TOOL)
G97 S600 M03
M08
G00 X45. Z5.
N10 G76 P010060 Q0.1 R0.05
G76 X38.05 Z-40. P0.974 Q0.3 F1.5
G00 X100. Z100.
M09 M05 M30`,
    },
    {
      id: "O1005",
      name: "Live Tool Cross-Drill",
      desc: "C-axis index + live tool drilling",
      code: `O1005 (LIVE TOOL CROSS DRILL)
G21 G90 G18 G40
T0303 G97 S800 M03 (OD ROUGH)
M08
G00 X85. Z2.
G01 Z-60. F0.2
G01 X85. G00 Z50.
M05
(LIVE TOOL SECTION)
T0606 (LIVE DRILL 8mm)
G97 S2500 M13 (LIVE TOOL CW + COOLANT)
G00 Z-30. X85.
M19 (SPINDLE ORIENT)
C0.
G01 X50. F60. (RADIAL DRILL)
G00 X85.
C180.
G01 X50. F60.
G00 X85.
C90.
G01 X50. F60.
G00 X100. Z100.
M05 M09 M30`,
    },
  ],
  millturn: [
    {
      id: "O2001",
      name: "Mill-Turn Combo",
      desc: "OD turn + B-axis mill feature",
      code: `O2001 (MILL-TURN)
G21 G90 G18 G40
T0303 G96 S200 M03 M08
G00 X85. Z2.
G01 Z-80. F0.2
G01 X85. G00 Z50. M05
(B-AXIS MILL FEATURE)
G90 G17
B0. (B TO 0)
T0606 (LIVE EM)
G97 S3000 M13
G00 X0 Y0 Z-20.
G01 Z-25. F80
G01 X30. F200
G01 Y30.
G01 X0. Y0.
G00 Z50.
M05 M09 M30`,
    },
  ],

  fanuc_lathe_multich: [
    {
      id: "O3001",
      name: "Twin Turret Sync",
      desc: "Two tagged channels with sync waits",
      code: `O3001 (2-CHANNEL SYNC DEMO)
$1 T0101
$1 G21 G90 G18
$1 G97 S1800 M03
$1 G00 X40. Z2.
$1 G01 Z-25. F0.2
$1 M200 P1
$1 G01 X28. F0.15
$1 G00 X60. Z60.
$1 M30
$2 T0202
$2 G21 G90 G18
$2 G97 S1500 M03
$2 G00 X60. Z2.
$2 G01 X42. Z-10. F0.18
$2 M200 P1
$2 G01 Z-35. F0.12
$2 G00 X80. Z60.
$2 M30`,
    },
  ],
  fanuc_lathe_3turret: [
    {
      id: "O3101",
      name: "3 Turret Global Sync",
      desc: "Three channels meeting at a common sync point",
      code: `O3101 (3-TURRET SYNC DEMO)
$1 T0101
$1 G21 G90 G18
$1 G97 S1600 M03
$1 G00 X45. Z2.
$1 G01 Z-18. F0.2
$1 M300 P7
$1 G00 X70. Z70.
$1 M30
$2 T0202
$2 G21 G90 G18
$2 G97 S1400 M03
$2 G00 X55. Z0.
$2 G01 X35. Z-12. F0.18
$2 M300 P7
$2 G00 X80. Z70.
$2 M30
$3 T0303
$3 G21 G90 G18
$3 G97 S1200 M03
$3 G00 X30. Z10.
$3 G01 Z-30. F0.16
$3 M300 P7
$3 G00 X65. Z80.
$3 M30`,
    },
  ],

  // ── Siemens 840D programs ──────────────────────────────────────────────────
  siemens_mill: [
    {
      id: "P1",
      name: "Square Pocket",
      desc: "Siemens 840D — G01 linear",
      code: `;SQUARE POCKET - Siemens 840D
G71 G90 G17 G40 G49
T1 D1 M6
S1500 M3
M8
G0 X0 Y0 Z5.
G1 Z-2. F100
G1 X50. F200
G1 Y50.
G1 X0.
G1 Y0.
G0 Z50.
M9 M5 M30`,
    },
    {
      id: "P2",
      name: "Bolt Circle — R-vars",
      desc: "Siemens R-vars WHILE loop, 8 holes Ø80",
      code: `;BOLT CIRCLE - Siemens 840D
G71 G90 G17 G40
T2 D1 M6
S2000 M3 M8
R100=0
R101=8
R102=40.
WHILE R100<R101
  R103=R100*360./R101
  R104=R102*COS(R103)
  R105=R102*SIN(R103)
  G0 X=R104 Y=R105
  G81 Z=-10. DP=-10. RTP=3. F80
  R100=R100+1
ENDWHILE
G80
G0 Z50.
M5 M30`,
    },
  ],
  siemens_lathe: [
    {
      id: "P10",
      name: "OD Turning",
      desc: "Siemens 840D — G96 CSS, roughing",
      code: `;OD TURNING - Siemens 840D
G71 G90 G18 G40
T1 D1
G96 S200 M3
M8
G0 X85. Z2.
G1 X80. Z0. F0.3
G1 Z-100. F0.2
G1 X85.
G0 X100. Z50.
M9 M5 M30`,
    },
  ],
  siemens_840d_sync: [
    {
      id: "P20",
      name: "2 Channel Sync",
      desc: "Two Siemens channels with buffer wait",
      code: `CHAN1:
G71 G90 G17
T1 D1 M6
S2400 M3
G0 X0 Y0 Z10.
G1 Z-6. F120
WBUF
G1 X40. F260
G0 Z30.
M30
CHAN2:
G71 G90 G17
T2 D1 M6
S1800 M3
G0 X10 Y40 Z10.
G1 Z-4. F110
WBUF
G1 Y0. F220
G0 Z25.
M30`,
    },
  ],

  // ── Okuma OSP programs (VC variables) ─────────────────────────────────────
  okuma_mill: [
    {
      id: "O0001",
      name: "Square Pocket",
      desc: "Okuma OSP — standard G-code",
      code: `O0001 (SQUARE POCKET - OKUMA)
G21 G90 G17 G40 G49 G80
T1 M6
G43 H1
S1500 M3
M8
G0 X0 Y0 Z5.
G1 Z-2. F100
G1 X50. F200
G1 Y50.
G1 X0.
G1 Y0.
G0 Z50.
M9 M5 M30`,
    },
    {
      id: "O0002",
      name: "Bolt Circle — VC vars",
      desc: "Okuma VC variable loop, 8 holes Ø80",
      code: `O0002 (BOLT CIRCLE - OKUMA OSP)
G21 G90 G17 G40 G49 G80
T2 M6 G43 H2
S2000 M3 M8
VC100=0
VC101=8
VC102=40.
WHILE [VC100 LT VC101] DO1
  VC103=VC100*360./VC101
  VC104=VC102*COS[VC103]
  VC105=VC102*SIN[VC103]
  G0 X[VC104] Y[VC105]
  G81 Z-10. R3. F80
  VC100=VC100+1
END1
G80
G0 Z50.
M5 M30`,
    },
  ],
  okuma_lathe: [
    {
      id: "O1001",
      name: "OD Turning",
      desc: "Okuma OSP — G96 CSS turning",
      code: `O1001 (OD TURNING - OKUMA)
G21 G90 G18 G40
T0303
G96 S200 M3
G50 S3000
M8
G0 X85. Z2.
G1 X80. Z0. F0.3
G1 Z-100. F0.2
G1 X85.
G0 X100. Z50.
M9 M5 M30`,
    },
  ],
  okuma_multitask: [
    {
      id: "O1201",
      name: "Dual Channel Wait",
      desc: "Two Okuma channels with wait M-codes",
      code: `$1 O1201
$1 G21 G90 G18
$1 T0101
$1 G97 S1600 M03
$1 G00 X48. Z2.
$1 G01 Z-20. F0.2
$1 M200 P4
$1 G01 X32. F0.15
$1 G00 X80. Z80.
$1 M30
$2 O1201
$2 G21 G90 G18
$2 T0202
$2 G97 S1500 M03
$2 G00 X70. Z0.
$2 G01 X44. Z-12. F0.18
$2 M200 P4
$2 G01 Z-38. F0.12
$2 G00 X90. Z80.
$2 M30`,
    },
  ],

  // ── HAAS programs (Fanuc-compatible, slight differences) ──────────────────
  haas_mill: [
    {
      id: "O0001",
      name: "Square Pocket",
      desc: "HAAS Fanuc-compat macro B",
      code: `O0001 (SQUARE POCKET - HAAS)
G21 G90 G17 G40 G49 G80
T1 M6
G43 H1
S1500 M3
M8
G0 X0. Y0. Z5.
G1 Z-2. F100.
G1 X50. F200.
G1 Y50.
G1 X0.
G1 Y0.
G0 Z50.
M9 M5 M30`,
    },
    {
      id: "O0002",
      name: "Bolt Circle — Macro B",
      desc: "HAAS #vars WHILE/DO/END, 8 holes",
      code: `O0002 (BOLT CIRCLE - HAAS)
G21 G90 G17 G40 G49 G80
T2 M6 G43 H2
S2000 M3 M8
#100 = 0.
#101 = 8.
#102 = 40.
WHILE [#100 LT #101] DO1
#103 = #100 * 360. / #101
#104 = #102 * COS[#103]
#105 = #102 * SIN[#103]
G0 X#104 Y#105
G81 Z-10. R3. F80.
#100 = #100 + 1.
END1
G80
G0 Z50.
M9 M5 M30`,
    },
    {
      id: "O9000",
      name: "4-Part Tombstone (B-Axis)",
      desc: "G54-G57 corners, B0 top + B-90 side, macro sub",
      code: `O9000 (4-PART TOMBSTONE - B-AXIS 2-FACE DRILL)
(---------------------------------------------------)
( HAAS UMC / FANUC 5-AXIS                          )
( 4 PARTS AT CORNERS OF TABLE - G54 THRU G57       )
( FACE 1 : B0.   C0.  TOP FACE   - DRILL X0 Y0     )
( FACE 2 : B-90. C0.  SIDE FACE  - DRILL X0 Y0     )
(---------------------------------------------------)
( PART LAYOUT (set WCS offsets to match):           )
(   G54  X+80  Y+80  Z0   front-right corner        )
(   G55  X-80  Y+80  Z0   front-left  corner        )
(   G56  X-80  Y-80  Z0   rear-left   corner        )
(   G57  X+80  Y-80  Z0   rear-right  corner        )
(---------------------------------------------------)
( SUBROUTINE O9100 : drills one hole per WCS        )
(   A-argument = WCS number  54/55/56/57            )
(---------------------------------------------------)
G21 G90 G40 G49 G80
(--- TOOL 1: 12mm CARBIDE DRILL ---)
T1 M6
G43 H1
S2200 M3
M8
(=== SET WORK OFFSETS VIA G10 (edit as needed) ===)
G10 L2 P1 X80. Y80. Z0.
G10 L2 P2 X-80. Y80. Z0.
G10 L2 P3 X-80. Y-80. Z0.
G10 L2 P4 X80. Y-80. Z0.
(=== FACE 1 : B0 TOP FACE ===)
G00 B0. C0.
G91 G28 Z0.
G90
G65 P9100 A54.
G65 P9100 A55.
G65 P9100 A56.
G65 P9100 A57.
(=== FACE 2 : B-90 SIDE FACE ===)
G00 B-90. C0.
G91 G28 Z0.
G90
G65 P9100 A54.
G65 P9100 A55.
G65 P9100 A56.
G65 P9100 A57.
(=== RETURN HOME ===)
G00 B0. C0.
G91 G28 Z0.
G90
M9 M5
M30
O9100 (DRILL SUB - #1 = WCS CODE 54/55/56/57)
(Select work offset from A-argument)
IF [#1 EQ 54] G54
IF [#1 EQ 55] G55
IF [#1 EQ 56] G56
IF [#1 EQ 57] G57
G00 X0. Y0.
G00 Z5.
G81 X0. Y0. Z-20. R3. F120.
G80
G00 Z50.
M99`,
    },
  ],
};

// ── Helper: pick the right program set for the active machine definition ─────
export function getProgLib(machDef) {
  if (!machDef) return PROG_LIB.mill;
  if (machDef.id && PROG_LIB[machDef.id]) return PROG_LIB[machDef.id];
  const dialect = machDef.dialect || "fanuc";
  const cls = machDef.class || "mill";
  const isLathe = cls === "lathe" || cls === "millturn" || cls === "swiss";

  // Check dialect-specific library first
  const dialectKey = `${dialect}_${isLathe ? "lathe" : "mill"}`;
  if (PROG_LIB[dialectKey]) return PROG_LIB[dialectKey];

  // Fanuc/generic fallback by machine class
  if (cls === "millturn") return PROG_LIB.millturn;
  if (isLathe) return PROG_LIB.lathe;
  return PROG_LIB.mill;
}
