// «رکوردهای کلاس»: the best the class has done in its matches, one row for the
// highest score of a team, one for the team with the most wins, one for the
// longest run of wins and one for the busiest day.

import {
  COLORS,
  label,
  makeTopBar,
  makeButton,
  paintSky,
  panel,
  showToast,
  toPersian
} from '../ui/ui.js';
import { TEAMS } from '../game/teams.js';
import { loadMatches } from '../game/match.js';
import { loadNames } from '../game/names.js';
import { persianDate } from '../game/date.js';

const DESIGN_W = 380;
const DESIGN_H = 400;

export class RecordsScene extends Phaser.Scene {
  constructor() {
    super('Records');
  }

  init(data) {
    // The screen the teacher came from, which the back button returns to.
    this.from = (data && data.from) || 'Map';
    this.matches = loadMatches();
    this.names = loadNames();
    this.saving = false;
  }

  create() {
    this.build();

    this.scale.on('resize', this.handleResize, this);
    this.input.keyboard.on('keydown', this.handleKey, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      this.input.keyboard.off('keydown', this.handleKey, this);
    });
  }

  handleResize(gameSize) {
    this.cameras.resize(gameSize.width, gameSize.height);
    this.build();
  }

  // Enter and Escape go back to the class table; S saves the card.
  handleKey(event) {
    if (event.key === 'Enter' || event.key === 'Escape') this.leave();
    else if (event.key.toLowerCase() === 's') this.saveCard();
  }

  leave() {
    this.scene.start('Leaderboard', { from: this.from });
  }

  teamName(team) {
    return this.names[team.id] || team.name;
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;

    this.tweens.killAll();
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);

    this.root.add(paintSky(this, [0xf2fbff, 0xebf8fd, 0xe4f4fb, 0xddeff8]));

    const bar = makeTopBar(this, {
      title: 'رکوردهای کلاس',
      drops: 0,
      onBack: () => this.leave()
    });
    // The card counts records, not drops, so the counter stays hidden.
    bar.pill.setVisible(false);
    this.root.add(bar);

    const cardScale = Math.min(1, (w - 24) / DESIGN_W, (h - 96) / DESIGN_H);
    const card = this.add.container(w / 2, h / 2);
    card.setScale(cardScale);
    this.root.add(card);

    card.add(panel(this, DESIGN_W, DESIGN_H, 28, COLORS.paper, 1));

    this.paintCard(card, DESIGN_W, DESIGN_H);

    // --- the way to the map, and the picture of the card ---
    const buttonWidth = (DESIGN_W - 70) / 2;
    const buttonY = DESIGN_H / 2 - 44;

    const toMap = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'برو به نقشه',
      bg: COLORS.teal,
      size: 13,
      onTap: () => this.scene.start('Map')
    });
    toMap.setPosition((buttonWidth + 10) / 2, buttonY);
    card.add(toMap);

    const save = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'ذخیرهٔ رکوردها',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 12,
      onTap: () => this.saveCard()
    });
    save.setPosition(-(buttonWidth + 10) / 2, buttonY);
    card.add(save);
  }

  // The records of the class, each with the symbol of its own kind, the colour
  // of its team and the value it reached. No match means no record.
  records() {
    if (this.matches.length === 0) return [];

    const rows = [];

    // --- the highest score one team reached in one match ---
    let best = null;
    this.matches.forEach((match) => {
      match.teams.forEach((team, place) => {
        const base = TEAMS[place];
        if (!base) return;
        if (!best || team.drops > best.drops) {
          best = { base, drops: team.drops, date: match.date };
        }
      });
    });

    if (best) {
      rows.push({
        icon: 'trophy',
        color: best.base.color,
        title: 'بیشترین امتیاز یک تیم',
        value: `${this.teamName(best.base)} · ${toPersian(best.drops)} قطره · ${persianDate(
          best.date
        )}`
      });
    }

    // --- the wins of every team, and the longest run of wins in a row ---
    const counts = TEAMS.map(() => 0);
    let runPlace = -1;
    let run = 0;
    let streak = null;

    this.matches.forEach((match) => {
      const place = match.teams.findIndex((team) => team.name === match.winner);

      if (place < 0 || place >= TEAMS.length) {
        runPlace = -1;
        run = 0;
        return;
      }

      counts[place] += 1;

      if (place === runPlace) run += 1;
      else {
        runPlace = place;
        run = 1;
      }

      if (!streak || run > streak.run) streak = { base: TEAMS[place], run };
    });

    const most = Math.max(0, ...counts);
    if (most > 0) {
      const base = TEAMS[counts.indexOf(most)];
      rows.push({
        icon: 'star',
        color: base.color,
        title: 'تیمی که بیشترین برد دارد',
        value: `${this.teamName(base)} · ${toPersian(most)} برد`
      });
    }

    if (streak && streak.run > 0) {
      rows.push({
        icon: 'sparkles',
        color: streak.base.color,
        title: 'بیشترین برد پشت‌سرهم',
        value: `${this.teamName(streak.base)} · ${toPersian(streak.run)} برد`
      });
    }

    // --- the day the most matches were played ---
    const days = new Map();
    this.matches.forEach((match) => {
      days.set(match.date, (days.get(match.date) || 0) + 1);
    });

    let busy = null;
    days.forEach((count, date) => {
      if (!busy || count > busy.count) busy = { date, count };
    });

    if (busy) {
      rows.push({
        icon: 'clock',
        color: COLORS.tealDark,
        title: 'روزی که بیشترین مسابقه داشت',
        value: `${persianDate(busy.date)} · ${toPersian(busy.count)} مسابقه`
      });
    }

    return rows;
  }

  // Everything the card holds, at its own size.
  paintCard(card, cardWidth, cardHeight) {
    const top = -cardHeight / 2;

    const logo = this.add.image(0, top + 38, 'logo-water');
    logo.setDisplaySize(44, 44);
    card.add(logo);

    const title = label(this, 'بهترین‌های کلاس', {
      size: 13,
      color: COLORS.teal,
      bold: true,
      wrap: cardWidth - 60
    }).setOrigin(0.5, 0);
    title.setPosition(0, top + 68);
    card.add(title);

    // --- one row per record, from the top of the list ---
    const rows = this.records();
    const rowsTop = top + 104;
    const rowHeight = 40;

    if (rows.length === 0) {
      const empty = label(this, 'هنوز رکوردی نیست', {
        size: 13,
        color: COLORS.gray,
        wrap: cardWidth - 60
      }).setOrigin(0.5, 0);
      empty.setPosition(0, rowsTop + 30);
      card.add(empty);
    }

    rows.forEach((record, row) => {
      const rowY = rowsTop + row * rowHeight;

      // the round badge of the record, in the colour of its team
      const plate = this.add.graphics();
      plate.fillStyle(record.color, 1);
      plate.fillCircle(cardWidth / 2 - 30, rowY + 18, 12);
      card.add(plate);

      const symbol = this.add.image(cardWidth / 2 - 30, rowY + 18, `icon-${record.icon}`);
      symbol.setDisplaySize(13, 13);
      symbol.setTint(COLORS.white);
      card.add(symbol);

      // the kind of the record, small, above its value
      const name = label(this, record.title, {
        size: 9,
        color: COLORS.muted
      }).setOrigin(1, 0.5);
      name.setPosition(cardWidth / 2 - 50, rowY + 12);
      card.add(name);

      const value = label(this, record.value, {
        size: 11,
        color: record.color,
        bold: true
      }).setOrigin(1, 0.5);
      value.setPosition(cardWidth / 2 - 50, rowY + 28);
      card.add(value);

      // a thin line under every row
      const rule = this.add.graphics();
      rule.lineStyle(1, COLORS.mist, 1);
      rule.beginPath();
      rule.moveTo(-cardWidth / 2 + 24, rowY + rowHeight - 4);
      rule.lineTo(cardWidth / 2 - 18, rowY + rowHeight - 4);
      rule.strokePath();
      card.add(rule);
    });

    const signature = label(this, 'GH.MORADI', {
      size: 9,
      color: COLORS.gray
    }).setOrigin(0, 0.5);
    signature.setPosition(-cardWidth / 2 + 16, cardHeight / 2 - 14);
    card.add(signature);
  }

  // Puts the whole card into one picture and hands it to the device, so the
  // teacher can keep it or print it.
  saveCard() {
    if (this.saving) return;
    this.saving = true;

    const shot = this.add.renderTexture(0, 0, DESIGN_W, DESIGN_H);
    shot.setOrigin(0, 0);
    shot.setVisible(false);

    // A copy of the card at its own size, off screen, drawn into the picture.
    const copy = this.add.container(-4000, -4000);
    copy.add(panel(this, DESIGN_W, DESIGN_H, 28, COLORS.paper, 1));
    this.paintCard(copy, DESIGN_W, DESIGN_H);

    shot.capture(copy, {
      x: DESIGN_W / 2,
      y: DESIGN_H / 2,
      scale: 1,
      transform: 'local'
    });
    shot.render();
    copy.destroy(true);

    shot.snapshot((image) => {
      shot.destroy();
      this.saving = false;

      if (!image) {
        showToast(this, 'این دستگاه اجازه نمی‌دهد رکوردها ذخیره شود.');
        return;
      }
      this.sharePicture(image);
    });
  }

  sharePicture(image) {
    // The picture can still be decoding, so it is drawn once it is ready.
    if (!image.complete) {
      image.onload = () => this.sharePicture(image);
      image.onerror = () => showToast(this, 'رکوردها ذخیره نشد؛ دوباره امتحان کن.');
      return;
    }

    // Twice the size, so the picture is sharp when it is printed or sent.
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = image.width * scale;
    canvas.height = image.height * scale;

    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/png');
    const name = 'رکوردهای-کلاس.png';
    const file = this.dataUrlToFile(dataUrl, name);

    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator
        .share({ files: [file], title: 'رکوردهای کلاس' })
        .then(() => showToast(this, 'رکوردها ذخیره شد'))
        .catch(() => showToast(this, 'رکوردها ذخیره نشد؛ دوباره امتحان کن.'));
      return;
    }

    // No picture sheet on this device: the picture is offered as a download.
    try {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast(this, 'رکوردها ذخیره شد');
    } catch (error) {
      showToast(this, 'این دستگاه اجازه نمی‌دهد رکوردها ذخیره شود.');
    }
  }

  dataUrlToFile(dataUrl, name) {
    if (typeof File !== 'function') return null;

    try {
      const parts = dataUrl.split(',');
      const mime = parts[0].match(/:(.*?);/)[1];
      const binary = window.atob(parts[1]);
      const bytes = new Uint8Array(binary.length);

      for (let index = 0; index < binary.length; index++) {
        bytes[index] = binary.charCodeAt(index);
      }
      return new File([bytes], name, { type: mime });
    } catch (error) {
      return null;
    }
  }
}
