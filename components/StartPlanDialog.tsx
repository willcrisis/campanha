import { useAccessibility } from '@/contexts/AccessibilityContext';
import { useAnnualPlan } from '@/contexts/AnnualPlanContext';
import { useI18n } from '@/contexts/I18nContext';
import { toDayKey } from '@/lib/annualPlan';
import { useState } from 'react';
import { ScrollView, useWindowDimensions } from 'react-native';
import { Dialog, Portal } from 'react-native-paper';
import InputLabel from './inputs/InputLabel';
import PillButton from './inputs/PillButton';

type Props = {
  visible: boolean;
  onDismiss: () => void;
};

const StartPlanDialog = ({ visible, onDismiss }: Props) => {
  // Portal content does not receive the app's contexts, so everything is read here.
  const { fontSize } = useAccessibility();
  const { translate } = useI18n();
  const { current, start, stop } = useAnnualPlan();
  const { height } = useWindowDimensions();

  const choose = (action: () => void) => () => {
    action();
    onDismiss();
  };

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss}>
        <Dialog.ScrollArea
          style={{ borderTopWidth: 0, borderBottomWidth: 0, paddingHorizontal: 20, maxHeight: height * 0.7 }}
        >
          <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 4 }}>
            <InputLabel bold style={{ fontSize: fontSize * 1.4, textAlign: 'center', marginBottom: 4 }}>
              {translate('annualPlan.dialog.title')}
            </InputLabel>
            <PillButton
              label={translate('annualPlan.dialog.today')}
              hint={translate('annualPlan.dialog.todayHint')}
              fontSize={fontSize}
              onPress={choose(() => start('today'))}
            />
            <PillButton
              label={translate('annualPlan.dialog.january')}
              hint={translate('annualPlan.dialog.januaryHint')}
              fontSize={fontSize}
              onPress={choose(() => start('january'))}
            />
            {current && (
              <PillButton
                label={translate('annualPlan.dialog.stop')}
                hint={translate('annualPlan.dialog.stopHint')}
                fontSize={fontSize}
                onPress={choose(stop)}
              />
            )}
            <PillButton
              label={translate('annualPlan.dialog.cancel')}
              fontSize={fontSize}
              onPress={onDismiss}
              style={{ borderColor: 'transparent' }}
            />
          </ScrollView>
        </Dialog.ScrollArea>
      </Dialog>
    </Portal>
  );
};

/** Starts right away on 1 January, when both options mean the same. Otherwise asks. */
export const useStartPlan = () => {
  const { start } = useAnnualPlan();
  const [asking, setAsking] = useState(false);

  return {
    startPlan: () => (toDayKey(new Date()) === '01-01' ? start('january') : setAsking(true)),
    changeStart: () => setAsking(true),
    dialog: <StartPlanDialog visible={asking} onDismiss={() => setAsking(false)} />,
  };
};
