import { haptic } from '../haptics.js';
import { registerIcons } from '../icons.js';

const INK = '#e4eeeb';
const MUTED = '#788c8a';
const DIM = '#263533';
const TEAL = '#43f0cf';
const RED = '#ff746f';
const MONO = 'Menlo, Monaco, Consolas, monospace';

const MATERIALS = [
  { name: 'FORGED', color: '#9aa9a8', defense: 0, attack: 0 },
  { name: 'IRON', color: '#c2d1ce', defense: 2, attack: 1 },
  { name: 'BRONZE', color: '#d6a16b', defense: 1, attack: 3 },
  { name: 'SILVER', color: '#e0e9e7', defense: 1, attack: 2 },
  { name: 'MOON', color: '#4df3d0', defense: 3, attack: 2 }
];

const SLOTS = ['HEAD', 'CHEST', 'ARMS', 'LEGS', 'BOOTS'];
const GEAR = [
  ['Ash Hood', 'Iron Visor', 'Rune Crown'],
  ['Wanderer Coat', 'Scale Cuirass', 'Warden Plate'],
  ['Cloth Wraps', 'Steel Gauntlets', 'Rune Grips'],
  ['Road Leathers', 'Iron Greaves', 'Dread Tassets'],
  ['Silent Steps', 'Forged Sabatons', 'Moon Boots']
];

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  init() {
    this.mode = 'intro';
    this.round = 1;
    this.maxRounds = 3;
    this.gear = [0, 0, 0, 0, 0];
    this.material = 0;
    this.maxHp = 110;
    this.hp = this.maxHp;
    this.focus = 2;
    this.maxFocus = 3;
    this.enemyMaxHp = 64;
    this.enemyHp = this.enemyMaxHp;
    this.log = 'THE FORGE IS QUIET. THE WRAITHS ARE NOT.';
    this.coarsePointer = window.matchMedia('(any-pointer: coarse)').matches;
  }

  preload() {
    registerIcons(this, ['sword', 'shield', 'sparkles'], 48);
  }

  create() {
    this.ui = [];
    this.cursors = this.input.keyboard.createCursorKeys();
    this.input.keyboard.addCapture('SPACE,UP,DOWN,LEFT,RIGHT');
    this.input.keyboard.on('keydown-ENTER', () => this.confirm());
    this.input.keyboard.on('keydown-SPACE', () => this.confirmOrStrike());
    this.input.keyboard.on('keydown-A', () => this.performAction('rune'));
    this.input.keyboard.on('keydown-G', () => this.performAction('guard'));
    this.input.keyboard.on('keydown-P', () => this.togglePause());
    this.input.keyboard.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard.on('keydown-R', () => {
      if (this.mode === 'lost' || this.mode === 'won') this.resetRun();
    });
    this.input.keyboard.on('keydown', (event) => {
      if (event.repeat) return;
      const number = Number(event.key);
      if (!Number.isInteger(number) || this.mode === 'lost' || this.mode === 'won') return;
      if (number >= 1 && number <= 5) this.cycleGear(number - 1);
      else if (number >= 6 && number <= 9) this.chooseMaterial(number - 6);
      else if (number === 0) this.chooseMaterial(4);
    });
    this.input.on('pointerdown', () => {
      if (this.mode === 'intro') this.startRun();
      else if (this.mode === 'paused') this.resumeRun();
      else if (this.mode === 'lost' || this.mode === 'won') this.resetRun();
    });
    this.scale.on('resize', this.layout, this);
    this.layout(this.scale.gameSize);
  }

  confirm() {
    if (this.mode === 'intro') this.startRun();
    else if (this.mode === 'paused') this.resumeRun();
    else if (this.mode === 'lost' || this.mode === 'won') this.resetRun();
  }

  confirmOrStrike() {
    if (this.mode === 'intro') this.startRun();
    else if (this.mode === 'playing') this.performAction('strike');
    else if (this.mode === 'paused') this.resumeRun();
    else if (this.mode === 'lost' || this.mode === 'won') this.resetRun();
  }

  startRun() {
    if (this.mode !== 'intro') return;
    this.mode = 'playing';
    this.round = 1;
    this.maxRounds = 3;
    this.focus = 2;
    this.maxHp = this.calculateMaxHp();
    this.hp = this.maxHp;
    this.enemyMaxHp = this.enemyHealthForRound();
    this.enemyHp = this.enemyMaxHp;
    this.log = 'A WRAITH EMERGES FROM THE GLYPHS.';
    haptic('tick');
    this.refresh();
  }

  resetRun() {
    this.mode = 'playing';
    this.round = 1;
    this.focus = 2;
    this.maxHp = this.calculateMaxHp();
    this.hp = this.maxHp;
    this.enemyMaxHp = this.enemyHealthForRound();
    this.enemyHp = this.enemyMaxHp;
    this.log = 'A NEW HUNT BEGINS. STAND YOUR GROUND.';
    haptic('tick');
    this.refresh();
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.refresh();
    } else if (this.mode === 'paused') {
      this.resumeRun();
    }
  }

  resumeRun() {
    if (this.mode !== 'paused') return;
    this.mode = 'playing';
    this.refresh();
  }

  cycleGear(slot) {
    this.gear[slot] = (this.gear[slot] + 1) % GEAR[slot].length;
    const oldMax = this.maxHp;
    this.maxHp = this.calculateMaxHp();
    this.hp = Math.min(this.maxHp, this.hp + Math.max(0, this.maxHp - oldMax));
    haptic('tick');
    this.refresh();
  }

  chooseMaterial(index) {
    this.material = index;
    haptic('tick');
    this.refresh();
  }

  calculateMaxHp() {
    return 110 + this.gear[0] * 3 + this.gear[1] * 8;
  }

  defense() {
    return 2 + MATERIALS[this.material].defense + this.gear[2] * 2 + this.gear[3] + this.gear[4];
  }

  strikePower() {
    return 21 + MATERIALS[this.material].attack + this.gear[1] * 2 + this.gear[2] * 2;
  }

  enemyHealthForRound() {
    return 64 + (this.round - 1) * 18;
  }

  performAction(action) {
    if (this.mode !== 'playing') return;
    if (action === 'rune' && this.focus <= 0) {
      this.log = 'NO RUNES CHARGED. GUARD TO REKINDLE ONE.';
      this.refresh();
      return;
    }

    let damage = 0;
    let guarded = false;
    if (action === 'strike') {
      damage = this.strikePower() + Phaser.Math.Between(0, 4);
      this.log = `YOU STRIKE FOR ${damage} DAMAGE.`;
    } else if (action === 'rune') {
      this.focus -= 1;
      damage = 34 + MATERIALS[this.material].attack * 2 + Phaser.Math.Between(0, 4);
      this.log = `A RUNEBURST DEALS ${damage} DAMAGE.`;
      haptic('charge');
    } else {
      guarded = true;
      this.focus = Math.min(this.maxFocus, this.focus + 1);
      this.log = 'YOU RAISE YOUR GUARD. A RUNE REKINDLES.';
      haptic('tick');
    }

    if (damage > 0) this.enemyHp = Math.max(0, this.enemyHp - damage);
    if (this.enemyHp <= 0) {
      if (this.round >= this.maxRounds) {
        this.mode = 'won';
        this.log = 'THE LAST WRAITH FALLS. THE ARMORY IS YOURS.';
        haptic('impact');
      } else {
        this.round += 1;
        this.enemyMaxHp = this.enemyHealthForRound();
        this.enemyHp = this.enemyMaxHp;
        this.hp = Math.min(this.maxHp, this.hp + 24);
        this.focus = Math.min(this.maxFocus, this.focus + 1);
        this.log = `WRAITH DISPELLED. +24 VITALITY. FOE ${this.round} APPROACHES.`;
        haptic('impact');
      }
      this.refresh();
      return;
    }

    const incoming = 13 + this.round * 2 + Phaser.Math.Between(0, 4);
    const reduction = this.defense() + (guarded ? 16 : 0);
    const received = Math.max(1, incoming - reduction);
    this.hp = Math.max(0, this.hp - received);
    if (this.hp <= 0) {
      this.mode = 'lost';
      this.log = 'YOUR ARMOR BREAKS. THE FORGE FALLS SILENT.';
      haptic('impact');
    } else if (guarded) {
      this.log += `  ${received} DAMAGE BLOCKED.`;
    } else {
      this.log += `  THE WRAITH HITS FOR ${received}.`;
      haptic('impact');
    }
    this.refresh();
  }

  refresh() {
    this.layout(this.scale.gameSize);
  }

  addObject(object) {
    this.ui.push(object);
    return object;
  }

  text(value, x, y, size, color = INK, originX = 0.5, originY = 0.5, options = {}) {
    const object = this.add.text(x, y, value, {
      fontFamily: MONO,
      fontSize: `${size}px`,
      color,
      align: 'center',
      lineSpacing: -1,
      shadow: options.glow ? { offsetX: 0, offsetY: 0, color, blur: 7, stroke: false, fill: true } : undefined,
      fontStyle: options.bold ? 'bold' : 'normal'
    }).setOrigin(originX, originY);
    return this.addObject(object);
  }

  line(x1, y1, x2, y2, color = DIM, alpha = 0.9) {
    const line = this.add.line((x1 + x2) / 2, (y1 + y2) / 2, x1 - (x1 + x2) / 2, y1 - (y1 + y2) / 2, x2 - (x1 + x2) / 2, y2 - (y1 + y2) / 2, Phaser.Display.Color.ValueToColor(color).color, alpha);
    return this.addObject(line);
  }

  frame(x, y, width, height, color = DIM, fill = 0x07100f, fillAlpha = 1) {
    const object = this.add.rectangle(x, y, width, height, fill, fillAlpha);
    object.setStrokeStyle(1, Phaser.Display.Color.ValueToColor(color).color, 0.95);
    return this.addObject(object);
  }

  button(x, y, width, height, title, callback, accent = TEAL, fontSize = 8) {
    const object = this.frame(x, y, width, height, accent, 0x07100f, 1);
    object.setInteractive();
    object.on('pointerdown', callback);
    this.text(title, x, y, fontSize, accent, 0.5, 0.5, { bold: true });
    return object;
  }

  bar(x, y, width, value, max, color) {
    this.frame(x, y, width, 7, '#20312f', 0x0a1110, 1);
    const ratio = Math.max(0, Math.min(1, value / Math.max(1, max)));
    const fillWidth = Math.max(0, (width - 2) * ratio);
    if (fillWidth > 0) {
      const fill = this.add.rectangle(x - width / 2 + 1 + fillWidth / 2, y, fillWidth, 5, Phaser.Display.Color.ValueToColor(color).color, 1);
      this.addObject(fill);
    }
  }

  layout(gameSize) {
    if (!gameSize) return;
    const width = gameSize.width;
    const height = gameSize.height;
    this.cameras.resize(gameSize.width, gameSize.height);
    if (this.ui) {
      this.tweens.killAll();
      this.ui.forEach((object) => object.destroy());
    }
    this.ui = [];
    this.W = width;
    this.H = height;
    this.landscape = width > height;
    this.cameras.main.setBackgroundColor('#040708');

    const portrait = !this.landscape;
    const titleY = portrait ? height * 0.06 : 18;
    const slotLabelY = portrait ? Math.max(height * 0.093, titleY + 25) : 43;
    const slotsY = portrait ? slotLabelY + 16 : 58;
    const metalLabelY = portrait ? Math.max(height * 0.151, slotsY + 34) : 83;
    const metalsY = portrait ? metalLabelY + 16 : 99;
    const arenaTitleY = portrait ? Math.max(height * 0.219, metalsY + 32) : 128;
    const arenaTop = portrait ? arenaTitleY + 15 : 142;
    const arenaBottom = portrait ? height * 0.634 : height * 0.81;
    const heroY = portrait ? height * 0.405 : height * 0.49;
    const fighterLabelY = portrait ? height * 0.514 : height * 0.69;
    const barsY = portrait ? height * 0.552 : height * 0.75;
    const logY = portrait ? height * 0.602 : height * 0.81;
    const statsY = portrait ? height * 0.656 : height * 0.855;
    const controlsY = portrait ? height * 0.785 : height * 0.91;
    const fontScale = Math.max(6.4, Math.min(11.5, width / 37, height / 55));

    this.text('A S C I I   / /   R U N E   F O R G E', 12, 17, Math.max(7, width / 52), MUTED, 0, 0.5, { bold: true });
    this.text('LV 08  //  65 XP', width - 12, 17, Math.max(7, width / 55), TEAL, 1, 0.5);
    this.text('NEW ARMOR SETS', width / 2, titleY, Math.min(23, width / 15), INK, 0.5, 0.5, { bold: true, glow: true });
    this.line(12, titleY + (portrait ? 18 : 16), width - 12, titleY + (portrait ? 18 : 16), '#243634', 1);

    this.text('LOADOUT  /  TAP OR PRESS 1-5', 14, slotLabelY, 7.2, MUTED, 0, 0.5);
    const slotGap = 3;
    const slotWidth = (width - 28 - slotGap * (SLOTS.length - 1)) / SLOTS.length;
    SLOTS.forEach((slot, index) => {
      const x = 14 + slotWidth / 2 + index * (slotWidth + slotGap);
      const active = this.gear[index] > 0;
      this.button(x, slotsY, slotWidth, portrait ? 31 : 27, slot, () => this.cycleGear(index), active ? MATERIALS[this.material].color : '#53625f', Math.min(8.3, width / 48));
    });
    if (portrait) {
      const selectedNames = this.gear.map((tier, index) => GEAR[index][tier]).join('  /  ');
      this.text(selectedNames, width / 2, slotsY + 21, Math.max(5.8, Math.min(7.1, width / 58)), MUTED);
    }

    this.text('METAL  /  PICK OR PRESS 6-0', 14, metalLabelY, 7, MUTED, 0, 0.5);
    const materialGap = 4;
    const materialWidth = (width - 28 - materialGap * (MATERIALS.length - 1)) / MATERIALS.length;
    MATERIALS.forEach((material, index) => {
      const x = 14 + materialWidth / 2 + index * (materialWidth + materialGap);
      const selected = index === this.material;
      this.button(x, metalsY, materialWidth, portrait ? 23 : 21, material.name, () => this.chooseMaterial(index), selected ? material.color : '#465351', Math.max(6.2, Math.min(8, width / 48)));
    });

    this.text(`ARENA  //  WRAITH ${String(this.round).padStart(2, '0')} OF 03`, 14, arenaTitleY, 8, this.mode === 'playing' ? TEAL : MUTED, 0, 0.5, { bold: true });
    this.text(`DEF ${this.defense()}   ·   STR ${this.strikePower()}`, width - 14, arenaTitleY, 7.5, MUTED, 1, 0.5);
    this.line(14, arenaTop, width - 14, arenaTop, '#31504b', 0.9);
    this.line(14, arenaBottom, width - 14, arenaBottom, '#31504b', 0.9);
    this.line(14, arenaTop, 14, arenaBottom, '#1d3531', 0.75);
    this.line(width - 14, arenaTop, width - 14, arenaBottom, '#1d3531', 0.75);
    this.line(width / 2, arenaTop + 8, width / 2, arenaBottom - 8, '#15211f', 0.8);

    const heroX = width * (portrait ? 0.275 : 0.34);
    const enemyX = width * (portrait ? 0.725 : 0.69);
    const heroColor = MATERIALS[this.material].color;
    const artSize = Math.max(7, Math.min(fontScale, portrait ? width / 33 : height / 28));
    const hero = this.text(this.heroArt(), heroX, heroY, artSize, heroColor, 0.5, 0.5, { bold: true, glow: true });
    const enemy = this.text(this.enemyArt(), enemyX, heroY, artSize * 0.92, this.mode === 'won' ? MUTED : RED, 0.5, 0.5, { bold: true, glow: true });
    this.tweens.add({ targets: hero, y: hero.y - 3, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    if (this.mode === 'playing') {
      this.tweens.add({ targets: enemy, y: enemy.y + 3, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    const ambientGlyphs = ['ᚱ', '∴', '·', '⌁', 'ᚠ', '+', '∙', '⟡'];
    ambientGlyphs.forEach((glyph, index) => {
      const side = index % 2 === 0 ? 0.07 : 0.93;
      const y = arenaTop + 28 + ((index * 43) % Math.max(36, arenaBottom - arenaTop - 48));
      const rune = this.text(glyph, width * side, y, Math.max(8, artSize * 1.15), TEAL, 0.5, 0.5);
      rune.setAlpha(0.24 + (index % 3) * 0.08);
      this.tweens.add({ targets: rune, y: y - 7, alpha: 0.12, duration: 900 + index * 130, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });

    this.text('YOU  /  WARDEN', heroX, fighterLabelY, 7.4, heroColor, 0.5, 0.5, { bold: true });
    this.text(this.round >= 3 && this.mode === 'won' ? 'WRAITH  /  BANISHED' : 'WRAITH  /  HOLLOW', enemyX, fighterLabelY, 7.2, RED, 0.5, 0.5, { bold: true });
    const healthWidth = Math.max(58, width * (portrait ? 0.205 : 0.205));
    this.text(`HP ${this.hp}/${this.maxHp}`, heroX, barsY - 8, 6.6, MUTED);
    this.bar(heroX, barsY + 1, healthWidth, this.hp, this.maxHp, TEAL);
    this.text(`HP ${this.enemyHp}/${this.enemyMaxHp}`, enemyX, barsY - 8, 6.6, MUTED);
    this.bar(enemyX, barsY + 1, healthWidth, this.enemyHp, this.enemyMaxHp, RED);

    const runeMarks = Array.from({ length: this.maxFocus }, (_, index) => index < this.focus ? '◆' : '◇').join('  ');
    this.text(`RUNES ${runeMarks}`, width / 2, logY - 12, 7, TEAL);
    const logSize = Math.max(6.1, Math.min(8.2, width / 48));
    this.text(this.log, width / 2, logY + 2, logSize, this.mode === 'lost' ? RED : INK, 0.5, 0.5, { bold: true });
    this.text(`ARMOR ${this.defense()}  /  VITALITY ${this.hp}  /  FORGE ${this.round}/3`, width / 2, statsY, Math.max(6, Math.min(8, width / 50)), MUTED);

    if (this.coarsePointer) {
      const actionWidth = (width - 42) / 3;
      const actionHeight = portrait ? Math.min(49, height * 0.075) : 34;
      const actions = [
        { key: 'strike', icon: 'sword', color: heroColor },
        { key: 'guard', icon: 'shield', color: '#91a6a1' },
        { key: 'rune', icon: 'sparkles', color: TEAL }
      ];
      actions.forEach((action, index) => {
        const x = 14 + actionWidth / 2 + index * (actionWidth + 7);
        const button = this.frame(x, controlsY, actionWidth, actionHeight, action.color, 0x07100f, 1);
        button.setInteractive();
        button.on('pointerdown', () => this.performAction(action.key));
        const icon = this.add.image(x, controlsY - 2, `icon-${action.icon}`)
          .setTint(Phaser.Display.Color.ValueToColor(action.color).color)
          .setDisplaySize(Math.min(25, actionHeight * 0.52), Math.min(25, actionHeight * 0.52));
        this.addObject(icon);

      });
    } else {
      this.text('SPACE STRIKE    G GUARD    A RUNE    P PAUSE', width / 2, controlsY, 8, MUTED, 0.5, 0.5, { bold: true });
    }

    if (portrait) {
      this.text('TAB TO EQUIP  ·  BREAK THE WRAITHS  ·  R RESTART', width / 2, height * 0.952, Math.max(5.7, Math.min(7, width / 57)), '#43524f');
    }

    if (this.mode === 'intro') this.drawOverlay('intro');
    else if (this.mode === 'paused') this.drawOverlay('paused');
    else if (this.mode === 'lost' || this.mode === 'won') this.drawOverlay(this.mode);
  }

  heroArt() {
    const head = [
      ['       .-^^-.', '      /######\\', '     |##....##|'],
      ['       ______', '      /######\\', '     |##|##|##|'],
      ['        /\\', '       /####\\', '      |##< >##|']
    ][this.gear[0]];
    const chest = [
      ['      /######\\', '     /##[<>]##\\', '     |########|'],
      ['     /|######|\\', '     ||#====#||', '     ||######||'],
      ['     /|#[][]#|\\', '     ||##<>##||', '     ||#######||']
    ][this.gear[1]];
    const arms = [
      '   /###/|    |\\###\\',
      '  /####/|####|\\####\\',
      ' /##/##/|[##]|\\##\\##\\'
    ][this.gear[2]];
    const legs = [
      '       /##|  |##\\',
      '      /###|  |###\\',
      '     /####|  |####\\'
    ][this.gear[3]];
    const boots = [
      '      /##/    \\##\\',
      '     /###/    \\###\\',
      '    /####/    \\####\\'
    ][this.gear[4]];
    return [...head, arms, ...chest, legs, '      |###|  |###|', boots].join('\n');
  }

  enemyArt() {
    return [
      '       .-..-.',
      '      (x xx x)',
      '    .-/######\\-.',
      '   /###/####\\###\\',
      '   |####<##>####|',
      '   \\##/ || \\##/',
      '      /####\\',
      '     /##/\\##\\',
      '   .-##/  \\##-.',
      '  /___/    \\___\\'
    ].join('\n');
  }

  drawOverlay(type) {
    const width = this.W;
    const height = this.H;
    const compact = height < 600;
    const boxWidth = Math.min(width - 32, 440);
    const boxHeight = Math.min(height * 0.25, compact ? 145 : 190);
    const centerY = height * (this.landscape ? 0.53 : 0.49);
    const accent = type === 'lost' ? RED : TEAL;
    const panel = this.frame(width / 2, centerY, boxWidth, boxHeight, accent, 0x040809, 0.97);
    if (type === 'intro') {
      this.text('THE LAST ARMORY', width / 2, centerY - boxHeight * 0.31, compact ? 15 : 19, INK, 0.5, 0.5, { bold: true, glow: true });
      this.text('Equip a set. Break three wraiths.\nEvery metal changes your defense and strike.', width / 2, centerY - 1, compact ? 8 : 10, MUTED);
      this.text(this.coarsePointer ? 'TAP ANYWHERE TO ENTER' : 'PRESS ENTER TO ENTER', width / 2, centerY + boxHeight * 0.32, 8.5, TEAL, 0.5, 0.5, { bold: true });
      panel.setInteractive();
      panel.on('pointerdown', () => this.startRun());
    } else if (type === 'paused') {
      this.text('PAUSED', width / 2, centerY - 20, 19, INK, 0.5, 0.5, { bold: true });
      this.text('The wraith waits beyond the veil.', width / 2, centerY + 10, 9, MUTED);
      this.text('TAP / ENTER TO RETURN', width / 2, centerY + 35, 8, TEAL, 0.5, 0.5, { bold: true });
      panel.setInteractive();
      panel.on('pointerdown', () => this.resumeRun());
    } else {
      const won = type === 'won';
      this.text(won ? 'THE FORGE IS YOURS' : 'ARMOR SHATTERED', width / 2, centerY - boxHeight * 0.25, compact ? 14 : 18, won ? TEAL : RED, 0.5, 0.5, { bold: true, glow: true });
      this.text(won ? 'Three wraiths banished. Your legend begins.' : `You reached forge ${this.round} of 3. Refit and return.`, width / 2, centerY + 1, compact ? 7 : 9, MUTED);
      this.text(this.coarsePointer ? 'TAP TO FORGE AGAIN' : 'PRESS R OR ENTER TO RETRY', width / 2, centerY + boxHeight * 0.29, 8.2, TEAL, 0.5, 0.5, { bold: true });
      panel.setInteractive();
      panel.on('pointerdown', () => this.resetRun());
    }
  }
}
