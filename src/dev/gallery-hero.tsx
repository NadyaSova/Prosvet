// Галерея: экран героини с разделом «Награды» — спрятанным за ссылкой и раскрытым.

import { createPlayer } from '../model/player';
import { HeroScreen } from '../ui/HeroScreen';

export function HeroRewardsSection() {
  const player = { ...createPlayer(), gold: 87, stars: 4 };
  return (
    <section class="card">
      <h2>Экран героини: раздел «Награды»</h2>
      <div class="gallery__phones">
        <figure class="gallery__phone">
          <HeroScreen player={player} feathers={[]} />
        </figure>
        <figure class="gallery__phone">
          <HeroScreen player={player} feathers={[]} rewardsOpen />
        </figure>
      </div>
    </section>
  );
}
