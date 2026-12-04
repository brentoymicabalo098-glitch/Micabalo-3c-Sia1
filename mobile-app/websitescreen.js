import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';

const WEBSITE_URL = 'http://192.168.1.14:5173/';

export default function WebsiteScreen() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  function retryLoading() {
    setError('');
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  return (
    <SafeAreaView style={styles.container}>
      <WebView
        key={reloadKey}
        source={{ uri: WEBSITE_URL }}
        style={styles.webView}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        incognito
        mixedContentMode="always"
        onLoadStart={() => {
          setError('');
          setLoading(true);
        }}
        onLoadEnd={() => setLoading(false)}
        onError={(event) => {
          setLoading(false);
          setError(
            event.nativeEvent.description ||
              'Could not reach the website. Check that it is running and your phone is on the same Wi-Fi.'
          );
        }}
      />

      {loading && !error && (
        <View style={styles.message}>
          <ActivityIndicator size="large" color="#26332E" />
          <Text style={styles.messageText}>Opening Disenyo Desk…</Text>
        </View>
      )}

      {!!error && (
        <View style={styles.message}>
          <Text style={styles.errorTitle}>Could not open Disenyo Desk</Text>
          <Text style={styles.messageText}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={retryLoading}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F1E8',
  },
  webView: {
    flex: 1,
    backgroundColor: '#F5F1E8',
  },
  message: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F5F1E8',
  },
  messageText: {
    marginTop: 12,
    color: '#68716B',
    fontSize: 15,
    textAlign: 'center',
  },
  errorTitle: {
    color: '#26332E',
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 13,
    backgroundColor: '#26332E',
  },
  retryText: {
    color: '#FFFEFA',
    fontSize: 15,
    fontWeight: '600',
  },
});