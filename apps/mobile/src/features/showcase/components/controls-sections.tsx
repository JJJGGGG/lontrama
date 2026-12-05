import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, type TextTone } from '@/components/ui/app-text';
import { Button, type ButtonVariant } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { TextField } from '@/components/ui/text-field';
import { space, type TypeRole, type, useTokens } from '@/theme';
import { sample } from '../sample-text';
import { ShowcaseSection } from './showcase-section';

const variants: ButtonVariant[] = ['primary', 'secondary', 'tertiary', 'destructive'];
const tones: TextTone[] = ['primary', 'secondary', 'tertiary', 'accent', 'danger', 'success'];
const roles = Object.keys(type) as TypeRole[];
const nothing = () => {};

function TextSection() {
  const { color } = useTokens();
  return (
    <ShowcaseSection name="AppText">
      {roles.map((role) => (
        <AppText key={role} variant={role}>{`${role}: ${sample.body}`}</AppText>
      ))}
      {tones.map((tone) => (
        <AppText key={tone} tone={tone}>{`${tone}: ${sample.body}`}</AppText>
      ))}
      <View style={[styles.filled, { backgroundColor: color.action.primary }]}>
        <AppText tone="onAction">{`onAction: ${sample.body}`}</AppText>
      </View>
      <View style={[styles.filled, { backgroundColor: color.surface.inverse }]}>
        <AppText tone="onInverse">{`onInverse: ${sample.body}`}</AppText>
      </View>
    </ShowcaseSection>
  );
}

function ButtonSections() {
  const [selected, setSelected] = useState(false);
  return (
    <>
      <ShowcaseSection name="Button">
        {variants.map((variant) => (
          <Button key={variant} variant={variant} label={`${sample.button} ${variant}`} icon="heart-outline" onPress={nothing} />
        ))}
        <Button label={`${sample.button} disabled`} onPress={nothing} disabled />
        <Button label={`${sample.button} loading`} onPress={nothing} loading />
      </ShowcaseSection>
      <ShowcaseSection name="IconButton">
        <View style={styles.row}>
          <IconButton icon="heart-outline" accessibilityLabel={sample.iconButton.standard} selected={selected} onPress={() => setSelected(!selected)} />
          <IconButton icon="plus" tone="onAction" accessibilityLabel={sample.iconButton.onAction} onPress={nothing} />
          <IconButton icon="close" accessibilityLabel={sample.iconButton.disabled} onPress={nothing} disabled />
        </View>
      </ShowcaseSection>
    </>
  );
}

function FieldSection() {
  const [title, setTitle] = useState('');
  return (
    <ShowcaseSection name="TextField">
      <TextField label={sample.field.label} value={title} onChangeText={setTitle} helper={sample.field.helper} />
      <TextField label={sample.field.label} value="" onChangeText={nothing} error={sample.field.error} />
      <TextField label={sample.field.notes} value={sample.idea.description} onChangeText={nothing} multiline />
      <TextField label={sample.field.label} value={sample.idea.title} onChangeText={nothing} disabled />
    </ShowcaseSection>
  );
}

export function ControlsSections() {
  return (
    <>
      <TextSection />
      <ButtonSections />
      <FieldSection />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space[3] },
  filled: { padding: space[3] },
});
