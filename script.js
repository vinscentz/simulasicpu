    /*
      CPU Simulator Lab
      -----------------
      Alur utama program:
      1. Teks assembly diubah menjadi daftar instruksi oleh parseProgram().
      2. stepPhase() menjalankan satu tahap: Fetch, Decode, Execute, Writeback.
      3. Hasil Execute disimpan sementara sebagai pendingResult.
      4. Pada Writeback, hasil benar-benar ditulis ke register/memori/PC.
      5. renderAll() menggambar ulang keadaan CPU ke halaman.
    */

    const PRESETS = {
      add: {
        name: "Penjumlahan & Memori",
        code: `; Contoh 1: penjumlahan dan penyimpanan ke memori
MOV R1, #15      ; R1 = 15
MOV R2, #27      ; R2 = 27
ADD R1, R2       ; R1 = R1 + R2 = 42
STORE [20], R1   ; simpan hasil ke memori alamat 20
LOAD R3, [20]    ; ambil kembali hasil ke R3
OUT R3           ; tampilkan output
HALT`
      },
      multiply: {
        name: "Perkalian dengan Loop",
        code: `; Contoh 2: menghitung 6 x 7 dengan penjumlahan berulang
MOV R1, #0       ; R1 = hasil
MOV R2, #6       ; R2 = penghitung loop
MOV R3, #7       ; R3 = nilai yang ditambahkan
LOOP: ADD R1, R3 ; hasil = hasil + 7
DEC R2           ; penghitung berkurang satu
JNZ LOOP         ; ulangi jika penghitung belum nol
STORE [21], R1   ; simpan hasil 42
OUT R1
HALT`
      },
      fibonacci: {
        name: "Deret Fibonacci",
        code: `; Contoh 3: Fibonacci dengan register
MOV R1, #0       ; bilangan pertama
MOV R2, #1       ; bilangan kedua
MOV R3, #6       ; jumlah pengulangan
LOOP: MOV R4, R1 ; simpan bilangan pertama
ADD R4, R2       ; R4 = R1 + R2
MOV R1, R2       ; geser bilangan pertama
MOV R2, R4       ; bilangan kedua menjadi hasil baru
DEC R3
JNZ LOOP
STORE [22], R2   ; hasil akhir = 13
OUT R2
HALT`
      },
      maximum: {
        name: "Mencari Nilai Maksimum",
        code: `; Contoh 4: cari nilai terbesar dari memori 20-23
; Data awal: [20]=15, [21]=42, [22]=8, [23]=27
LOAD R1, [20]    ; anggap nilai pertama paling besar
LOAD R2, [21]
CMP R2, R1
JLE CEK22        ; jika R2 <= R1, lewati penggantian
MOV R1, R2
CEK22: LOAD R2, [22]
CMP R2, R1
JLE CEK23
MOV R1, R2
CEK23: LOAD R2, [23]
CMP R2, R1
JLE SELESAI
MOV R1, R2
SELESAI: STORE [24], R1
OUT R1           ; output = 42
HALT`
      }
    };

    const OPCODES = {
      NOP: 0, MOV: 1, ADD: 2, SUB: 3, AND: 4, OR: 5, XOR: 6,
      INC: 7, DEC: 8, LOAD: 9, STORE: 10, CMP: 11, JMP: 12,
      JZ: 13, JNZ: 14, OUT: 15, HALT: 15,
      JE: 13, JNE: 14, JG: 12, JGE: 12, JL: 12, JLE: 12
    };

    const SIGNAL_NAMES = ["MemRead", "MemWrite", "RegWrite", "ALUSrc", "Branch", "Halt"];

    const el = (id) => document.getElementById(id);
    const elements = {
      preset: el("presetSelect"),
      editor: el("codeEditor"),
      assemble: el("assembleBtn"),
      step: el("stepBtn"),
      run: el("runBtn"),
      reset: el("resetBtn"),
      speed: el("speedRange"),
      speedLabel: el("speedLabel"),
      presentation: el("presentationBtn"),
      status: el("statusBadge"),
      phaseBadge: el("phaseBadge"),
      programBadge: el("programBadge"),
      error: el("errorBox"),
      programList: el("programList"),
      registerGrid: el("registerGrid"),
      memoryGrid: el("memoryGrid"),
      logList: el("logList"),
      signalGrid: el("signalGrid"),
      cycle: el("cycleValue"),
      instructionCount: el("instructionValue"),
      pcMetric: el("pcMetric"),
      output: el("outputValue"),
      pc: el("pcValue"),
      instructionAtPc: el("instructionAtPc"),
      ir: el("irValue"),
      control: el("controlValue"),
      alu: el("aluValue"),
      mar: el("marValue"),
      mdr: el("mdrValue"),
      memoryAccess: el("memoryAccessValue"),
      theme: el("themeBtn"),
      toolbarStatus: el("toolbarStatus"),
      previewPc: el("previewPc"),
      previewOutput: el("previewOutput"),
      simProgressText: el("simProgressText"),
      simProgressFill: el("simProgressFill"),
      lineNumbers: el("lineNumbers"),
      memorySearch: el("memorySearch"),
      memoryGo: el("memoryGo"),
      memoryShowAll: el("memoryShowAll"),
      progressSquares: el("progressSquares"),
      flowLayer: el("flowLayer"),
      flowCaption: el("flowCaption"),
      back: el("backBtn"),
      tour: el("tourBtn"),
      sound: el("soundBtn"),
      syntax: el("syntaxLayer"),
      metricsChart: el("metricsChart"),
      quizList: el("quizList"),
      quizResult: el("quizResult"),
      tourOverlay: el("tourOverlay"),
      tourStep: el("tourStep"),
      tourTitle: el("tourTitle"),
      tourText: el("tourText"),
      tourNext: el("tourNext"),
      tourClose: el("tourClose"),
      confetti: el("confettiCanvas"),
      learnProgressText: el("learnProgressText"),
      learnProgressFill: el("learnProgressFill"),
      metricCycles: el("metricCycles"),
      metricInstructions: el("metricInstructions"),
      metricAlu: el("metricAlu"),
      metricOutputs: el("metricOutputs"),
      metricReads: el("metricReads"),
      metricWrites: el("metricWrites"),
      metricBranchesTaken: el("metricBranchesTaken"),
      metricBranchesSkipped: el("metricBranchesSkipped"),
      decodedOpcode: el("decodedOpcode"),
      decodedDest: el("decodedDest"),
      decodedSource: el("decodedSource"),
      decodedImmediate: el("decodedImmediate"),
      explanationTitle: el("explanationTitle"),
      explanationText: el("explanationText"),
      presenterText: el("presenterText")
    };

    function initialMemory() {
      const memory = new Array(256).fill(0);
      memory[20] = 15;
      memory[21] = 42;
      memory[22] = 8;
      memory[23] = 27;
      return memory;
    }

    const state = {
      program: [],
      labels: {},
      registers: new Array(8).fill(0),
      memory: initialMemory(),
      pc: 0,
      current: null,
      phase: "ready", // ready, fetch, decode, execute, writeback, halted
      nextPhase: "fetch",
      cycle: 0,
      completed: 0,
      flags: { Z: 0, N: 0, C: 0 },
      pending: null,
      output: null,
      mar: null,
      mdr: null,
      metrics: {
        aluOps: 0,
        memoryReads: 0,
        memoryWrites: 0,
        branchesTaken: 0,
        branchesSkipped: 0,
        outputs: 0
      },
      halted: false,
      running: false,
      timer: null,
      needsAssemble: false,
      activeComponents: [],
      flowRoutes: [],
      flowCaption: "Paket data akan bergerak mengikuti jalur yang aktif pada setiap tahap instruksi.",
      breakpoints: new Set(),
      history: [],
      soundEnabled: false,
      audioContext: null,
      breakpointPauseAddress: null,
      activeArrows: [],
      changedRegister: null,
      changedMemory: null,
      accessedMemory: null,
      signals: {},
      log: []
    };

    // Mengubah angka menjadi format 8-bit, misalnya 42 -> 00101010.
    function toBinary(value) {
      return (value & 255).toString(2).padStart(8, "0");
    }

    function toHex(value, width = 2) {
      return "0x" + (value >>> 0).toString(16).toUpperCase().padStart(width, "0");
    }

    function isRegister(text) {
      return /^R[0-7]$/i.test(String(text).trim());
    }

    function registerIndex(text) {
      if (!isRegister(text)) throw new Error(`Register tidak valid: ${text}. Gunakan R0 sampai R7.`);
      return Number(String(text).trim().slice(1));
    }

    function parseNumber(text) {
      const clean = String(text).trim().replace(/^#/, "");
      const value = /^0x/i.test(clean) ? parseInt(clean, 16) : Number(clean);
      if (!Number.isFinite(value)) throw new Error(`Nilai tidak valid: ${text}`);
      return value;
    }

    function parseMemoryAddress(text) {
      const match = String(text).trim().match(/^\[(\d+)\]$/);
      if (!match) throw new Error(`Alamat memori harus ditulis seperti [20], bukan ${text}.`);
      const address = Number(match[1]);
      if (address < 0 || address > 255) throw new Error(`Alamat memori ${address} di luar rentang 0-255.`);
      return address;
    }

    // Membuat kode mesin sederhana 16-bit untuk ditampilkan di memori instruksi.
    function encodeInstruction(instruction, labels) {
      const opcode = OPCODES[instruction.opcode] || 0;
      let dest = 0;
      let source = 0;
      let immediate = 0;
      const [a, b, c] = instruction.operands;

      if (isRegister(a)) dest = registerIndex(a);
      if (instruction.opcode === "STORE" && isRegister(b)) dest = registerIndex(b);
      if (isRegister(b)) source = registerIndex(b);
      if (isRegister(c)) source = registerIndex(c);

      const immediateOperand = [a, b, c].find((item) =>
        item && (/^#/.test(item) || /^\[\d+\]$/.test(item) || labels[String(item).toUpperCase()] !== undefined)
      );
      if (immediateOperand) {
        if (/^\[\d+\]$/.test(immediateOperand)) immediate = parseMemoryAddress(immediateOperand);
        else if (labels[String(immediateOperand).toUpperCase()] !== undefined) {
          immediate = labels[String(immediateOperand).toUpperCase()];
        } else immediate = parseNumber(immediateOperand);
      }

      return ((opcode & 15) << 12) | ((dest & 7) << 9) | ((source & 7) << 6) | (immediate & 63) | ((immediate & 192) << 3);
    }

    function validateInstruction(instruction, labels) {
      const { opcode, operands, line } = instruction;
      const need = (count) => {
        if (operands.length !== count) {
          throw new Error(`Baris ${line}: ${opcode} membutuhkan ${count} operand.`);
        }
      };

      if (!(opcode in OPCODES)) throw new Error(`Baris ${line}: instruksi ${opcode} tidak dikenal.`);

      if (["MOV", "ADD", "SUB", "AND", "OR", "XOR"].includes(opcode)) {
        if (operands.length < 2 || operands.length > 3) {
          throw new Error(`Baris ${line}: format ${opcode} adalah ${opcode} R1, R2 atau ${opcode} R1, R2, R3.`);
        }
        registerIndex(operands[0]);
        if (operands.length === 3) {
          registerIndex(operands[1]);
          if (!isRegister(operands[2]) && !/^#?-?\d+$/.test(operands[2])) {
            throw new Error(`Baris ${line}: operand ketiga tidak valid.`);
          }
        } else if (!isRegister(operands[1]) && !/^#?-?\d+$/.test(operands[1])) {
          throw new Error(`Baris ${line}: operand kedua harus register atau nilai seperti #10.`);
        }
      } else if (["INC", "DEC", "OUT"].includes(opcode)) {
        need(1);
        registerIndex(operands[0]);
      } else if (opcode === "LOAD") {
        need(2);
        registerIndex(operands[0]);
        parseMemoryAddress(operands[1]);
      } else if (opcode === "STORE") {
        need(2);
        parseMemoryAddress(operands[0]);
        registerIndex(operands[1]);
      } else if (opcode === "CMP") {
        need(2);
        registerIndex(operands[0]);
        if (!isRegister(operands[1]) && !/^#?-?\d+$/.test(operands[1])) {
          throw new Error(`Baris ${line}: operand kedua CMP harus register atau nilai.`);
        }
      } else if (["JMP", "JZ", "JNZ", "JE", "JNE", "JG", "JGE", "JL", "JLE"].includes(opcode)) {
        need(1);
        if (labels[operands[0].toUpperCase()] === undefined) {
          throw new Error(`Baris ${line}: label ${operands[0]} tidak ditemukan.`);
        }
      } else if (["NOP", "HALT"].includes(opcode)) {
        need(0);
      }
    }

    // Mengubah teks assembly menjadi daftar instruksi yang siap dijalankan CPU.
    function parseProgram(source) {
      const labels = {};
      const rawInstructions = [];
      const lines = source.split(/\r?\n/);

      lines.forEach((originalLine, index) => {
        let text = originalLine.split(";")[0].trim();
        if (!text) return;

        let label = null;
        const labelMatch = text.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.*)$/);
        if (labelMatch) {
          label = labelMatch[1].toUpperCase();
          text = labelMatch[2].trim();
          if (labels[label] !== undefined) {
            throw new Error(`Baris ${index + 1}: label ${label} digunakan lebih dari sekali.`);
          }
          labels[label] = rawInstructions.length;
          if (!text) return;
        }

        const parts = text.match(/^([A-Za-z]+)\s*(.*)$/);
        if (!parts) throw new Error(`Baris ${index + 1}: format instruksi tidak valid.`);
        const opcode = parts[1].toUpperCase();
        const operandText = parts[2].trim();
        const operands = operandText
          ? operandText.split(",").map((item) => item.trim().toUpperCase())
          : [];

        rawInstructions.push({
          address: rawInstructions.length,
          line: index + 1,
          label,
          opcode,
          operands,
          text: `${opcode}${operands.length ? " " + operands.join(", ") : ""}`
        });
      });

      if (!rawInstructions.length) throw new Error("Program kosong. Tulis minimal satu instruksi, misalnya HALT.");

      rawInstructions.forEach((instruction) => {
        validateInstruction(instruction, labels);
        instruction.code = encodeInstruction(instruction, labels);
      });

      return { program: rawInstructions, labels };
    }

    function operandValue(operand) {
      if (isRegister(operand)) return state.registers[registerIndex(operand)];
      return parseNumber(operand) & 255;
    }

    function flagsForResult(result, carry = 0) {
      const value = result & 255;
      return {
        Z: value === 0 ? 1 : 0,
        N: (value & 128) ? 1 : 0,
        C: carry ? 1 : 0
      };
    }

    function signalsFor(instruction) {
      const signals = Object.fromEntries(SIGNAL_NAMES.map((name) => [name, 0]));
      if (!instruction) return signals;
      const op = instruction.opcode;
      if (op === "LOAD") { signals.MemRead = 1; signals.RegWrite = 1; }
      if (op === "STORE") signals.MemWrite = 1;
      if (["MOV", "ADD", "SUB", "AND", "OR", "XOR", "INC", "DEC"].includes(op)) signals.RegWrite = 1;
      if (instruction.operands.some((item) => /^#/.test(item))) signals.ALUSrc = 1;
      if (op.startsWith("J")) signals.Branch = 1;
      if (op === "HALT") signals.Halt = 1;
      return signals;
    }

    function addLog(title, text) {
      state.log.push({ title, text });
      if (state.log.length > 90) state.log.shift();
    }

    function setExplanation(title, text, presenter) {
      elements.explanationTitle.textContent = title;
      elements.explanationText.textContent = text;
      elements.presenterText.textContent = `“${presenter}”`;
    }

    function setStatus(text, type = "") {
      elements.status.textContent = text;
      elements.status.className = `badge ${type}`.trim();
    }

    function showError(message) {
      elements.error.textContent = message;
      elements.error.classList.add("show");
      setStatus("Ada kesalahan", "red");
    }

    function clearError() {
      elements.error.textContent = "";
      elements.error.classList.remove("show");
    }

    function renderProgram() {
      elements.programBadge.textContent = `${state.program.length} instruksi`;
      elements.programList.innerHTML = state.program.map((instruction) => {
        const classes = ["instruction-row"];
        if (state.breakpoints.has(instruction.address)) classes.push("breakpoint");
        if (state.current && instruction.address === state.current.address && !state.halted) classes.push("current");
        else if (instruction.address < state.pc && state.phase === "ready") classes.push("done");
        const label = instruction.label ? `${instruction.label}: ` : "";
        return `
          <div class="${classes.join(" ")}" data-breakpoint-address="${instruction.address}" title="Klik untuk breakpoint">
            <span class="addr">${String(instruction.address).padStart(2, "0")}</span>
            <span>${label}${instruction.text}</span>
            <span class="code">${toHex(instruction.code, 4)}</span>
          </div>`;
      }).join("");
    }

    function renderRegisters() {
      elements.registerGrid.innerHTML = state.registers.map((value, index) => `
        <div class="register ${state.changedRegister === index ? "changed" : ""}">
          <span class="name">R${index}</span>
          <span class="value">${value}</span>
          <span class="binary">${toBinary(value)} • ${toHex(value)}</span>
        </div>`).join("");

      ["Z", "N", "C"].forEach((name) => {
        const flag = el(`flag${name}`);
        flag.querySelector("strong").textContent = state.flags[name];
        flag.classList.toggle("on", state.flags[name] === 1);
      });
    }

    function renderMemory() {
      elements.memoryGrid.innerHTML = state.memory.map((value, address) => {
        const classes = ["memory-cell"];
        if (value === 0) classes.push("zero");
        if (state.accessedMemory === address) classes.push("accessed");
        if (state.changedMemory === address) classes.push("changed");
        return `<div class="${classes.join(" ")}" data-address="${address}" title="Alamat ${address}: ${value}"><span>[${address}]</span><strong>${value}</strong></div>`;
      }).join("");
    }

    function renderSignals() {
      elements.signalGrid.innerHTML = SIGNAL_NAMES.map((name) =>
        `<div class="signal ${state.signals[name] ? "on" : ""}">${name} = ${state.signals[name] || 0}</div>`
      ).join("");
    }

    function renderLog() {
      elements.logList.innerHTML = state.log.length
        ? state.log.map((item) => `<div class="log-item"><strong>${item.title}</strong><br>${item.text}</div>`).join("")
        : `<div class="log-item">Belum ada eksekusi. Klik <strong>Langkah Berikutnya</strong> untuk memulai Fetch.</div>`;
      elements.logList.scrollTop = elements.logList.scrollHeight;
    }

    function decodedParts(instruction) {
      if (!instruction) return ["—", "—", "—", "—"];
      const [a, b, c] = instruction.operands;
      let dest = "—";
      let source = "—";
      let immediate = "—";

      if (instruction.opcode === "STORE") {
        dest = a || "—";
        source = b || "—";
        immediate = a || "—";
      } else {
        dest = a || "—";
        source = c || b || "—";
        const imm = instruction.operands.find((item) =>
          /^#/.test(item) || /^\[\d+\]$/.test(item) || state.labels[item] !== undefined
        );
        if (imm) immediate = state.labels[imm] !== undefined ? `${imm} → alamat ${state.labels[imm]}` : imm;
      }
      return [instruction.opcode, dest, source, immediate];
    }


    const FLOW_PATHS = {
      pcToMar: "M 165 318 C 105 385, 105 440, 165 505",
      marToInstruction: "M 165 505 C 55 430, 55 190, 165 112",
      instructionToMdr: "M 235 112 C 390 180, 430 360, 500 505",
      mdrToIr: "M 500 505 C 650 455, 760 390, 835 318",
      irToControl: "M 835 285 C 760 190, 650 135, 565 112",
      controlToAlu: "M 500 150 C 500 205, 500 245, 500 300",
      registerToAlu: "M 795 145 C 700 205, 610 260, 555 310",
      aluToRegister: "M 555 300 C 650 245, 735 190, 800 135",
      registerToMdr: "M 800 145 C 735 285, 620 430, 535 500",
      mdrToRegister: "M 535 500 C 620 430, 735 285, 800 145",
      marToData: "M 220 515 C 420 565, 650 565, 800 515",
      dataToMdr: "M 800 505 C 680 450, 585 470, 535 505",
      mdrToData: "M 535 505 C 585 470, 680 450, 800 505",
      controlToPc: "M 430 112 C 300 170, 230 230, 190 300",
      registerToControl: "M 795 112 C 720 82, 630 82, 565 105",
      aluToPc: "M 445 310 C 350 300, 270 300, 205 310",
      controlPulse: "M 430 112 C 470 72, 530 72, 570 112"
    };

    function setFlow(routes, caption) {
      state.flowRoutes = routes;
      state.flowCaption = caption;
    }

    function renderFlow() {
      const base = Object.values(FLOW_PATHS)
        .map((d) => `<path class="flow-base" d="${d}"></path>`)
        .join("");
      const active = state.flowRoutes.map((route, index) => {
        const d = FLOW_PATHS[route.path];
        const color = route.color || "#8b5cf6";
        const label = route.label || "";
        const duration = route.duration || 1.15;
        const delay = index * 0.16;
        return `
          <path class="flow-route" d="${d}" style="color:${color};stroke:${color}"></path>
          <circle class="flow-packet" r="10" fill="${color}" style="color:${color}">
            <animateMotion dur="${duration}s" begin="${delay}s" repeatCount="indefinite" path="${d}"></animateMotion>
          </circle>
          ${label ? `<text class="flow-label"><animateMotion dur="${duration}s" begin="${delay}s" repeatCount="indefinite" path="${d}"></animateMotion>${label}</text>` : ""}
        `;
      }).join("");
      elements.flowLayer.innerHTML = base + active;
      elements.flowCaption.textContent = state.flowCaption;
    }

    function renderDatapath() {
      const instructionAtPc = state.program[state.pc];
      elements.cycle.textContent = state.cycle;
      elements.instructionCount.textContent = state.completed;
      elements.pcMetric.textContent = state.pc;
      elements.output.textContent = state.output === null ? "—" : state.output;
      elements.pc.textContent = state.pc;
      elements.instructionAtPc.textContent = instructionAtPc ? instructionAtPc.text : "—";
      elements.ir.textContent = state.current ? state.current.text : "—";
      elements.control.textContent = state.current
        ? `Opcode ${state.current.opcode}`
        : "Menunggu instruksi";
      elements.alu.textContent = state.pending && state.pending.aluText
        ? state.pending.aluText
        : "—";
      elements.memoryAccess.textContent = state.pending && state.pending.memoryText
        ? state.pending.memoryText
        : "—";
      elements.mar.textContent = state.mar === null ? "—" : state.mar;
      elements.mdr.textContent = state.mdr === null ? "—" : state.mdr;
      elements.previewPc.textContent = state.pc;
      elements.previewOutput.textContent = state.output === null ? "—" : state.output;
      renderFlow();
      elements.toolbarStatus.textContent = state.halted ? "Selesai" : state.phase === "ready" ? "Siap" : state.phase.toUpperCase();
      const progressTotal = Math.max(state.program.length, 1);
      const progressPercent = state.halted ? 100 : Math.min(96, Math.round((state.completed / progressTotal) * 100));
      elements.simProgressText.textContent = `${state.completed} instruksi selesai • Cycle ${state.cycle}`;
      elements.simProgressFill.style.width = `${progressPercent}%`;

      const [opcode, dest, source, immediate] = decodedParts(state.current);
      elements.decodedOpcode.textContent = opcode;
      elements.decodedDest.textContent = dest;
      elements.decodedSource.textContent = source;
      elements.decodedImmediate.textContent = immediate;

      const phaseNames = {
        ready: "Siap",
        fetch: "FETCH",
        decode: "DECODE",
        execute: "EXECUTE",
        writeback: "WRITEBACK",
        halted: "SELESAI"
      };
      elements.phaseBadge.textContent = phaseNames[state.phase] || "Siap";
      elements.phaseBadge.className = `badge ${state.halted ? "green" : state.phase === "ready" ? "" : "amber"}`;

      ["fetch", "decode", "execute", "writeback"].forEach((phase) => {
        el(`phase-${phase}`).classList.toggle("active", state.phase === phase);
      });

      document.querySelectorAll(".component").forEach((component) => {
        component.classList.toggle("active", state.activeComponents.includes(component.id));
        component.classList.remove("changed");
      });
      if (state.changedRegister !== null) el("comp-regfile").classList.add("changed");
      if (state.changedMemory !== null) el("comp-dmemory").classList.add("changed");

      document.querySelectorAll(".arrow").forEach((arrow) => {
        arrow.classList.toggle("active", state.activeArrows.includes(arrow.id));
      });

      elements.step.disabled = state.halted;
      elements.run.textContent = state.running ? "⏸ Jeda" : "▶ Jalankan";
      elements.run.disabled = state.halted && !state.running;
    }

    function drawMetricsChart() {
      const canvas = elements.metricsChart;
      if (!canvas || !canvas.getContext) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const values = [
        ["Cycle", state.cycle, "#8b5cf6"],
        ["Instruksi", state.completed, "#22d3ee"],
        ["ALU", state.metrics.aluOps, "#34d399"],
        ["Baca", state.metrics.memoryReads, "#fbbf24"],
        ["Tulis", state.metrics.memoryWrites, "#fb7185"],
        ["Output", state.metrics.outputs, "#60a5fa"]
      ];
      const max = Math.max(1, ...values.map((item) => item[1]));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = "700 15px Arial";
      values.forEach(([label, value, color], index) => {
        const x = 42 + index * 112;
        const height = Math.max(4, (value / max) * 150);
        const y = 205 - height;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(x, y, 64, height, 9);
        ctx.fill();
        ctx.fillStyle = document.body.classList.contains("light") ? "#172033" : "#f4f6ff";
        ctx.textAlign = "center";
        ctx.fillText(String(value), x + 32, y - 10);
        ctx.fillStyle = document.body.classList.contains("light") ? "#526173" : "#9aa3b8";
        ctx.fillText(label, x + 32, 232);
      });
    }

    function renderMetrics() {
      elements.metricCycles.textContent = state.cycle;
      elements.metricInstructions.textContent = state.completed;
      elements.metricAlu.textContent = state.metrics.aluOps;
      elements.metricOutputs.textContent = state.metrics.outputs;
      elements.metricReads.textContent = state.metrics.memoryReads;
      elements.metricWrites.textContent = state.metrics.memoryWrites;
      elements.metricBranchesTaken.textContent = state.metrics.branchesTaken;
      elements.metricBranchesSkipped.textContent = state.metrics.branchesSkipped;
      drawMetricsChart();
    }

    function renderAll() {
      renderProgram();
      renderRegisters();
      renderMemory();
      renderSignals();
      renderDatapath();
      renderLog();
      renderMetrics();
    }

    function resetCPU(message = "CPU direset. Klik Langkah Berikutnya untuk memulai Fetch.") {
      stopRunning();
      state.registers = new Array(8).fill(0);
      state.memory = initialMemory();
      state.pc = 0;
      state.current = null;
      state.phase = "ready";
      state.nextPhase = "fetch";
      state.cycle = 0;
      state.completed = 0;
      state.flags = { Z: 0, N: 0, C: 0 };
      state.pending = null;
      state.output = null;
      state.mar = null;
      state.mdr = null;
      state.metrics = {
        aluOps: 0,
        memoryReads: 0,
        memoryWrites: 0,
        branchesTaken: 0,
        branchesSkipped: 0,
        outputs: 0
      };
      state.halted = false;
      state.activeComponents = [];
      setFlow([], "Paket data akan bergerak mengikuti jalur yang aktif pada setiap tahap instruksi.");
      state.activeArrows = [];
      state.changedRegister = null;
      state.changedMemory = null;
      state.accessedMemory = null;
      state.signals = signalsFor(null);
      state.log = [];
      addLog("Reset", message);
      setExplanation(
        "Siap untuk demonstrasi",
        message,
        "Kita mulai dari Program Counter yang menunjuk alamat instruksi pertama, yaitu alamat 0."
      );
      setStatus(state.needsAssemble ? "Kode berubah" : "Siap", state.needsAssemble ? "amber" : "");
      renderAll();
    }

    function assembleFromEditor() {
      try {
        const result = parseProgram(elements.editor.value);
        state.program = result.program;
        state.labels = result.labels;
        state.needsAssemble = false;
        clearError();
        resetCPU(`Program berhasil dirakit menjadi ${state.program.length} instruksi dan dimuat ke memori instruksi.`);
        setStatus("Program dimuat", "green");
        return true;
      } catch (error) {
        stopRunning();
        showError(error.message);
        addLog("Kesalahan program", error.message);
        renderLog();
        return false;
      }
    }

    function loadPreset(key) {
      const preset = PRESETS[key] || PRESETS.add;
      elements.editor.value = preset.code;
      updateLineNumbers();
      state.needsAssemble = true;
      assembleFromEditor();
      addLog("Program contoh", `${preset.name} dipilih untuk demonstrasi.`);
      renderLog();
    }

    function branchTaken(instruction) {
      const { Z, N } = state.flags;
      switch (instruction.opcode) {
        case "JMP": return true;
        case "JZ":
        case "JE": return Z === 1;
        case "JNZ":
        case "JNE": return Z === 0;
        case "JG": return Z === 0 && N === 0;
        case "JGE": return N === 0;
        case "JL": return N === 1;
        case "JLE": return Z === 1 || N === 1;
        default: return false;
      }
    }

    // Execute hanya menghitung hasil. Penulisan ke register/memori dilakukan saat Writeback.
    function computePending(instruction) {
      const op = instruction.opcode;
      const [a, b, c] = instruction.operands;
      const pending = {
        nextPc: state.pc + 1,
        register: null,
        registerValue: null,
        memoryAddress: null,
        memoryValue: null,
        flags: null,
        output: null,
        halt: false,
        aluText: "—",
        memoryText: "—",
        executeText: "",
        writebackText: "",
        metric: null,
        active: ["comp-control"]
      };

      if (["MOV", "ADD", "SUB", "AND", "OR", "XOR"].includes(op)) {
        const dest = registerIndex(a);
        let left;
        let right;
        let expression;

        if (op === "MOV") {
          left = 0;
          right = operandValue(b);
          expression = `${b} = ${right}`;
        } else if (c !== undefined) {
          left = operandValue(b);
          right = operandValue(c);
          expression = `${left} ${op} ${right}`;
        } else {
          left = state.registers[dest];
          right = operandValue(b);
          expression = `${left} ${op} ${right}`;
        }

        let rawResult;
        if (op === "MOV") rawResult = right;
        if (op === "ADD") rawResult = left + right;
        if (op === "SUB") rawResult = left - right;
        if (op === "AND") rawResult = left & right;
        if (op === "OR") rawResult = left | right;
        if (op === "XOR") rawResult = left ^ right;

        const result = rawResult & 255;
        pending.register = dest;
        pending.registerValue = result;
        pending.flags = flagsForResult(result, rawResult > 255 || rawResult < 0);
        pending.aluText = `${expression} → ${result}`;
        pending.executeText = `ALU menghitung ${expression}, hasilnya ${result}. Hasil ini belum ditulis ke R${dest}.`;
        pending.writebackText = `Hasil ${result} ditulis ke register R${dest}, flag diperbarui, lalu PC bergerak ke alamat ${pending.nextPc}.`;
        pending.metric = "aluOps";
        pending.active.push("comp-regfile", "comp-alu");
      } else if (op === "INC" || op === "DEC") {
        const dest = registerIndex(a);
        const before = state.registers[dest];
        const rawResult = op === "INC" ? before + 1 : before - 1;
        const result = rawResult & 255;
        pending.register = dest;
        pending.registerValue = result;
        pending.flags = flagsForResult(result, rawResult > 255 || rawResult < 0);
        pending.aluText = `${before} ${op === "INC" ? "+ 1" : "− 1"} → ${result}`;
        pending.executeText = `ALU ${op === "INC" ? "menambah" : "mengurangi"} isi R${dest} dari ${before} menjadi ${result}.`;
        pending.writebackText = `Nilai baru ${result} ditulis ke R${dest}. Flag Z menjadi ${pending.flags.Z}, sehingga instruksi lompat berikutnya dapat mengambil keputusan.`;
        pending.metric = "aluOps";
        pending.active.push("comp-regfile", "comp-alu");
      } else if (op === "LOAD") {
        const dest = registerIndex(a);
        const address = parseMemoryAddress(b);
        const value = state.memory[address];
        pending.register = dest;
        pending.registerValue = value;
        pending.memoryText = `[${address}] → ${value}`;
        pending.executeText = `MAR diisi alamat ${address}, lalu data ${value} dari memori dipindahkan ke MDR.`;
        pending.writebackText = `Nilai ${value} dari MDR ditulis ke register R${dest}.`;
        pending.metric = "memoryReads";
        state.mar = address;
        state.mdr = value;
        pending.active.push("comp-mar", "comp-dmemory", "comp-mdr", "comp-regfile");
        state.accessedMemory = address;
      } else if (op === "STORE") {
        const address = parseMemoryAddress(a);
        const source = registerIndex(b);
        const value = state.registers[source];
        pending.memoryAddress = address;
        pending.memoryValue = value;
        pending.memoryText = `${value} → [${address}]`;
        pending.executeText = `MAR diisi alamat ${address} dan MDR diisi nilai ${value} dari R${source}.`;
        pending.writebackText = `Nilai ${value} dari MDR resmi ditulis ke memori data alamat ${address}.`;
        pending.metric = "memoryWrites";
        state.mar = address;
        state.mdr = value;
        pending.active.push("comp-regfile", "comp-mar", "comp-mdr", "comp-dmemory");
        state.accessedMemory = address;
      } else if (op === "CMP") {
        const left = state.registers[registerIndex(a)];
        const right = operandValue(b);
        const difference = left - right;
        pending.flags = {
          Z: left === right ? 1 : 0,
          N: left < right ? 1 : 0,
          C: left >= right ? 1 : 0
        };
        pending.aluText = `${left} − ${right} → flag`;
        pending.executeText = `ALU membandingkan ${left} dan ${right}. Hasil perbandingan akan disimpan sebagai flag, bukan ke register.`;
        pending.writebackText = `Flag diperbarui: Z=${pending.flags.Z}, N=${pending.flags.N}, C=${pending.flags.C}. Flag inilah yang dibaca instruksi lompat bersyarat.`;
        pending.metric = "aluOps";
        pending.active.push("comp-regfile", "comp-alu");
      } else if (op.startsWith("J")) {
        const target = state.labels[a];
        const taken = branchTaken(instruction);
        pending.nextPc = taken ? target : state.pc + 1;
        pending.aluText = taken ? `Lompat ke ${a}` : "Tidak lompat";
        pending.executeText = taken
          ? `Syarat ${op} terpenuhi berdasarkan flag saat ini, jadi alamat tujuan ${a} adalah ${target}.`
          : `Syarat ${op} tidak terpenuhi berdasarkan flag saat ini, jadi program lanjut ke instruksi berikutnya.`;
        pending.writebackText = taken
          ? `Program Counter diubah menjadi ${target}, sehingga Fetch berikutnya mengambil instruksi pada label ${a}.`
          : `Program Counter bergerak normal ke alamat ${pending.nextPc}.`;
        pending.metric = taken ? "branchesTaken" : "branchesSkipped";
        pending.active.push("comp-pc");
      } else if (op === "OUT") {
        const source = registerIndex(a);
        pending.output = state.registers[source];
        pending.aluText = `OUT R${source} = ${pending.output}`;
        pending.executeText = `CPU mengambil nilai ${pending.output} dari R${source} untuk ditampilkan sebagai output.`;
        pending.writebackText = `Output ${pending.output} ditampilkan di konsol dan PC bergerak ke alamat ${pending.nextPc}.`;
        pending.metric = "outputs";
        pending.active.push("comp-regfile");
      } else if (op === "NOP") {
        pending.executeText = "NOP berarti tidak ada operasi yang dilakukan pada siklus ini.";
        pending.writebackText = `PC bergerak ke alamat ${pending.nextPc}.`;
      } else if (op === "HALT") {
        pending.halt = true;
        pending.nextPc = state.pc;
        pending.aluText = "STOP";
        pending.executeText = "Control Unit menerima instruksi HALT dan menyiapkan penghentian CPU.";
        pending.writebackText = "CPU berhenti. Register, flag, memori, dan output menunjukkan hasil akhir program.";
      }

      return pending;
    }

    function doFetch() {
      if (state.pc < 0 || state.pc >= state.program.length) {
        state.halted = true;
        state.phase = "halted";
        setStatus("Program selesai", "green");
        setExplanation(
          "Program selesai",
          "Program Counter sudah melewati instruksi terakhir, sehingga tidak ada lagi instruksi yang diambil.",
          "Eksekusi selesai karena tidak ada instruksi berikutnya pada alamat yang ditunjuk PC."
        );
        addLog("Selesai", "PC melewati akhir program.");
        stopRunning();
        return;
      }

      state.current = state.program[state.pc];
      state.mar = state.pc;
      state.mdr = toHex(state.current.code, 4);
      state.pending = null;
      state.changedRegister = null;
      state.changedMemory = null;
      state.accessedMemory = null;
      state.phase = "fetch";
      state.nextPhase = "decode";
      state.activeComponents = ["comp-pc", "comp-mar", "comp-imemory", "comp-mdr", "comp-ir"];
      setFlow([
        { path: "pcToMar", label: String(state.pc), color: "#22d3ee" },
        { path: "marToInstruction", label: "ADDR", color: "#22d3ee", duration: 1.35 },
        { path: "instructionToMdr", label: toHex(state.current.code, 4), color: "#8b5cf6", duration: 1.45 },
        { path: "mdrToIr", label: state.current.opcode, color: "#fbbf24", duration: 1.35 }
      ], `Aliran Fetch: alamat ${state.pc} dari PC masuk ke MAR, instruksi diambil dari memori, melewati MDR, lalu disimpan di IR.`);
      state.activeArrows = ["arrow-pc-memory", "arrow-memory-ir"];
      state.signals = signalsFor(null);

      const text = `PC menunjuk alamat ${state.pc}. Alamat itu masuk ke MAR, kode instruksi ${toHex(state.current.code, 4)} masuk ke MDR, lalu instruksi “${state.current.text}” dimasukkan ke Instruction Register (IR).`;
      setExplanation(
        `FETCH — mengambil instruksi dari alamat ${state.pc}`,
        text,
        `Pada tahap Fetch, PC menunjuk alamat ${state.pc}, lalu instruksi ${state.current.text} diambil dan disimpan sementara di IR.`
      );
      addLog(`Cycle ${state.cycle + 1} • FETCH`, text);
    }

    function doDecode() {
      state.phase = "decode";
      state.nextPhase = "execute";
      state.activeComponents = ["comp-ir", "comp-control"];
      setFlow([
        { path: "irToControl", label: state.current.opcode, color: "#8b5cf6", duration: 1.25 },
        { path: "controlPulse", label: "CTRL", color: "#22d3ee", duration: 1.05 }
      ], `Aliran Decode: opcode ${state.current.opcode} dari IR dikirim ke Control Unit untuk diterjemahkan menjadi sinyal kendali.`);
      state.activeArrows = [];
      state.signals = signalsFor(state.current);
      const [opcode, dest, source, immediate] = decodedParts(state.current);
      const activeSignals = SIGNAL_NAMES.filter((name) => state.signals[name]).join(", ") || "tidak ada sinyal khusus";
      const text = `Control Unit menerjemahkan opcode ${opcode}. Tujuan: ${dest}; sumber: ${source}; immediate/alamat: ${immediate}. Sinyal aktif: ${activeSignals}.`;
      setExplanation(
        `DECODE — menerjemahkan ${state.current.text}`,
        text,
        `Pada tahap Decode, Control Unit membaca opcode ${opcode} dan menentukan komponen mana saja yang harus bekerja.`
      );
      addLog(`Cycle ${state.cycle + 1} • DECODE`, text);
    }

    function doExecute() {
      state.phase = "execute";
      state.nextPhase = "writeback";
      state.pending = computePending(state.current);
      state.activeComponents = state.pending.active;
      const op = state.current.opcode;
      if (op === "LOAD") {
        setFlow([
          { path: "marToData", label: String(state.mar), color: "#22d3ee" },
          { path: "dataToMdr", label: String(state.mdr), color: "#34d399" }
        ], `Aliran Execute LOAD: MAR mengirim alamat ${state.mar} ke memori data, lalu nilai ${state.mdr} kembali dan masuk ke MDR.`);
      } else if (op === "STORE") {
        setFlow([
          { path: "registerToMdr", label: String(state.mdr), color: "#fbbf24", duration: 1.35 },
          { path: "marToData", label: String(state.mar), color: "#22d3ee" }
        ], `Aliran Execute STORE: nilai ${state.mdr} dari register masuk ke MDR, sedangkan MAR menyiapkan alamat tujuan ${state.mar}.`);
      } else if (op.startsWith("J")) {
        setFlow([
          { path: "controlToPc", label: String(state.pending.nextPc), color: "#fbbf24", duration: 1.3 }
        ], `Aliran Execute lompatan: Control Unit menyiapkan alamat PC berikutnya, yaitu ${state.pending.nextPc}.`);
      } else if (op === "OUT") {
        setFlow([
          { path: "registerToControl", label: String(state.pending.output), color: "#34d399" }
        ], `Aliran Execute OUT: nilai ${state.pending.output} diambil dari register untuk dikirim ke output.`);
      } else if (op === "HALT" || op === "NOP") {
        setFlow([
          { path: "controlPulse", label: op, color: "#f87171" }
        ], op === "HALT" ? "Aliran Execute HALT: Control Unit menyiapkan sinyal penghentian CPU." : "Aliran Execute NOP: tidak ada data yang dipindahkan pada instruksi ini.");
      } else {
        setFlow([
          { path: "registerToAlu", label: op, color: "#22d3ee", duration: 1.3 },
          { path: "controlToAlu", label: "CTRL", color: "#8b5cf6" }
        ], `Aliran Execute ${op}: operand dari Register File dan sinyal Control Unit masuk ke ALU untuk dihitung.`);
      }
      state.activeArrows = [];
      setExplanation(
        `EXECUTE — menjalankan ${state.current.text}`,
        state.pending.executeText,
        `Pada tahap Execute, operasi sebenarnya dilakukan, tetapi hasilnya masih disiapkan sebelum disimpan pada Writeback.`
      );
      addLog(`Cycle ${state.cycle + 1} • EXECUTE`, state.pending.executeText);
    }

    function doWriteback() {
      const pending = state.pending;
      state.phase = "writeback";
      state.changedRegister = null;
      state.changedMemory = null;

      if (pending.register !== null) {
        state.registers[pending.register] = pending.registerValue;
        state.changedRegister = pending.register;
      }
      if (pending.memoryAddress !== null) {
        state.memory[pending.memoryAddress] = pending.memoryValue;
        state.changedMemory = pending.memoryAddress;
        state.accessedMemory = pending.memoryAddress;
      }
      if (pending.flags) state.flags = pending.flags;
      if (pending.output !== null) state.output = pending.output;
      if (pending.metric) state.metrics[pending.metric] += 1;

      state.pc = pending.nextPc;
      state.completed += 1;
      state.activeComponents = ["comp-pc"];
      if (pending.register !== null) state.activeComponents.push("comp-regfile");
      if (pending.memoryAddress !== null) state.activeComponents.push("comp-mar", "comp-mdr", "comp-dmemory");
      if (pending.metric === "memoryReads") state.activeComponents.push("comp-mar", "comp-mdr", "comp-dmemory");
      if (pending.halt) state.activeComponents.push("comp-control");
      const writeOp = state.current.opcode;
      if (writeOp === "LOAD") {
        setFlow([
          { path: "mdrToRegister", label: String(pending.registerValue), color: "#34d399", duration: 1.35 }
        ], `Aliran Writeback LOAD: nilai ${pending.registerValue} dari MDR ditulis ke register R${pending.register}.`);
      } else if (writeOp === "STORE") {
        setFlow([
          { path: "mdrToData", label: String(pending.memoryValue), color: "#34d399", duration: 1.3 }
        ], `Aliran Writeback STORE: nilai ${pending.memoryValue} dari MDR resmi ditulis ke memori alamat ${pending.memoryAddress}.`);
      } else if (writeOp.startsWith("J")) {
        setFlow([
          { path: "controlToPc", label: String(pending.nextPc), color: "#fbbf24", duration: 1.3 }
        ], `Aliran Writeback lompatan: PC diperbarui menjadi ${pending.nextPc} untuk Fetch berikutnya.`);
      } else if (pending.register !== null) {
        setFlow([
          { path: "aluToRegister", label: String(pending.registerValue), color: "#34d399", duration: 1.3 }
        ], `Aliran Writeback: hasil ${pending.registerValue} dari ALU ditulis ke register R${pending.register} dan flag diperbarui.`);
      } else if (writeOp === "OUT") {
        setFlow([
          { path: "registerToControl", label: String(pending.output), color: "#34d399" }
        ], `Aliran Writeback OUT: nilai ${pending.output} ditampilkan sebagai output program.`);
      } else {
        setFlow([
          { path: "controlPulse", label: writeOp, color: pending.halt ? "#f87171" : "#8b5cf6" }
        ], pending.halt ? "CPU berhenti setelah Writeback HALT. Hasil akhir tetap terlihat pada register, memori, dan output." : `Writeback ${writeOp} selesai dan PC disiapkan untuk instruksi berikutnya.`);
      }
      state.activeArrows = [];

      setExplanation(
        `WRITEBACK — menyimpan hasil ${state.current.text}`,
        pending.writebackText,
        `Pada tahap Writeback, hasil disimpan dan PC disiapkan untuk instruksi berikutnya.`
      );
      addLog(`Cycle ${state.cycle + 1} • WRITEBACK`, pending.writebackText);

      if (pending.halt) {
        state.halted = true;
        state.phase = "halted";
        state.nextPhase = "fetch";
        setStatus("Program selesai", "green");
        stopRunning();
      } else {
        state.nextPhase = "fetch";
        setStatus("Berjalan", "amber");
      }
    }

    function snapshotState() {
      const copy = { ...state };
      delete copy.timer;
      copy.registers = [...state.registers];
      copy.memory = [...state.memory];
      copy.flags = { ...state.flags };
      copy.metrics = { ...state.metrics };
      copy.signals = { ...state.signals };
      copy.activeComponents = [...state.activeComponents];
      copy.activeArrows = [...state.activeArrows];
      copy.flowRoutes = state.flowRoutes.map((route) => ({ ...route }));
      copy.log = state.log.map((item) => ({ ...item }));
      copy.breakpoints = new Set(state.breakpoints);
      copy.history = [];
      copy.current = state.current ? { ...state.current, operands: [...state.current.operands] } : null;
      copy.pending = state.pending ? { ...state.pending, flags: state.pending.flags ? { ...state.pending.flags } : null, active: [...state.pending.active] } : null;
      return copy;
    }

    function playPhaseSound() {
      if (!state.soundEnabled) return;
      try {
        state.audioContext = state.audioContext || new (window.AudioContext || window.webkitAudioContext)();
        const frequencies = { fetch: 520, decode: 620, execute: 740, writeback: 880, halted: 440 };
        const oscillator = state.audioContext.createOscillator();
        const gain = state.audioContext.createGain();
        oscillator.frequency.value = frequencies[state.phase] || 560;
        gain.gain.setValueAtTime(0.055, state.audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, state.audioContext.currentTime + 0.13);
        oscillator.connect(gain).connect(state.audioContext.destination);
        oscillator.start();
        oscillator.stop(state.audioContext.currentTime + 0.14);
      } catch (error) {
        // Suara bersifat opsional; simulasi tetap berjalan bila audio diblokir.
      }
    }

    function stepBack() {
      const previous = state.history.pop();
      if (!previous) {
        setStatus("Belum ada langkah sebelumnya", "amber");
        return;
      }
      stopRunning();
      const history = state.history;
      Object.assign(state, previous);
      state.history = history;
      state.running = false;
      state.timer = null;
      setStatus("Langkah mundur", "amber");
      renderAll();
    }

    // Satu klik menjalankan satu tahap siklus instruksi.
    function stepPhase() {
      if (state.needsAssemble && !assembleFromEditor()) return;
      if (state.halted) return;
      state.history.push(snapshotState());
      if (state.history.length > 250) state.history.shift();

      state.cycle += 1;
      if (state.nextPhase === "fetch") doFetch();
      else if (state.nextPhase === "decode") doDecode();
      else if (state.nextPhase === "execute") doExecute();
      else if (state.nextPhase === "writeback") doWriteback();

      if (!state.halted) setStatus("Berjalan", "amber");
      playPhaseSound();
      if (state.halted) launchConfetti();
      renderAll();
    }

    function stopRunning() {
      state.running = false;
      if (state.timer) clearInterval(state.timer);
      state.timer = null;
      if (elements.run) elements.run.textContent = "▶ Jalankan";
    }

    function startRunning() {
      if (state.needsAssemble && !assembleFromEditor()) return;
      if (state.halted) return;
      stopRunning();
      state.running = true;
      elements.run.textContent = "⏸ Jeda";
      // Slider digeser ke kanan berarti jeda antar tahap makin singkat.
      const delay = 2050 - Number(elements.speed.value);
      state.timer = setInterval(() => {
        if (
          state.nextPhase === "fetch" &&
          state.breakpoints.has(state.pc) &&
          state.breakpointPauseAddress !== state.pc
        ) {
          state.breakpointPauseAddress = state.pc;
          stopRunning();
          setStatus(`Breakpoint alamat ${state.pc}`, "amber");
          addLog("Breakpoint", `Eksekusi berhenti sebelum Fetch alamat ${state.pc}. Klik Jalankan lagi untuk melanjutkan.`);
          renderAll();
          return;
        }
        state.breakpointPauseAddress = null;
        stepPhase();
        if (state.halted) stopRunning();
        renderDatapath();
      }, delay);
    }

    function updateSpeedLabel() {
      const delay = 2050 - Number(elements.speed.value);
      elements.speedLabel.textContent =
        delay <= 350 ? "4x" :
        delay <= 650 ? "2x" :
        delay <= 1100 ? "1x" :
        delay <= 1500 ? "0.5x" : "0.25x";
      if (state.running) startRunning();
    }

    document.querySelectorAll(".tab-btn").forEach((button) => {
      button.addEventListener("click", () => {
        const view = button.dataset.view;
        document.querySelectorAll(".tab-btn").forEach((item) =>
          item.classList.toggle("active", item === button)
        );
        document.querySelectorAll(".view-panel").forEach((panel) => {
          const views = panel.dataset.views.split(" ");
          panel.classList.toggle("view-hidden", !views.includes(view));
        });
        addLog("Tampilan", `Tab ${button.textContent} dibuka.`);
        renderLog();
      });
    });

    elements.theme.addEventListener("click", () => {
      const light = document.body.classList.toggle("light");
      elements.theme.textContent = light ? "☾" : "☀";
      elements.theme.setAttribute("aria-label", light ? "Tema gelap" : "Tema terang");
    });

    function updateLearnProgress() {
      const checks = [...document.querySelectorAll(".learn-check-input")];
      const done = checks.filter((item) => item.checked).length;
      elements.learnProgressText.textContent = `${done} dari ${checks.length} modul`;
      elements.learnProgressFill.style.width = checks.length ? `${(done / checks.length) * 100}%` : "0%";
      [...(elements.progressSquares.children || [])].forEach((square, index) => {
        square.classList.toggle("done", Boolean(checks[index] && checks[index].checked));
      });
    }
    document.querySelectorAll(".learn-check-input").forEach((item) =>
      item.addEventListener("change", updateLearnProgress)
    );
    updateLearnProgress();

    function setSimulatorMode(mode) {
      document.body.classList.toggle("beginner", mode === "beginner");
      document.querySelectorAll("[data-mode]").forEach((button) =>
        button.classList.toggle("active", button.dataset.mode === mode)
      );
      addLog("Mode simulator", mode === "beginner" ? "Mode Pemula dibuka dengan panduan di sisi kiri." : "Mode Lanjutan dibuka dengan editor dan datapath berdampingan.");
      renderLog();
    }
    document.querySelectorAll("[data-mode]").forEach((button) =>
      button.addEventListener("click", () => setSimulatorMode(button.dataset.mode))
    );
    document.querySelectorAll("[data-set-mode]").forEach((link) =>
      link.addEventListener("click", () => setSimulatorMode(link.dataset.setMode))
    );

    const howContent = {
      write: {
        code: "MOV R1, #15\nMOV R2, #27\nADD R1, R2\nSTORE [20], R1\nOUT R1\nHALT",
        text: "Program contoh menunjukkan penjumlahan dan penyimpanan hasil ke memori."
      },
      assemble: {
        code: "00  MOV R1, #15     0x120F\n01  MOV R2, #27     0x141B\n02  ADD R1, R2      0x2240\n03  STORE [20], R1  0xB214",
        text: "Assembler sederhana memeriksa instruksi, memberi alamat, dan membuat kode mesin 16-bit untuk ditampilkan."
      },
      run: {
        code: "FETCH → DECODE → EXECUTE → WRITEBACK\nPC = 3\nR1 = 42\n[20] = 42\nOutput = 42",
        text: "Setiap tahap menyorot komponen yang bekerja dan mencatat perubahan pada jejak eksekusi."
      }
    };
    document.querySelectorAll("[data-how]").forEach((button) => {
      button.addEventListener("click", () => {
        document.querySelectorAll("[data-how]").forEach((item) =>
          item.classList.toggle("active", item === button)
        );
        const content = howContent[button.dataset.how];
        el("howPreviewCode").textContent = content.code;
        el("howPreviewText").textContent = content.text;
      });
    });

    function updateLineNumbers() {
      const count = Math.max(1, elements.editor.value.split("\n").length);
      elements.lineNumbers.innerHTML = Array.from({ length: count }, (_, index) => index + 1).join("<br>");
      elements.lineNumbers.scrollTop = elements.editor.scrollTop;
    }
    elements.editor.addEventListener("scroll", () => {
      elements.lineNumbers.scrollTop = elements.editor.scrollTop;
    });

    document.querySelectorAll("[data-editor-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        document.querySelectorAll("[data-editor-tab]").forEach((item) =>
          item.classList.toggle("active", item === button)
        );
        const tab = button.dataset.editorTab;
        if (tab === "examples") elements.preset.focus();
        if (tab === "help") document.querySelector(".bottom").scrollIntoView({ behavior: "smooth" });
        if (tab === "isa") document.querySelector(".bottom details").open = true;
        if (tab === "code") elements.editor.focus();
      });
    });

    elements.memoryGo.addEventListener("click", () => {
      const address = Number(elements.memorySearch.value);
      if (!Number.isInteger(address) || address < 0 || address > 255) {
        showError("Alamat pencarian memori harus berupa angka 0 sampai 255.");
        return;
      }
      clearError();
      document.querySelectorAll(".memory-cell.searched").forEach((cell) => cell.classList.remove("searched"));
      const cell = document.querySelector(`.memory-cell[data-address="${address}"]`);
      if (cell) {
        cell.classList.add("searched");
        cell.scrollIntoView({ behavior: "smooth", block: "center" });
        addLog("Pencarian memori", `Alamat ${address} berisi nilai ${state.memory[address]}.`);
        renderLog();
      }
    });
    elements.memoryShowAll.addEventListener("change", () => {
      document.body.classList.toggle("memory-compact", !elements.memoryShowAll.checked);
    });

    document.querySelectorAll("[data-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        document.querySelectorAll("[data-filter]").forEach((item) =>
          item.classList.toggle("active", item === button)
        );
        const filter = button.dataset.filter;
        document.querySelectorAll(".learn-card").forEach((card) => {
          card.classList.toggle("view-hidden", filter !== "all" && card.dataset.category !== filter);
        });
      });
    });

    elements.preset.addEventListener("change", () => loadPreset(elements.preset.value));
    elements.assemble.addEventListener("click", assembleFromEditor);
    elements.step.addEventListener("click", stepPhase);
    elements.reset.addEventListener("click", () => resetCPU());
    elements.run.addEventListener("click", () => {
      if (state.running) {
        stopRunning();
        renderDatapath();
      } else {
        startRunning();
      }
    });
    elements.speed.addEventListener("input", updateSpeedLabel);
    elements.editor.addEventListener("input", () => {
      updateLineNumbers();
      state.needsAssemble = true;
      stopRunning();
      setStatus("Kode berubah", "amber");
      renderDatapath();
    });
    elements.presentation.addEventListener("click", async () => {
      document.body.classList.toggle("presentation");
      const active = document.body.classList.contains("presentation");
      elements.presentation.textContent = active ? "Keluar Presentasi" : "Mode Presentasi";
      try {
        if (active && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        } else if (!active && document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch (error) {
        // Mode presentasi tetap aktif walaupun browser menolak layar penuh.
      }
    });

    document.addEventListener("keydown", (event) => {
      const tag = event.target.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
      if (event.key === "ArrowRight" || event.key === " ") {
        event.preventDefault();
        stepPhase();
      } else if (event.key.toLowerCase() === "r") {
        if (state.running) stopRunning();
        else startRunning();
        renderDatapath();
      }
    });

    function runUntilHalted(maxSteps = 500) {
      let steps = 0;
      while (!state.halted && steps < maxSteps) {
        stepPhase();
        steps += 1;
      }
      return steps;
    }

    // Uji otomatis tersembunyi: buka file dengan ?selftest=1 untuk memeriksa contoh program.
    function runSelfTests() {
      const tests = [
        { preset: "add", check: () => state.output === 42 && state.registers[3] === 42 && state.memory[20] === 42 },
        { preset: "multiply", check: () => state.output === 42 && state.registers[1] === 42 && state.memory[21] === 42 },
        { preset: "fibonacci", check: () => state.output === 13 && state.registers[2] === 13 && state.memory[22] === 13 },
        { preset: "maximum", check: () => state.output === 42 && state.registers[1] === 42 && state.memory[24] === 42 }
      ];
      const results = tests.map((test) => {
        elements.preset.value = test.preset;
        loadPreset(test.preset);
        runUntilHalted();
        return `${test.preset}:${test.check() ? "PASS" : "FAIL"}`;
      });
      const passed = results.every((item) => item.endsWith("PASS")) && state.memory.length === 256 && state.metrics.outputs === 1;
      document.body.dataset.selftest = passed ? "pass" : "fail";
      document.title = `SELFTEST ${passed ? "PASS" : "FAIL"} — ${results.join(" ")}`;
      setStatus(passed ? "Self-test lulus" : "Self-test gagal", passed ? "green" : "red");
      addLog("Self-test", results.join(", "));
      renderAll();
    }


    // ===== Fitur interaktif tambahan versi JavaScript =====
    function escapeHtml(text) {
      return text.replace(/[&<>"']/g, (char) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      }[char]));
    }

    function highlightSyntax() {
      const opcodes = "MOV|ADD|SUB|AND|OR|XOR|INC|DEC|LOAD|STORE|CMP|JMP|JZ|JE|JNZ|JNE|JG|JGE|JL|JLE|OUT|NOP|HALT";
      elements.syntax.innerHTML = elements.editor.value.split("\n").map((line) => {
        const commentAt = line.indexOf(";");
        const code = commentAt >= 0 ? line.slice(0, commentAt) : line;
        const comment = commentAt >= 0 ? line.slice(commentAt) : "";
        let highlighted = escapeHtml(code)
          .replace(new RegExp(`\\b(${opcodes})\\b`, "g"), '<span class="syntax-opcode">$1</span>')
          .replace(/\bR[0-7]\b/g, '<span class="syntax-register">$&</span>')
          .replace(/#\d+|\[\d+\]|\b\d+\b/g, '<span class="syntax-number">$&</span>')
          .replace(/^(\s*[A-Za-z_][\w]*:)/, '<span class="syntax-label">$1</span>');
        if (comment) highlighted += `<span class="syntax-comment">${escapeHtml(comment)}</span>`;
        return highlighted || " ";
      }).join("\n");
      elements.syntax.scrollTop = elements.editor.scrollTop;
      elements.syntax.scrollLeft = elements.editor.scrollLeft;
    }

    const originalUpdateLineNumbers = updateLineNumbers;
    updateLineNumbers = function() {
      originalUpdateLineNumbers();
      highlightSyntax();
    };
    elements.editor.addEventListener("scroll", () => {
      elements.syntax.scrollTop = elements.editor.scrollTop;
      elements.syntax.scrollLeft = elements.editor.scrollLeft;
    });

    function saveBrowserState() {
      try {
        localStorage.setItem("cpuSimulatorLabCode", elements.editor.value);
        localStorage.setItem("cpuSimulatorLabLearn", JSON.stringify(
          [...document.querySelectorAll(".learn-check-input")].map((item) => item.checked)
        ));
      } catch (error) {
        // Penyimpanan browser dapat tidak tersedia pada sebagian mode file lokal.
      }
    }
    elements.editor.addEventListener("input", saveBrowserState);
    document.querySelectorAll(".learn-check-input").forEach((item) =>
      item.addEventListener("change", saveBrowserState)
    );

    elements.programList.addEventListener("click", (event) => {
      const row = event.target.closest("[data-breakpoint-address]");
      if (!row) return;
      const address = Number(row.dataset.breakpointAddress);
      if (state.breakpoints.has(address)) state.breakpoints.delete(address);
      else state.breakpoints.add(address);
      addLog("Breakpoint", state.breakpoints.has(address)
        ? `Breakpoint dipasang pada alamat ${address}.`
        : `Breakpoint alamat ${address} dilepas.`);
      renderAll();
    });

    elements.back.addEventListener("click", stepBack);
    elements.sound.addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      elements.sound.textContent = state.soundEnabled ? "Suara: Nyala" : "Suara: Mati";
      elements.sound.setAttribute("aria-pressed", String(state.soundEnabled));
      if (state.soundEnabled) playPhaseSound();
    });

    const componentInfo = {
      "comp-pc": ["Program Counter", "PC menyimpan alamat instruksi berikutnya yang akan diambil pada tahap Fetch."],
      "comp-imemory": ["Instruction Memory", "Memori instruksi menyimpan program assembly yang sudah dirakit."],
      "comp-ir": ["Instruction Register", "IR menyimpan instruksi yang sedang diproses agar dapat diterjemahkan Control Unit."],
      "comp-control": ["Control Unit", "Control Unit menerjemahkan opcode dan menghasilkan sinyal kendali untuk komponen lain."],
      "comp-regfile": ["Register File", "Register File berisi R0 sampai R7, yaitu penyimpanan data sementara yang sangat cepat di dalam CPU."],
      "comp-alu": ["ALU", "ALU melakukan operasi aritmetika dan logika, lalu membantu menentukan flag Z, N, dan C."],
      "comp-mar": ["MAR", "MAR menyimpan alamat memori yang sedang diakses."],
      "comp-mdr": ["MDR", "MDR menyimpan data atau kode instruksi yang sedang dipindahkan dari dan ke memori."],
      "comp-dmemory": ["Data Memory", "Memori data 256 byte menyimpan nilai yang dibaca LOAD dan ditulis STORE."]
    };
    document.querySelectorAll(".component").forEach((component) => {
      component.addEventListener("click", () => {
        const info = componentInfo[component.id];
        if (!info) return;
        setExplanation(info[0], info[1], `Komponen ${info[0]} berperan penting dalam perjalanan instruksi di dalam CPU.`);
        renderDatapath();
      });
    });

    const tourSteps = [
      [".editor-panel", "1. Editor Assembly", "Pilih program contoh atau tulis assembly sendiri. Warna syntax membantu membedakan opcode, register, angka, label, dan komentar."],
      [".toolbar", "2. Kontrol Simulator", "Gunakan Rakit & Muat, Langkah Berikutnya, Jalankan, Langkah Mundur, suara, dan Mode Presentasi dari toolbar ini."],
      [".datapath-panel", "3. Datapath CPU", "Paket data bergerak mengikuti Fetch, Decode, Execute, dan Writeback. Klik komponen untuk membaca penjelasannya."],
      [".instruction-panel", "4. Breakpoint", "Klik baris pada Memori Instruksi untuk memasang breakpoint. Eksekusi otomatis akan berhenti sebelum alamat tersebut."],
      [".register-panel", "5. Register dan Flag", "Amati R0 sampai R7 serta flag Z, N, dan C setiap kali hasil instruksi disimpan."]
    ];
    let tourIndex = 0;
    function showTourStep() {
      document.querySelectorAll(".tour-highlight").forEach((item) => item.classList.remove("tour-highlight"));
      const [selector, title, text] = tourSteps[tourIndex];
      const target = document.querySelector(selector);
      elements.tourOverlay.hidden = false;
      elements.tourStep.textContent = `Langkah ${tourIndex + 1} dari ${tourSteps.length}`;
      elements.tourTitle.textContent = title;
      elements.tourText.textContent = text;
      elements.tourNext.textContent = tourIndex === tourSteps.length - 1 ? "Selesai" : "Berikutnya →";
      if (target) {
        target.classList.add("tour-highlight");
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
    function closeTour() {
      elements.tourOverlay.hidden = true;
      document.querySelectorAll(".tour-highlight").forEach((item) => item.classList.remove("tour-highlight"));
    }
    elements.tour.addEventListener("click", () => { tourIndex = 0; showTourStep(); });
    elements.tourClose.addEventListener("click", closeTour);
    elements.tourNext.addEventListener("click", () => {
      if (tourIndex >= tourSteps.length - 1) closeTour();
      else { tourIndex += 1; showTourStep(); }
    });

    const quizQuestions = [
      ["Tahap yang mengambil instruksi dari memori adalah…", ["Fetch", "Decode", "Execute", "Writeback"], 0, "Fetch mengambil instruksi berdasarkan alamat pada PC."],
      ["Komponen yang menerjemahkan opcode adalah…", ["ALU", "Control Unit", "MAR", "Register File"], 1, "Control Unit menerjemahkan opcode menjadi sinyal kendali."],
      ["Flag Z bernilai 1 ketika…", ["Hasil negatif", "Ada carry", "Hasil operasi nol", "Memori penuh"], 2, "Z berarti Zero, jadi aktif ketika hasil operasi sama dengan nol."],
      ["MAR berfungsi menyimpan…", ["Alamat memori", "Hasil ALU", "Opcode", "Output"], 0, "MAR adalah Memory Address Register."],
      ["Instruksi STORE digunakan untuk…", ["Mengambil data dari memori", "Menyimpan data ke memori", "Menghentikan CPU", "Melompat"], 1, "STORE menulis nilai register ke alamat memori data."]
    ];
    const quizAnswers = new Array(quizQuestions.length).fill(null);
    function renderQuiz() {
      elements.quizList.innerHTML = quizQuestions.map(([question, options], qIndex) => `
        <article class="quiz-question">
          <h3>${qIndex + 1}. ${question}</h3>
          <div class="quiz-options">
            ${options.map((option, oIndex) => {
              let cls = "quiz-option";
              if (quizAnswers[qIndex] !== null && oIndex === quizQuestions[qIndex][2]) cls += " correct";
              if (quizAnswers[qIndex] === oIndex && oIndex !== quizQuestions[qIndex][2]) cls += " wrong";
              return `<button class="${cls}" type="button" data-quiz-question="${qIndex}" data-quiz-option="${oIndex}">${option}</button>`;
            }).join("")}
          </div>
          <p class="quiz-feedback">${quizAnswers[qIndex] === null ? "" : quizQuestions[qIndex][3]}</p>
        </article>`).join("");
      const score = quizAnswers.filter((answer, index) => answer === quizQuestions[index][2]).length;
      elements.quizResult.textContent = `Skor: ${score} dari ${quizQuestions.length}${score === quizQuestions.length ? " — sempurna!" : ""}`;
    }
    elements.quizList.addEventListener("click", (event) => {
      const button = event.target.closest("[data-quiz-question]");
      if (!button) return;
      quizAnswers[Number(button.dataset.quizQuestion)] = Number(button.dataset.quizOption);
      renderQuiz();
    });
    renderQuiz();

    function launchConfetti() {
      const canvas = elements.confetti;
      if (!canvas || !canvas.getContext) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const colors = ["#8b5cf6", "#22d3ee", "#34d399", "#fbbf24", "#fb7185"];
      const pieces = Array.from({ length: 110 }, () => ({
        x: Math.random() * canvas.width,
        y: -30 - Math.random() * canvas.height * 0.35,
        size: 5 + Math.random() * 8,
        speed: 2 + Math.random() * 4,
        drift: -2 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        angle: Math.random() * Math.PI
      }));
      const started = performance.now();
      function frame(now) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        pieces.forEach((piece) => {
          piece.y += piece.speed;
          piece.x += piece.drift;
          piece.angle += 0.08;
          ctx.save();
          ctx.translate(piece.x, piece.y);
          ctx.rotate(piece.angle);
          ctx.fillStyle = piece.color;
          ctx.fillRect(-piece.size / 2, -piece.size / 2, piece.size, piece.size * 0.62);
          ctx.restore();
        });
        if (now - started < 2600) requestAnimationFrame(frame);
        else ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      requestAnimationFrame(frame);
    }

    document.querySelectorAll(".feature-card, .stat-card, .mode-card, .learn-card, .panel").forEach((item) => item.classList.add("reveal"));
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 });
      document.querySelectorAll(".reveal").forEach((item) => observer.observe(item));
    } else {
      document.querySelectorAll(".reveal").forEach((item) => item.classList.add("visible"));
    }

    try {
      const savedCode = localStorage.getItem("cpuSimulatorLabCode");
      if (savedCode) elements.editor.value = savedCode;
      const savedLearn = JSON.parse(localStorage.getItem("cpuSimulatorLabLearn") || "[]");
      document.querySelectorAll(".learn-check-input").forEach((item, index) => {
        item.checked = Boolean(savedLearn[index]);
      });
      updateLearnProgress();
    } catch (error) {
      // Abaikan bila penyimpanan browser tidak tersedia.
    }

    // Inisialisasi halaman dengan contoh pertama atau kode tersimpan.
    if (!elements.editor.value) elements.editor.value = PRESETS.add.code;
    updateLineNumbers();
    state.needsAssemble = true;
    assembleFromEditor();
    updateSpeedLabel();

    if (new URLSearchParams(window.location.search).has("selftest")) {
      runSelfTests();
    }
