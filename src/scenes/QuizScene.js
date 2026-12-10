// «مسابقهٔ کلاسی»: three teams of a classroom answer the game's short
// questions about water one after the other. Every right answer earns the team
// that answered it ten drops, and a wrong answer passes the turn to the next team.

import {
  COLORS,
  FONT,
  label,
  makeTopBar,
  makeButton,
  paintSky,
  panel,
  showToast,
  toPersian
} from '../ui/ui.js';
import { CHALLENGES } from '../game/challenge.js';
import { QUIZ_QUESTIONS } from '../game/quiz.js';
import { TEAMS } from '../game/teams.js';
import { saveMatch } from '../game/match.js';
import { loadWins, addWin } from '../game/wins.js';
import { loadNames, saveNames } from '../game/names.js';
import { haptic } from '../game/feedback.js';
import { soundOn } from '../audio.js';
import { speak, stopSpeaking } from '../speech.js';

const DESIGN_W = 380;
const DESIGN_H = 460;

const POINTS = 10;

/// A match asks eight of the sixteen questions, so a class can play twice in a
/// row without hearing the same questions again.
const POOL = [...CHALLENGES, ...QUIZ_QUESTIONS];
const ROUNDS = 8;

export class QuizScene extends Phaser.Scene {
  constructor() {
    super('Quiz');
  }

  init(data) {
    // The screen the teacher came from, which «بستن» goes back to.
    this.from = (data && data.from) || 'Map';

    // Eight questions out of the two lists, each with its answers in a new
    // order, so a second match is not the same as the one before.
    this.questions = Phaser.Utils.Array.Shuffle(
      POOL.map((question) => ({
        ...question,
        options: Phaser.Utils.Array.Shuffle([...question.options])
      }))
    ).slice(0, ROUNDS);

    this.index = 0;
    this.turn = 0;

    // The names the teacher gave the teams, kept on this device.
    this.names = loadNames();
    this.teams = TEAMS.map((team) => ({
      ...team,
      name: this.names[team.id] || team.name,
      drops: 0
    }));

    // The wins of the matches before, which the team cards show beside their
    // names.
    this.wins = loadWins();
    this.tried = [];
    this.message = '';
    this.finished = false;
    this.busy = false;
    this.announced = false;
    this.saving = false;
    this.rename = null;
    this.fields = null;

    // The deciding question of a tie, and the team that answered it right.
    this.tieBreak = false;
    this.decider = null;
    this.ties = [];
    this.matchWinner = null;
  }

