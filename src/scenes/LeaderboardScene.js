// «جدول امتیاز کلاس»: every match the class played, the newest at the top, and
// how many wins each of the three teams has. The table can be saved as a picture.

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
import { TEAMS } from '../game/teams.js';
import { loadMatches, streakPlace, clearMatch } from '../game/match.js';
import { loadWins, clearWins } from '../game/wins.js';
import { loadNames } from '../game/names.js';
import { persianDate, persianMonth } from '../game/date.js';
import { todayKey } from '../game/challenge.js';

const DESIGN_W = 380;
const DESIGN_H = 410;

const GOLD = 0xf2b93b;

export class LeaderboardScene extends Phaser.Scene {
  constructor() {
    super('Leaderboard');
  }

  init(data) {
    // The screen the teacher came from, which the back button returns to.
    this.from = (data && data.from) || 'Map';
    this.matches = loadMatches();
    this.wins = loadWins();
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

  // Enter and Escape leave the table; S saves it as a picture and D asks about
  // taking the saved matches away.
  handleKey(event) {
    if (event.key === 'Enter' || event.key === 'Escape') this.leave();
    else if (event.key.toLowerCase() === 's') this.saveTable();
    else if (event.key.toLowerCase() === 'd') this.askClear();
  }

  leave() {
    this.scene.start('Teacher', { from: this.from });
  }

  // Asks first: every saved match and the wins of the teams go only when the
  // teacher says yes, and nothing changes when the card is closed otherwise.
  askClear() {
    confirmCard(
      this,
      'همهٔ مسابقه‌ها پاک شوند؟',
      () => {
        clearMatch();
        clearWins();
        this.matches = loadMatches();
        this.wins = loadWins();
        this.build();
        showToast(this, 'همهٔ مسابقه‌ها پاک شد');
      },
      { yesText: 'پاک شوند', noText: 'نه، بمانند' }
    );
  }

  // The team with the most wins of the matches played in this Persian month,
  // and how many it has; none when this month has no match yet. The teams of a
  // stored match stand in the order of TEAMS, so the winner is counted by place.
  monthChampion() {
    const month = persianMonth(todayKey());
    const matches = this.matches.filter((match) => persianMonth(match.date) === month);
    if (matches.length === 0) return { team: null, wins: 0 };

    const wins = TEAMS.map(() => 0);

    matches.forEach((match) => {
      const place = match.teams.findIndex((team) => team.name === match.winner);
      if (place >= 0 && place < wins.length) wins[place] += 1;
    });

    const best = Math.max(0, ...wins);
    if (best === 0) return { team: null, wins: 0 };

    return { team: TEAMS[wins.indexOf(best)], wins: best };
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;

    this.tweens.killAll();
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);

    this.root.add(paintSky(this, [0xf2fbff, 0xebf8fd, 0xe4f4fb, 0xddeff8]));

    const bar = makeTopBar(this, {
      title: 'جدول امتیاز کلاس',
      drops: 0,
      onBack: () => this.leave()
    });
    // The table counts wins, not drops, so the counter stays hidden.
    bar.pill.setVisible(false);
    this.root.add(bar);

    const cardScale = Math.min(1, (w - 24) / DESIGN_W, (h - 96) / DESIGN_H);
    const card = this.add.container(w / 2, h / 2);
    card.setScale(cardScale);
    this.root.add(card);

    card.add(panel(this, DESIGN_W, DESIGN_H, 28, COLORS.paper, 1));

    this.paintCard(card, DESIGN_W, DESIGN_H);

    // --- the map, the picture of the table and taking the matches away ---
    const buttonWidth = (DESIGN_W - 48) / 3;
    const buttonPitch = buttonWidth + 8;
    const buttonY = DESIGN_H / 2 - 44;

    const toMap = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'برو به نقشه',
      bg: COLORS.teal,
      size: 11,
      onTap: () => this.scene.start('Map')
    });
    toMap.setPosition(buttonPitch, buttonY);
    card.add(toMap);

    const save = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'ذخیرهٔ جدول',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 10,
      onTap: () => this.saveTable()
    });
    save.setPosition(0, buttonY);
    card.add(save);

    const clear = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'پاک کردن مسابقه‌ها',
      bg: COLORS.white,
      fg: COLORS.red,
      size: 9,
      onTap: () => this.askClear()
    });
    clear.setPosition(-buttonPitch, buttonY);
    card.add(clear);

    // --- the chart of the three teams, and the records of the class ---
    const lowerWidth = (DESIGN_W - 70) / 2;
    const lowerY = DESIGN_H / 2 - 104;

    const chart = makeButton(this, {
      width: lowerWidth,
      height: 44,
      radius: 22,
      text: 'نمودار تیم‌ها',
      bg: COLORS.tealDark,
      size: 12,
      onTap: () => this.scene.start('Chart', { from: this.from })
    });
    chart.setPosition((lowerWidth + 10) / 2, lowerY);
    card.add(chart);

    const records = makeButton(this, {
      width: lowerWidth,
      height: 44,
      radius: 22,
      text: 'رکوردهای کلاس',
      bg: COLORS.sand,
      fg: COLORS.deep,
      size: 12,
      onTap: () => this.scene.start('Records', { from: this.from })
    });
    records.setPosition(-(lowerWidth + 10) / 2, lowerY);
    card.add(records);
  }

  // Everything the table card holds, at its own size: the screen draws it and
  // so does the picture that «ذخیرهٔ جدول» makes.
  paintCard(card, cardWidth, cardHeight) {
    const top = -cardHeight / 2;

    // --- the wins of the three teams, at the top of the card ---
    const badgeY = top + 32;
    const badgePitch = 92;
    const streak = streakPlace(this.matches);

    TEAMS.forEach((team, index) => {
      const wins = this.wins[team.id] || 0;
      const x = (1 - index) * badgePitch;

      const plate = this.add.graphics();
      plate.fillStyle(wins > 0 ? team.color : COLORS.mist, 1);
      plate.fillCircle(x, badgeY, 20);
      card.add(plate);

      const symbol = this.add.image(x, badgeY, `icon-${team.icon}`);
      symbol.setDisplaySize(20, 20);
      symbol.setTint(wins > 0 ? COLORS.white : COLORS.gray);
      card.add(symbol);

      // Three wins in a row: a small gold star on the corner of the badge.
      if (streak === index) {
        const mark = this.add.graphics();
        mark.fillStyle(COLORS.paper, 1);
        mark.fillCircle(x + 15, badgeY - 15, 8);
        card.add(mark);

        const star = this.add.image(x + 15, badgeY - 15, 'icon-star');
        star.setDisplaySize(13, 13);
        star.setTint(GOLD);
        card.add(star);
      }

      const count = label(this, `${toPersian(wins)} برد`, {
        size: 10,
        color: wins > 0 ? team.color : COLORS.gray,
        bold: true
      }).setOrigin(0.5, 0);
      count.setPosition(x, badgeY + 24);
      card.add(count);
    });

    // --- the champion of this month, under the badges of the teams ---
    const month = this.monthChampion();
    const monthY = top + 80;

    if (month.team) {
      const symbol = this.add.image(cardWidth / 2 - 26, monthY, `icon-${month.team.icon}`);
      symbol.setDisplaySize(14, 14);
      symbol.setTint(month.team.color);
      card.add(symbol);

      const name = this.names[month.team.id] || month.team.name;
      const line = label(this, `قهرمان این ماه: ${name} · ${toPersian(month.wins)} برد`, {
        size: 10,
        color: month.team.color,
        bold: true
      }).setOrigin(1, 0.5);
      line.setPosition(cardWidth / 2 - 38, monthY);
      card.add(line);
    } else {
      const empty = label(this, 'این ماه مسابقه‌ای انجام نشده', {
        size: 10,
        color: COLORS.gray
      }).setOrigin(0.5, 0.5);
      empty.setPosition(0, monthY);
      card.add(empty);
    }

    // --- one row per match, the newest at the top of the list ---
    const rows = this.matches.slice(-5).reverse();
    const rowsTop = top + 106;
    const rowHeight = 34;

    if (rows.length === 0) {
      const empty = label(this, 'هنوز مسابقه‌ای انجام نشده', {
        size: 13,
        color: COLORS.gray,
        wrap: cardWidth - 60
      }).setOrigin(0.5, 0);
      empty.setPosition(0, rowsTop + 20);
      card.add(empty);
    }

    rows.forEach((match, row) => {
      const rowY = rowsTop + row * rowHeight;
      const lineY = rowY + 10;

      // the day of that match, small, at the right end of the row
      const date = label(this, persianDate(match.date), {
        size: 9,
        color: COLORS.gray
      }).setOrigin(1, 0.5);
      date.setPosition(cardWidth / 2 - 18, lineY);
      card.add(date);

      // the winner of that match, beside its date
      const winner = label(this, match.winner || '—', {
        size: 11,
        color: COLORS.deep,
        bold: true
      }).setOrigin(1, 0.5);
      winner.setPosition(cardWidth / 2 - 28 - date.width, lineY);
      card.add(winner);

      // the scores of the three teams, each in the colour of its own team
      match.teams.forEach((team, index) => {
        const base = TEAMS[index];
        const score = label(this, toPersian(team.drops), {
          size: 12,
          color: base ? base.color : COLORS.muted,
          bold: true
        }).setOrigin(0.5, 0.5);
        score.setPosition(-cardWidth / 2 + 26 + (2 - index) * 36, lineY);
        card.add(score);
      });

      // a thin line under every row
      const rule = this.add.graphics();
      rule.lineStyle(1, COLORS.mist, 1);
      rule.beginPath();
      rule.moveTo(-cardWidth / 2 + 26, rowY + 20);
      rule.lineTo(cardWidth / 2 - 18, rowY + 20);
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

  // Puts the whole table into one picture and hands it to the device, so the
  // class can keep it or send it to the teacher.
  saveTable() {
    if (this.saving) return;
    this.saving = true;

    const shot = this.add.renderTexture(0, 0, DESIGN_W, DESIGN_H);
    shot.setOrigin(0, 0);
    shot.setVisible(false);

    // A copy of the table at its own size, off screen, drawn into the picture.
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
        showToast(this, 'این دستگاه اجازه نمی‌دهد جدول ذخیره شود.');
        return;
      }
      this.sharePicture(image);
    });
  }

  sharePicture(image) {
    // The picture can still be decoding, so it is drawn once it is ready.
    if (!image.complete) {
      image.onload = () => this.sharePicture(image);
      image.onerror = () => showToast(this, 'جدول ذخیره نشد؛ دوباره امتحان کن.');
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
    const name = 'جدول-امتیاز-کلاس.png';
    const file = this.dataUrlToFile(dataUrl, name);

    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator
        .share({ files: [file], title: 'جدول امتیاز کلاس' })
        .then(() => showToast(this, 'جدول ذخیره شد'))
        .catch(() => showToast(this, 'جدول ذخیره نشد؛ دوباره امتحان کن.'));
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
      showToast(this, 'جدول ذخیره شد');
    } catch (error) {
      showToast(this, 'این دستگاه اجازه نمی‌دهد جدول ذخیره شود.');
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
