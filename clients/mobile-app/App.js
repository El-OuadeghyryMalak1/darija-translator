import { useState } from 'react';
import {
  ActivityIndicator, Platform, Pressable, ScrollView, StatusBar as RNStatusBar,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { translate } from './darijaApi';

const MAX_LENGTH = 1000;

// Same palette as the Chrome extension side panel (sidepanel.css).
const colors = {
  violet: '#7c3aed',
  violetPressed: '#6d28d9',
  violetSoft: '#ede9fe',
  bg: '#f3f1fd',
  surface: '#ffffff',
  field: '#f7f6fe',
  text: '#1f1b3a',
  muted: '#8e8aa8',
  accent: '#14b8a6',
  error: '#be185d',
  errorSoft: '#fdf2f8',
};

// Space for the phone status bar (no extra library needed).
const TOP_SPACE = Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) + 12 : 54;

export default function App() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  async function handleTranslate() {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      setResult(await translate(text));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // Read aloud with the phone's text-to-speech engine (Arabic voice).
  function speak() {
    Speech.stop();
    Speech.speak(result.translation, {
      language: 'ar',
      onError: () => setError('Read aloud is not available on this phone.'),
    });
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.headerGlow} />
          <View style={styles.logo}>
            <Ionicons name="language" size={20} color={colors.violet} />
          </View>
          <View>
            <Text style={styles.title}>Darija Translator</Text>
            <Text style={styles.subtitle}>Translate any text into Moroccan Darija</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Text to translate</Text>
          <TextInput
            style={styles.input}
            multiline
            maxLength={MAX_LENGTH}
            value={text}
            onChangeText={setText}
            placeholder="Type your text here…"
            placeholderTextColor={colors.muted}
            textAlignVertical="top"
          />
          <Text style={styles.counter}>{text.length} / {MAX_LENGTH}</Text>
          <Pressable
            onPress={handleTranslate}
            disabled={loading}
            accessibilityRole="button"
            accessibilityState={{ disabled: loading, busy: loading }}
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed, loading && styles.buttonBusy]}
          >
            {loading
              ? <ActivityIndicator color="#fff" size="small" />
              : <Ionicons name="swap-horizontal" size={18} color="#fff" />}
            <Text style={styles.buttonText}>{loading ? 'Translating…' : 'Translate to Darija'}</Text>
          </Pressable>
        </View>

        {error !== '' && (
          <View style={styles.errorBox} accessibilityRole="alert">
            <Ionicons name="alert-circle" size={18} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {result && (
          <View style={styles.card}>
            <View style={styles.resultHead}>
              <Text style={styles.tag}>Darija</Text>
              <Pressable
                onPress={speak}
                accessibilityRole="button"
                accessibilityLabel="Listen"
                style={({ pressed }) => [styles.iconButton, pressed && styles.iconPressed]}
              >
                <Ionicons name="volume-high" size={20} color={colors.violet} />
              </Pressable>
            </View>
            <Text style={styles.translation}>{result.translation}</Text>
            {result.transliteration !== '' && (
              <Text style={styles.transliteration}>{result.transliteration}</Text>
            )}
          </View>
        )}
      </ScrollView>
      <StatusBar style="dark" />
    </View>
  );
}

const shadow = {
  shadowColor: colors.violet, shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3,
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  // maxWidth keeps the layout readable on tablets.
  container: {
    width: '100%', maxWidth: 560, alignSelf: 'center',
    paddingHorizontal: 16, paddingTop: TOP_SPACE, paddingBottom: 24, gap: 12,
  },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, marginBottom: 4,
    borderRadius: 20, backgroundColor: colors.violet, overflow: 'hidden', ...shadow, shadowOpacity: 0.3,
  },
  headerGlow: {
    position: 'absolute', top: -40, right: -30, width: 120, height: 120, borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  logo: {
    width: 38, height: 38, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
  },
  title: { fontSize: 17, fontWeight: '800', color: '#fff' },
  subtitle: { fontSize: 12, color: 'rgba(255,255,255,0.85)' },
  card: { padding: 14, borderRadius: 20, backgroundColor: colors.surface, ...shadow },
  label: { fontSize: 12, fontWeight: '600', color: colors.muted, marginBottom: 8 },
  input: {
    minHeight: 96, maxHeight: 200, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14,
    backgroundColor: colors.field, color: colors.text, fontSize: 15, lineHeight: 21,
  },
  counter: { alignSelf: 'flex-end', marginTop: 4, fontSize: 11, color: colors.muted },
  button: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginTop: 10, paddingVertical: 12, borderRadius: 999, backgroundColor: colors.violet, ...shadow, shadowOpacity: 0.3,
  },
  buttonPressed: { backgroundColor: colors.violetPressed },
  buttonBusy: { opacity: 0.8 },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  errorBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 12, borderRadius: 14,
    backgroundColor: colors.errorSoft,
  },
  errorText: { flex: 1, color: colors.error, fontSize: 13, lineHeight: 19 },
  tag: {
    alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, overflow: 'hidden',
    backgroundColor: colors.violetSoft, color: colors.violet, fontSize: 11, fontWeight: '700',
  },
  translation: {
    marginTop: 10, fontSize: 20, lineHeight: 32, fontWeight: '600', color: colors.text,
    textAlign: 'right', writingDirection: 'rtl',
  },
  transliteration: {
    marginTop: 10, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, overflow: 'hidden',
    backgroundColor: colors.field, color: colors.accent, fontSize: 14, fontWeight: '600',
  },
  resultHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconButton: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.violetSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  iconPressed: { opacity: 0.7 },
});
