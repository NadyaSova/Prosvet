// Строка «Семя рябины и ещё 2 — Посадить» (для редкостей — «Добавить в долину»): на главном экране под панорамой.
// На экране «Долина» вместо неё — мешочек в шапке. Семя, саженец и светлячки встают на место, которое выбирает пользователь (onChoose);
// олень и радуга — на свои места сами (onPlant). Нечего сажать — строки нет.

import { canPlantItem, choosesSpot, isPlantItem } from '../../logic/valley';
import type { ValleyState } from '../../model/types';
import { itemName } from '../labels';

interface Props {
  valley: ValleyState;
  inventory: readonly string[];
  /** Поставить оленя или радугу. */
  onPlant: (item: string) => void;
  /** Выбрать место для семени, саженца или светлячков. */
  onChoose: (item: string) => void;
  class?: string;
}

export function PlantRow({ valley, inventory, onPlant, onChoose, class: cls }: Props) {
  const plantable = inventory.find((item) => canPlantItem(valley, item));
  if (!plantable) return null;
  const waiting = inventory.length - 1;
  return (
    <div class={cls ? `plant-row ${cls}` : 'plant-row'}>
      <span class="small">
        {itemName(plantable)}
        {waiting > 0 && <span class="muted"> и ещё {waiting}</span>}
      </span>
      <button type="button" class="link-button" onClick={() => (choosesSpot(plantable) ? onChoose(plantable) : onPlant(plantable))}>
        {isPlantItem(plantable) ? 'Посадить' : 'Добавить в долину'}
      </button>
    </div>
  );
}
