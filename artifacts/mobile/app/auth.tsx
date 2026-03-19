import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/context/AuthContext';
import Colors from '@/constants/colors';

export default function AuthScreen() {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const insets = useSafeAreaInsets();

  const handleStart = async () => {
    if (!name.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    try {
      await signIn(name.trim());
      router.replace('/onboarding');
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Logo */}
          <View style={styles.logoSection}>
            <View style={styles.logoBox}>
              <View style={styles.logoSquare} />
            </View>
            <Text style={styles.logoText}>Ordra</Text>
            <Text style={styles.tagline}>Everything in order.</Text>
          </View>

          {/* Features */}
          <View style={styles.features}>
            {[
              { icon: 'shield-checkmark', text: 'Track all your documents & expiry dates' },
              { icon: 'document-text', text: 'AI-powered contract analysis' },
              { icon: 'heart', text: 'Monitor your health checkups' },
            ].map((f, i) => (
              <View key={i} style={styles.featureRow}>
                <View style={styles.featureIcon}>
                  <Ionicons name={f.icon as any} size={18} color={Colors.primary} />
                </View>
                <Text style={styles.featureText}>{f.text}</Text>
              </View>
            ))}
          </View>

          {/* Input */}
          <View style={styles.inputSection}>
            <Text style={styles.inputLabel}>What's your name?</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Enter your name"
              placeholderTextColor={Colors.textSecondary}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleStart}
            />
            <TouchableOpacity
              style={[styles.btn, (!name.trim() || loading) && styles.btnDisabled]}
              onPress={handleStart}
              disabled={!name.trim() || loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text style={styles.btnText}>Get Started</Text>
                  <Ionicons name="arrow-forward" size={18} color="#fff" />
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, padding: 28, justifyContent: 'center', gap: 40 },
  logoSection: { alignItems: 'center', gap: 8 },
  logoBox: { width: 64, height: 64, borderRadius: 16, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  logoSquare: { width: 28, height: 28, backgroundColor: '#fff', borderRadius: 5 },
  logoText: { fontSize: 36, fontFamily: 'Inter_700Bold', color: Colors.textPrimary, letterSpacing: -1 },
  tagline: { fontSize: 16, fontFamily: 'Inter_400Regular', color: Colors.textSecondary },
  features: { gap: 14 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  featureIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: Colors.primary + '22', alignItems: 'center', justifyContent: 'center' },
  featureText: { flex: 1, fontSize: 15, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  inputSection: { gap: 12 },
  inputLabel: { fontSize: 17, fontFamily: 'Inter_600SemiBold', color: Colors.textPrimary },
  input: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: Colors.textPrimary,
    fontFamily: 'Inter_400Regular',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  btn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#fff', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
});
