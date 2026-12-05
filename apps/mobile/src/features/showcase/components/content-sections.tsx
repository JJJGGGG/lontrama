import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Avatar } from '@/components/ui/avatar';
import { AvatarStack } from '@/components/ui/avatar-stack';
import { Card, Divider } from '@/components/ui/card';
import { CategoryChip } from '@/components/ui/category-chip';
import { ListRow } from '@/components/ui/list-row';
import { PriceTag } from '@/components/ui/price-tag';
import { WallCard } from '@/components/ui/wall-card';
import { categories, type Category } from '@/domain/category';
import { prices } from '@/domain/price';
import { space } from '@/theme';
import { sample } from '../sample-text';
import { ShowcaseSection } from './showcase-section';

const nothing = () => {};

function ContainerSections() {
  return (
    <>
      <ShowcaseSection name="Card">
        <Card>
          <AppText>{sample.body}</AppText>
          <Divider />
          <Divider inset />
          <AppText>{sample.body}</AppText>
        </Card>
        <Card variant="raised" radiusSize="lg">
          <AppText>{sample.body}</AppText>
        </Card>
      </ShowcaseSection>
      <ShowcaseSection name="ListRow">
        <ListRow title={sample.row.title} subtitle={sample.row.subtitle} leading={<Avatar />} />
        <ListRow title={sample.row.title} trailing={<PriceTag price="low" />} onPress={nothing} />
      </ShowcaseSection>
    </>
  );
}

function PeopleSections() {
  return (
    <>
      <ShowcaseSection name="Avatar">
        <View style={styles.row}>
          <Avatar size="sm" name={sample.author} />
          <Avatar name={sample.author} />
          <Avatar size="lg" name={sample.author} />
        </View>
      </ShowcaseSection>
      <ShowcaseSection name="AvatarStack">
        <AvatarStack label={sample.peopleLabel} names={sample.people.slice(0, 3)} />
        <AvatarStack label={sample.peopleLabel} names={sample.people} />
      </ShowcaseSection>
    </>
  );
}

function TagSections() {
  const [selected, setSelected] = useState<Category>('food');
  return (
    <>
      <ShowcaseSection name="CategoryChip">
        <View style={styles.row}>
          {categories.map((category) => (
            <CategoryChip key={category} category={category} />
          ))}
        </View>
        <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={sample.categoryGroup}>
          {categories.map((category) => (
            <CategoryChip key={category} category={category} selected={category === selected} onPress={() => setSelected(category)} />
          ))}
        </View>
      </ShowcaseSection>
      <ShowcaseSection name="PriceTag">
        <View style={styles.row}>
          {prices.map((price) => (
            <PriceTag key={price} price={price} />
          ))}
        </View>
      </ShowcaseSection>
    </>
  );
}

function WallSection() {
  const author = { name: sample.author };
  return (
    <ShowcaseSection name="WallCard">
      <WallCard
        variant="idea"
        category="outdoors"
        price="free"
        author={author}
        footer={<AppText variant="caption">{sample.footer}</AppText>}
        {...sample.idea}
      />
      <WallCard
        variant="plan"
        category="culture"
        price="medium"
        author={author}
        participants={sample.people.map((name) => ({ name }))}
        {...sample.plan}
      />
    </ShowcaseSection>
  );
}

export function ContentSections() {
  return (
    <>
      <ContainerSections />
      <PeopleSections />
      <TagSections />
      <WallSection />
    </>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] } });
