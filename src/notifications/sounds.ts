import { Channel } from './preferences';

export const playSound = async (channel: Channel) => {
  try {
    const sound = new Audio(
      `${process.env.PUBLIC_URL || ''}/sounds/${channel}.wav`
    );
    await sound.play();
    return true;
  } catch {
    // Playback may require a user gesture in this tab.
    return false;
  }
};
