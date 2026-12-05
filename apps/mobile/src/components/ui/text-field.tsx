import { StyleSheet, View } from 'react-native';
import { TextInput, type TextInputProps } from 'react-native-paper';
import { space, type } from '@/theme';
import { AppText } from './app-text';
import { useAnnouncement } from './use-announcement';

// An explicit list, not all of TextInputProps: what the user types never becomes a link or other
// detected data, so no caller can turn detection on.
type TextFieldProps = Pick<
  TextInputProps,
  'placeholder' | 'multiline' | 'maxLength' | 'keyboardType' | 'autoCapitalize' | 'disabled'
> & {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  helper?: string;
  error?: string;
};

export function TextField({ label, value, onChangeText, helper, error, ...input }: TextFieldProps) {
  const message = error ?? helper;
  useAnnouncement(error);
  return (
    <View>
      <TextInput
        {...input}
        mode="outlined"
        label={label}
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        error={Boolean(error)}
        dataDetectorTypes="none"
        // Paper caps text scaling at 1.5 by default; 0 removes the cap.
        maxFontSizeMultiplier={0}
        style={styles.input}
      />
      {/* Always mounted: Android may not announce a live region that appears with its text. Not
      Paper's HelperText, which caps text scaling. */}
      <View accessibilityLiveRegion="polite">
        {message && (
          <AppText variant="caption" tone={error ? 'danger' : 'secondary'} style={styles.message}>
            {message}
          </AppText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // No lineHeight: a native text input places its text badly when one is set.
  input: { ...type.body, lineHeight: undefined },
  message: { paddingHorizontal: space[4], paddingTop: space[1] },
});
