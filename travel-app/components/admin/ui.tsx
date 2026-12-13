import type { ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { AppText } from '@/components/AppText';
import { color, font, radius, space } from '@/constants/design';

/** 관리자 화면 공통 조각 — 넓은 화면(PC) 기준, 좁아지면 한 줄로 쌓인다 */
export function Panel({ title, right, children, style }: { title?: string; right?: ReactNode; children: ReactNode; style?: ViewStyle }) {
  return (
    <View style={[s.panel, style]}>
      {title ? (
        <View style={s.panelHead}>
          <AppText v="subtitle" style={{ flex: 1 }}>{title}</AppText>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function Field({ label, hint, ...p }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={{ marginBottom: space.md, flex: 1, minWidth: 140 }}>
      <AppText v="caption" style={{ fontWeight: '700', marginBottom: space.xs }}>{label}</AppText>
      <TextInput {...p} accessibilityLabel={label} style={[s.input, p.multiline && { minHeight: 72, paddingTop: space.sm, textAlignVertical: 'top' }, p.style]} />
      {hint ? <AppText v="caption" color={color.sub} style={{ marginTop: 2 }}>{hint}</AppText> : null}
    </View>
  );
}

export function Row({ children, gap = space.md }: { children: ReactNode; gap?: number }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>{children}</View>;
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }} aria-checked={value} style={s.toggle}>
      <View style={[s.track, value && { backgroundColor: color.action }]}><View style={[s.knob, value && { marginLeft: 18 }]} /></View>
      <AppText v="body">{label}</AppText>
    </Pressable>
  );
}

export function Stat({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <View style={s.stat}>
      <AppText v="caption" color={color.sub}>{label}</AppText>
      <AppText style={{ fontSize: 28, lineHeight: 34, fontWeight: '800', color: color.ink }}>{value}</AppText>
      {sub ? <AppText v="caption" color={color.sub}>{sub}</AppText> : null}
    </View>
  );
}

export function Msg({ text, ok }: { text: string; ok?: boolean }) {
  if (!text) return null;
  return <AppText v="caption" color={ok ? color.action : color.danger} style={{ marginVertical: space.sm, fontWeight: '700' }} accessibilityLiveRegion="polite">{text}</AppText>;
}

const s = StyleSheet.create({
  panel: { backgroundColor: color.bg, borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, padding: space.lg, marginBottom: space.lg },
  panelHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.md },
  input: { ...font.body, fontSize: 15, minHeight: 40, borderRadius: radius.md, backgroundColor: color.surface, paddingHorizontal: space.md, color: color.ink },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 40 },
  track: { width: 40, height: 22, borderRadius: 11, backgroundColor: color.faint, padding: 2 },
  knob: { width: 18, height: 18, borderRadius: 9, backgroundColor: color.white },
  stat: { flex: 1, minWidth: 150, backgroundColor: color.surface, borderRadius: radius.lg, padding: space.lg },
});
