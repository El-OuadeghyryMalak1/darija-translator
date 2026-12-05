import { useState } from 'react';
import { ActivityIndicator, Button, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { translate } from './darijaApi';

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

  return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.label}>Texte à traduire</Text>
        <TextInput
            style={styles.input}
            multiline
            maxLength={1000}
            value={text}
            onChangeText={setText}
            placeholder="Écris ton texte ici"
        />
        <Button title="Traduire" onPress={handleTranslate} disabled={loading} />
        {loading && <ActivityIndicator style={styles.spacing} />}
        {error !== '' && <Text style={styles.error}>{error}</Text>}
        {result && (
            <>
              <Text style={styles.translation}>{result.translation}</Text>
              <Text style={styles.transliteration}>{result.transliteration}</Text>
            </>
        )}
        <StatusBar style="auto" />
      </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 64 },
  label: { fontWeight: 'bold', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 6, padding: 10, minHeight: 100, marginBottom: 12 },
  spacing: { marginTop: 16 },
  error: { color: '#b00020', marginTop: 16 },
  translation: { fontSize: 24, marginTop: 16, textAlign: 'right', writingDirection: 'rtl' },
  transliteration: { color: '#555', marginTop: 8 },
});