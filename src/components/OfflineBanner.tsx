import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../lib/theme';

/**
 * Aviso de que no hay internet. Lenguaje llano y letra grande: el usuario
 * necesita entender qué pasa y qué hacer, sin palabras técnicas.
 */
export default function OfflineBanner() {
  return (
    <View
      style={styles.wrap}
      accessibilityRole="alert"
      accessibilityLabel="Sin internet. Conéctese al wifi o active los datos para ver los videos."
    >
      <Text style={styles.title}>Sin internet</Text>
      <Text style={styles.body}>
        Para ver los videos necesita estar conectado. Conéctese al wifi o active los datos
        de su teléfono.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#FFF4E0',
    borderBottomWidth: 2,
    borderBottomColor: theme.amber,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  title: { fontSize: theme.size.md, fontWeight: '800', color: theme.amber },
  body: { fontSize: theme.size.sm, color: theme.ink, marginTop: 4, lineHeight: 24 },
});
