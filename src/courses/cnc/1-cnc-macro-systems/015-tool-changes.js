export default {
  id: 'cnc-tool-changes',
  slug: 'tool-changes',
  chapter: 'cnc-1',
  order: 14,
  title: 'Tool Changes',
  subtitle: 'T-Word, M06, and the Automatic Tool Changer',
  tags: ['T-word', 'M06', 'ATC', 'tool change', 'H-word', 'D-word', 'G43', 'tool table'],

  semantics: {
    core: [
      { symbol: 'T_', meaning: 'Tool select: loads the specified tool number into the spindle pocket (or stages it in the carousel). On most ATCs, this does NOT physically change the tool — it only stages it.' },
      { symbol: 'M06', meaning: 'Tool change execute: physically executes the staged tool change. The spindle moves to the tool change position (usually Z-axis home), the ATC swaps the tools, and the new tool is clamped in the spindle.' },
      { symbol: 'H_', meaning: 'Tool length offset number: selects which offset register to use with G43/G44. Typically matches the tool number (H1 for T1, H2 for T2, etc.).' },
      { symbol: 'D_', meaning: 'Cutter diameter offset number: selects the radius offset for cutter compensation (G41/G42). Also typically matches tool number.' },
      { symbol: 'G43 H_', meaning: 'Apply tool length offset. The Z-axis position is automatically adjusted by the stored length offset for the specified H register.' },
      { symbol: 'G49', meaning: 'Cancel tool length offset. Returns Z to uncompensated mode. Part of the safe start block.' },
      { symbol: 'M61', meaning: 'Okuma equivalent of M06 (varies by builder). Some machines use M61 or other codes.' },
    ],
    rulesOfThumb: [
      'Always home Z (G91 G28 Z0) before M06. The ATC arm needs Z at the reference position to safely swap tools — commanding M06 at a random Z position can crash the arm.',
      'T_ and M06 are almost always written on separate lines. The T-word stages the next tool during cutting; M06 fires at the end of the operation. This saves time on machines with slow carousels.',
      'Always follow M06 with G43 H[toolnumber] to activate the new tool\'s length offset. Forgetting G43 after a tool change causes a Z-height error — usually a gouge or air cut.',
    ]
  },

  hook: {
    question: 'What actually happens inside the machine between the line "T2 M06" and the first G01 cut with the new tool? And why does the machine move Z all the way up first?',
    realWorldContext:
      'A CNC program with multiple operations — rough, semi-finish, drill, tap — requires different tools. ' +
      'The **Automatic Tool Changer (ATC)** is the robot arm or carousel system that makes this possible without stopping the machine for a human to swap tools. ' +
      'Understanding the exact sequence — stage, retract, swap, clamp, compensate — is essential for writing programs that do not crash the machine or produce out-of-tolerance parts. ' +
      'A missed G43 after a tool change is one of the most common causes of scrap parts in real shops.',
    previewVisualizationId: 'CNCLab',
  },

  intuition: {
    visualizations: [
      {
        id: 'CNCLab',
        props: {
          initialCode:
            '(TOOL CHANGE SEQUENCE)\n' +
            '(Shows the standard two-step: stage + execute)\n' +
            '\n' +
            'G21 G90 G17 G40 G49 G80\n' +
            '\n' +
            '(--- OPERATION 1: FACE MILL ---)\n' +
            'T1 M06              (STAGE T1, EXECUTE CHANGE)\n' +
            'G43 H1              (APPLY T1 LENGTH OFFSET)\n' +
            'S1200 M03\n' +
            'M08\n' +
            'G54\n' +
            'G00 X-10. Y0 Z5.\n' +
            'G01 Z-0.5 F80\n' +
            'G01 X60. F300\n' +
            'G00 Z50.\n' +
            '\n' +
            '(--- OPERATION 2: DRILL ---)\n' +
            'T2                  (STAGE T2 DURING PREVIOUS OPERATION)\n' +
            'M06                 (EXECUTE TOOL CHANGE AT SAFE Z)\n' +
            'G43 H2\n' +
            'S2500 M03\n' +
            'G00 X10. Y10.\n' +
            'G81 Z-20. R3. F100\n' +
            'G00 X30. Y10.\n' +
            'G81 Z-20. R3. F100\n' +
            'G80\n' +
            'G00 Z50.\n' +
            'M09 M05\n' +
            'M30'
        },
        title: 'Two-Step ATC Sequence',
        caption: 'Notice T2 is staged at the start of operation 2 before M06 fires. On machines with long carousel indexing times, staging T2 during the face-mill operation can save several seconds per part.',
      },
      {
        id: 'ScienceNotebook',
        props: {
          lesson: {
            title: 'ATC Motion Sequence',
            cells: [
              {
                type: 'js',
                title: 'ATC Motion Sequence — Z Retract → Swap → Reposition',
                html: `<canvas id="c" width="560" height="280" style="display:block;max-width:100%;border-radius:8px;background:#0f172a"></canvas>`,
                css: `body{margin:0;background:#0f172a;padding:12px;font-family:monospace;display:flex;flex-direction:column;align-items:center}`,
                startCode: `
const c = document.getElementById('c');
const W = c.width, H = c.height;
const ctx = c.getContext('2d');
let frame = 0;
const TOTAL = 240;

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, H);

  const t = frame / TOTAL;
  const phase = t < 0.3 ? 0 : t < 0.6 ? 1 : 2;
  const phaseT = phase === 0 ? t / 0.3 : phase === 1 ? (t - 0.3) / 0.3 : (t - 0.6) / 0.4;

  // Machine body
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(W*0.1, 20, W*0.8, H*0.7);
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 1;
  ctx.strokeRect(W*0.1, 20, W*0.8, H*0.7);

  // Tool carousel
  const carX = W * 0.75, carY = 70;
  ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(carX, carY, 36, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.arc(carX, carY, 26, 0, Math.PI*2); ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i/8)*Math.PI*2 - Math.PI/2;
    ctx.fillStyle = i === 1 ? '#f59e0b' : '#1e3a5f';
    ctx.beginPath(); ctx.arc(carX+Math.cos(a)*28, carY+Math.sin(a)*28, 5, 0, Math.PI*2); ctx.fill();
  }
  ctx.fillStyle = '#94a3b8'; ctx.font = '8px monospace'; ctx.textAlign = 'center';
  ctx.fillText('ATC', carX, carY+3);

  // Spindle column
  const colX = W * 0.38;
  ctx.fillStyle = '#334155'; ctx.fillRect(colX-12, 20, 24, H*0.65);

  // Reference lines
  const zHome = 55, partY = H*0.58, zApproach = partY-38;
  ctx.lineWidth = 0.7; ctx.textAlign = 'left'; ctx.font = '8px monospace';
  ctx.strokeStyle = '#4ade80'; ctx.setLineDash([4,3]);
  ctx.beginPath(); ctx.moveTo(W*0.1, zHome); ctx.lineTo(W*0.9, zHome); ctx.stroke();
  ctx.fillStyle = '#4ade80'; ctx.fillText('Z machine home (G28)', W*0.1+4, zHome-3);
  ctx.strokeStyle = '#38bdf8';
  ctx.beginPath(); ctx.moveTo(W*0.1, zApproach); ctx.lineTo(W*0.7, zApproach); ctx.stroke();
  ctx.fillStyle = '#38bdf8'; ctx.fillText('Z approach (R plane)', W*0.1+4, zApproach-3);
  ctx.setLineDash([]);

  // Part
  ctx.fillStyle = '#94a3b8'; ctx.fillRect(W*0.18, partY, W*0.44, 10);
  ctx.fillStyle = '#64748b'; ctx.font = '8px monospace';
  ctx.fillText('PART', W*0.18+4, partY+8);

  // Spindle Z position
  const cutZ = partY-8;
  let spZ = phase===0 ? cutZ+(zHome-cutZ)*phaseT : phase===1 ? zHome : zHome+(zApproach-zHome)*phaseT;
  ctx.fillStyle = '#64748b'; ctx.fillRect(colX-8, spZ-12, 16, 18);
  ctx.fillStyle = phase===2 ? '#f59e0b' : '#94a3b8'; ctx.fillRect(colX-3, spZ+6, 6, 18);
  ctx.fillStyle = '#ef4444'; ctx.fillRect(colX-3, spZ+23, 6, 4);

  // Phase label
  const phases=['① Z RETRACTING','② TOOL SWAP','③ Z APPROACHING'];
  const phCols=['#fbbf24','#f59e0b','#38bdf8'];
  ctx.fillStyle=phCols[phase]; ctx.font='bold 11px monospace'; ctx.textAlign='center';
  ctx.fillText(phases[phase], W/2, H*0.82);
  ctx.fillStyle='#94a3b8'; ctx.font='9px monospace';
  ctx.fillText('Active: T'+(phase<2?1:2), W/2, H*0.89);

  // Progress bar
  ctx.fillStyle='#1e293b'; ctx.fillRect(W*0.1, H*0.93, W*0.8, 7);
  ctx.fillStyle=phCols[phase]; ctx.fillRect(W*0.1, H*0.93, W*0.8*t, 7);

  frame = (frame+1) % TOTAL;
  requestAnimationFrame(draw);
}
draw();
                `,
              },
            ],
          },
        },
        title: 'ATC Motion Sequence',
        caption: 'Three phases of every tool change: retract Z to machine home, execute the physical swap, then descend to the approach position. If any phase is interrupted — wrong Z on M06, or missing G43 after — the program is unsafe.',
      },
      {
        id: 'GcodeNotebook',
        type: 'GcodeNotebook',
        initialProps: {
          dialect: 'fanuc',
          initialCells: [
            {
              id: 'tc-1',
              label: '1 — T stages the tool; M06 swaps it',
              code:
                '; T__ = rotate carousel to that pocket (staging).\n' +
                '; M06 = execute the physical exchange.\n' +
                '; These are TWO separate steps by design.\n' +
                'G21 G90\n' +
                'T1 M06                    ; swap: bring T1 into spindle\n' +
                'G43 H1                    ; activate T1 length offset\n' +
                'S2000 M03 M08\n' +
                'G0 X0 Y0 Z5\n' +
                'G1 Z-3 F150\n' +
                'G1 X60 F300               ; cutting with T1\n' +
                'T2                        ; stage T2 during the cut (carousel indexes while cutting)\n' +
                'G0 Z5\n' +
                'G91 G28 Z0               ; retract Z to machine home before tool change\n' +
                'G90\n' +
                'M05 M09\n' +
                'T2 M06                    ; now swap T2 into spindle\n' +
                'G43 H2                    ; activate T2 length offset\n' +
                'S3000 M03 M08\n' +
                'G0 X0 Y0 Z5\n' +
                'G1 Z-5 F120\n' +
                'G0 Z50\n' +
                'M05 M09\n' +
                'M30\n',
            },
            {
              id: 'tc-2',
              label: '2 — What happens if you forget G43 after M06',
              code:
                '; After a tool change, the new tool has a different length.\n' +
                '; G43 H_ applies the stored offset so Z depth is correct.\n' +
                '; Without G43, Z coordinates reference the WRONG zero.\n' +
                'G21 G90\n' +
                'T1 M06\n' +
                '; MISSING G43 H1 here!\n' +
                '; If T1 is 50mm shorter than T0 was at calibration,\n' +
                '; all Z depths will be 50mm too shallow (or too deep).\n' +
                '; This is a common source of scrapped parts.\n' +
                '\n' +
                '; CORRECT form:\n' +
                'T1 M06\n' +
                'G43 H1                    ; always apply length comp after every tool change\n' +
                'S2000 M03\n' +
                'G0 X0 Y0 Z5\n' +
                'G1 Z-3 F150\n' +
                'G0 Z50\n' +
                'M05\n' +
                'M30\n',
            },
            {
              id: 'tc-3',
              label: '3 — Two-tool program: face mill then drill',
              code:
                '; Professional two-operation program:\n' +
                '; Op1: T1 face mill. Stage T2 during cut.\n' +
                '; Op2: T2 drill. Stage T3 during drill if needed.\n' +
                'G21 G90\n' +
                'T1 M06\n' +
                'G43 H1\n' +
                'S1800 M03 M08\n' +
                'G0 X0 Y0 Z5\n' +
                'G1 Z-1 F120               ; face pass depth\n' +
                'G1 X100 F400              ; face mill pass\n' +
                'T2                        ; stage drill while face milling\n' +
                'G0 Z5\n' +
                'G91 G28 Z0\n' +
                'G90\n' +
                'M05 M09\n' +
                'T2 M06\n' +
                'G43 H2\n' +
                'S2500 M03 M08\n' +
                'G0 X50 Y50 Z5\n' +
                'G1 Z-15 F200              ; drill hole\n' +
                'G0 Z50\n' +
                'M05 M09\n' +
                'G91 G28 Z0\n' +
                'G90 G28 X0 Y0\n' +
                'M30\n',
            },
          ],
        },
        title: 'Tool Changes — Stage, Swap, Compensate',
        caption: 'Cell 1: T stages while you cut; M06 does the swap; G43 activates the new length. Cell 2: what goes wrong without G43. Cell 3: complete two-tool program with staging optimization.',
      },
    ],
    callouts: [
      {
        type: 'sequencing',
        title: 'Lesson 14 of 31 — Automatic Tool Changes',
        body: 'Single-tool programs are exercises. Real parts need multiple operations with different tools. This lesson covers the complete tool-change protocol every production program requires.',
      },
      {
        type: 'definition',
        title: 'T-word — Tool Selection',
        body: 'T__ rotates the carousel to position that tool pocket in the "ready" position. The tool does NOT enter the spindle yet. This is staging. On machines with slow carousel indexing, staging the next tool during the current cut eliminates carousel wait time at the change.',
      },
      {
        type: 'definition',
        title: 'M06 — Tool Change Execution',
        body: 'M06 fires the physical exchange: the ATC arm pulls the current tool from the spindle, inserts the staged tool, and retracts. The spindle must be stopped (M05) and Z must be at machine home before M06 executes. Many controllers auto-stop the spindle on M06, but always program M05 explicitly.',
      },
      {
        type: 'warning',
        title: 'G43 H_ must follow every tool change',
        body: 'Every tool has a different physical length. G43 H_ loads the length offset for that tool from the offset register, so subsequent Z moves reference the correct workpiece Z=0. Forgetting G43 after M06 means the new tool runs with the wrong Z reference — almost certainly causing scrap or a crash.',
      },
      {
        type: 'warning',
        title: 'Z must be at home before M06',
        body: 'The ATC arm needs physical clearance to reach the spindle. Always program G91 G28 Z0 before M06 to retract Z to machine home. Never trust the controller to auto-retract; explicit Z home is non-negotiable.',
      },
      {
        type: 'insight',
        title: 'H-number convention: H matches T',
        body: 'There is no automatic link between T and H. By convention, shops store T1 length in H1, T2 in H2, etc. Some controllers can auto-apply H on M06, but never assume this on an unfamiliar machine. Always write G43 H_ explicitly.',
      },
    ],
    prose: [
      '**The Two-Step Design**: `T_` and `M06` are always two separate actions by design. `T2` tells the carousel to rotate and stage tool #2 in the ready position — but the tool in the spindle does not change yet. `M06` fires the physical exchange: the spindle moves to the ATC position, the arm swoops in, pulls the current tool, inserts the staged tool, and retracts. On slow carousels, staging the next tool (`T2`) during the previous cut buys time — the carousel can rotate during machining instead of making you wait.',

      '**Why Z Must Retract First**: The ATC arm needs physical clearance to reach the spindle. On most machines, the safe exchange position is Z machine home (or a defined second reference point). When the controller sees M06, it may auto-retract Z to home internally — but best practice is to always explicitly return Z to home in your program before M06. Never rely on the controller to do this silently; explicit code is safe code.',

      '**G43 H_ — Length Compensation Activation**: Every tool is a different length. After a tool change, you must activate the new tool\'s stored length offset so that Z-axis depths are correct relative to the workpiece. `G43 H1` reads the length offset stored in offset register H1 and adds it to all subsequent Z moves. If you forget G43 after M06, the controller goes on using the offset that was active before: the length of the previous tool. If a G49, or the tool-change macro of the machine, has cancelled it, there is no offset at all. Both are wrong for the new tool, and either can crash.',

      '**H-number and T-number**: There is no automatic link between T and H in the G-code standard — you must explicitly specify `G43 H[number]`. Convention is H matches T (T1 → G43 H1, T2 → G43 H2), and most shops follow this. Some controllers have a parameter to auto-apply H on M06, but never assume this on an unfamiliar machine.',

      '**The Standard Change Block**: The industry-standard tool change sequence is:\n```\nT2 M06          (stage and execute)\nG43 H2          (activate length offset)\nS2000 M03       (start spindle)\nM08             (coolant on)\n```\nThese four lines must appear in this order. The spindle should not be started until after G43 is applied.',
    ],
  },

  math: {
    prose: [
      'Tool length compensation adjusts the Z-axis zero point:',
      '$Z_{\\text{compensated}} = Z_{\\text{programmed}} + H_{\\text{offset}}$',
      'If the tool in H1 has an offset of 75.342 mm (distance from gauge line to tip), and you command `G01 Z-5.`, the machine actually moves to:',
      '$Z_{\\text{machine}} = -5.000 + (-75.342) = -80.342 \\text{ mm}$',
      '(The H offset is negative because longer tools reach further into negative Z.)',
      'When you run a different tool (H2 = 82.015 mm), the same `G01 Z-5.` becomes:',
      '$Z_{\\text{machine}} = -5.000 + (-82.015) = -87.015 \\text{ mm}$',
      'The programmed depth stays the same. Only the machine position changes to put the tip at the right place.',
    ],
  },

  rigor: {
    prose: [
      '**M06 behavior is builder-specific**: On Fanuc, M06 executes the staged tool change immediately. On some builders, M06 auto-homes Z before swapping; on others, you must home Z manually first. Always read the machine\'s operation manual for exact M06 behavior before running on a new machine.',

      '**Manual tool changers**: Not all CNC machines have ATCs. On a manual tool change (MTC) machine, M06 generates a program stop — the spindle halts, an alarm or light prompts the operator, and the machine waits until the operator manually changes the tool and presses cycle start. G43 is still needed after a manual change.',

      '**Tool life management and T-offset relationships**: Modern controllers track tool life (edge wear, cutting time, hole count) and can automatically substitute a sister tool when the primary wears out. In these setups, T and H may diverge — the controller maps T2 to H12 (the sister tool\'s offset). This is a shop-level configuration, not a G-code feature.',

      '**Spindle orientation for ATC**: Many ATCs require the spindle to be at a specific angular orientation (usually 0°) before the arm engages, so the tool\'s key groove aligns with the arm\'s key slot. The controller handles this internally when M06 is commanded. On some machines, M19 (spindle orient) must be explicitly called before M06.',
    ],
  },

  examples: [
    {
      id: 'ex-tool-change-standard',
      title: 'Three-Operation Program with Correct Tool Changes',
      problem: 'Write the tool change header for a program using T1 (face mill), T2 (drill), and T3 (tap) — showing the staging optimization.',
      steps: [
        { expression: 'T1 M06', annotation: 'First tool change: stage and execute T1. No previous tool to pre-stage yet.' },
        { expression: 'G43 H1 / S1200 M03 / M08 / ... face mill cut ...', annotation: 'Full operation 1.' },
        { expression: 'T2  (stage BEFORE M06)', annotation: 'Pre-stage T2 during face mill cut. Carousel rotates while the spindle is still cutting.' },
        { expression: 'G00 Z50. / M05 M09 / T2 M06', annotation: 'Safe retract, spindle stop, then execute the tool change. M06 fires at safe Z.' },
        { expression: 'G43 H2 / S2500 M03 / M08 / ... drill ...', annotation: 'Operation 2 begins with correct length offset.' },
        { expression: 'T3 / ... (at end of drill op) ... / M06 / G43 H3', annotation: 'Same pattern: stage T3 early, fire M06 at safe Z, activate G43 H3.' },
      ],
      conclusion: 'Pre-staging saves carousel rotation time. The tool change itself (M06 execution) is the same cost — but the carousel can spin during cutting instead of during cycle stop.',
    },
  ],

  quiz: [
    {
      id: 'cnc-tool-changes-quiz-1',
      type: 'choice',
      text: 'What does T2 alone do on a machine with an arm changer?',
      options: [
        'It swaps tool 2 into the spindle',
        'It uses the length of tool 2',
        'It measures tool 2',
        'It brings tool 2 to the waiting position; the spindle keeps its tool',
      ],
      answer: 'It brings tool 2 to the waiting position; the spindle keeps its tool',
      hints: ['One code chooses, another one swaps.'],
      explanation: 'Finding a tool in the magazine takes time. If you call T2 while T1 is still cutting, T2 is ready when M06 comes.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-tool-changes-quiz-2',
      type: 'choice',
      text: 'Which code does the actual swap?',
      options: [
        'T06',
        'G43',
        'M06',
        'M05',
      ],
      answer: 'M06',
      hints: ['It is an M-code.'],
      explanation: 'M06 exchanges the tool in the spindle for the one that T has made ready.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-tool-changes-quiz-3',
      type: 'choice',
      text: 'Which line has to come after T3 M06, before the first Z move?',
      options: [
        'G49 H3',
        'G43 H3',
        'G54 T3',
        'M03 H3',
      ],
      answer: 'G43 H3',
      hints: ['The new tool has another length.'],
      explanation: 'It switches to the length of the new tool. Without it the controller goes on with the old length, or with none.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-tool-changes-quiz-4',
      type: 'choice',
      text: 'Why does Z go home before M06?',
      options: [
        'The changer arm needs the spindle at one exact height, and room to swing',
        'The spindle has to cool down',
        'The program counter starts again there',
        'To measure the tool length',
      ],
      answer: 'The changer arm needs the spindle at one exact height, and room to swing',
      hints: ['The arm cannot look for the tool.'],
      explanation: 'The arm grips at a fixed height. Many machines go there by themselves in M06, but if yours does not, the arm swings into the tool or the part.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-tool-changes-quiz-5',
      type: 'choice',
      text: 'T1 cuts for two minutes, then T2 is needed. Where do you write T2 to save time?',
      options: [
        'In the block before G43',
        'After M06',
        'At the end of the program',
        'Right after the change to T1',
      ],
      answer: 'Right after the change to T1',
      hints: ['When does it not matter that the magazine needs time?'],
      explanation: 'Then the magazine turns while T1 cuts, and nobody waits for it. At M06 only the swap is left to do.',
      reviewSection: 'rigor',
    },
  ],

  mentalModel: [
    'T_ = stage (pre-position carousel). M06 = execute swap.',
    'Always G43 H_ immediately after M06 — never skip it.',
    'Home Z explicitly before M06. Never rely on the controller to do it silently.',
    'Pre-stage the next tool (T_) during the current cut to save cycle time.',
    'Standard sequence: T_ M06 → G43 H_ → S_ M03 → M08.',
    'H-number convention: matches T-number. T1 → G43 H1.',
  ],
}
