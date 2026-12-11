// Раздел «Награды» на экране героини: простыми словами, откуда берутся опыт, золото и звёзды и на что они идут.
// Все числа — из BALANCE, чтобы текст не расходился с игрой.

import { BALANCE } from '../config/balance';
import { GoldIcon, XpIcon } from './common';
import { daysText, minutesText } from './format';
import { ITEM_NAMES } from './labels';

/** «1 за минуту» или «1 за каждые 2 минуты». */
function perMinute(rate: number): string {
  if (rate >= 1) return `${rate} за минуту`;
  return `1 за каждые ${minutesText(Math.round(1 / rate))}`;
}

/** «7, 14, 30, 60 и 100». */
function listText(items: readonly (string | number)[]): string {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} и ${items[items.length - 1]}`;
}

const LOOT_TEXT: Record<(typeof BALANCE.loot.table)[number]['kind'], string> = {
  phrase: `фраза и ${BALANCE.loot.phraseGold} золота`,
  gold: `${BALANCE.loot.goldCardGold} золота`,
  seed: 'семя редкого растения',
  log: 'полено',
  star: 'звезда',
  rare: `редкость для долины: ${listText(BALANCE.loot.rareDecor.map((d) => ITEM_NAMES[d]!.toLowerCase()))}`,
};

/** onClose — «Скрыть» справа от заголовка: блок закрывается, в карточке уровня снова ссылка «Как получить награду?». */
export function RewardsGuide({ onClose }: { onClose: () => void }) {
  const { xp, gold, tasks, bosses, streak, cloak, loot } = BALANCE;
  const specialStars = bosses.starsPerSpecial;

  return (
    <section class="card rewards-guide">
      <div class="rewards-guide__head">
        <h2>Награды</h2>
        <span class="muted small hero-screen__rewards">
          <button type="button" class="link-button reward__link" aria-expanded={true} onClick={onClose}>
            Скрыть
          </button>
        </span>
      </div>

      <h3 class="rewards-guide__title">
        <XpIcon /> Опыт
      </h3>
      <p>Растит уровни: у каждой ветки свой, и общий уровень героини. С общим уровнем приходят новые титулы. Опыт не тратится.</p>
      <ul>
        <li>Задание с таймером — {perMinute(xp.perTimedMinute)}.</li>
        <li>
          Запись в Летопись — {xp.instant.journal}, отклик — {xp.instant.application}, мероприятие — {xp.instant.event}.
        </li>
        <li>
          Перо от вернувшегося голубя — {xp.feather}, золотое перо — {xp.goldenFeather}.
        </li>
        <li>Ответ на вопрос, когда останавливаешь таймер, — ещё немного сверху.</li>
      </ul>

      <h3 class="rewards-guide__title">
        <GoldIcon /> Золото
      </h3>
      <p>Тратится в Лавке, на вкладке «За золото»: саженцы и редкости для долины, вещи для лагеря.</p>
      <ul>
        <li>Задание с таймером — {perMinute(gold.perTimedMinute)}.</li>
        <li>
          Запись в Летопись — {gold.instant.journal}, отклик — {gold.instant.application}, мероприятие — {gold.instant.event}.
        </li>
        <li>Победа над конечным боссом — {bosses.victory.gold}.</li>
        <li>Карта добычи — иногда.</li>
      </ul>
      <p class="muted small">
        За перья золота нет. Задание «Написать» даёт опыта и золота в {String(tasks.rewardFactor['threads-write'] ?? 1).replace('.', ',')} раза
        больше.
      </p>

      <h3 class="rewards-guide__title">
        <span class="wallet__star" aria-hidden="true">
          ★
        </span>{' '}
        Звёзды
      </h3>
      <p>
        Тратятся в Лавке, на вкладке «За звёзды», — на призы из настоящей жизни. Призы и их цену в звёздах заводишь сама. Покупка даёт
        купон, его можно показать и отметить выданным.
      </p>
      <p>Звезду приносят:</p>
      <ul>
        <li>новый общий уровень;</li>
        <li>серия в {listText(streak.milestones)} дней;</li>
        <li>мероприятие;</li>
        <li>золотое перо;</li>
        <li>новый титул плаща: {listText(cloak.thresholds.map((t) => t.feathers))} перьев;</li>
        <li>победа над конечным боссом;</li>
        <li>
          каждый {bosses.specialEvery}-й подход к бесконечному боссу{specialStars > 1 ? ` — ${specialStars}` : ''};
        </li>
        <li>иногда — карта добычи.</li>
      </ul>

      <h3 class="rewards-guide__title">Карта добычи</h3>
      <p>
        Тянется за каждое задание, доведённое до конца, и за подход к боссу от {minutesText(bosses.lootFromMinutes)}. Если закончить
        раньше, опыт и золото — за отработанные минуты, а карты нет.
      </p>
      <ul>
        {loot.table.map((c) => (
          <li key={c.kind}>
            {LOOT_TEXT[c.kind]} — {c.weight} из 100
          </li>
        ))}
      </ul>

      <h3 class="rewards-guide__title">Поленья</h3>
      <p>
        Костёр гаснет, если {daysText(streak.windowDays)} подряд пройдут без дел. Полено добавляет к этому сроку ещё день. В запасе — до{' '}
        {streak.maxLogs} поленьев; лишнее полено из карты добычи становится {loot.logOverflowGold} золота.
      </p>
    </section>
  );
}
