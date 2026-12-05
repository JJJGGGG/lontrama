import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { ConfigError } from '@/components/ui/config-error';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { InlineBanner } from '@/components/ui/inline-banner';
import { Loading } from '@/components/ui/loading';
import { Screen } from '@/components/ui/screen';
import { previewHeight } from '@/theme';
import { sample } from '../sample-text';
import { ShowcaseSection } from './showcase-section';

const nothing = () => {};

function FeedbackSections() {
  const { banner, empty, error } = sample;
  return (
    <>
      <ShowcaseSection name="InlineBanner">
        <InlineBanner tone="danger" message={banner.danger} action={{ label: banner.retry, onPress: nothing }} />
        <InlineBanner tone="warning" message={banner.warning} />
        <InlineBanner tone="success" message={banner.success} />
      </ShowcaseSection>
      <ShowcaseSection name="EmptyState">
        <EmptyState
          icon="heart-outline"
          title={empty.title}
          description={empty.description}
          action={<Button label={sample.button} onPress={nothing} />}
        />
      </ShowcaseSection>
      <ShowcaseSection name="ErrorState">
        <ErrorState title={error.title} description={error.description} retry={{ label: banner.retry, onPress: nothing }} />
      </ShowcaseSection>
      <ShowcaseSection name="Loading">
        <Loading label={sample.loading} />
      </ShowcaseSection>
    </>
  );
}

function DialogSection() {
  const [visible, setVisible] = useState(false);
  const close = () => setVisible(false);
  const { dialog } = sample;
  return (
    <ShowcaseSection name="ConfirmDialog">
      <Button variant="secondary" label={dialog.open} onPress={() => setVisible(true)} />
      <ConfirmDialog
        visible={visible}
        title={dialog.title}
        message={dialog.message}
        confirm={{ label: dialog.confirm, onPress: close, variant: 'destructive' }}
        cancel={{ label: dialog.cancel, onPress: close }}
      />
    </ShowcaseSection>
  );
}

function ScreenSections() {
  return (
    <>
      <ShowcaseSection name="Screen">
        <View style={styles.preview}>
          <Screen>
            <AppText>{sample.body}</AppText>
          </Screen>
        </View>
      </ShowcaseSection>
      <ShowcaseSection name="ConfigError">
        {/* Both fill their parent, which inside a scrolling screen has no height of its own. */}
        <View style={styles.preview}>
          <ConfigError {...sample.config} />
        </View>
      </ShowcaseSection>
    </>
  );
}

export function StateSections() {
  return (
    <>
      <FeedbackSections />
      <DialogSection />
      <ScreenSections />
    </>
  );
}

const styles = StyleSheet.create({ preview: { height: previewHeight } });
