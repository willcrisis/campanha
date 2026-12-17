import { getMissedLabel } from '@/components/AnnualPlanCard';
import InputLabel from '@/components/inputs/InputLabel';
import PillButton from '@/components/inputs/PillButton';
import PageHeader from '@/components/PageHeader';
import PageView from '@/components/PageView';
import { useStartPlan } from '@/components/StartPlanDialog';
import { FontControls, useAccessibility } from '@/contexts/AccessibilityContext';
import { useAnnualPlan } from '@/contexts/AnnualPlanContext';
import { useI18n } from '@/contexts/I18nContext';
import { getHistory, getMissed, getNext, Reading, toDayKey } from '@/lib/annualPlan';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, ScrollViewInstance, View } from 'react-native';
import { Icon, IconButton } from 'react-native-paper';

const MUTED = '#B5B0B8';
const ACCENT = '#dac132';

const monthOf = (day: string) => Number(day.slice(0, 2)) - 1;

const Sheet = () => {
  const { annualPlan, translate, ordinal } = useI18n();
  const { fontSize } = useAccessibility();
  const { today, readings, toggle, startAgain } = useAnnualPlan();
  const { startPlan, changeStart, dialog } = useStartPlan();
  const scroll = useRef<ScrollViewInstance>(null);
  const scrolledJump = useRef(-1);
  const [listOpen, setListOpen] = useState(false);
  const [selected, setSelected] = useState<Pick<Reading, 'year' | 'round'>>();

  const history = getHistory(readings, today);
  const reading = history.find((item) => item.year === selected?.year && item.round === selected?.round) ?? history[0];
  const active = reading === history[0];
  const started = !!reading.startedOn;
  const ownPace = reading.round > 1;

  const missed = active ? getMissed(annualPlan, reading, today) : [];
  const next = getNext(annualPlan, reading);
  const todayKey = toDayKey(today);

  // `jump` makes the list rebuild, so it scrolls to `target` even within the same month.
  const [view, setView] = useState(() => {
    const target = ownPace ? (next ?? '01-01') : todayKey;
    return { month: monthOf(target), target: target as string | undefined, jump: 0 };
  });
  const goTo = (target: string) => setView(({ jump }) => ({ month: monthOf(target), target, jump: jump + 1 }));
  const goToMonth = (month: number) => setView(({ jump }) => ({ month, target: undefined, jump: jump + 1 }));

  const nameOf = (item: Reading) =>
    history.some((other) => other.year === item.year && other.round !== item.round)
      ? translate('annualPlan.round', { year: String(item.year), round: ordinal(item.round) })
      : String(item.year);

  const select = (item: Reading) => {
    setSelected(item);
    setListOpen(false);
    if (item !== history[0]) goToMonth(0);
    else goTo(item.round > 1 ? (getNext(annualPlan, item) ?? '01-01') : todayKey);
  };

  const beginAgain = () => {
    startAgain();
    setSelected(undefined);
    goToMonth(0);
  };

  const describe = (day: string, key: 'goTo' | 'readingFor') => {
    const month = translate(`months.${monthOf(day) + 1}`);
    return translate(`annualPlan.${key}`, {
      day: String(Number(day.slice(3))),
      month: key === 'goTo' ? month.slice(0, 3) : month,
    });
  };

  const tagOf = (day: string) => {
    if (!active) return '';
    if (ownPace) return day === next ? translate('annualPlan.nextTag') : '';
    if (day === todayKey) return translate('annualPlan.todayTag');
    return missed.includes(day) ? translate('annualPlan.missedTag') : '';
  };

  const summary = () => {
    if (active && !started) return translate('annualPlan.notStarted');
    if (active && !next) return translate('annualPlan.finished');
    if (active && !ownPace) return getMissedLabel(translate, missed.length);
    return '';
  };

  const prefix = `${String(view.month + 1).padStart(2, '0')}-`;
  const days = annualPlan[view.month];
  const monthRead = reading.read.filter((day) => day.startsWith(prefix)).length;
  const monthName = translate(`months.${view.month + 1}`);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ minHeight: 56, justifyContent: 'center' }}>
        {history.length > 1 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: listOpen }}
            onPress={() => setListOpen(!listOpen)}
            style={{ minHeight: 48, paddingLeft: 16, flexDirection: 'row', alignItems: 'center', marginRight: 120 }}
          >
            <InputLabel size="lg" bold style={{ flexShrink: 1 }}>
              {nameOf(reading)}
            </InputLabel>
            <Icon source={listOpen ? 'menu-up' : 'menu-down'} size={28} />
          </Pressable>
        ) : (
          <InputLabel size="lg" bold style={{ paddingLeft: 16 }}>
            {nameOf(reading)}
          </InputLabel>
        )}
        <FontControls />
      </View>

      {listOpen && (
        <ScrollView style={{ flexGrow: 0, flexShrink: 0, maxHeight: 240, marginHorizontal: 16 }}>
          {history
            .filter((item) => item !== reading)
            .map((item) => (
              <Pressable
                key={`${item.year}-${item.round}`}
                accessibilityRole="button"
                onPress={() => select(item)}
                style={{
                  minHeight: 48,
                  justifyContent: 'center',
                  borderBottomWidth: 1,
                  borderBottomColor: '#2B2930',
                }}
              >
                <InputLabel>{nameOf(item)}</InputLabel>
              </Pressable>
            ))}
        </ScrollView>
      )}

      <View
        style={{
          marginHorizontal: 16,
          marginVertical: 8,
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderRadius: 16,
          backgroundColor: '#1D1B20',
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <View style={{ flexShrink: 1 }}>
          {!!summary() && <InputLabel bold>{summary()}</InputLabel>}
          <InputLabel size="sm" style={{ color: MUTED }}>
            {translate('annualPlan.totalRead', { count: String(reading.read.length) })}
          </InputLabel>
          {active && started && !ownPace && next && (
            <Pressable
              accessibilityRole="button"
              onPress={changeStart}
              style={{ minHeight: 44, justifyContent: 'center' }}
            >
              <InputLabel size="sm" style={{ textDecorationLine: 'underline' }}>
                {translate('annualPlan.changeStart')}
              </InputLabel>
            </Pressable>
          )}
        </View>
        {active && !started && <PillButton filled label={translate('annualPlan.startShort')} onPress={startPlan} />}
        {active && started && !next && (
          <PillButton filled label={translate('annualPlan.startAgain')} onPress={beginAgain} />
        )}
        {missed.length > 0 && <PillButton filled label={describe(missed[0], 'goTo')} onPress={() => goTo(missed[0])} />}
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottomWidth: 1,
          borderBottomColor: '#2B2930',
        }}
      >
        <IconButton
          icon="chevron-left"
          accessibilityLabel={translate('annualPlan.previousMonth')}
          disabled={view.month === 0}
          onPress={() => goToMonth(view.month - 1)}
        />
        <View style={{ alignItems: 'center', flexShrink: 1 }}>
          <InputLabel size="lg" bold style={{ textTransform: 'capitalize' }}>
            {monthName}
          </InputLabel>
          <InputLabel size="sm" style={{ color: MUTED }}>
            {translate('annualPlan.monthRead', { count: String(monthRead), total: String(days.length) })}
          </InputLabel>
        </View>
        <IconButton
          icon="chevron-right"
          accessibilityLabel={translate('annualPlan.nextMonth')}
          disabled={view.month === 11}
          onPress={() => goToMonth(view.month + 1)}
        />
      </View>

      <ScrollView key={view.jump} ref={scroll} contentContainerStyle={{ paddingBottom: 24 }}>
        {days.map((texts, index) => {
          const day = `${prefix}${String(index + 1).padStart(2, '0')}`;
          const done = reading.read.includes(day);
          const late = missed.includes(day);
          const tag = tagOf(day);
          const weekDay = new Date(reading.year, view.month, index + 1).getDay() + 1;
          return (
            <Pressable
              key={day}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
              accessibilityLabel={[describe(day, 'readingFor'), ...texts, tag].filter(Boolean).join(', ')}
              onPress={() => (active && !started ? startPlan() : toggle(reading, day))}
              onLayout={({ nativeEvent }) => {
                // Once per jump: rows change height when checked or resized, which fires this again.
                if (day === view.target && scrolledJump.current !== view.jump) {
                  scrolledJump.current = view.jump;
                  scroll.current?.scrollTo({ y: Math.max(0, nativeEvent.layout.y - 130), animated: false });
                }
              }}
              style={{
                minHeight: 56,
                paddingHorizontal: 16,
                paddingVertical: 8,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                borderBottomWidth: 1,
                borderBottomColor: '#1D1B20',
                backgroundColor: tag && !late ? '#2B2930' : late && day === view.target ? '#2A2610' : 'transparent',
              }}
            >
              <Icon
                source={done ? 'checkbox-marked' : 'checkbox-blank-outline'}
                size={26}
                color={late ? ACCENT : done ? '#E6E1E5' : '#938F99'}
              />
              <View style={{ minWidth: 34, alignItems: 'center' }}>
                <InputLabel bold>{index + 1}</InputLabel>
                {!ownPace && (
                  <InputLabel size="sm" style={{ color: MUTED }}>
                    {translate(`weekDaysShort.${weekDay}`)}
                  </InputLabel>
                )}
              </View>
              {/* A large font leaves no room for the tag beside the texts, so it goes below them. */}
              <View
                style={
                  fontSize > 20 ? { flex: 1 } : { flex: 1, flexDirection: 'row', alignItems: 'center', columnGap: 12 }
                }
              >
                <View style={fontSize > 20 ? undefined : { flex: 1 }}>
                  {texts.map((text) => (
                    <InputLabel key={text} style={{ color: done ? MUTED : '#E6E1E5' }}>
                      {text}
                    </InputLabel>
                  ))}
                </View>
                {!!tag && (
                  <InputLabel size="sm" bold style={{ color: ACCENT }}>
                    {tag}
                  </InputLabel>
                )}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      {dialog}
    </View>
  );
};

const AnnualPlanPage = () => {
  const { translate } = useI18n();
  const { loaded, today } = useAnnualPlan();

  return (
    <PageView>
      <PageHeader title={translate('annualPlan.title')} />
      {loaded && <Sheet key={today.getFullYear()} />}
    </PageView>
  );
};

export default AnnualPlanPage;
