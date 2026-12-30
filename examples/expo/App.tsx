import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { characters, Mascote, MascoteProvider, useMascoteField } from 'mascote-kit';
import type { CharacterId, Variant } from 'mascote-kit';

const TEAM: CharacterId[] = ['miu', 'bip', 'napi', 'fagyi', 'rexi', 'hopp', 'szuri', 'turbi'];

export default function App() {
  const [variant, setVariant] = useState<Variant>('3d');
  const [character, setCharacter] = useState<CharacterId>('miu');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState(false);
  const chosen = characters.find((item) => item.id === character);

  const errors = sent
    ? {
        ...(/^\S+@\S+\.\S+$/.test(email) ? {} : { email: { type: email ? 'email' : 'required' } }),
        ...(phone.trim() ? {} : { phone: { type: 'required' } }),
      }
    : {};

  return (
    <MascoteProvider character={character} variant={variant}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.stage}>
            <Mascote size={190} messages={['Hi! Tap me.', 'Eighty of us live in here.', 'Pick a friend below!']} bubbleColor="#ffffff" bubbleTextColor="#161b33" />
          </View>

          <View style={styles.between}>
            <Text style={styles.title}>{chosen?.name}</Text>
            <Pressable accessibilityRole="button" style={styles.small} onPress={() => setVariant(variant === '3d' ? '2d' : '3d')}>
              <Text style={styles.smallText}>{variant === '3d' ? 'Make it 2D' : 'Make it 3D'}</Text>
            </Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.team}>
            {TEAM.map((id) => (
              <Pressable key={id} onPress={() => setCharacter(id)} style={[styles.friend, id === character && styles.chosen]}>
                <Mascote character={id} size={76} animated={false} />
              </Pressable>
            ))}
          </ScrollView>

          <Text style={styles.label}>E-mail</Text>
          <TextInput {...useMascoteField('email', 'E-mail')} value={email} onChangeText={setEmail} style={styles.input} autoCapitalize="none" keyboardType="email-address" accessibilityLabel="E-mail" />
          <Text style={styles.label}>Phone</Text>
          <TextInput {...useMascoteField('phone', 'Phone')} value={phone} onChangeText={setPhone} style={styles.input} keyboardType="phone-pad" accessibilityLabel="Phone" />
          <Pressable accessibilityRole="button" style={styles.button} onPress={() => setSent(true)}>
            <Text style={styles.buttonText}>Book my seat</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
      <Mascote mode="form" character="hopp" size={110} errors={errors} />
      <Mascote mode="peek" character="bip" position="right" delay={6_000} frequency="often" enabled={!sent} />
    </MascoteProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#e6ecfa' },
  content: { padding: 20, paddingTop: 72, paddingBottom: 60, gap: 14 },
  stage: { height: 300, borderRadius: 32, backgroundColor: '#ffd3bd', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 14 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 32, fontWeight: '800', color: '#161b33' },
  small: { minHeight: 44, paddingHorizontal: 18, borderRadius: 16, backgroundColor: '#ffffff', justifyContent: 'center' },
  smallText: { fontSize: 16, fontWeight: '700', color: '#161b33' },
  team: { gap: 10 },
  friend: { padding: 6, borderRadius: 22, borderWidth: 3, borderColor: 'transparent', backgroundColor: '#ffffff' },
  chosen: { borderColor: '#161b33' },
  label: { fontSize: 16, fontWeight: '700', color: '#161b33', marginBottom: -6 },
  input: { height: 54, borderRadius: 16, paddingHorizontal: 16, backgroundColor: '#ffffff', fontSize: 17, color: '#161b33' },
  button: { height: 56, borderRadius: 18, backgroundColor: '#161b33', alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  buttonText: { fontSize: 17, fontWeight: '700', color: '#ffffff' },
});
