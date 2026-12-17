import { Pressable, StyleProp, ViewStyle } from 'react-native';
import InputLabel from './InputLabel';

type Props = {
  label: string;
  hint?: string;
  onPress: () => void;
  filled?: boolean;
  /** Needed inside a paper Dialog or Menu, where the user's font size is not available. */
  fontSize?: number;
  style?: StyleProp<ViewStyle>;
};

const PillButton = ({ label, hint, onPress, filled, fontSize, style }: Props) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    style={({ pressed }) => [
      {
        minHeight: 48,
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 24,
        borderWidth: 2,
        borderColor: filled ? '#dac132' : '#E6E1E5',
        backgroundColor: filled ? '#dac132' : 'transparent',
        justifyContent: 'center',
        opacity: pressed ? 0.7 : 1,
      },
      style,
    ]}
  >
    <InputLabel
      bold
      style={{ textAlign: 'center', color: filled ? '#1A1600' : '#E6E1E5', ...(fontSize ? { fontSize } : {}) }}
    >
      {label}
    </InputLabel>
    {hint && (
      <InputLabel
        size="sm"
        style={{ textAlign: 'center', color: '#C9C4CC', ...(fontSize ? { fontSize: fontSize * 0.9 } : {}) }}
      >
        {hint}
      </InputLabel>
    )}
  </Pressable>
);

export default PillButton;
