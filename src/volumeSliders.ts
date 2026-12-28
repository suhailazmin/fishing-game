import { CHANNELS, type Channel, type Volumes } from './audio/synth';

/**
 * The two volume sliders in the profile window. `onMove` runs while a slider moves, and `onDone` once it is let go.
 */
export function setUpVolumeSliders(volumes: Volumes, onMove: (volumes: Volumes) => void, onDone: (channel: Channel) => void): void {
  for (const channel of CHANNELS) {
    const slider = document.querySelector<HTMLInputElement>(`#volume-${channel}`);
    const number = document.querySelector(`#volume-${channel}-number`);
    if (!slider) continue;
    const show = () => {
      if (number) number.textContent = `${slider.value}%`;
      // Colours the part to the left of the knob, which not every browser does by itself.
      slider.style.setProperty('--filled', `${slider.value}%`);
    };
    slider.value = String(volumes[channel]);
    show();
    slider.addEventListener('input', () => {
      volumes[channel] = Number(slider.value);
      show();
      onMove(volumes);
    });
    slider.addEventListener('change', () => onDone(channel));
  }
}
