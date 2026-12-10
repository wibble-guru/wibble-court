type Player = Pick<HTMLAudioElement, 'play' | 'pause' | 'loop' | 'volume'>;

export function createAudioController(create: () => Player) {
  let player: Player | undefined;
  const play = () => {
    try {
      player ??= create();
      player.loop = true;
      player.volume = 0.06;
      void player.play().catch(() => undefined);
    } catch {
      // 오디오를 재생할 수 없어도 게임은 계속 진행한다.
    }
  };
  return {
    start() {
      play();
    },
    stop() {
      player?.pause();
    },
    setQuiet(quiet: boolean) {
      if (player) player.volume = quiet ? 0.025 : 0.06;
    },
  };
}

const asset = (file: string) => `${import.meta.env.BASE_URL}assets/audio/${file}`;
export const music = createAudioController(() => new Audio(asset('vanishing.mp3')));
export function isGavelCue(sceneId: string, lineIndex: number) {
  return (
    (sceneId === 'P00' && lineIndex === 2) ||
    (/^(?:GUILTY|NOTGUILTY)-[ABC]$/.test(sceneId) && lineIndex === 0)
  );
}

export function playEffect(name: 'click' | 'confirm' | 'gavel') {
  try {
    const audio = new Audio(asset(`${name}.wav`));
    audio.volume = name === 'gavel' ? 0.8 : name === 'confirm' ? 0.4 : 0.35;
    void audio.play().catch(() => undefined);
  } catch {
    // 오디오를 재생할 수 없어도 게임은 계속 진행한다.
  }
}
