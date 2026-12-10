// «دفتر آب من»: the child writes one water habit they changed at home and
// keeps it with its date, on the device.

import {
  COLORS,
  label,
  makeTopBar,
  makeButton,
  paintSky,
  panel,
  showToast,
  confirmCard,
  toPersian
} from '../ui/ui.js';
import { loadNotes, addNote, removeNote } from '../game/notebook.js';
import { haptic } from '../game/feedback.js';

const DESIGN_W = 380;
const DESIGN_H = 600;

export class NotebookScene extends Phaser.Scene {
  constructor() {
    super('Notebook');
  }

  init() {
    this.notes = loadNotes();
  }

  create() {
    this.buildField();
    this.build();

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      if (this.field) {
        this.field.remove();
        this.field = null;
      }
    });

    this.input.keyboard.on('keydown-ESC', () => this.leave());
    this.input.on('pointerdown', () => {
      if (this.field) this.field.blur();
    });
  }

  handleResize(gameSize) {
    this.cameras.resize(gameSize.width, gameSize.height);
    this.build();
  }

  leave() {
    if (this.field) this.field.blur();
    this.scene.start('Habits');
  }

  // The typing box is a text field of the browser, laid over the card, so the
  // child's own keyboard does the typing.
  buildField() {
    const field = document.createElement('input');
    field.type = 'text';
    field.maxLength = 100;
    field.dir = 'rtl';
    field.placeholder = 'یک عادت آب در خانه…';
    field.autocomplete = 'off';
    field.setAttribute('autocapitalize', 'off');
    field.setAttribute('spellcheck', 'false');

    const style = field.style;
    style.position = 'fixed';
    style.zIndex = '20';
    style.border = 'none';
    style.outline = 'none';
    style.background = 'transparent';
    style.color = '#13314a';
    style.fontFamily = '"Geeza Pro", "Vazirmatn", system-ui, sans-serif';
    style.textAlign = 'right';
    style.padding = '0px';

    document.body.appendChild(field);
    this.field = field;
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;

    this.tweens.killAll();
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);

    this.root.add(paintSky(this, [0xf2fbff, 0xebf8fd, 0xe4f4fb, 0xddeff8]));

    const bar = makeTopBar(this, {
      title: 'دفتر آب من',
      drops: 0,
      onBack: () => this.leave()
    });
    bar.pill.setVisible(false);
    this.root.add(bar);

    const cardScale = Math.min(1, (w - 24) / DESIGN_W, (h - 96) / DESIGN_H);
    const card = this.add.container(w / 2, h / 2);
    card.setScale(cardScale);
    this.root.add(card);

    card.add(panel(this, DESIGN_W, DESIGN_H, 28, COLORS.paper, 1));

    const top = -DESIGN_H / 2;

    const logo = this.add.image(0, top + 14 + 20, 'logo-water');
    logo.setDisplaySize(40, 40);
    card.add(logo);

    const title = label(this, 'دفتر آب من', {
      size: 17,
      color: COLORS.deep,
      bold: true
    }).setOrigin(0.5, 0);
    title.setPosition(0, logo.y + 20 + 6);
    card.add(title);

    const subtitle = label(this, 'یک عادت آب که در خانه عوض کردی بنویس.', {
      size: 11,
      color: COLORS.muted,
      wrap: DESIGN_W - 60
    }).setOrigin(0.5, 0);
    subtitle.setPosition(0, title.y + title.height + 2);
    card.add(subtitle);

    // --- the notes written before, newest first ---
    let noteY = subtitle.y + subtitle.height + 10;
    const shown = this.notes.slice(0, 4);

    if (shown.length === 0) {
      const empty = label(this, 'هنوز یادداشتی ننوشتی.', {
        size: 12,
        color: COLORS.gray
      }).setOrigin(0.5, 0);
      empty.setPosition(0, noteY + 10);
      card.add(empty);
    }

    shown.forEach((note, index) => {
      const text = label(this, note.text, {
        size: 12,
        color: COLORS.ink,
        align: 'right',
        wrap: DESIGN_W - 90
      }).setOrigin(1, 0);
      text.setPosition(DESIGN_W / 2 - 28, noteY);
      card.add(text);

      const date = label(this, toPersian(note.date), {
        size: 9,
        color: COLORS.gray
      }).setOrigin(1, 0);
      date.setPosition(DESIGN_W / 2 - 28, text.y + text.height + 1);
      card.add(date);

      this.paintBin(card, index, -DESIGN_W / 2 + 30, noteY + 9);

      const line = this.add.graphics();
      line.lineStyle(1, COLORS.mist, 1);
      line.beginPath();
      line.moveTo(-DESIGN_W / 2 + 28, date.y + date.height + 5);
      line.lineTo(DESIGN_W / 2 - 28, date.y + date.height + 5);
      line.strokePath();
      card.add(line);

      noteY = date.y + date.height + 10;
    });

    // --- the white box for a new note, with its save button ---
    const boxWidth = 236;
    const boxHeight = 54;
    const boxY = DESIGN_H / 2 - 180;
    const boxRight = DESIGN_W / 2 - 10;

    const box = this.add.graphics();
    box.fillStyle(COLORS.white, 1);
    box.fillRoundedRect(boxRight - boxWidth, boxY - boxHeight / 2, boxWidth, boxHeight, 14);
    box.lineStyle(2, COLORS.mist, 1);
    box.strokeRoundedRect(boxRight - boxWidth, boxY - boxHeight / 2, boxWidth, boxHeight, 14);
    card.add(box);

    const save = makeButton(this, {
      width: 84,
      height: 46,
      radius: 23,
      text: 'ذخیره',
      bg: COLORS.green,
      size: 15,
      onTap: () => this.saveNote()
    });
    save.setPosition(boxRight - boxWidth - 54, boxY);
    card.add(save);

    const toMap = makeButton(this, {
      width: DESIGN_W - 100,
      height: 46,
      radius: 23,
      text: 'برو به نقشه',
      bg: COLORS.teal,
      size: 16,
      onTap: () => this.scene.start('Map')
    });
    toMap.setPosition(0, DESIGN_H / 2 - 40);
    card.add(toMap);

    const signature = label(this, 'GH.MORADI', {
      size: 9,
      color: COLORS.gray
    }).setOrigin(0, 0.5);
    signature.setPosition(-DESIGN_W / 2 + 16, DESIGN_H / 2 - 14);
    card.add(signature);

    this.placeField(w, h, cardScale, boxRight, boxWidth, boxY, boxHeight);
  }

  // Puts the text field exactly over the white box of the card.
  placeField(w, h, cardScale, boxRight, boxWidth, boxY, boxHeight) {
    if (!this.field) return;

    const inset = 10;
    const localLeft = boxRight - boxWidth + inset;
    const localTop = boxY - boxHeight / 2 + inset;
    const localWidth = boxWidth - inset * 2;
    const localHeight = boxHeight - inset * 2;

    const style = this.field.style;
    style.left = `${Math.round(w / 2 + localLeft * cardScale)}px`;
    style.top = `${Math.round(h / 2 + localTop * cardScale)}px`;
    style.width = `${Math.round(localWidth * cardScale)}px`;
    style.height = `${Math.round(localHeight * cardScale)}px`;
    style.fontSize = `${Math.max(11, Math.round(13 * cardScale))}px`;
    style.display = 'block';
  }

  saveNote() {
    const value = this.field ? this.field.value : '';

    if (!value.trim()) {
      showToast(this, 'اول یک عادت را بنویس.');
      return;
    }

    this.notes = addNote(value);
    haptic('tick');

    if (this.field) {
      this.field.value = '';
      this.field.blur();
    }

    showToast(this, 'یادداشت ذخیره شد');
    this.build();
  }

  // The small bin beside a note. It only asks, then it takes the note away.
  paintBin(card, index, x, y) {
    const bin = this.add.container(x, y);

    const face = this.add.graphics();
    face.fillStyle(COLORS.mist, 1);
    face.fillCircle(0, 0, 13);
    bin.add(face);

    // The bundled symbol set has the bin under both names; take whichever
    // texture this build made.
    const name = this.textures.exists('icon-trash-2') ? 'icon-trash-2' : 'icon-trash';
    if (this.textures.exists(name)) {
      const glyph = this.add.image(0, 0, name);
      glyph.setDisplaySize(13, 13);
      glyph.setTint(COLORS.red);
      bin.add(glyph);
    }

    bin.setInteractive(
      new Phaser.Geom.Rectangle(-17, -17, 34, 34),
      Phaser.Geom.Rectangle.Contains
    );
    bin.on('pointerup', () => this.deleteNote(index));

    card.add(bin);
    return bin;
  }

  // A note goes away only after the short «پاک شود؟» card, so a stray tap on
  // the bin never loses what the child wrote.
  deleteNote(index) {
    if (!this.notes[index]) return;
    if (this.field) this.field.blur();

    confirmCard(
      this,
      'این یادداشت پاک شود؟',
      () => {
        this.notes = removeNote(index);
        haptic('tick');
        showToast(this, 'یادداشت پاک شد');
        this.build();
      },
      { yesText: 'پاک شود', noText: 'نه، بماند' }
    );
  }
}
