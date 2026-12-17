import { useAnnualPlan } from '@/contexts/AnnualPlanContext';
import { TranslateFunction, useI18n } from '@/contexts/I18nContext';
import { getDays, getMissed, getNext, getTexts, toDayKey } from '@/lib/annualPlan';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import InputLabel from './inputs/InputLabel';
import PillButton from './inputs/PillButton';
import { useStartPlan } from './StartPlanDialog';

export const getMissedLabel = (translate: TranslateFunction, count: number) => {
  if (count === 0) return translate('annualPlan.upToDate');
  if (count === 1) return translate('annualPlan.missedOne');
  return translate('annualPlan.missedMany', { count: String(count) });
};

const AnnualPlanCard = () => {
  const { annualPlan, translate } = useI18n();
  const { loaded, today, current, toggle, startAgain } = useAnnualPlan();
  const { startPlan, dialog } = useStartPlan();
  const [lastMarked, setLastMarked] = useState<string>();

  if (!loaded) return null;

  const todayKey = toDayKey(today);
  const next = current && getNext(annualPlan, current);
  const finished = !!current && !next;
  const ownPace = !!current && current.round > 1;
  const day = ownPace && next ? next : todayKey;
  const texts = getTexts(annualPlan, day);
  const done = !!current?.read.includes(day);
  const missed = getMissed(annualPlan, current, today).length;
  // Only right after marking here, not after moving on in the sheet.
  const days = getDays(annualPlan);
  const previous = days[(next ? days.indexOf(next) : days.length) - 1];
  const canUndo = ownPace && !!lastMarked && lastMarked === previous && current.read.includes(lastMarked);

  const mark = () => {
    if (!current) return;
    toggle(current, day);
    setLastMarked(day);
  };

  const status = () => {
    if (!current) return '';
    if (ownPace) return translate('annualPlan.totalRead', { count: String(current.read.length) });
    return getMissedLabel(translate, missed);
  };

  return (
    <View style={{ width: '100%', paddingHorizontal: 16 }}>
      <View style={{ borderRadius: 20, backgroundColor: '#1D1B20', paddingHorizontal: 16, paddingTop: 20, gap: 14 }}>
        <View>
          <InputLabel size="xl" bold style={{ textAlign: 'center' }}>
            {translate('annualPlan.title')}
          </InputLabel>
          {!finished && (
            <InputLabel size="sm" style={{ textAlign: 'center', color: '#B5B0B8' }}>
              {ownPace
                ? translate('annualPlan.nextReading')
                : translate('annualPlan.readingFor', {
                    day: String(today.getDate()),
                    month: translate(`months.${today.getMonth() + 1}`),
                  })}
            </InputLabel>
          )}
        </View>

        {finished ? (
          <>
            <InputLabel size="lg" style={{ textAlign: 'center' }}>
              {translate('annualPlan.finished')}
            </InputLabel>
            <PillButton filled label={translate('annualPlan.startAgain')} onPress={startAgain} />
          </>
        ) : (
          <>
            {texts ? (
              <View>
                {texts.map((text) => (
                  <InputLabel key={text} size="xl" style={{ textAlign: 'center' }}>
                    {text}
                  </InputLabel>
                ))}
              </View>
            ) : (
              <InputLabel style={{ textAlign: 'center' }}>{translate('annualPlan.noReading')}</InputLabel>
            )}
            {!current && <PillButton filled label={translate('annualPlan.startButton')} onPress={startPlan} />}
            {current && texts && (
              <PillButton
                label={done ? `✓ ${translate('annualPlan.read')}` : translate('annualPlan.markRead')}
                onPress={mark}
              />
            )}
          </>
        )}

        {canUndo && (
          <PillButton
            label={translate('annualPlan.undo')}
            onPress={() => toggle(current, lastMarked)}
            style={{ borderColor: 'transparent' }}
          />
        )}

        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/ano-biblico')}
          style={{
            minHeight: 52,
            paddingVertical: 10,
            borderTopWidth: 1,
            borderTopColor: '#36343B',
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            columnGap: 12,
          }}
        >
          <InputLabel size="sm" bold style={{ color: missed ? '#dac132' : '#E6E1E5' }}>
            {status()}
          </InputLabel>
          <InputLabel size="sm">{translate('annualPlan.seeYear')} ›</InputLabel>
        </Pressable>
      </View>
      {dialog}
    </View>
  );
};

export default AnnualPlanCard;
