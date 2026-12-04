import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import Constants from 'expo-constants';

const hostUri = Constants.expoConfig?.hostUri;

const expoHost = hostUri
  ?.replace(/^(https?|exp):\/\//, '')
  .replace(/:\d+$/, '');

const WEBSITE_URL = expoHost ? `http://${expoHost}:5173/` : null;

export default function WebsiteScreen() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  function retryLoading() {
    setLoadError('');
    setLoading(true);
    setRefreshKey((currentKey) => currentKey + 1);
  }

  if (!WEBSITE_URL) {
    return (
      <View style={styles.messageScreen}>
        <Text style={styles.messageTitle}>Expo address not found</Text>
        <Text style={styles.messageText}>
          Start Expo with npx expo start --lan, then scan its QR code again.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        key={refreshKey}
        source={{ uri: WEBSITE_URL }}
        style={styles.webView}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={['*']}
        mixedContentMode="always"
        onLoadStart={() => {
          setLoading(true);
          setLoadError('');
        }}
        onLoadEnd={() => setLoading(false)}
        onError={({ nativeEvent }) => {
          setLoading(false);
          setLoadError(
            nativeEvent.description || 'Could not connect to the website.'
          );
        }}
        onHttpError={({ nativeEvent }) => {
          setLoading(false);
          setLoadError(`Website returned error ${nativeEvent.statusCode}.`);
        }}
      />

      {loading && !loadError && (
        <View style={styles.overlay}>
          <ActivityIndicator size="large" color="#26332E" />
          <Text style={styles.overlayText}>Opening Disenyo Desk...</Text>
        </View>
      )}

      {!!loadError && (
        <View style={styles.overlay}>
          <Text style={styles.errorTitle}>Unable to open Disenyo Desk</Text>
          <Text style={styles.errorText}>{loadError}</Text>
          <Text style={styles.urlText}>{WEBSITE_URL}</Text>

          <Pressable
            accessibilityRole="button"
            onPress={retryLoading}
            style={styles.retryButton}
          >
            <Text style={styles.retryButtonText}>Try again</Text>
          </Pressable>
        </View>
      )}
    </View>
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
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F5F1E8',
  },
  overlayText: {
    marginTop: 14,
    color: '#68716B',
    fontSize: 16,
    textAlign: 'center',
  },
  errorTitle: {
    color: '#26332E',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorText: {
    marginTop: 10,
    color: '#68716B',
    fontSize: 15,
    textAlign: 'center',
  },
  urlText: {
    marginTop: 10,
    color: '#68716B',
    fontSize: 12,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#26332E',
  },
  retryButtonText: {
    color: '#FFFEFA',
    fontSize: 15,
    fontWeight: '600',
  },
  messageScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F5F1E8',
  },
  messageTitle: {
    color: '#26332E',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  messageText: {
    marginTop: 10,
    color: '#68716B',
    fontSize: 15,
    textAlign: 'center',
  },
});