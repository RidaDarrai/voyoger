import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { formatDate, fromIso, toIso } from './dates';
import { color } from './theme';
import { Round, T } from './ui';

type Props = { from?: string; to?: string; onPick: (day: string) => void };

/** One month at a time; the chosen days are filled in between. */
export function Calendar({ from, to, onPick }: Props) {
  const today = toIso(new Date());
  const [month, setMonth] = useState(() => {
    const date = fromIso(from ?? today);
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const year = month.getFullYear();
  const blanks = (month.getDay() + 6) % 7; // weeks start on Monday
  const count = new Date(year, month.getMonth() + 1, 0).getDate();
  const cells = [
    ...Array<null>(blanks).fill(null),
    ...Array.from({ length: count }, (_, i) => toIso(new Date(year, month.getMonth(), i + 1))),
  ];
  const turn = (by: number) => setMonth(new Date(year, month.getMonth() + by, 1));

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Round flat icon={ChevronLeft} label="Previous month" onPress={() => turn(-1)} />
        <T size={17} w={600}>
          {month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
        </T>
        <Round flat icon={ChevronRight} label="Next month" onPress={() => turn(1)} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((day, i) => {
          const width = `${100 / 7}%` as const;
          if (!day) return <View key={i} style={{ width, height: 44 }} />;
          const edge = day === from || day === to;
          const inside = !!from && !!to && day > from && day < to;
          const past = day < today;
          return (
            <Pressable
              key={i}
              role="button"
              aria-label={formatDate(day)}
              aria-selected={edge || inside}
              disabled={past}
              onPress={() => onPick(day)}
              style={{
                width,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: edge ? 22 : 0,
                backgroundColor: edge ? color.primary : inside ? color.mint : 'transparent',
              }}>
              <T w={edge ? 700 : 400} tint={edge ? color.white : past ? color.idle : color.ink}>
                {fromIso(day).getDate()}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
