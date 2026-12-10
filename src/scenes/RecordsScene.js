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

  // Enter and Escape go back to the class table.
  handleKey(event) {
    if (event.key === 'Enter' || event.key === 'Escape') this.leave();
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

    // --- the way to the map ---
    const toMap = makeButton(this, {
      width: DESIGN_W - 100,
      height: 46,
      radius: 23,
      text: 'برو به نقشه',
      bg: COLORS.teal,
      size: 14,
      onTap: () => this.scene.start('Map')
    });
    toMap.setPosition(0, DESIGN_H / 2 - 44);
    card.add(toMap);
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
}