  create() {
    this.build();

    this.scale.on('resize', this.handleResize, this);
    this.input.keyboard.on('keydown', this.handleKey, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      this.input.keyboard.off('keydown', this.handleKey, this);
      stopSpeaking();
      this.closeRename();
    });
  }

  handleResize(gameSize) {
    this.cameras.resize(gameSize.width, gameSize.height);
    this.build();
  }

  // The answers are tapped, and 1, 2 and 3 pick them from a keyboard; Escape
  // and the arrow back leave the match, and Enter starts a new one at the end.
  handleKey(event) {
    // While the box of the team names is open, only Escape leaves it.
    if (this.rename) {
      if (event.key === 'Escape') this.closeRename();
      return;
    }

    if (event.key === 'Escape') {
      this.leave();
      return;
    }

    // N opens the box where the teacher names the three teams.
    if (event.key.toLowerCase() === 'n') {
      if (!this.finished) this.openRename();
      return;
    }

    if (this.finished) {
      if (event.key === 'Enter') this.restart();
      else if (event.key.toLowerCase() === 's') this.saveResult();
      return;
    }

    if (event.key === '1') this.choose(0);
    else if (event.key === '2') this.choose(1);
    else if (event.key === '3') this.choose(2);
  }

  leave() {
    this.scene.start('Teacher', { from: this.from });
  }

  restart() {
    this.scene.start('Quiz', { from: this.from });
  }

  // The team that won the match: the one that answered the deciding question
  // right, or the only team with more drops than the others. Two teams left level
  // on top and the match has no winner.
  winner() {
    if (this.matchWinner) return this.matchWinner;

    const best = Math.max(...this.teams.map((team) => team.drops));
    const leaders = this.teams.filter((team) => team.drops === best);
    return leaders.length === 1 ? leaders[0] : null;
  }

  // The question of this round: the deciding one while a tie is being settled,
  // and the eight questions of the match before that.
  currentQuestion() {
    if (this.tieBreak && this.decider) return this.decider;
    return this.questions[Math.min(this.index, this.questions.length - 1)];
  }

  // The teams that share the top of the match, by their place in the row.
  leaders() {
    const best = Math.max(...this.teams.map((team) => team.drops));
    return this.teams
      .map((team, index) => (team.drops === best ? index : -1))
      .filter((index) => index >= 0);
  }

  // The team that answers now: the next team of the class, or the other one of
  // the two tied teams while the deciding question runs.
  nextTurn() {
    if (this.tieBreak && this.ties.length === 2) {
      const [first, second] = this.ties;
      return this.turn === first ? second : first;
    }
    return (this.turn + 1) % this.teams.length;
  }

  // A question the match has not asked yet, with its answers in a new order.
  pickDecider() {
    const asked = this.questions.map((question) => question.question);
    const left = POOL.filter((question) => !asked.includes(question.question));
    if (left.length === 0) return null;

    const question = Phaser.Utils.Array.Shuffle([...left])[0];
    return { ...question, options: Phaser.Utils.Array.Shuffle([...question.options]) };
  }

  // The eight questions are over: two teams level on top are settled by one more
  // question, and every other match ends here.
  finishMatch() {
    const leaders = this.leaders();

    if (leaders.length === 2) {
      const decider = this.pickDecider();
      if (decider) {
        this.tieBreak = true;
        this.decider = decider;
        this.ties = leaders;
        this.turn = leaders[0];
        this.tried = [];
        this.message = '';
        this.build();
        return;
      }
    }

    this.endMatch();
  }

  // The end of the match: the result is kept on the device, so the teacher's
  // card can say how it went until the game is started from the top again.
  endMatch() {
    this.finished = true;

    const winner = this.winner();
    saveMatch({
      winner: winner ? winner.name : '',
      teams: this.teams.map((team) => ({ name: team.name, drops: team.drops }))
    });

    // The team that won has one more win than it had before.
    if (winner) this.wins = addWin(winner.id);
    haptic('unlock');
    this.build();
  }

  choose(optionIndex) {
    if (this.finished || this.busy) return;

    const question = this.currentQuestion();
    if (!question) return;

    const option = question.options[optionIndex];
    if (!option || this.tried.includes(optionIndex)) return;

    if (option.correct) {
      this.score();
      return;
    }

    // A wrong answer passes the turn: the next team answers this question now.
    this.tried.push(optionIndex);
    haptic('wrong');
    this.turn = this.nextTurn();
    this.message = `این یکی نبود؛ نوبت ${this.teams[this.turn].name} است.`;

    // Both tied teams answered the deciding question wrong, so it stays
    // unanswered and the match is a tie.
    if (this.tieBreak && this.tried.length >= this.ties.length) {
      this.message = '';
      this.endMatch();
      return;
    }

    this.build();
  }

  score() {
    const team = this.teams[this.turn];

    // The deciding question: the team that answers it right wins the match, and
    // the drops of the three teams stay as they were.
    if (this.tieBreak) {
      this.matchWinner = team;
      this.busy = true;
      haptic('drop');
      this.message = `آفرین! ${team.name} مسابقه را برد.`;
      this.build();

      this.time.delayedCall(950, () => {
        this.busy = false;
        this.message = '';
        this.endMatch();
      });
      return;
    }

    team.drops += POINTS;

    this.busy = true;
    haptic('drop');
    this.message = `آفرین! ${toPersian(POINTS)} قطره برای ${team.name}.`;
    this.build();

    this.time.delayedCall(950, () => {
      this.busy = false;
      this.index += 1;
      this.tried = [];
      this.message = '';

      if (this.index >= this.questions.length) this.finishMatch();
      else this.build();
    });
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;

    this.tweens.killAll();
    // The box of the team names would land on the old picture, so it closes and
    // the teacher opens it again on the new one.
    if (this.rename) this.closeRename();
    if (this.final) {
      this.final.destroy(true);
      this.final = null;
    }
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);

    this.root.add(paintSky(this, [0xf2fbff, 0xebf8fd, 0xe4f4fb, 0xddeff8]));

    const bar = makeTopBar(this, {
      title: 'مسابقهٔ کلاسی',
      drops: 0,
      onBack: () => this.leave()
    });
    // The match counts its own drops, so the player's counter stays hidden.
    bar.pill.setVisible(false);
    this.root.add(bar);

    const cardScale = Math.min(1, (w - 24) / DESIGN_W, (h - 96) / DESIGN_H);
    const card = this.add.container(w / 2, h / 2);
    card.setScale(cardScale);
    this.root.add(card);

    card.add(panel(this, DESIGN_W, DESIGN_H, 28, COLORS.paper, 1));

    const top = -DESIGN_H / 2;

    const title = label(this, 'مسابقهٔ کلاسی', {
      size: 17,
      color: COLORS.teal,
      bold: true,
      wrap: DESIGN_W - 60
    }).setOrigin(0.5, 0);
    title.setPosition(0, top + 14);
    card.add(title);

    // The small pencil that lets the teacher give the three teams their names.
    const pencil = this.add.container(-DESIGN_W / 2 + 26, title.y + title.height / 2);

    const pencilFace = this.add.graphics();
    pencilFace.fillStyle(COLORS.white, 0.96);
    pencilFace.fillCircle(0, 0, 13);
    pencilFace.lineStyle(2, COLORS.teal, 0.8);
    pencilFace.strokeCircle(0, 0, 13);
    pencil.add(pencilFace);

    const pen = this.add.image(
      0,
      0,
      this.textures.exists('icon-pencil') ? 'icon-pencil' : 'icon-star'
    );
    pen.setDisplaySize(14, 14);
    pen.setTint(COLORS.teal);
    pencil.add(pen);

    pencil.setInteractive(
      new Phaser.Geom.Rectangle(-17, -17, 34, 34),
      Phaser.Geom.Rectangle.Contains
    );
    pencil.on('pointerup', () => this.openRename());
    card.add(pencil);

    // --- the three teams: name, symbol and the drops each one has ---
    const teamGap = 6;
    const teamWidth =
      (DESIGN_W - 34 - teamGap * (this.teams.length - 1)) / this.teams.length;
    const teamHeight = 86;
    const teamY = title.y + title.height + 12 + teamHeight / 2;
    const teamPitch = teamWidth + teamGap;

    this.teams.forEach((team, index) => {
      // The team whose turn it is is framed in its own colour, and the first
      // team stands on the right, where Persian reads.
      const active = !this.finished && index === this.turn;
      const x = (1 - index) * teamPitch;

      const face = this.add.graphics();
      face.fillStyle(active ? team.color : COLORS.mist, active ? 0.18 : 0.4);
      face.fillRoundedRect(x - teamWidth / 2, teamY - teamHeight / 2, teamWidth, teamHeight, 16);
      face.lineStyle(active ? 3 : 2, active ? team.color : COLORS.mist, 1);
      face.strokeRoundedRect(
        x - teamWidth / 2 + 1,
        teamY - teamHeight / 2 + 1,
        teamWidth - 2,
        teamHeight - 2,
        15
      );
      card.add(face);

      const symbol = this.add.image(x, teamY - 24, `icon-${team.icon}`);
      symbol.setDisplaySize(22, 22);
      symbol.setTint(team.color);
      card.add(symbol);

      // The name of the team, with the small trophy of its wins beside it. A
      // team that has not won a match yet shows a grey trophy with no number.
      const wins = this.wins[team.id] || 0;
      const name = label(this, team.name, {
        size: 11,
        color: COLORS.deep,
        bold: true
      }).setOrigin(0, 0.5);

      const count =
        wins > 0
          ? label(this, toPersian(wins), {
              size: 10,
              color: COLORS.deep,
              bold: true
            }).setOrigin(0.5, 0.5)
          : null;

      const trophySize = 14;
      const countWidth = count ? count.width + 3 : 0;
      const nameRowWidth = name.width + 4 + trophySize + countWidth;
      const nameRight = x + nameRowWidth / 2;
      const nameMid = teamY - 8 + name.height / 2;

      name.setPosition(nameRight - name.width, nameMid);
      card.add(name);

      const trophy = this.add.image(
        nameRight - name.width - 4 - trophySize / 2,
        nameMid,
        this.textures.exists('icon-trophy') ? 'icon-trophy' : 'icon-star'
      );
      trophy.setDisplaySize(trophySize, trophySize);
      trophy.setTint(wins > 0 ? team.color : COLORS.gray);
      card.add(trophy);

      if (count) {
        count.setPosition(
          nameRight - name.width - 4 - trophySize - countWidth / 2,
          nameMid
        );
        card.add(count);
      }

      const drop = this.add.image(x - 14, teamY + 22, 'icon-droplet');
      drop.setDisplaySize(16, 16);
      drop.setTint(team.color);
      card.add(drop);

      const score = label(this, toPersian(team.drops), {
        size: 17,
        color: team.color,
        bold: true
      }).setOrigin(0.5);
      score.setPosition(x + 8, teamY + 22);
      card.add(score);
    });

    // --- the question of this round, with its answers ---
    const questionTop = teamY + teamHeight / 2 + 14;
    const questionWidth = DESIGN_W - 24;
    const answerWidth = questionWidth - 36;
    const answerHeight = 40;
    const answerGap = 8;

    const question = this.currentQuestion();

    const ask = label(this, question.question, {
      size: 14,
      color: COLORS.ink,
      bold: true,
      align: 'right',
      wrap: answerWidth
    }).setOrigin(1, 0);

    const askHeight = Math.max(ask.height, 18);
    const answersHeight =
      question.options.length * answerHeight + (question.options.length - 1) * answerGap;
    const cardHeight = 16 + askHeight + 12 + answersHeight + 16;

    const questionCard = panel(this, questionWidth, cardHeight, 20, COLORS.white, 0.97);
    questionCard.setPosition(0, questionTop + cardHeight / 2);
    card.add(questionCard);

    ask.setPosition(questionWidth / 2 - 18, questionTop + 16);
    card.add(ask);

    let answerY = questionTop + 16 + askHeight + 12 + answerHeight / 2;

    question.options.forEach((option, index) => {
      // An answer this question already turned down is dimmed and inert.
      const tried = this.tried.includes(index);

      const button = makeButton(this, {
        width: answerWidth,
        height: answerHeight,
        radius: answerHeight / 2,
        text: option.text,
        bg: tried ? COLORS.gray : COLORS.teal,
        fg: COLORS.white,
        size: 12,
        onTap: () => this.choose(index)
      });
      button.setPosition(0, answerY);
      if (tried) button.setAlpha(0.5);
      card.add(button);

      // The number of the answer, which is also its key on a keyboard.
      const number = label(this, toPersian(index + 1), {
        size: 12,
        color: COLORS.white,
        bold: true
      }).setOrigin(0.5);
      number.setPosition(-answerWidth / 2 + 20, answerY);
      if (tried) number.setAlpha(0.5);
      card.add(number);

      answerY += answerHeight + answerGap;
    });

    // --- whose turn it is, under the question ---
    const turnText = label(
      this,
      this.message ||
        (this.tieBreak
          ? `پرسش فیصله؛ نوبت ${this.teams[this.turn].name} است.`
          : `نوبت ${this.teams[this.turn].name} است.`),
      {
        size: 13,
        color: this.tried.length > 0 ? COLORS.red : COLORS.deep,
        bold: true,
        wrap: DESIGN_W - 40
      }
    ).setOrigin(0.5, 0);
    turnText.setPosition(0, questionTop + cardHeight + 10);
    card.add(turnText);

    const signature = label(this, 'GH.MORADI', {
      size: 9,
      color: COLORS.gray
    }).setOrigin(0, 0.5);
    signature.setPosition(-DESIGN_W / 2 + 16, DESIGN_H / 2 - 13);
    card.add(signature);

    // The end of the match: the winner over everything, with the two ways out.
    if (this.finished) this.showFinal();
  }

  // Everything the end card holds, at its own size: the screen draws it and so
  // does the picture that «ذخیرهٔ نتیجه» makes.
  paintFinalCard(card, cardWidth, cardHeight) {
    const winner = this.winner();
    const top = -cardHeight / 2;

    const heading = label(this, winner ? 'برندهٔ مسابقه' : 'مساوی شد!', {
      size: 14,
      color: COLORS.muted,
      bold: true,
      wrap: cardWidth - 60
    }).setOrigin(0.5, 0);
    heading.setPosition(0, top + 24);
    card.add(heading);

    const name = label(this, winner ? winner.name : 'هر سه تیم', {
      size: 25,
      color: winner ? winner.color : COLORS.deep,
      bold: true,
      wrap: cardWidth - 60
    }).setOrigin(0.5, 0);
    name.setPosition(0, heading.y + heading.height + 4);
    card.add(name);

    // --- the scores of the three teams ---
    let rowY = name.y + name.height + 14;

    this.teams.forEach((team) => {
      const symbol = this.add.image(-cardWidth / 2 + 40, rowY + 10, `icon-${team.icon}`);
      symbol.setDisplaySize(18, 18);
      symbol.setTint(team.color);
      card.add(symbol);

      const teamName = label(this, team.name, {
        size: 14,
        color: COLORS.ink,
        bold: true
      }).setOrigin(1, 0);
      teamName.setPosition(cardWidth / 2 - 90, rowY);
      card.add(teamName);

      const score = label(this, `${toPersian(team.drops)} قطره`, {
        size: 14,
        color: team.color,
        bold: true
      }).setOrigin(0.5, 0);
      score.setPosition(cardWidth / 2 - 46, rowY);
      card.add(score);

      rowY += 28;
    });

    const signature = label(this, 'GH.MORADI', {
      size: 9,
      color: COLORS.gray
    }).setOrigin(0, 0.5);
    signature.setPosition(-cardWidth / 2 + 16, cardHeight / 2 - 14);
    card.add(signature);
  }

  showFinal() {
    const { width: w, height: h } = this.scale.gameSize;

    const layer = this.add.container(0, 0).setDepth(6000);
    this.final = layer;

    const shade = this.add.graphics();
    shade.fillStyle(COLORS.deep, 0.55);
    shade.fillRect(0, 0, w, h);
    layer.add(shade);

    layer.add(this.add.zone(w / 2, h / 2, w, h).setInteractive());

    const cardWidth = Math.min(w - 40, 340);
    const cardHeight = Math.min(h - 70, 320);
    const card = this.add.container(w / 2, h / 2);
    card.add(panel(this, cardWidth, cardHeight, 26, COLORS.paper, 1));
    layer.add(card);

    this.paintFinalCard(card, cardWidth, cardHeight);

    // --- a fresh match, the picture of the result and the way out ---
    const buttonWidth = (cardWidth - 48) / 3;
    const buttonPitch = buttonWidth + 8;
    const buttonY = cardHeight / 2 - 44;

    const again = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'مسابقهٔ تازه',
      bg: COLORS.teal,
      size: 10,
      onTap: () => this.restart()
    });
    again.setPosition(buttonPitch, buttonY);
    card.add(again);

    const save = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'ذخیرهٔ نتیجه',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 10,
      onTap: () => this.saveResult()
    });
    save.setPosition(0, buttonY);
    card.add(save);

    const close = makeButton(this, {
      width: buttonWidth,
      height: 46,
      radius: 23,
      text: 'بستن',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 10,
      onTap: () => this.leave()
    });
    close.setPosition(-buttonPitch, buttonY);
    card.add(close);

    // The winner is said out loud once, when the card opens — a resize redraws
    // the card but never repeats it.
    const winner = this.winner();
    if (winner && !this.announced) {
      this.announced = true;
      this.time.delayedCall(420, () => this.announceWinner(winner));
    }
  }

  // The whole class hears who won: the device reads the name in Persian. When
  // the sound is off or the device has no Persian voice, nothing is said and a
  // small message explains why.
  announceWinner(winner) {
    if (!soundOn()) {
      showToast(this, 'صدا خاموش است؛ نام برنده خوانده نشد.');
      return;
    }

    if (!speak(`برندهٔ مسابقه ${winner.name} است.`)) {
      showToast(this, 'صدای فارسی در این دستگاه نیست.');
    }
  }

  // The box where the teacher writes the names of the three teams. The typing is
  // done by the device's own keyboard, laid over the white boxes of the card, as
  // it is in the notebook.
  openRename() {
    if (this.rename) return;

    const { width: w, height: h } = this.scale.gameSize;
    const boxWidth = Math.min(w - 40, 340);
    const boxHeight = Math.min(h - 80, 300);

    const layer = this.add.container(0, 0).setDepth(7000);
    this.rename = layer;

    const shade = this.add.graphics();
    shade.fillStyle(COLORS.deep, 0.55);
    shade.fillRect(0, 0, w, h);
    layer.add(shade);
    layer.add(this.add.zone(w / 2, h / 2, w, h).setInteractive());

    const card = this.add.container(w / 2, h / 2);
    card.add(panel(this, boxWidth, boxHeight, 24, COLORS.paper, 1));
    layer.add(card);

    const top = -boxHeight / 2;

    const heading = label(this, 'نام تیم‌ها', {
      size: 16,
      color: COLORS.teal,
      bold: true
    }).setOrigin(0.5, 0);
    heading.setPosition(0, top + 16);
    card.add(heading);

    const rowHeight = 40;
    const rowGap = 10;
    const rowWidth = boxWidth - 64;
    const boxLeft = -rowWidth / 2 + 4;
    this.fields = [];

    this.teams.forEach((team, index) => {
      const rowY =
        top + 16 + heading.height + 14 + rowHeight / 2 + index * (rowHeight + rowGap);

      const symbol = this.add.image(-boxWidth / 2 + 24, rowY, `icon-${team.icon}`);
      symbol.setDisplaySize(18, 18);
      symbol.setTint(team.color);
      card.add(symbol);

      const face = this.add.graphics();
      face.fillStyle(COLORS.white, 1);
      face.fillRoundedRect(boxLeft, rowY - rowHeight / 2, rowWidth, rowHeight, 12);
      face.lineStyle(2, COLORS.mist, 1);
      face.strokeRoundedRect(
        boxLeft + 1,
        rowY - rowHeight / 2 + 1,
        rowWidth - 2,
        rowHeight - 2,
        11
      );
      card.add(face);

      const field = this.makeField(team.name);
      this.fields.push(field);

      // The field of the browser sits exactly over the white box.
      const style = field.style;
      style.left = `${Math.round(w / 2 + boxLeft + 10)}px`;
      style.top = `${Math.round(h / 2 + rowY - rowHeight / 2 + 9)}px`;
      style.width = `${Math.round(rowWidth - 20)}px`;
      style.height = `${Math.round(rowHeight - 18)}px`;
    });

    // --- saving the names, or closing the box unchanged ---
    const buttonWidth = (boxWidth - 70) / 2;
    const buttonY = boxHeight / 2 - 40;

    const save = makeButton(this, {
      width: buttonWidth,
      height: 44,
      radius: 22,
      text: 'ذخیره',
      bg: COLORS.green,
      size: 13,
      onTap: () => this.saveRename()
    });
    save.setPosition((buttonWidth + 10) / 2, buttonY);
    card.add(save);

    const close = makeButton(this, {
      width: buttonWidth,
      height: 44,
      radius: 22,
      text: 'بستن',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 13,
      onTap: () => this.closeRename()
    });
    close.setPosition(-(buttonWidth + 10) / 2, buttonY);
    card.add(close);
  }

  // One typed field of the browser, over the box, so the teacher's own keyboard
  // does the writing.
  makeField(value) {
    const field = document.createElement('input');
    field.type = 'text';
    field.maxLength = 18;
    field.dir = 'rtl';
    field.value = value;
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
    style.fontFamily = FONT;
    style.textAlign = 'right';
    style.padding = '0px';
    style.display = 'block';

    document.body.appendChild(field);
    return field;
  }

  saveRename() {
    const names = {};

    this.teams.forEach((team, index) => {
      const field = this.fields ? this.fields[index] : null;
      const value = field && field.value ? field.value.trim() : '';
      if (value) names[team.id] = value;
    });

    // A team whose box was left empty goes back to its own name.
    this.names = saveNames(names);
    this.teams = this.teams.map((team) => {
      const own = TEAMS.find((entry) => entry.id === team.id);
      return { ...team, name: this.names[team.id] || (own ? own.name : team.name) };
    });

    this.closeRename();
    this.build();
  }

  closeRename() {
    if (this.fields) {
      for (const field of this.fields) {
        if (field && typeof field.remove === 'function') field.remove();
      }
      this.fields = null;
    }

    if (this.rename) {
      this.rename.destroy(true);
      this.rename = null;
    }
  }

  // Puts the whole end card into one picture and hands it to the device, so the
  // class can keep it or send it to the teacher.
  saveResult() {
    if (this.saving) return;
    this.saving = true;

    const { width: w } = this.scale.gameSize;
    const width = Math.min(w - 40, 340);
    const height = 260;

    const shot = this.add.renderTexture(0, 0, width, height);
    shot.setOrigin(0, 0);
    shot.setVisible(false);

    // A copy of the card at its own size, off screen, drawn into the picture.
    const copy = this.add.container(-4000, -4000);
    copy.add(panel(this, width, height, 26, COLORS.paper, 1));
    this.paintFinalCard(copy, width, height);

    shot.capture(copy, {
      x: width / 2,
      y: height / 2,
      scale: 1,
      transform: 'local'
    });
    shot.render();
    copy.destroy(true);

    shot.snapshot((image) => {
      shot.destroy();
      this.saving = false;

      if (!image) {
        showToast(this, 'این دستگاه اجازه نمی‌دهد نتیجه ذخیره شود.');
        return;
      }
      this.sharePicture(image);
    });
  }

  sharePicture(image) {
    // The picture can still be decoding, so it is drawn once it is ready.
    if (!image.complete) {
      image.onload = () => this.sharePicture(image);
      image.onerror = () => showToast(this, 'نتیجه ذخیره نشد؛ دوباره امتحان کن.');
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
    const name = 'نتیجه-مسابقه.png';
    const file = this.dataUrlToFile(dataUrl, name);

    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator
        .share({ files: [file], title: 'مسابقهٔ کلاسی' })
        .then(() => showToast(this, 'نتیجه ذخیره شد'))
        .catch(() => showToast(this, 'نتیجه ذخیره نشد؛ دوباره امتحان کن.'));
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
      showToast(this, 'نتیجه ذخیره شد');
    } catch (error) {
      showToast(this, 'این دستگاه اجازه نمی‌دهد نتیجه ذخیره شود.');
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
