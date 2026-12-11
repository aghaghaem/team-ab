// Entry point: the Phaser game configuration and nothing else. Gameplay lives
// in scenes under src/scenes/.

import { BootScene } from './scenes/BootScene.js';
import { HomeScene } from './scenes/HomeScene.js';
import { MapScene } from './scenes/MapScene.js';
import { MirabScene } from './scenes/MirabScene.js';
import { SchoolScene } from './scenes/SchoolScene.js';
import { CourtyardScene } from './scenes/CourtyardScene.js';
import { AbpariScene } from './scenes/AbpariScene.js';
import { GardenScene } from './scenes/GardenScene.js';
import { BazaarScene } from './scenes/BazaarScene.js';
import { FestivalScene } from './scenes/FestivalScene.js';
import { TeamScene } from './scenes/TeamScene.js';
import { ChallengeScene } from './scenes/ChallengeScene.js';
import { HabitsScene } from './scenes/HabitsScene.js';
import { NotebookScene } from './scenes/NotebookScene.js';
import { FinishScene } from './scenes/FinishScene.js';
import { GuideScene } from './scenes/GuideScene.js';
import { ReportScene } from './scenes/ReportScene.js';
import { TeacherScene } from './scenes/TeacherScene.js';
import { QuizScene } from './scenes/QuizScene.js';
import { LeaderboardScene } from './scenes/LeaderboardScene.js';
import { ChartScene } from './scenes/ChartScene.js';
import { ChampionScene } from './scenes/ChampionScene.js';
import { TeamMatchesScene } from './scenes/TeamMatchesScene.js';
import { RecordsScene } from './scenes/RecordsScene.js';
import { themeValue } from './theme.js';

// Phaser rasterizes its text onto a canvas when each scene opens.
if (document.fonts) {
  await Promise.race([
    Promise.all([document.fonts.load('400 16px Vazirmatn'), document.fonts.load('700 16px Vazirmatn')]),
    new Promise((resolve) => window.setTimeout(resolve, 1500))
  ]).catch(() => {});
}

// On window so the running game can be inspected from outside the module graph.
window.game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'stage',
  backgroundColor: themeValue('--bg'),

  scale: {
    // The panel can be any shape, a phone's or a wide window's, and can change
    // size, so the game fills whatever it is given rather than assuming a
    // fixed resolution.
    // Scenes read this.scale.gameSize instead of hardcoding width and height.
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },

  // Arcade physics is set up but idle: gravity is zero until a scene asks for
  // it, so a game that does not need physics pays nothing for it being here.
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false
    }
  },

  input: {
    // Phaser tracks one pointer by default, which silently breaks on-screen
    // controls: holding a direction pad and tapping jump is two fingers down
    // at once, and the second tap would never register.
    activePointers: 3
  },

  scene: [
    BootScene,
    HomeScene,
    MapScene,
    MirabScene,
    SchoolScene,
    CourtyardScene,
    AbpariScene,
    GardenScene,
    BazaarScene,
    FestivalScene,
    TeamScene,
    ChallengeScene,
    ReportScene,
    TeacherScene,
    QuizScene,
    LeaderboardScene,
    ChartScene,
    ChampionScene,
    TeamMatchesScene,
    RecordsScene,
    HabitsScene,
    NotebookScene,
    FinishScene,
    GuideScene
  ]
});
