// «نمودار تیم‌ها»: the score of the three class teams over the last matches,
// as three lines going up the card, with the day of every match under them. The
// card can be saved as a picture.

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
const DESIGN_H = 380;

/// The matches of the chart: the last five, the oldest on the left.
const SHOWN = 5;

export class ChartScene extends Phaser.Scene {
  constructor() {
    super('Chart');
  }

  init(data) {
    // The screen the teacher came from, which the back button returns to.
    this.from = (data && data.from) || 'Map';
    this.matches = loadMatches().slice(-SHOWN);
    // The names the teacher gave the teams, kept on this device.
    this.names = loadNames();
    this.saving = false;

    // The line of one point, which a tap brings under the chart for a moment.
    this.sentence = null;
    this.sentenceTimer = null;
  }

  create() {
    this.build();

    this.scale.on('resize', this.handleResize, this);
    this.input.keyboard.on('keydown', this.handleKey, this);
    // A tap anywhere else takes the line of the point away again.
    this.input.on('pointerdown', this.clearDetails, this);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      this.input.keyboard.off('keydown', this.handleKey, this);
      this.input.off('pointerdown', this.clearDetails, this);
    });
  }

  handleResize(gameSize) {
    this.cameras.resize(gameSize.width, gameSize.height);
    this.build();
  }

  // Enter and Escape leave the chart; S saves it as a picture.
  handleKey(event) {
    if (event.key === 'Enter' || event.key === 'Escape') this.leave();
    else if (event.key.toLowerCase() === 's') this.saveChart();
  }

  leave() {
    this.scene.start('Leaderboard', { from: this.from });
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;

    this.tweens.killAll();
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);
    this.sentence = null;

    this.root.add(paintSky(this, [0xf2fbff, 0xebf8fd, 0xe4f4fb, 0xddeff8]));

    const bar = makeTopBar(this, {
      title: 'نمودار تیم‌ها',
      drops: 0,
      onBack: () => this.leave()
    });
    // The chart counts the scores of the match, not the player's drops.
    bar.pill.setVisible(false);
    this.root.add(bar);

    const cardScale = Math.min(1, (w - 24) / DESIGN_W, (h - 96) / DESIGN_H);
    const card = this.add.container(w / 2, h / 2);
    card.setScale(cardScale);
    this.root.add(card);

    card.add(panel(this, DESIGN_W, DESIGN_H, 28, COLORS.paper, 1));

    this.paintCard(card, DESIGN_W, DESIGN_H);

    // --- the line of one point, under the chart and out of the way ---
    this.sentence = label(this, '', {
      size: 11,
      color: COLORS.deep,
      bold: true,
      wrap: DESIGN_W - 60
    }).setOrigin(0.5, 0);
    this.sentence.setPosition(0, DESIGN_H / 2 - 104);
    this.sentence.setAlpha(0);
    card.add(this.sentence);

    // --- the way to the map, the champion card and the picture ---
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

    const champion = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'قهرمان کلاس',
      bg: 0xf2e5c6,
      fg: COLORS.deep,
      size: 11,
      onTap: () => this.scene.start('Champion', { from: this.from })
    });
    champion.setPosition(0, buttonY);
    card.add(champion);

    const save = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'ذخیرهٔ نمودار',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 11,
      onTap: () => this.saveChart()
    });
    save.setPosition(-buttonPitch, buttonY);
    card.add(save);
  }

  // Everything the chart card holds, at its own size: the screen draws it and
  // so does the picture that «ذخیرهٔ نمودار» makes.
  paintCard(card, cardWidth, cardHeight) {
    const top = -cardHeight / 2;

    const title = label(this, 'امتیاز پنج مسابقهٔ اخیر', {
      size: 13,
      color: COLORS.deep,
      bold: true,
      wrap: cardWidth - 60
    }).setOrigin(0.5, 0);
    title.setPosition(0, top + 16);
    card.add(title);

    // --- the symbols of the three teams with their names, in their colours ---
    const cellPitch = 110;
    const symbolY = top + 48;

    TEAMS.forEach((team, index) => {
      const centre = (1 - index) * cellPitch;
      const symbolX = centre + 42;

      const symbol = this.add.image(symbolX, symbolY, `icon-${team.icon}`);
      symbol.setDisplaySize(20, 20);
      symbol.setTint(team.color);
      card.add(symbol);

      // The name beside its symbol, small and in the colour of the team.
      const name = label(this, this.names[team.id] || team.name, {
        size: 10,
        color: team.color,
        bold: true,
        align: 'right',
        wrap: 66
      }).setOrigin(1, 0.5);
      name.setPosition(symbolX - 16, symbolY);
      card.add(name);
    });

    // --- the frame of the chart: a short vertical axis and a long one ---
    const plotLeft = -cardWidth / 2 + 34;
    const plotRight = cardWidth / 2 - 30;
    const plotTop = top + 78;
    const plotBottom = top + 250;

    const axis = this.add.graphics();
    axis.lineStyle(2, COLORS.mist, 1);
    axis.beginPath();
    axis.moveTo(plotLeft, plotTop);
    axis.lineTo(plotLeft, plotBottom);
    axis.lineTo(plotRight, plotBottom);
    axis.strokePath();
    card.add(axis);

    const matches = this.matches;

    if (matches.length === 0) {
      const empty = label(this, 'هنوز مسابقه‌ای انجام نشده', {
        size: 13,
        color: COLORS.gray,
        wrap: cardWidth - 60
      }).setOrigin(0.5, 0);
      empty.setPosition(0, (plotTop + plotBottom) / 2 - 10);
      card.add(empty);
    }

    if (matches.length > 0) {
      this.paintSeries(card, matches, plotLeft, plotRight, plotTop, plotBottom);
    }

    const signature = label(this, 'GH.MORADI', {
      size: 9,
      color: COLORS.gray
    }).setOrigin(0, 0.5);
    signature.setPosition(-cardWidth / 2 + 16, cardHeight / 2 - 14);
    card.add(signature);
  }

  // The three lines of the chart, a point for every match of the team, and the
  // day of each match under the long axis.
  paintSeries(card, matches, plotLeft, plotRight, plotTop, plotBottom) {
    const peak = Math.max(
      1,
      ...matches.map((match) => Math.max(...match.teams.map((team) => team.drops)))
    );

    const height = plotBottom - plotTop - 10;
    const pitch = matches.length > 1 ? (plotRight - plotLeft) / (matches.length - 1) : 0;

    const pointOf = (match, teamIndex, index) => {
      const team = match.teams[teamIndex];
      const drops = team ? team.drops : 0;
      const x =
        matches.length > 1 ? plotLeft + index * pitch : (plotLeft + plotRight) / 2;

      return { x, y: plotBottom - (drops / peak) * height };
    };

    // --- the three lines, one for every team ---
    TEAMS.forEach((team, teamIndex) => {
      const line = this.add.graphics();
      line.lineStyle(3, team.color, 0.95);

      let previous = null;
      matches.forEach((match, index) => {
        const point = pointOf(match, teamIndex, index);

        if (previous) {
          line.beginPath();
          line.moveTo(previous.x, previous.y);
          line.lineTo(point.x, point.y);
          line.strokePath();
        }
        previous = point;
      });

      card.add(line);
    });

    // --- the points of the matches on top of the lines ---
    TEAMS.forEach((team, teamIndex) => {
      const dots = this.add.graphics();

      matches.forEach((match, index) => {
        const point = pointOf(match, teamIndex, index);
        dots.fillStyle(COLORS.white, 1);
        dots.fillCircle(point.x, point.y, 6);
        dots.fillStyle(team.color, 1);
        dots.fillCircle(point.x, point.y, 4);

        // A tap on the point tells the drops of that team in that match.
        const zone = this.add.zone(point.x, point.y, 30, 30);
        zone.setInteractive();
        zone.on('pointerup', () => this.showDetails(team, match, teamIndex));
        card.add(zone);
      });

      card.add(dots);
    });

    // --- the day of every match under the long axis ---
    matches.forEach((match, index) => {
      const x =
        matches.length > 1 ? plotLeft + index * pitch : (plotLeft + plotRight) / 2;

      const date = label(this, persianDate(match.date), {
        size: 8,
        color: COLORS.gray
      }).setOrigin(0.5, 0);
      date.setPosition(x, plotBottom + 10);
      card.add(date);
    });
  }

  // The drops of one point, said under the chart: which team, which day and how
  // many drops it had in that match.
  showDetails(team, match, teamIndex) {
    if (!this.sentence) return;

    const entry = match.teams[teamIndex];
    const drops = entry ? entry.drops : 0;
    const name = this.names[team.id] || team.name;

    this.sentence.setText(
      `${name} · ${persianDate(match.date)} · ${toPersian(drops)} قطره`
    );

    this.tweens.killTweensOf(this.sentence);
    this.sentence.setAlpha(1);

    if (this.sentenceTimer) this.sentenceTimer.remove(false);
    this.sentenceTimer = this.time.delayedCall(4200, () => this.clearDetails());
  }

  // The line goes away again, on its own or with a tap elsewhere.
  clearDetails() {
    if (this.sentenceTimer) {
      this.sentenceTimer.remove(false);
      this.sentenceTimer = null;
    }
    if (!this.sentence) return;

    this.tweens.killTweensOf(this.sentence);
    this.tweens.add({
      targets: this.sentence,
      alpha: 0,
      duration: 220
    });
  }

  // Puts the whole chart into one picture and hands it to the device, so the
  // class can keep it or send it to the teacher.
  saveChart() {
    if (this.saving) return;
    this.saving = true;

    const shot = this.add.renderTexture(0, 0, DESIGN_W, DESIGN_H);
    shot.setOrigin(0, 0);
    shot.setVisible(false);

    // A copy of the chart at its own size, off screen, drawn into the picture.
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
        showToast(this, 'این دستگاه اجازه نمی‌دهد نمودار ذخیره شود.');
        return;
      }
      this.sharePicture(image);
    });
  }

  sharePicture(image) {
    // The picture can still be decoding, so it is drawn once it is ready.
    if (!image.complete) {
      image.onload = () => this.sharePicture(image);
      image.onerror = () => showToast(this, 'نمودار ذخیره نشد؛ دوباره امتحان کن.');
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
    const name = 'نمودار-تیم‌ها.png';
    const file = this.dataUrlToFile(dataUrl, name);

    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator
        .share({ files: [file], title: 'نمودار تیم‌ها' })
        .then(() => showToast(this, 'نمودار ذخیره شد'))
        .catch(() => showToast(this, 'نمودار ذخیره نشد؛ دوباره امتحان کن.'));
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
      showToast(this, 'نمودار ذخیره شد');
    } catch (error) {
      showToast(this, 'این دستگاه اجازه نمی‌دهد نمودار ذخیره شود.');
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
