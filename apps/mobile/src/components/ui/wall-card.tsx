import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Category } from '@/domain/category';
import type { Price } from '@/domain/price';
import { useT } from '@/i18n';
import { type IconName, iconSize, planIcons, space, useTokens } from '@/theme';
import { AppText } from './app-text';
import { Avatar } from './avatar';
import { AvatarStack } from './avatar-stack';
import { Card } from './card';
import { CategoryChip } from './category-chip';
import { PriceTag } from './price-tag';

type CommonProps = {
  title: string;
  category: Category;
  price?: Price;
  description?: string;
  author: { name: string };
  /** Room below the content, for reactions later. */
  footer?: ReactNode;
};

type PlanDetails = {
  /** Already formatted for display, like `where`. */
  when: string;
  where: string;
  participants: { name: string }[];
};

export type WallCardProps = CommonProps & ({ variant: 'idea' } | ({ variant: 'plan' } & PlanDetails));

function Detail({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const { color } = useTokens();
  return (
    <View style={styles.row}>
      <MaterialCommunityIcons name={icon} size={iconSize.sm} color={color.text.secondary} />
      <AppText accessibilityLabel={`${label}: ${value}`} style={styles.shrink}>
        {value}
      </AppText>
    </View>
  );
}

function Plan({ when, where, participants }: PlanDetails) {
  const t = useT();
  return (
    <>
      <Detail icon={planIcons.when} label={t.wallCard.when} value={when} />
      <Detail icon={planIcons.where} label={t.wallCard.where} value={where} />
      <AvatarStack label={t.wallCard.participants} names={participants.map((person) => person.name)} />
    </>
  );
}

/** An idea or a plan on the group wall. Everything users wrote is plain text, never a link. */
export function WallCard(props: WallCardProps) {
  const t = useT();
  const { title, category, price, description, author, footer } = props;
  return (
    <Card>
      <View style={styles.tags}>
        <AppText variant="caption" tone="tertiary">
          {t.wallCard[props.variant]}
        </AppText>
        <CategoryChip category={category} />
        {price && <PriceTag price={price} />}
      </View>
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
      {description && <AppText tone="secondary">{description}</AppText>}
      {props.variant === 'plan' && <Plan {...props} />}
      <View style={styles.row}>
        <Avatar size="sm" />
        <AppText variant="label" tone="secondary" style={styles.shrink}>
          {author.name}
        </AppText>
      </View>
      {footer}
    </Card>
  );
}

const styles = StyleSheet.create({
  tags: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  shrink: { flexShrink: 1 },
});
